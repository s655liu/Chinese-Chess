import os
import re
import time
import pytest

os.environ.setdefault('FLASK_ENV', 'development')
os.environ['DATABASE_URL'] = 'sqlite:///:memory:'

import app as app_module
from models import db, User, Game


@pytest.fixture
def client():
    app_module.app.config.update(
        TESTING=True,
        SQLALCHEMY_DATABASE_URI='sqlite:///:memory:',
        CSRF_ENABLED=True,
        ENFORCE_RATE_LIMITS_IN_TESTS=False,
    )
    app_module.active_engines.clear()
    app_module._active_last_seen.clear()
    app_module.guest_engines.clear()
    app_module._guest_last_seen.clear()
    app_module._rate_buckets.clear()
    app_module.matchmaker.queue.clear()

    with app_module.app.app_context():
        db.drop_all()
        db.create_all()
        app_module._ensure_schema_upgrades()

    yield app_module.app.test_client()

    with app_module.app.app_context():
        db.session.remove()
        db.drop_all()


def get_csrf(client):
    res = client.get('/api/check_auth')
    assert res.status_code == 200
    return res.get_json()['csrf_token']


def register_and_login(client, username, email, password='Password1!'):
    token = get_csrf(client)
    reg = client.post(
        '/register',
        data={'username': username, 'email': email, 'password': password},
        headers={'X-CSRF-Token': token},
    )
    assert reg.status_code == 200, reg.get_json()
    login = client.post(
        '/login',
        json={'username': username, 'password': password},
        headers={'X-CSRF-Token': token},
    )
    assert login.status_code == 200, login.get_json()
    return login.get_json()['csrf_token']


def test_csrf_and_logout_protection(client):
    # POST without CSRF token rejected
    res = client.post('/api/guest/reset')
    assert res.status_code == 403

    token = get_csrf(client)
    # Cross-origin header rejected even with valid token
    res = client.post(
        '/api/guest/reset',
        headers={'X-CSRF-Token': token, 'Origin': 'https://evil.example'},
    )
    assert res.status_code == 403

    # Valid CSRF token succeeds
    res = client.post('/api/guest/reset', headers={'X-CSRF-Token': token})
    assert res.status_code == 200

    # GET /logout is disallowed (must be POST)
    new_token = register_and_login(client, 'Alice', 'alice@example.com')
    assert client.get('/logout').status_code == 405
    out = client.post('/logout', headers={'X-CSRF-Token': new_token})
    assert out.status_code == 200
    assert out.get_json()['success'] is True


def test_registration_validation_and_case_insensitive_username(client):
    token = get_csrf(client)
    bad_email = client.post(
        '/register',
        data={'username': 'Bob', 'email': '@', 'password': 'Password1!'},
        headers={'X-CSRF-Token': token},
    )
    assert bad_email.status_code == 400

    register_and_login(client, 'Alice', 'alice@example.com')
    token2 = get_csrf(client)
    dup = client.post(
        '/register',
        data={'username': 'alice', 'email': 'alice2@example.com', 'password': 'Password1!'},
        headers={'X-CSRF-Token': token2},
    )
    assert dup.status_code == 400


def test_valid_moves_input_validation_and_room_auth(client):
    token = get_csrf(client)
    assert client.post('/api/valid_moves', json={'room': 'guest', 'r': 99, 'c': 0}, headers={'X-CSRF-Token': token}).status_code == 400
    assert client.post('/api/valid_moves', json={'room': 'guest', 'r': 'bad', 'c': 0}, headers={'X-CSRF-Token': token}).status_code == 400
    assert client.post('/api/valid_moves', json={'room': 'guest', 'r': True, 'c': 0}, headers={'X-CSRF-Token': token}).status_code == 400
    assert client.post('/api/valid_moves', json={'room': 'guest', 'r': 7, 'c': 1}, headers={'X-CSRF-Token': token}).status_code == 200

    # Private room requires authentication
    assert client.post('/api/valid_moves', json={'room': 'deadbeef', 'r': 7, 'c': 1}, headers={'X-CSRF-Token': token}).status_code == 401


def test_ai_rate_limiting(client):
    app_module.app.config['ENFORCE_RATE_LIMITS_IN_TESTS'] = True
    app_module.RATE_LIMITS['ai'] = (2, 60.0)
    try:
        token = get_csrf(client)
        assert client.post('/api/guest/hint', json={'level': 'easy'}, headers={'X-CSRF-Token': token}).status_code == 200
        assert client.post('/api/guest/hint', json={'level': 'easy'}, headers={'X-CSRF-Token': token}).status_code == 200
        assert client.post('/api/guest/hint', json={'level': 'easy'}, headers={'X-CSRF-Token': token}).status_code == 429
    finally:
        app_module.RATE_LIMITS['ai'] = (40, 60.0)
        app_module.app.config['ENFORCE_RATE_LIMITS_IN_TESTS'] = False


