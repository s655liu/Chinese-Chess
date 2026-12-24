from flask import Flask, request, jsonify, render_template, redirect, url_for, session
from flask_socketio import SocketIO, join_room, emit
from flask_login import LoginManager, login_user, logout_user, login_required, current_user
from sqlalchemy import func, inspect, text
from sqlalchemy.exc import IntegrityError
from werkzeug.middleware.proxy_fix import ProxyFix
from models import db, User, Game, bcrypt
from engine.xiangqi_engine import XiangqiEngine, RED, BLACK
from matchmaking import Matchmaker
from collections import defaultdict, deque
from urllib.parse import urlparse
import importlib.util
import os
import json
import re
import secrets
import time
import uuid


def _load_dotenv(path='.env'):
    """Load simple KEY=VALUE lines from local .env without overriding existing env vars."""
    if not os.path.exists(path):
        return
    with open(path, 'r', encoding='utf-8') as f:
        for raw in f:
            line = raw.strip()
            if not line or line.startswith('#') or '=' not in line:
                continue
            k, v = line.split('=', 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            if k and k not in os.environ:
                os.environ[k] = v


_load_dotenv()

app = Flask(__name__)

_is_prod = os.environ.get('FLASK_ENV') == 'production'
_env_secret = os.environ.get('SECRET_KEY')
if not _env_secret and _is_prod:
    raise RuntimeError("SECRET_KEY environment variable is required in production.")
app.config['SECRET_KEY'] = _env_secret or os.environ.get('XIANGQI_DEV_SECRET') or secrets.token_hex(32)
app.config['SESSION_COOKIE_HTTPONLY'] = True
app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'
app.config['SESSION_COOKIE_SECURE'] = _is_prod
app.config['REMEMBER_COOKIE_HTTPONLY'] = True
app.config['REMEMBER_COOKIE_SAMESITE'] = 'Lax'
app.config['REMEMBER_COOKIE_SECURE'] = _is_prod
app.config['CSRF_ENABLED'] = True

_proxy_hops = int(os.environ.get('TRUST_PROXY_HOPS', '1' if _is_prod else '0'))
if _proxy_hops > 0:
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=_proxy_hops, x_proto=_proxy_hops, x_host=_proxy_hops)

_raw_db_url = os.environ.get('DATABASE_URL', '').strip()
if not _raw_db_url or '[YOUR-DATABASE-PASSWORD]' in _raw_db_url or '[YOUR-PROJECT-REF]' in _raw_db_url:
    if '[YOUR-DATABASE-PASSWORD]' in _raw_db_url or '[YOUR-PROJECT-REF]' in _raw_db_url:
        print("Note: Replace placeholders in .env to enable PostgreSQL (using SQLite for now).", flush=True)
    _db_url = 'sqlite:///xiangqi.db'
else:
    _db_url = _raw_db_url
if _db_url.startswith('postgres://'):
    _db_url = _db_url.replace('postgres://', 'postgresql+psycopg2://', 1)
elif _db_url.startswith('postgresql://'):
    _db_url = _db_url.replace('postgresql://', 'postgresql+psycopg2://', 1)
app.config['SQLALCHEMY_DATABASE_URI'] = _db_url
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
if _db_url.startswith('postgresql'):
    _pg_opts = {'pool_pre_ping': True, 'pool_recycle': 300}
    if 'supabase.com' in _db_url and 'sslmode=' not in _db_url:
        _pg_opts['connect_args'] = {'sslmode': 'require'}
    app.config['SQLALCHEMY_ENGINE_OPTIONS'] = _pg_opts

db.init_app(app)
bcrypt.init_app(app)

_async_mode = 'gevent' if importlib.util.find_spec('gevent') else 'threading'
_cors_env = os.environ.get('CORS_ORIGINS', '').strip()
_cors_origins = [o.strip() for o in _cors_env.split(',') if o.strip()] if _cors_env else None
socketio = SocketIO(app, cors_allowed_origins=_cors_origins, async_mode=_async_mode)

login_manager = LoginManager(app)
login_manager.login_view = 'login'


