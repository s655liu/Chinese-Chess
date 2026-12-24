# Project Structure — Xiangqi Pro (Chinese Chess)

## Backend (Python / Flask)

### `app.py`
- **Responsibility**: Flask application entry point. Manages HTTP auth/profile/game APIs, CSRF & rate-limiting guards, guest session management, lossless room persistence, and server-authorized Socket.IO multiplayer handlers.
- **Exports**: `app`, `socketio`, `get_engine`, `finalize_online_game`, `build_room_payload`

### `models.py`
- **Responsibility**: Persistent data layer using Flask-SQLAlchemy and Flask-Bcrypt.
- **Exports**: `db`, `bcrypt`, `User` (`rating`, `wins`, `losses`, `draws`), `Game` (indexed player/winner FKs + `engine_state` lossless JSON)

### `matchmaking.py`
- **Responsibility**: In-memory Elo-proximity matchmaking queue for Quick Match.
- **Exports**: `Matchmaker`

### `engine/xiangqi_engine.py`
- **Responsibility**: Complete Xiangqi rules engine, algebraic & traditional Chinese notation (`炮二平五`), authoritative clocks, threefold repetition & perpetual-check enforcement, lossless persistence (`export_persistent_state` / `load_persistent_state`), and iterative-deepening Negamax + PVS + Zobrist TT + Quiescence AI engine.
- **Exports**: `XiangqiEngine`, `RED`, `BLACK`, `INITIAL_BOARD`, `PIECE_NAMES`

## Frontend (`templates/` & `static/`)
- `templates/index.html`, `templates/register.html`: Main app shell and standalone registration page with CSRF meta tokens and `url_for('static', ...)` asset URLs.
- `static/js/main.js`, `static/js/ui.js`, `static/js/register.js`: Application controller, board interaction, drag-and-drop, replay, and registration validation.
- `static/js/modules/`: `csrf.js`, `audio.js`, `diagrams.js`, `i18n.js`.
- `static/css/`: `base.css`, `dashboard.css`, `game.css`, `learn.css`, `overlays.css`.
- `static/images/favicon.svg`: Vector brand seal favicon.

## Tests
- `tests/`: Automated `pytest` suite covering Xiangqi rules, AI search, matchmaking, auth/CSRF/rate limits, room persistence, and Socket.IO multiplayer flows.