def test_new_room_not_evicted_immediately_when_over_50_rooms(client):
    # Pre-populate 55 stale finished rooms
    for i in range(55):
        eng = app_module.XiangqiEngine()
        eng.game_over = True
        app_module.active_engines[f'old{i}'] = eng
        app_module._active_last_seen[f'old{i}'] = time.time() - 99999

    token = register_and_login(client, 'HostUser', 'host@example.com')
    res = client.post('/api/games/create', headers={'X-CSRF-Token': token})
    room_id = res.get_json()['room_id']

    assert room_id in app_module._active_last_seen
    # Trigger eviction check
    app_module._evict_stale_rooms()
    assert room_id in app_module.active_engines


def test_multiplayer_socket_auth_persistence_and_draws(client):
    c_red = app_module.app.test_client()
    c_blk = app_module.app.test_client()
    c_obs = app_module.app.test_client()

    t_red = register_and_login(c_red, 'RedPlayer', 'red@example.com')
    t_blk = register_and_login(c_blk, 'BlackPlayer', 'black@example.com')
    register_and_login(c_obs, 'Outsider', 'outsider@example.com')

    room_id = c_red.post('/api/games/create', headers={'X-CSRF-Token': t_red}).get_json()['room_id']
    join_blk = c_blk.post(f'/api/games/join/{room_id}', headers={'X-CSRF-Token': t_blk})
    assert join_blk.status_code == 200
    assert join_blk.get_json()['role'] == 'black'

    # Third player cannot join full room
    t_obs = get_csrf(c_obs)
    assert c_obs.post(f'/api/games/join/{room_id}', headers={'X-CSRF-Token': t_obs}).status_code == 403

    # Outsider cannot join socket room
    sio_obs = app_module.socketio.test_client(app_module.app, flask_test_client=c_obs)
    sio_obs.emit('join', {'room': room_id})
    received_obs = sio_obs.get_received()
    assert any(ev['name'] == 'error_msg' for ev in received_obs)
    assert not any(ev['name'] == 'init_state' for ev in received_obs)
    sio_obs.disconnect()

    # Authorized players join and make a move
    sio_red = app_module.socketio.test_client(app_module.app, flask_test_client=c_red)
    sio_blk = app_module.socketio.test_client(app_module.app, flask_test_client=c_blk)
    sio_red.emit('join', {'room': room_id})
    sio_blk.emit('join', {'room': room_id})
    sio_red.get_received()
    sio_blk.get_received()

    sio_red.emit('move', {'room': room_id, 'r1': 7, 'c1': 7, 'r2': 7, 'c2': 4})
    updates = sio_blk.get_received()
    move_ev = [e for e in updates if e['name'] == 'move_update']
    assert len(move_ev) == 1
    assert move_ev[0]['args'][0]['history_trad'] == ['炮二平五']

    # Simulate server restart / eviction and verify lossless DB reload!
    app_module.active_engines.clear()
    app_module._active_last_seen.clear()
    with app_module.app.app_context():
        reloaded = app_module.get_engine(room_id)
        assert reloaded is not None
        assert reloaded.history_trad == ['炮二平五']
        assert len(reloaded.snapshots) == 2
        assert reloaded.last_move == {'r1': 7, 'c1': 7, 'r2': 7, 'c2': 4}

    # Agree to draw and verify draws counter increments in profile
    sio_red.emit('offer_draw', {'room': room_id})
    sio_blk.emit('respond_draw', {'room': room_id, 'accept': True})
    prof = c_red.get('/api/profile').get_json()
    assert prof['draws'] == 1
    assert prof['games'][0]['result'] == 'Draw'

    sio_red.disconnect()
    sio_blk.disconnect()


def test_index_and_register_templates_have_csrf_and_svg_favicon(client):
    idx = client.get('/').get_data(as_text=True)
    assert '<meta name="csrf-token"' in idx
    assert 'favicon.svg' in idx
    assert 'integrity="sha384-' in idx

    reg = client.get('/register').get_data(as_text=True)
    assert '<meta name="csrf-token"' in reg
    assert 'static/js/register.js' in reg