@login_manager.user_loader
def load_user(user_id):
    try:
        return db.session.get(User, int(user_id))
    except (TypeError, ValueError):
        return None


def _ensure_schema_upgrades():
    """Safely add new columns/indexes to existing SQLite or PostgreSQL databases."""
    inspector = inspect(db.engine)
    if inspector.has_table('user'):
        user_cols = {col['name'] for col in inspector.get_columns('user')}
        if 'draws' not in user_cols:
            db.session.execute(text('ALTER TABLE "user" ADD COLUMN draws INTEGER DEFAULT 0'))
            db.session.commit()
    if inspector.has_table('game'):
        game_cols = {col['name'] for col in inspector.get_columns('game')}
        if 'engine_state' not in game_cols:
            db.session.execute(text('ALTER TABLE game ADD COLUMN engine_state TEXT'))
            db.session.commit()
        existing_idx = {idx['name'] for idx in inspector.get_indexes('game')}
        for col in ('red_player_id', 'black_player_id', 'winner_id'):
            idx_name = f'ix_game_{col}'
            if idx_name not in existing_idx:
                db.session.execute(text(f'CREATE INDEX IF NOT EXISTS {idx_name} ON game ({col})'))
        db.session.commit()


with app.app_context():
    db.create_all()
    _ensure_schema_upgrades()

# Active engines + TTL eviction for guest sessions & finished rooms + Quick Match queue
active_engines = {}
_active_last_seen = {}
ACTIVE_ROOM_TTL_SECONDS = 14400  # 4 hours
guest_engines = {}
_guest_last_seen = {}
GUEST_TTL_SECONDS = 7200  # 2 hours
matchmaker = Matchmaker()
USERNAME_RE = re.compile(r'^[A-Za-z0-9_\u4e00-\u9fff -]{2,30}$')
EMAIL_RE = re.compile(r'^[^@\s]+@[^@\s]+\.[^@\s]{2,}$')

# Bounded sliding-window in-memory rate limiter
_rate_buckets = defaultdict(deque)
RATE_LIMITS = {
    'login': (20, 60.0),
    'register': (10, 60.0),
    'ai': (40, 60.0),
}
RATE_BUCKET_MAX_KEYS = 1000


def get_csrf_token():
    token = session.get('csrf_token')
    if not token:
        token = secrets.token_hex(32)
        session['csrf_token'] = token
    return token


@app.context_processor
def inject_csrf():
    return {'csrf_token': get_csrf_token}


def _origin_matches_host(header_val):
    if not header_val:
        return True
    parsed = urlparse(header_val)
    if not parsed.netloc:
        return False
    expected = urlparse(request.host_url).netloc
    return parsed.netloc.lower() == expected.lower()


@app.before_request
def enforce_csrf():
    if request.method not in ('POST', 'PUT', 'PATCH', 'DELETE'):
        return None
    if not app.config.get('CSRF_ENABLED', True):
        return None

    # Block cross-origin browser requests first
    origin = request.headers.get('Origin')
    referer = request.headers.get('Referer')
    if origin and not _origin_matches_host(origin):
        return jsonify({'error': 'Cross-origin request rejected.'}), 403
    if not origin and referer and not _origin_matches_host(referer):
        return jsonify({'error': 'Cross-origin request rejected.'}), 403

    expected = session.get('csrf_token')
    provided = request.headers.get('X-CSRF-Token') or request.form.get('csrf_token')
    if not expected or not provided or not secrets.compare_digest(str(expected), str(provided)):
        return jsonify({'error': 'Invalid or missing CSRF token. Refresh the page and try again.'}), 403
    return None


def is_rate_limited(bucket_name):
    if app.config.get('TESTING') and not app.config.get('ENFORCE_RATE_LIMITS_IN_TESTS'):
        return False
    max_reqs, window = RATE_LIMITS.get(bucket_name, (20, 60.0))
    ip = (request.remote_addr or 'local').strip()
    key = f"{bucket_name}:{ip}"
    now = time.time()

    # Periodically prune expired keys to keep memory bounded
    if len(_rate_buckets) > RATE_BUCKET_MAX_KEYS:
        stale_keys = [
            k for k, dq in list(_rate_buckets.items())
            if not dq or (now - dq[-1]) > 120.0
        ]
        for k in stale_keys:
            _rate_buckets.pop(k, None)

    q = _rate_buckets[key]
    while q and now - q[0] > window:
        q.popleft()
    if len(q) >= max_reqs:
        return True
    q.append(now)
    return False


