# Xiangqi Pro | Chinese Chess (中国象棋)

**Live Demo:** [https://chinese-chess-3hhm.onrender.com](https://chinese-chess-3hhm.onrender.com)

Xiangqi Pro is a full-stack web application for playing Traditional Chinese Chess (Xiangqi) against an AI engine, online with Elo-rated rooms and Quick Match, or locally on one screen—in both **English** and **Simplified Chinese (简体中文)**.

## Features

- **Three Game Modes**:
  - **vs AI**: Play as Red or Black against Easy, Medium, or Hard AI (iterative-deepening Negamax + PVS, Zobrist Transposition Table, Null-Move Pruning, delta-pruned Quiescence Search, and classical opening book).
  - **Online Multiplayer**: Elo-rated **Quick Match** queue and shareable 8-character **Private Rooms** over Socket.IO with server-authorized moves, authoritative clocks, resign, and draw offers.
  - **Local Pass & Play**: Two players on the same device with optional board flipping and configurable timers.
- **Complete Xiangqi Rules & Analysis**:
  - Enforces Horse's Leg (`別馬腿`), Elephant's Eye (`塞象眼`), Palace, River, Flying General (`將帥不見面`), Stalemate-wins, threefold repetition draw, perpetual-check forfeit, and 60-move draw rules.
  - Interactive move history replay (`←`/`→`/`Home`/`End`), algebraic & traditional Chinese notation (`炮二平五`, `前車進二`), non-mutating Hint arrows, Undo, captured trays with material advantage, and a toggleable Evaluation Bar.
- **Interactive Learn Mode**:
  - Live SVG board diagrams explaining all 7 piece types plus River, Palace, Horse's Leg, Elephant's Eye, and Flying General rules.
- **Bilingual UI & Active-Match Safety**:
  - Instant `EN / 中文` switcher persisted across pages.
  - Navigation links are locked while a match is in progress so players cannot accidentally leave without using **Quit Match**.

## Technology Stack

- **Backend**: Python, Flask, Flask-SQLAlchemy, Flask-Login, Flask-Bcrypt, Flask-SocketIO (`gevent-websocket` in production, `threading` locally)
- **Database**: PostgreSQL (Supabase Shared Pooler via `DATABASE_URL`) with automatic SQLite fallback locally
- **Frontend**: Vanilla ES6+ JavaScript, HTML5, CSS3 (**Rosewood & Cinnabar** design system), inline SVG board & rules diagrams

## Local Setup

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Configure environment (optional for PostgreSQL)**:
   Copy `.env.example` to `.env` and fill in `DATABASE_URL` and `SECRET_KEY`. Without `.env`, the app runs locally using SQLite (`instance/xiangqi.db`).

3. **Run the app**:
   ```bash
   python app.py
   ```
   Open `http://127.0.0.1:8080`.

## Deployment (Render / Railway)

- Start command ([Procfile](Procfile)):
  ```
  web: gunicorn --worker-class geventwebsocket.gunicorn.workers.GeventWebSocketWorker -w 1 --bind 0.0.0.0:$PORT app:app
  ```
- Required environment variables in production:
  - `DATABASE_URL` — PostgreSQL connection string (e.g. Supabase Session/Shared Pooler with `?sslmode=require`)
  - `SECRET_KEY` — 32-byte random hex string
  - `FLASK_ENV=production`
  - `CORS_ORIGINS` — your deployed origin (e.g. `https://chinese-chess-3hhm.onrender.com`)

## Project Structure

- `app.py` — Flask routes, auth/profile APIs, CSRF & rate limiting, lossless room persistence, and Socket.IO handlers
- `models.py` — `User` and `Game` SQLAlchemy models
- `matchmaking.py` — Elo-proximity Quick Match queue
- `engine/xiangqi_engine.py` — Rules, notation, clocks, and AI search engine
- `templates/` — `index.html` and `register.html`
- `static/js/` — `main.js`, `ui.js`, `register.js`, `modules/csrf.js`, `modules/audio.js`, `modules/diagrams.js`, `modules/i18n.js`
- `static/css/` — `base.css`, `dashboard.css`, `game.css`, `learn.css`, `overlays.css`
- `tests/` — `pytest` suite (`test_engine.py`, `test_app.py`)