def _evict_stale_guests():
    if len(guest_engines) <= 50:
        return
    cutoff = time.time() - GUEST_TTL_SECONDS
    stale = [gid for gid, ts in list(_guest_last_seen.items()) if ts < cutoff]
    for gid in stale:
        guest_engines.pop(gid, None)
        _guest_last_seen.pop(gid, None)


def _evict_stale_rooms():
    if len(active_engines) <= 50:
        return
    cutoff = time.time() - ACTIVE_ROOM_TTL_SECONDS
    stale = [
        rid for rid, eng in list(active_engines.items())
        if eng.game_over or _active_last_seen.get(rid, 0) < cutoff
    ]
    for rid in stale:
        active_engines.pop(rid, None)
        _active_last_seen.pop(rid, None)


def _register_active_engine(room_id, engine):
    active_engines[room_id] = engine
    _active_last_seen[room_id] = time.time()


def _persist_game_state(game, engine):
    game.set_board(engine.board)
    game.current_turn = engine.current_turn
    game.history = json.dumps(engine.history)
    game.engine_state = json.dumps(engine.export_persistent_state())


def get_engine(game_id):
    if not game_id:
        return None
    if game_id == 'guest':
        if 'guest_id' not in session:
            session['guest_id'] = str(uuid.uuid4())
        gid = session['guest_id']
        _evict_stale_guests()
        if gid not in guest_engines:
            guest_engines[gid] = XiangqiEngine()
        _guest_last_seen[gid] = time.time()
        return guest_engines[gid]

    _evict_stale_rooms()
    if game_id not in active_engines:
        game = Game.query.filter_by(room_id=game_id).first()
        if not game:
            return None
        engine = XiangqiEngine()
        restored = False
        if game.engine_state:
            try:
                restored = engine.load_persistent_state(json.loads(game.engine_state))
            except (ValueError, TypeError):
                restored = False
        if not restored:
            engine.board = game.get_board()
            engine.current_turn = game.current_turn
            engine.history = json.loads(game.history or '[]')
            engine.game_over = not game.is_active
            if game.winner_id:
                if game.winner_id == game.red_player_id:
                    engine.winner = RED
                elif game.winner_id == game.black_player_id:
                    engine.winner = BLACK
            elif not game.is_active:
                engine.winner = 'draw'
            engine.snapshots = [engine._make_public_snapshot()]
        _register_active_engine(game_id, engine)
    _active_last_seen[game_id] = time.time()
    return active_engines[game_id]


def get_player_role(game, user_id):
    if not game or not user_id:
        return None
    if game.red_player_id == user_id:
        return RED
    if game.black_player_id == user_id:
        return BLACK
    return None


def finalize_online_game(game, engine):
    """Persist game result and apply Elo rating updates once per completed online game."""
    if not game or not engine.game_over or not game.is_active:
        return

    game.is_active = False
    red_user = db.session.get(User, game.red_player_id) if game.red_player_id else None
    black_user = db.session.get(User, game.black_player_id) if game.black_player_id else None

    if engine.winner == RED and red_user:
        game.winner_id = red_user.id
    elif engine.winner == BLACK and black_user:
        game.winner_id = black_user.id
    else:
        game.winner_id = None

    if red_user and black_user and red_user.id != black_user.id:
        k = 32
        exp_red = 1.0 / (1.0 + 10.0 ** ((black_user.rating - red_user.rating) / 400.0))
        if engine.winner == RED:
            score_red = 1.0
            red_user.wins = (red_user.wins or 0) + 1
            black_user.losses = (black_user.losses or 0) + 1
        elif engine.winner == BLACK:
            score_red = 0.0
            black_user.wins = (black_user.wins or 0) + 1
            red_user.losses = (red_user.losses or 0) + 1
        else:
            score_red = 0.5
            red_user.draws = (red_user.draws or 0) + 1
            black_user.draws = (black_user.draws or 0) + 1

        delta = round(k * (score_red - exp_red))
        red_user.rating = max(100, red_user.rating + delta)
        black_user.rating = max(100, black_user.rating - delta)

    _persist_game_state(game, engine)
    db.session.commit()


def build_room_payload(game, engine):
    both_joined = bool(game and game.red_player_id and game.black_player_id)
    engine.sync_clock(active=bool(game and game.is_active and both_joined))
    if engine.game_over and game and game.is_active:
        finalize_online_game(game, engine)

    state = engine.to_state_dict()
    red_user = db.session.get(User, game.red_player_id) if game and game.red_player_id else None
    black_user = db.session.get(User, game.black_player_id) if game and game.black_player_id else None
    state['room_id'] = game.room_id if game else None
    state['players'] = {
        RED: {'username': red_user.username, 'rating': red_user.rating} if red_user else None,
        BLACK: {'username': black_user.username, 'rating': black_user.rating} if black_user else None,
    }
    return state


# --- Authentication Routes ---

def validate_password(password):
    if not password:
        return "Password is required."
    if len(password) < 8:
        return "Password must be at least 8 characters long."
    if not any(c.isupper() for c in password):
        return "Password must contain at least one uppercase letter."
    if not any(c.islower() for c in password):
        return "Password must contain at least one lowercase letter."
    if not any(c.isdigit() for c in password):
        return "Password must contain at least one number."
    if not any(c in "!@#$%^&*()-_+=[]{}|;:,.<>?" for c in password):
        return "Password must contain at least one special character."
    return None


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/register', methods=['GET', 'POST'])
def register():
    if request.method == 'POST':
        if is_rate_limited('register'):
            return jsonify({'error': 'Too many registration attempts. Please wait a minute and try again.'}), 429
        try:
            username = (request.form.get('username') or '').strip()
            email = (request.form.get('email') or '').strip().lower()
            password = request.form.get('password') or ''

            if not USERNAME_RE.match(username):
                return jsonify({'error': 'Username must be 2–30 characters (letters, numbers, spaces, _ or -).'}), 400
            if not email or len(email) > 120 or not EMAIL_RE.match(email):
                return jsonify({'error': 'Please enter a valid email address.'}), 400

            if User.query.filter(func.lower(User.username) == username.lower()).first():
                return jsonify({'error': 'That username is already taken.'}), 400
            if User.query.filter_by(email=email).first():
                return jsonify({'error': 'That email address is already registered.'}), 400

            error = validate_password(password)
            if error:
                return jsonify({'error': error}), 400

            user = User(username=username, email=email)
            user.set_password(password)
            db.session.add(user)
            db.session.commit()
            return jsonify({'success': 'Registered successfully'})
        except IntegrityError:
            db.session.rollback()
            return jsonify({'error': 'That username or email is already registered.'}), 400
        except Exception as e:
            db.session.rollback()
            print(f"Registration Error: {e}")
            return jsonify({'error': 'Could not create your account right now. Please try again.'}), 500

    return render_template('register.html')


@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        if is_rate_limited('login'):
            return jsonify({'success': False, 'error': 'Too many sign-in attempts. Please wait a minute.'}), 429
        data = request.get_json(silent=True) or {}
        username = (data.get('username') or '').strip()
        password = data.get('password') or ''
        user = User.query.filter(func.lower(User.username) == username.lower()).first() if username else None
        if user and user.check_password(password):
            login_user(user, remember=bool(data.get('remember', False)))
            # Rotate CSRF token on authentication state change
            session['csrf_token'] = secrets.token_hex(32)
            return jsonify({
                'success': True,
                'username': user.username,
                'rating': user.rating,
                'wins': user.wins or 0,
                'losses': user.losses or 0,
                'draws': user.draws or 0,
                'csrf_token': session['csrf_token'],
            })
        return jsonify({'success': False, 'error': 'Incorrect username or password.'}), 401
    return redirect(url_for('index', showAuth=1))


@app.route('/api/check_auth')
def check_auth():
    token = get_csrf_token()
    if current_user.is_authenticated:
        return jsonify({
            'authenticated': True,
            'username': current_user.username,
            'rating': current_user.rating,
            'wins': current_user.wins or 0,
            'losses': current_user.losses or 0,
            'draws': current_user.draws or 0,
            'csrf_token': token,
        })
    return jsonify({'authenticated': False, 'csrf_token': token})


@app.route('/api/profile')
@login_required
def get_profile():
    recent_games = (
        Game.query.filter(
            (Game.red_player_id == current_user.id) | (Game.black_player_id == current_user.id)
        )
        .order_by(Game.id.desc())
        .limit(15)
        .all()
    )

    opp_ids = {
        (g.black_player_id if g.red_player_id == current_user.id else g.red_player_id)
        for g in recent_games
    }
    opp_ids.discard(None)
    opponents = (
        {u.id: u for u in User.query.filter(User.id.in_(opp_ids)).all()}
        if opp_ids else {}
    )

    items = []
    for g in recent_games:
        role = RED if g.red_player_id == current_user.id else BLACK
        opp_id = g.black_player_id if role == RED else g.red_player_id
        opp = opponents.get(opp_id) if opp_id else None
        moves = json.loads(g.history or '[]')
        if g.is_active:
            result = 'In Progress'
        elif g.winner_id is None:
            result = 'Draw'
        elif g.winner_id == current_user.id:
            result = 'Win'
        else:
            result = 'Loss'

        items.append({
            'room_id': g.room_id,
            'role': role,
            'opponent': opp.username if opp else 'Waiting for opponent',
            'opponent_rating': opp.rating if opp else None,
            'moves': len(moves),
            'is_active': g.is_active,
            'result': result,
        })

    return jsonify({
        'username': current_user.username,
        'rating': current_user.rating,
        'wins': current_user.wins or 0,
        'losses': current_user.losses or 0,
        'draws': current_user.draws or 0,
        'games': items,
    })


@app.route('/logout', methods=['POST'])
@login_required
def logout():
    matchmaker.leave_queue(current_user.id)
    logout_user()
    session['csrf_token'] = secrets.token_hex(32)
    return jsonify({'success': True, 'csrf_token': session['csrf_token']})


# --- Multiplayer & Quick Match Routes ---

@app.route('/api/games/create', methods=['POST'])
@login_required
def create_game():
    room_id = str(uuid.uuid4())[:8]
    engine = XiangqiEngine()
    game = Game(
        room_id=room_id,
        red_player_id=current_user.id,
        board_state=json.dumps(engine.board),
        history=json.dumps(engine.history),
        engine_state=json.dumps(engine.export_persistent_state()),
        current_turn=engine.current_turn,
    )
    db.session.add(game)
    db.session.commit()
    _register_active_engine(room_id, engine)
    return jsonify({'room_id': room_id})


@app.route('/api/games/join/<room_id>', methods=['POST'])
@login_required
def join_game(room_id):
    clean_id = room_id.strip()
    game = Game.query.filter_by(room_id=clean_id).first()
    if not game:
        return jsonify({'error': 'Room not found. Check the 8-character room code and try again.'}), 404

    if game.red_player_id == current_user.id:
        role = RED
    elif game.black_player_id == current_user.id:
        role = BLACK
    elif not game.black_player_id:
        updated = (
            db.session.query(Game)
            .filter(Game.id == game.id, Game.black_player_id.is_(None))
            .update({Game.black_player_id: current_user.id}, synchronize_session='fetch')
        )
        db.session.commit()
        if updated == 0:
            return jsonify({'error': 'This room is already full.'}), 403
        db.session.refresh(game)
        role = BLACK
    else:
        return jsonify({'error': 'This room is already full.'}), 403

    engine = get_engine(clean_id)
    if engine and game.red_player_id and game.black_player_id and game.is_active:
        if engine.last_tick_ts is None:
            engine.last_tick_ts = time.time()
            _persist_game_state(game, engine)
            db.session.commit()

    return jsonify({
        'success': True,
        'room_id': clean_id,
        'role': role,
    })


@app.route('/api/matchmaking/join', methods=['POST'])
@login_required
def join_matchmaking():
    matchmaker.join_queue(current_user.id, current_user.rating, current_user.username)
    pair = matchmaker.find_match()
    if pair:
        p1, p2 = pair
        room_id = str(uuid.uuid4())[:8]
        engine = XiangqiEngine()
        engine.last_tick_ts = time.time()
        game = Game(
            room_id=room_id,
            red_player_id=p1['id'],
            black_player_id=p2['id'],
            board_state=json.dumps(engine.board),
            history=json.dumps(engine.history),
            engine_state=json.dumps(engine.export_persistent_state()),
            current_turn=engine.current_turn,
        )
        db.session.add(game)
        db.session.commit()
        _register_active_engine(room_id, engine)

        # Notify the waiting opponent via socket; the caller gets the match in this HTTP response
        if p1['id'] != current_user.id:
            socketio.emit('match_found', {'room_id': room_id, 'role': RED}, room=f"user_{p1['id']}")
        if p2['id'] != current_user.id:
            socketio.emit('match_found', {'room_id': room_id, 'role': BLACK}, room=f"user_{p2['id']}")

        my_role = RED if current_user.id == p1['id'] else BLACK
        return jsonify({'matched': True, 'room_id': room_id, 'role': my_role})

    return jsonify({'matched': False, 'queued': True, 'queue_size': len(matchmaker.queue)})


@app.route('/api/matchmaking/leave', methods=['POST'])
@login_required
def leave_matchmaking():
    matchmaker.leave_queue(current_user.id)
    return jsonify({'queued': False})


@app.route('/api/valid_moves', methods=['POST'])
def get_valid_moves():
    data = request.get_json(silent=True) or {}
    room_id = data.get('room')
    raw_r, raw_c = data.get('r'), data.get('c')
    if isinstance(raw_r, bool) or isinstance(raw_c, bool):
        return jsonify({'error': 'Invalid coordinates.'}), 400
    try:
        r, c = int(raw_r), int(raw_c)
    except (TypeError, ValueError):
        return jsonify({'error': 'Invalid coordinates.'}), 400
    if not (0 <= r < 10 and 0 <= c < 9):
        return jsonify({'error': 'Coordinates out of bounds.'}), 400

    if room_id != 'guest':
        if not current_user.is_authenticated:
            return jsonify({'error': 'Sign in required.'}), 401
        game = Game.query.filter_by(room_id=room_id).first()
        if not game or get_player_role(game, current_user.id) is None:
            return jsonify({'error': 'Unauthorized room access.'}), 403

    engine = get_engine(room_id)
    if not engine:
        return jsonify([])

    return jsonify(engine.get_valid_moves_for_piece(r, c))


# --- Guest / AI / Local Routes ---

@app.route('/api/guest/state', methods=['GET'])
def guest_state():
    engine = get_engine('guest')
    return jsonify(engine.to_state_dict())


@app.route('/api/guest/move', methods=['POST'])
def guest_move():
    data = request.get_json(silent=True) or {}
    try:
        r1, c1, r2, c2 = int(data['r1']), int(data['c1']), int(data['r2']), int(data['c2'])
    except (KeyError, TypeError, ValueError):
        return jsonify({'success': False, 'error': 'Invalid move coordinates.'}), 400
    engine = get_engine('guest')
    success = engine.make_move(r1, c1, r2, c2)
    state = engine.to_state_dict()
    state['success'] = success
    return jsonify(state)


@app.route('/api/guest/ai_move', methods=['POST'])
def guest_ai_move():
    if is_rate_limited('ai'):
        return jsonify({'success': False, 'error': 'Too many engine requests. Please wait a moment.'}), 429
    data = request.get_json(silent=True) or {}
    level = data.get('level', 'medium')
    if level not in ('easy', 'medium', 'hard'):
        level = 'medium'
    engine = get_engine('guest')
    success = engine.ai_move(level)
    state = engine.to_state_dict()
    state['success'] = success
    return jsonify(state)


@app.route('/api/guest/hint', methods=['POST'])
def guest_hint():
    """Read-only hint computation — never mutates the live board."""
    if is_rate_limited('ai'):
        return jsonify({'hint': None, 'error': 'Too many hint requests. Please wait a moment.'}), 429
    data = request.get_json(silent=True) or {}
    level = data.get('level', 'hard')
    if level not in ('easy', 'medium', 'hard'):
        level = 'hard'
    engine = get_engine('guest')
    move = engine.get_best_move(level=level, color=engine.current_turn)
    if not move:
        return jsonify({'hint': None})
    r1, c1, r2, c2 = move
    piece = engine.board[r1][c1]
    target = engine.board[r2][c2]
    return jsonify({
        'hint': {
            'r1': r1,
            'c1': c1,
            'r2': r2,
            'c2': c2,
            'piece_name': engine.get_piece_name(piece),
            'notation': engine.format_move(piece, r1, c1, r2, c2, target),
            'notation_trad': engine.format_move_traditional(piece, r1, c1, r2, c2),
        }
    })


@app.route('/api/guest/undo', methods=['POST'])
def guest_undo():
    data = request.get_json(silent=True) or {}
    try:
        steps = max(1, min(4, int(data.get('steps', 1))))
    except (TypeError, ValueError):
        steps = 1
    engine = get_engine('guest')
    success = engine.undo_move(steps=steps)
    state = engine.to_state_dict()
    state['success'] = success
    return jsonify(state)


@app.route('/api/guest/resign', methods=['POST'])
def guest_resign():
    data = request.get_json(silent=True) or {}
    engine = get_engine('guest')
    side = data.get('side')
    if side not in (RED, BLACK):
        side = engine.current_turn
    success = engine.resign(side)
    state = engine.to_state_dict()
    state['success'] = success
    return jsonify(state)


@app.route('/api/guest/timeout', methods=['POST'])
def guest_timeout():
    data = request.get_json(silent=True) or {}
    engine = get_engine('guest')
    side = data.get('side')
    if side not in (RED, BLACK):
        side = engine.current_turn
    success = engine.timeout(side)
    state = engine.to_state_dict()
    state['success'] = success
    return jsonify(state)


@app.route('/api/guest/draw', methods=['POST'])
def guest_draw():
    data = request.get_json(silent=True) or {}
    reason = data.get('reason', 'agreement')
    engine = get_engine('guest')
    success = engine.declare_draw(reason=reason)
    state = engine.to_state_dict()
    state['success'] = success
    return jsonify(state)


@app.route('/api/guest/reset', methods=['POST'])
def guest_reset():
    if 'guest_id' not in session:
        session['guest_id'] = str(uuid.uuid4())
    gid = session['guest_id']
    guest_engines[gid] = XiangqiEngine()
    _guest_last_seen[gid] = time.time()
    return jsonify({'success': True})


# --- Socket.IO Multiplayer Events (Server-Authorized) ---

@socketio.on('connect')
def on_connect():
    if current_user.is_authenticated:
        join_room(f"user_{current_user.id}")


@socketio.on('disconnect')
def on_disconnect():
    if current_user.is_authenticated:
        matchmaker.leave_queue(current_user.id)


@socketio.on('check_timeout')
def on_check_timeout(data):
    if not current_user.is_authenticated:
        return
    room = (data or {}).get('room')
    if not room:
        return
    game = Game.query.filter_by(room_id=room).first()
    engine = get_engine(room)
    if not game or not engine or not game.is_active:
        return
    if get_player_role(game, current_user.id) is None:
        return
    both_joined = bool(game.red_player_id and game.black_player_id)
    engine.sync_clock(active=both_joined)
    if engine.game_over:
        finalize_online_game(game, engine)
        emit('move_update', build_room_payload(game, engine), room=room)


@socketio.on('join')
def on_join(data):
    if not current_user.is_authenticated:
        emit('error_msg', {'error': 'Sign in required to join online rooms.'})
        return
    room = (data or {}).get('room')
    if not room:
        return
    game = Game.query.filter_by(room_id=room).first()
    engine = get_engine(room)
    if not game or not engine:
        emit('error_msg', {'error': 'Room not found.'})
        return
    if get_player_role(game, current_user.id) is None:
        emit('error_msg', {'error': 'You are not authorized to join this room.'})
        return

    join_room(room)
    payload = build_room_payload(game, engine)
    emit('init_state', payload)
    # Broadcast updated roster/clocks to opponent already waiting in room
    emit('room_sync', payload, room=room, include_self=False)


@socketio.on('move')
def on_move(data):
    if not current_user.is_authenticated:
        emit('error_msg', {'error': 'Sign in required to move in online rooms.'})
        return

    room = (data or {}).get('room')
    game = Game.query.filter_by(room_id=room).first()
    engine = get_engine(room)
    if not game or not engine:
        return

    role = get_player_role(game, current_user.id)
    if role is None:
        emit('error_msg', {'error': 'You are not a player in this room.'})
        return

    # Authoritative clock sync before checking move
    both_joined = bool(game.red_player_id and game.black_player_id)
    engine.sync_clock(active=bool(game.is_active and both_joined))
    if engine.game_over:
        payload = build_room_payload(game, engine)
        emit('move_update', payload, room=room)
        return

    if engine.current_turn != role:
        return

    try:
        r1, c1, r2, c2 = int(data['r1']), int(data['c1']), int(data['r2']), int(data['c2'])
    except (KeyError, TypeError, ValueError):
        return

    if engine.make_move(r1, c1, r2, c2):
        engine.last_tick_ts = time.time() if (not engine.game_over and both_joined) else None
        if engine.game_over:
            finalize_online_game(game, engine)
        else:
            _persist_game_state(game, engine)
            db.session.commit()
        emit('move_update', build_room_payload(game, engine), room=room)


@socketio.on('resign')
def on_resign(data):
    if not current_user.is_authenticated:
        return
    room = (data or {}).get('room')
    game = Game.query.filter_by(room_id=room).first()
    engine = get_engine(room)
    role = get_player_role(game, current_user.id)
    if not game or not engine or role is None:
        return

    if engine.resign(role):
        finalize_online_game(game, engine)
        emit('move_update', build_room_payload(game, engine), room=room)


@socketio.on('offer_draw')
def on_offer_draw(data):
    if not current_user.is_authenticated:
        return
    room = (data or {}).get('room')
    game = Game.query.filter_by(room_id=room).first()
    engine = get_engine(room)
    role = get_player_role(game, current_user.id)
    if not game or not engine or role is None or engine.game_over:
        return

    engine.draw_offer_from = role
    _persist_game_state(game, engine)
    db.session.commit()
    emit('room_sync', build_room_payload(game, engine), room=room)


@socketio.on('respond_draw')
def on_respond_draw(data):
    if not current_user.is_authenticated:
        return
    room = (data or {}).get('room')
    accept = bool((data or {}).get('accept'))
    game = Game.query.filter_by(room_id=room).first()
    engine = get_engine(room)
    role = get_player_role(game, current_user.id)
    if not game or not engine or role is None or engine.game_over:
        return
    if not engine.draw_offer_from or engine.draw_offer_from == role:
        return

    engine.draw_offer_from = None
    if accept:
        engine.declare_draw('agreement')
        finalize_online_game(game, engine)
        emit('move_update', build_room_payload(game, engine), room=room)
    else:
        _persist_game_state(game, engine)
        db.session.commit()
        emit('room_sync', build_room_payload(game, engine), room=room)


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8080))
    db_kind = 'PostgreSQL' if _db_url.startswith('postgresql') else 'SQLite'
    print(f"Xiangqi Pro running at http://127.0.0.1:{port} (DB: {db_kind}, Socket.IO: {_async_mode})", flush=True)
    run_kwargs = {'host': '0.0.0.0', 'port': port}
    if _async_mode == 'threading':
        run_kwargs['allow_unsafe_werkzeug'] = True
    socketio.run(app, **run_kwargs)
