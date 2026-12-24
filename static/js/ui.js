import { getSavedLang, saveLang, t, applyStaticTranslations } from './modules/i18n.js';
import { initLearnDiagrams } from './modules/diagrams.js';
import { postJson, setCsrfToken } from './modules/csrf.js';
import { SoundEngine } from './modules/audio.js';

const PIECE_NAMES = {
    K: '帥', k: '將',
    A: '仕', a: '士',
    B: '相', b: '象',
    N: '傌', n: '馬',
    R: '俥', r: '車',
    C: '炮', c: '砲',
    P: '兵', p: '卒',
};

const PIECE_ENGLISH = {
    K: 'Red General', k: 'Black General',
    A: 'Red Advisor', a: 'Black Advisor',
    B: 'Red Elephant', b: 'Black Elephant',
    N: 'Red Horse', n: 'Black Horse',
    R: 'Red Chariot', r: 'Black Chariot',
    C: 'Red Cannon', c: 'Black Cannon',
    P: 'Red Soldier', p: 'Black Soldier',
};

const PIECE_POINTS = { k: 0, r: 9, c: 4.5, n: 4, b: 2, a: 2, p: 1 };
const FILES = 'abcdefghi';
const SESSION_KEY = 'xiangqi_session_match';
const SOUND_KEY = 'xiangqi_sound_enabled';
const EVAL_KEY = 'xiangqi_eval_enabled';
const NOTATION_KEY = 'xiangqi_notation_trad';

class UI {
    constructor() {
        this.boardEl = document.getElementById('board-inner');
        this.intersectionsEl = document.querySelector('.interaction-layer');
        this.boardLinesEl = document.querySelector('.grid-layer');
        this.hintLayerEl = document.getElementById('hint-layer');
        this.historyBodyEl = document.getElementById('history-body');

        this.lang = getSavedLang();
        this.selectedCell = null;
        this.validMoves = [];
        this.hintMove = null;
        this.showCoordinates = true;
        this.boardFlipped = false;
        this.soundEnabled = this.loadBoolPref(SOUND_KEY, true);
        this.showEvalBar = this.loadBoolPref(EVAL_KEY, true);
        this.useTraditionalNotation = this.loadBoolPref(NOTATION_KEY, this.lang === 'zh');
        this.viewPly = null;
        this.animateLastMove = false;
        this.dragState = null;

        this.isTimed = true;
        this.matchMinutes = 15;
        this.localMinutes = 15;
        this.aiLevel = 'hard';
        this.selectedSide = 'red';
        this.gameMode = 'ai';
        this.roomID = null;
        this.playerColor = 'red';
        this.socket = null;
        this.isQueued = false;
        this.isGuest = true;
        this.isAuthenticated = false;
        this.username = null;
        this.aiThinking = false;
        this.currentView = 'dashboard';
        this.hasActiveGame = false;
        this._lastTimeoutPing = 0;
        this.matchSeq = 0;
        this._validMovesSeq = 0;
        this._aiAbort = null;
        this._lastFocusedEl = null;
        this.sound = new SoundEngine(this.soundEnabled);

        this.gameState = {
            board: [],
            turn: 'red',
            game_over: false,
            winner: null,
            end_reason: null,
            history: [],
            history_trad: [],
            last_move: null,
            in_check: null,
            captured: { red: [], black: [] },
            can_undo: false,
            eval_score: 0,
            draw_offer_from: null,
            players: null,
            snapshots: [],
            timers: { red: 900, black: 900 },
        };

        this.initBoardGraphics();
        this.initGrid();
        this.initLanguageControls();
        this.applyLanguage(this.lang, false);
        this.checkUrlParams();
        this.checkExistingAuth();
        this.initViewListeners();
        this.initAuthListeners();
        this.initProfileListeners();
        this.initSetupModalListeners();
        this.initGameControlListeners();
        this.initGlobalKeyListeners();
        this.initDragListeners();
        this.startTimer();
        this.restoreSessionIfActive();
    }

    /* --- i18n Helpers --- */

    tr(key, ...args) {
        return t(this.lang, key, ...args);
    }

    initLanguageControls() {
        document.getElementById('btn-lang-toggle')?.addEventListener('click', () => {
            const next = this.lang === 'zh' ? 'en' : 'zh';
            // When switching to Chinese, default notation to Chinese unless user toggled otherwise
            if (next === 'zh' && localStorage.getItem(NOTATION_KEY) === null) {
                this.useTraditionalNotation = true;
            }
            this.applyLanguage(next, true);
        });
    }

    applyLanguage(lang, rerenderDiagrams = true) {
        this.lang = lang;
        saveLang(lang);
        applyStaticTranslations(lang);
        document.title = this.tr('pageTitle');

        const langBtn = document.getElementById('btn-lang-toggle');
        if (langBtn) langBtn.textContent = lang === 'zh' ? 'EN' : '中文';

        if (rerenderDiagrams) {
            initLearnDiagrams(lang);
        }

        this.updatePrefButtons();
        this.updatePlayerCards();
        this.updateHistory();
        this.updateStatusBanner();
        this.updateNavLock();
    }

    /* --- Active Match Navigation Lock (Only Quit Allowed) --- */

    isMatchInPlay() {
        return Boolean(this.hasActiveGame && !this.gameState.game_over);
    }

    updateNavLock() {
        const locked = this.isMatchInPlay();
        const tip = locked ? this.tr('quitLockedTip') : '';

        const quitBtn = document.getElementById('btn-quit-match');
        if (quitBtn) quitBtn.hidden = !locked;

        const lockTargets = [
            document.getElementById('logo-home'),
            document.querySelector('.nav-link[data-view="learn"]'),
            document.getElementById('btn-open-profile'),
            document.getElementById('btn-header-signin'),
        ];

        lockTargets.forEach((el) => {
            if (!el) return;
            el.disabled = locked;
            el.classList.toggle('nav-locked', locked);
            if (locked) {
                el.setAttribute('title', tip);
                el.setAttribute('aria-disabled', 'true');
            } else {
                el.removeAttribute('title');
                el.removeAttribute('aria-disabled');
            }
        });

        const logoutBtn = document.getElementById('btn-logout');
        if (logoutBtn) {
            logoutBtn.disabled = locked;
            logoutBtn.classList.toggle('nav-locked', locked);
            if (locked) {
                logoutBtn.setAttribute('aria-disabled', 'true');
                logoutBtn.setAttribute('title', tip);
            } else {
                logoutBtn.removeAttribute('aria-disabled');
                logoutBtn.removeAttribute('title');
            }
        }

        const newMatchBtn = document.getElementById('btn-new-match');
        if (newMatchBtn) {
            newMatchBtn.disabled = locked;
            if (locked) newMatchBtn.setAttribute('title', tip);
            else newMatchBtn.removeAttribute('title');
        }
    }

    abortPendingEngineCalls() {
        this.matchSeq += 1;
        this._validMovesSeq += 1;
        if (this._aiAbort) {
            this._aiAbort.abort();
            this._aiAbort = null;
        }
    }

    async quitActiveMatch() {
        this.hideConfirmBars();
        this.abortPendingEngineCalls();

        if (this.gameMode === 'multiplayer' && this.roomID) {
            this.socket?.emit('resign', { room: this.roomID });
        } else {
            await postJson('/api/guest/reset').catch(() => {});
        }

        try {
            sessionStorage.removeItem(SESSION_KEY);
        } catch {
            // optional
        }

        this.hasActiveGame = false;
        this.aiThinking = false;
        this.hintMove = null;
        this.selectedCell = null;
        this.validMoves = [];
        this.viewPly = null;
        this.gameState.game_over = true;
        this.gameState.history = [];
        this.gameState.history_trad = [];
        this.gameState.snapshots = [];
        this.updateRoomBar();
        this.updateNavLock();
        this.switchView('dashboard');
    }

    /* --- Preferences & Refresh Recovery --- */

    loadBoolPref(key, fallback) {
        try {
            const val = localStorage.getItem(key);
            return val === null ? fallback : val === 'true';
        } catch {
            return fallback;
        }
    }

    saveBoolPref(key, val) {
        try {
            localStorage.setItem(key, String(val));
        } catch {
            // optional
        }
    }

    updatePrefButtons() {
        const coordsBtn = document.getElementById('btn-coords');
        if (coordsBtn) coordsBtn.textContent = this.showCoordinates ? this.tr('coordsOn') : this.tr('coordsOff');

        const soundBtn = document.getElementById('btn-sound');
        if (soundBtn) soundBtn.textContent = this.soundEnabled ? this.tr('soundOn') : this.tr('soundOff');

        const evalBtn = document.getElementById('btn-eval-toggle');
        if (evalBtn) evalBtn.textContent = this.showEvalBar ? this.tr('evalOn') : this.tr('evalOff');

        const notBtn = document.getElementById('btn-notation');
        if (notBtn) {
            notBtn.classList.toggle('active', this.useTraditionalNotation);
            notBtn.textContent = this.useTraditionalNotation ? '中文' : 'a-i';
        }
    }

    persistSessionMeta() {
        if (!this.hasActiveGame || this.gameMode === 'multiplayer') return;
        try {
            sessionStorage.setItem(SESSION_KEY, JSON.stringify({
                active: true,
                gameMode: this.gameMode,
                aiLevel: this.aiLevel,
                playerColor: this.playerColor,
                boardFlipped: this.boardFlipped,
                isTimed: this.isTimed,
                matchMinutes: this.matchMinutes,
                timers: this.gameState.timers,
            }));
        } catch {
            // optional
        }
    }

    async restoreSessionIfActive() {
        let saved = null;
        try {
            const raw = sessionStorage.getItem(SESSION_KEY);
            if (raw) saved = JSON.parse(raw);
        } catch {
            saved = null;
        }

        try {
            const res = await fetch('/api/guest/state');
            if (!res.ok) return;
            const state = await res.json();
            const hasMovesOnServer = Array.isArray(state.history) && state.history.length > 0;

            if (saved?.active || hasMovesOnServer) {
                if (saved) {
                    this.gameMode = saved.gameMode || 'ai';
                    this.aiLevel = saved.aiLevel || 'hard';
                    this.playerColor = saved.playerColor || 'red';
                    this.boardFlipped = Boolean(saved.boardFlipped);
                    this.isTimed = saved.isTimed !== undefined ? Boolean(saved.isTimed) : true;
                    this.matchMinutes = saved.matchMinutes ?? 15;
                    if (saved.timers) this.gameState.timers = saved.timers;
                } else {
                    this.gameMode = 'ai';
                    this.playerColor = 'red';
                    this.boardFlipped = false;
                }
                this.isGuest = true;
                this.roomID = 'guest';
                this.hasActiveGame = true;
                this.updateRoomBar();
                this.updateGameState(state, false, false, false);
                this.switchView('game');
            }
        } catch {
            // Fresh landing on dashboard
        }
    }

    /* --- Coordinate Helpers (Supports Perspective Flip) --- */

    toDisplay(r, c) {
        return this.boardFlipped
            ? { dr: 9 - r, dc: 8 - c }
            : { dr: r, dc: c };
    }

    fromDisplay(dr, dc) {
        return this.boardFlipped
            ? { r: 9 - dr, c: 8 - dc }
            : { r: dr, c: dc };
    }

    /* --- Audio --- */

    playMoveSound(isCapture = false) {
        this.sound.playMove(isCapture);
    }

    /* --- Auth & Profile --- */

    checkUrlParams() {
        const params = new URLSearchParams(window.location.search);
        if (params.get('showAuth')) {
            this.openOverlay('auth-overlay');
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    }

    async checkExistingAuth() {
        try {
            const res = await fetch('/api/check_auth');
            const data = await res.json();
            if (data.csrf_token) setCsrfToken(data.csrf_token);
            if (data.authenticated) {
                this.isAuthenticated = true;
                this.username = data.username;
                this.updateAuthUI(data.username, data.rating);
                this.ensureSocketConnected();
            } else {
                this.isAuthenticated = false;
                this.username = null;
                this.updateAuthUI(null, null);
            }
        } catch {
            this.updateAuthUI(null, null);
        }
    }

    updateAuthUI(username, rating = null) {
        const userInfo = document.getElementById('user-info');
        const guestControls = document.getElementById('guest-controls');
        const displayUsername = document.getElementById('display-username');
        const displayRating = document.getElementById('display-rating');
        const lobbyAuthNotice = document.getElementById('lobby-auth-notice');
        const lobbyControls = document.getElementById('lobby-controls');

        if (this.isAuthenticated && username) {
            if (userInfo) userInfo.classList.add('visible');
            if (guestControls) guestControls.style.display = 'none';
            if (displayUsername) displayUsername.textContent = username;
            if (displayRating) displayRating.textContent = rating ? `${rating}` : '';
            if (lobbyAuthNotice) lobbyAuthNotice.hidden = true;
            if (lobbyControls) lobbyControls.hidden = false;
        } else {
            if (userInfo) userInfo.classList.remove('visible');
            if (guestControls) guestControls.style.display = 'flex';
            if (lobbyAuthNotice) lobbyAuthNotice.hidden = false;
            if (lobbyControls) lobbyControls.hidden = true;
        }
    }

    initAuthListeners() {
        const loginForm = document.getElementById('login-form');
        const loginError = document.getElementById('login-error');

        if (loginForm) {
            loginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                this.setInlineError(loginError, '');

                const username = document.getElementById('login-username').value.trim();
                const password = document.getElementById('login-password').value;
                const remember = document.getElementById('login-remember').checked;

                if (!username || !password) {
                    this.setInlineError(loginError, this.tr('errMissingCreds'));
                    return;
                }

                const btn = document.getElementById('btn-login');
                btn.disabled = true;
                btn.textContent = this.tr('signingIn');

                try {
                    const res = await postJson('/login', { username, password, remember });
                    const data = await res.json();
                    if (res.ok && data.success) {
                        if (data.csrf_token) setCsrfToken(data.csrf_token);
                        this.isAuthenticated = true;
                        this.username = data.username;
                        this.updateAuthUI(data.username, data.rating);
                        this.ensureSocketConnected();
                        this.closeAllOverlays();
                        loginForm.reset();
                    } else {
                        this.setInlineError(loginError, data.error || this.tr('errBadCreds'));
                    }
                } catch {
                    this.setInlineError(loginError, this.tr('errNetwork'));
                } finally {
                    btn.disabled = false;
                    btn.textContent = this.tr('signIn');
                }
            });
        }

        document.getElementById('btn-guest-entry')?.addEventListener('click', () => {
            this.isGuest = true;
            this.closeAllOverlays();
        });

        document.getElementById('btn-logout')?.addEventListener('click', async () => {
            if (this.isMatchInPlay()) return;
            try {
                const res = await postJson('/logout');
                const data = await res.json().catch(() => ({}));
                if (data.csrf_token) setCsrfToken(data.csrf_token);
            } catch {
                // fall through to clear local auth UI
            }
            if (this.socket) {
                this.socket.disconnect();
                this.socket = null;
            }
            this.resetQueueUI();
            this.isAuthenticated = false;
            this.username = null;
            this.updateAuthUI(null, null);
        });

        document.querySelectorAll('.btn-show-auth').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (this.isMatchInPlay()) return;
                this.closeAllOverlays();
                this.openOverlay('auth-overlay');
                document.getElementById('login-username')?.focus();
            });
        });
    }

    initProfileListeners() {
        document.getElementById('btn-open-profile')?.addEventListener('click', async () => {
            if (this.isMatchInPlay()) return;
            this.openOverlay('profile-overlay');
            await this.loadProfile();
        });
    }

    async loadProfile() {
        const listEl = document.getElementById('profile-games-list');
        const titleEl = document.getElementById('profile-modal-title');
        const ratingEl = document.getElementById('profile-rating');
        const winsEl = document.getElementById('profile-wins');
        const drawsEl = document.getElementById('profile-draws');
        const lossesEl = document.getElementById('profile-losses');

        try {
            const res = await fetch('/api/profile');
            if (!res.ok) return;
            const data = await res.json();

            if (titleEl) titleEl.textContent = data.username;
            if (ratingEl) ratingEl.textContent = String(data.rating);
            if (winsEl) winsEl.textContent = String(data.wins ?? 0);
            if (drawsEl) drawsEl.textContent = String(data.draws ?? 0);
            if (lossesEl) lossesEl.textContent = String(data.losses ?? 0);
            this.updateAuthUI(data.username, data.rating);

            if (!listEl) return;
            if (!data.games || data.games.length === 0) {
                listEl.innerHTML = `<p class="profile-empty">${this.tr('noMatchesYet')}</p>`;
                return;
            }

            const resultLabels = {
                Win: this.tr('resultWin'),
                Loss: this.tr('resultLoss'),
                Draw: this.tr('resultDraw'),
                'In Progress': this.tr('resultInProgress'),
            };

            listEl.innerHTML = '';
            data.games.forEach((g) => {
                const resCls = g.result === 'Win' ? 'win' : (g.result === 'Loss' ? 'loss' : '');
                const roleLabel = g.role === 'red' ? this.tr('sideRed') : this.tr('sideBlack');

                const row = document.createElement('div');
                row.className = 'profile-game-row';

                const meta = document.createElement('div');
                meta.className = 'profile-game-meta';

                const oppSpan = document.createElement('span');
                oppSpan.className = 'profile-game-opp';
                oppSpan.textContent = `vs ${g.opponent}${g.opponent_rating ? ` (${g.opponent_rating})` : ''}`;

                const subSpan = document.createElement('span');
                subSpan.className = 'profile-game-sub';
                subSpan.textContent = `${roleLabel} · ${this.tr('movesCount', g.moves)} · #${g.room_id}`;

                meta.appendChild(oppSpan);
                meta.appendChild(subSpan);
                row.appendChild(meta);

                if (g.is_active) {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'btn btn-secondary btn-sm btn-rejoin-room';
                    btn.textContent = this.tr('rejoin');
                    btn.addEventListener('click', () => {
                        this.enterMultiplayerGame(g.room_id, g.role);
                    });
                    row.appendChild(btn);
                } else {
                    const tag = document.createElement('span');
                    tag.className = `profile-result-tag${resCls ? ` ${resCls}` : ''}`;
                    tag.textContent = resultLabels[g.result] || g.result;
                    row.appendChild(tag);
                }

                listEl.appendChild(row);
            });
        } catch {
            if (listEl) listEl.innerHTML = `<p class="profile-empty">${this.tr('couldNotLoadHistory')}</p>`;
        }
    }

    setInlineError(el, message) {
        if (!el) return;
        el.textContent = message;
        el.classList.toggle('visible', Boolean(message));
    }

    /* --- Overlays & Navigation --- */

    openOverlay(id) {
        const overlay = document.getElementById(id);
        if (!overlay) return;
        if (!this.hasOpenOverlay()) {
            this._lastFocusedEl = document.activeElement;
        }
        overlay.classList.add('active');
        const focusable = this.getFocusableElements(overlay);
        if (focusable.length > 0) {
            focusable[0].focus();
        }
    }

    getFocusableElements(container) {
        return Array.from(
            container.querySelectorAll(
                'button:not([disabled]):not([hidden]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
        ).filter((el) => el.offsetParent !== null);
    }

    cancelMatchmakingQueue() {
        if (!this.isQueued) return;
        this.resetQueueUI();
        postJson('/api/matchmaking/leave').catch(() => {});
    }

    closeAllOverlays({ keepQueue = false } = {}) {
        const hadOpen = this.hasOpenOverlay();
        if (!keepQueue && this.isQueued) {
            this.cancelMatchmakingQueue();
        }
        document.querySelectorAll('.setup-overlay').forEach((ov) => ov.classList.remove('active'));
        if (hadOpen && this._lastFocusedEl && typeof this._lastFocusedEl.focus === 'function') {
            this._lastFocusedEl.focus();
            this._lastFocusedEl = null;
        }
    }

    hasOpenOverlay() {
        return Boolean(document.querySelector('.setup-overlay.active'));
    }

    initGlobalKeyListeners() {
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Tab') {
                const activeOverlay = document.querySelector('.setup-overlay.active');
                if (activeOverlay) {
                    const focusable = this.getFocusableElements(activeOverlay);
                    if (focusable.length > 0) {
                        const first = focusable[0];
                        const last = focusable[focusable.length - 1];
                        if (e.shiftKey && document.activeElement === first) {
                            e.preventDefault();
                            last.focus();
                        } else if (!e.shiftKey && document.activeElement === last) {
                            e.preventDefault();
                            first.focus();
                        }
                    }
                }
                return;
            }

            if (e.key === 'Escape') {
                this.closeAllOverlays();
                this.hideConfirmBars();
                return;
            }

            if (this.currentView !== 'game' || this.hasOpenOverlay()) return;
            const tag = document.activeElement?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                this.stepReplay(-1);
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                this.stepReplay(1);
            } else if (e.key === 'Home') {
                e.preventDefault();
                this.jumpToPly(0);
            } else if (e.key === 'End') {
                e.preventDefault();
                this.jumpToLive();
            }
        });

        document.querySelectorAll('.setup-overlay').forEach((overlay) => {
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) overlay.classList.remove('active');
            });
        });

        document.querySelectorAll('.btn-close-overlay').forEach((btn) => {
            btn.addEventListener('click', () => this.closeAllOverlays());
        });
    }

    initViewListeners() {
        document.getElementById('logo-home')?.addEventListener('click', () => {
            if (this.isMatchInPlay()) return;
            this.switchView('dashboard');
        });

        document.querySelectorAll('.nav-link').forEach((link) => {
            link.addEventListener('click', () => {
                const view = link.getAttribute('data-view');
                if (this.isMatchInPlay() && view !== 'game') return;
                if (view === 'game') {
                    if (this.hasActiveGame) this.switchView('game');
                    else this.openOverlay('setup-overlay');
                    return;
                }
                this.switchView(view);
            });
        });

        document.querySelector('.btn-trigger-game')?.addEventListener('click', () => this.openOverlay('setup-overlay'));
        document.querySelector('.btn-trigger-learn')?.addEventListener('click', () => {
            if (this.isMatchInPlay()) return;
            this.switchView('learn');
        });
    }

    switchView(viewId) {
        if (this.isMatchInPlay() && viewId !== 'game') return;

        this.currentView = viewId;
        document.querySelectorAll('.content-view').forEach((v) => v.classList.remove('active'));
        document.querySelectorAll('.nav-link').forEach((l) => l.classList.remove('active'));

        document.getElementById(`view-${viewId}`)?.classList.add('active');
        document.querySelector(`.nav-link[data-view="${viewId}"]`)?.classList.add('active');

        if (viewId === 'game' && this.gameState.board.length > 0) {
            this.renderBoard();
        }
        this.updateNavLock();
    }

    /* --- Unified Match Setup Modal & Quick Match --- */

    initSetupModalListeners() {
        document.querySelectorAll('.mode-tab').forEach((tab) => {
            tab.addEventListener('click', () => {
                const mode = tab.dataset.mode;
                document.querySelectorAll('.mode-tab').forEach((t) => {
                    const active = t === tab;
                    t.classList.toggle('active', active);
                    t.setAttribute('aria-selected', active ? 'true' : 'false');
                });
                document.querySelectorAll('.mode-pane').forEach((p) => {
                    p.classList.toggle('active', p.id === `pane-${mode}`);
                });
            });
        });

        document.querySelectorAll('.btn-side').forEach((btn) => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.btn-side').forEach((b) => b.classList.remove('active'));
                btn.classList.add('active');
                this.selectedSide = btn.dataset.side;
            });
        });

        document.querySelectorAll('.btn-ai-level').forEach((btn) => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.btn-ai-level').forEach((b) => b.classList.remove('active'));
                btn.classList.add('active');
                this.aiLevel = btn.dataset.level;
            });
        });

        document.querySelectorAll('.btn-time-ai').forEach((btn) => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.btn-time-ai').forEach((b) => b.classList.remove('active'));
                btn.classList.add('active');
                this.matchMinutes = parseInt(btn.dataset.minutes, 10);
            });
        });

        document.querySelectorAll('.btn-time-local').forEach((btn) => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.btn-time-local').forEach((b) => b.classList.remove('active'));
                btn.classList.add('active');
                this.localMinutes = parseInt(btn.dataset.minutes, 10);
            });
        });

        document.getElementById('btn-start-ai')?.addEventListener('click', () => this.startAiMatch());
        document.getElementById('btn-start-local')?.addEventListener('click', () => this.startLocalMatch());

        const qmBtn = document.getElementById('btn-quick-match');
        const cancelQBtn = document.getElementById('btn-cancel-queue');

        if (qmBtn) {
            qmBtn.addEventListener('click', async () => {
                const lobbyErr = document.getElementById('lobby-error');
                this.setInlineError(lobbyErr, '');
                this.ensureSocketConnected();
                qmBtn.disabled = true;
                qmBtn.textContent = this.tr('searchingOpponent');
                if (cancelQBtn) cancelQBtn.hidden = false;
                this.isQueued = true;

                try {
                    const res = await postJson('/api/matchmaking/join');
                    const data = await res.json();
                    if (!res.ok) throw new Error(data.error || this.tr('errNetwork'));
                    if (data.matched) {
                        this.resetQueueUI();
                        this.enterMultiplayerGame(data.room_id, data.role);
                    }
                } catch (err) {
                    this.resetQueueUI();
                    this.setInlineError(lobbyErr, err.message || this.tr('errNetwork'));
                }
            });
        }

        if (cancelQBtn) {
            cancelQBtn.addEventListener('click', () => {
                this.cancelMatchmakingQueue();
            });
        }

        const createRoomBtn = document.getElementById('btn-create-room');
        if (createRoomBtn) {
            createRoomBtn.addEventListener('click', async () => {
                const lobbyErr = document.getElementById('lobby-error');
                this.setInlineError(lobbyErr, '');
                createRoomBtn.disabled = true;
                createRoomBtn.textContent = this.tr('creatingRoom');
                try {
                    const res = await postJson('/api/games/create');
                    if (!res.ok) throw new Error(this.tr('errNetwork'));
                    const data = await res.json();
                    this.enterMultiplayerGame(data.room_id, 'red');
                } catch (err) {
                    this.setInlineError(lobbyErr, err.message || this.tr('errNetwork'));
                } finally {
                    createRoomBtn.disabled = false;
                    createRoomBtn.textContent = this.tr('createRoom');
                }
            });
        }

        const joinForm = document.getElementById('join-room-form');
        if (joinForm) {
            joinForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const lobbyErr = document.getElementById('lobby-error');
                this.setInlineError(lobbyErr, '');

                const roomInput = document.getElementById('join-room-id');
                const code = roomInput.value.trim();
                if (!code) {
                    this.setInlineError(lobbyErr, this.tr('errEnterRoomCode'));
                    return;
                }

                const btn = document.getElementById('btn-join-room');
                btn.disabled = true;
                try {
                    const res = await postJson(`/api/games/join/${encodeURIComponent(code)}`);
                    const data = await res.json();
                    if (res.ok && data.success) {
                        roomInput.value = '';
                        this.enterMultiplayerGame(data.room_id || code, data.role);
                    } else {
                        this.setInlineError(lobbyErr, data.error || this.tr('errRoomNotFound'));
                    }
                } catch {
                    this.setInlineError(lobbyErr, this.tr('errJoinNetwork'));
                } finally {
                    btn.disabled = false;
                }
            });
        }
    }

    resetQueueUI() {
        this.isQueued = false;
        const qmBtn = document.getElementById('btn-quick-match');
        const cancelQBtn = document.getElementById('btn-cancel-queue');
        if (qmBtn) {
            qmBtn.disabled = false;
            qmBtn.textContent = this.tr('findOpponent');
        }
        if (cancelQBtn) cancelQBtn.hidden = true;
    }

    async startAiMatch() {
        this.abortPendingEngineCalls();
        const mySeq = this.matchSeq;
        this.gameMode = 'ai';
        this.isGuest = true;
        this.roomID = 'guest';
        this.playerColor = this.selectedSide;
        this.boardFlipped = this.playerColor === 'black';
        this.isTimed = this.matchMinutes > 0;

        const sec = this.isTimed ? this.matchMinutes * 60 : 0;
        this.gameState.timers = { red: sec, black: sec };
        this.gameState.end_reason = null;
        this.gameState.players = null;
        this.hintMove = null;
        this.viewPly = null;
        this.aiThinking = false;
        this.hideConfirmBars();
        this.updateRoomBar();
        this.closeAllOverlays();

        await this.initGuestGame();
        if (this.matchSeq !== mySeq) return;
        this.hasActiveGame = true;
        this.persistSessionMeta();
        this.switchView('game');

        if (this.playerColor === 'black' && this.gameState.turn === 'red' && !this.gameState.game_over) {
            setTimeout(() => {
                if (this.matchSeq === mySeq) this.makeGuestAiMove();
            }, 120);
        }
    }

    async startLocalMatch() {
        this.abortPendingEngineCalls();
        const mySeq = this.matchSeq;
        this.gameMode = 'local';
        this.isGuest = true;
        this.roomID = 'guest';
        this.playerColor = 'red';
        this.boardFlipped = false;
        this.isTimed = this.localMinutes > 0;

        const sec = this.isTimed ? this.localMinutes * 60 : 0;
        this.gameState.timers = { red: sec, black: sec };
        this.gameState.end_reason = null;
        this.gameState.players = null;
        this.hintMove = null;
        this.viewPly = null;
        this.aiThinking = false;
        this.hideConfirmBars();
        this.updateRoomBar();
        this.closeAllOverlays();

        await this.initGuestGame();
        if (this.matchSeq !== mySeq) return;
        this.hasActiveGame = true;
        this.persistSessionMeta();
        this.switchView('game');
    }

    enterMultiplayerGame(roomID, role = 'red') {
        if (this.gameMode === 'multiplayer' && this.roomID === roomID && this.hasActiveGame) {
            return;
        }
        this.abortPendingEngineCalls();
        this.roomID = roomID;
        this.playerColor = role;
        this.boardFlipped = role === 'black';
        this.gameMode = 'multiplayer';
        this.isGuest = false;
        this.isTimed = true;
        this.aiThinking = false;
        this.gameState.end_reason = null;
        this.hintMove = null;
        this.viewPly = null;
        this.hideConfirmBars();

        this.updateRoomBar();
        this.closeAllOverlays({ keepQueue: true });
        this.hasActiveGame = true;
        this.switchView('game');
        this.ensureSocketConnected();
        if (this.socket?.connected) {
            this.socket.emit('join', { room: this.roomID });
        }
    }

    updateRoomBar() {
        const roomBar = document.getElementById('room-bar');
        const codeDisplay = document.getElementById('room-code-display');
        if (!roomBar) return;

        if (this.gameMode === 'multiplayer' && this.roomID && this.hasActiveGame) {
            roomBar.classList.add('visible');
            if (codeDisplay) codeDisplay.textContent = this.roomID;
        } else {
            roomBar.classList.remove('visible');
        }
    }

    ensureSocketConnected() {
        if (this.socket) {
            if (!this.socket.connected) {
                this.socket.connect();
            }
            return;
        }
        this.socket = io();
        this.socket.on('connect', () => {
            if (this.gameMode === 'multiplayer' && this.roomID && this.hasActiveGame) {
                this.socket.emit('join', { room: this.roomID });
            }
        });
        this.socket.on('init_state', (data) => {
            if (this.gameMode === 'multiplayer') {
                this.updateGameState(data, false, false, false);
            }
        });
        this.socket.on('room_sync', (data) => {
            if (this.gameMode === 'multiplayer') {
                this.updateGameState(data, false, false, false);
            }
        });
        this.socket.on('move_update', (data) => {
            if (this.gameMode === 'multiplayer') {
                this.updateGameState(data, true, false, true);
                if (data.game_over) {
                    this.checkExistingAuth();
                }
            }
        });
        this.socket.on('match_found', (data) => {
            this.resetQueueUI();
            this.enterMultiplayerGame(data.room_id, data.role);
        });
        this.socket.on('error_msg', (data) => {
            if (data?.error) {
                this.updateStatusBanner({ type: 'check', text: data.error });
            }
        });
    }

    async initGuestGame() {
        try {
            await postJson('/api/guest/reset');
            const res = await fetch('/api/guest/state');
            const data = await res.json();
            this.updateGameState(data, false, false, false);
        } catch (err) {
            console.error('Failed to initialize guest game', err);
        }
    }

    /* --- Sidebar Controls & Move Replay --- */

    initGameControlListeners() {
        // Quit Match (the sole exit allowed while a match is live)
        document.getElementById('btn-quit-match')?.addEventListener('click', () => {
            if (!this.isMatchInPlay()) return;
            this.hideConfirmBars();
            const txt = document.getElementById('quit-confirm-text');
            if (txt) {
                txt.textContent = this.gameMode === 'multiplayer'
                    ? this.tr('confirmQuitOnlineText')
                    : this.tr('confirmQuitText');
            }
            document.getElementById('quit-confirm-bar')?.classList.add('visible');
        });

        document.getElementById('btn-cancel-quit')?.addEventListener('click', () => this.hideConfirmBars());
        document.getElementById('btn-confirm-quit')?.addEventListener('click', () => this.quitActiveMatch());

        document.getElementById('btn-new-match')?.addEventListener('click', () => {
            if (this.isMatchInPlay()) return;
            this.openOverlay('setup-overlay');
        });

        document.getElementById('btn-hint')?.addEventListener('click', () => this.showHint());
        document.getElementById('btn-undo')?.addEventListener('click', () => this.handleUndo());

        document.getElementById('btn-flip')?.addEventListener('click', () => {
            this.boardFlipped = !this.boardFlipped;
            this.animateLastMove = false;
            this.persistSessionMeta();
            this.renderBoard();
            this.updatePlayerCards();
            this.updateEvalBar();
        });

        document.getElementById('btn-coords')?.addEventListener('click', () => this.toggleCoords());

        document.getElementById('btn-sound')?.addEventListener('click', () => {
            this.soundEnabled = !this.soundEnabled;
            this.sound.setEnabled(this.soundEnabled);
            this.saveBoolPref(SOUND_KEY, this.soundEnabled);
            this.updatePrefButtons();
        });

        document.getElementById('btn-eval-toggle')?.addEventListener('click', () => {
            this.showEvalBar = !this.showEvalBar;
            this.saveBoolPref(EVAL_KEY, this.showEvalBar);
            this.updatePrefButtons();
            this.updateEvalBar();
        });

        document.getElementById('btn-notation')?.addEventListener('click', () => {
            this.useTraditionalNotation = !this.useTraditionalNotation;
            this.saveBoolPref(NOTATION_KEY, this.useTraditionalNotation);
            this.updatePrefButtons();
            this.updateHistory();
        });

        // Draw Action
        document.getElementById('btn-draw')?.addEventListener('click', () => {
            if (this.gameState.game_over) return;
            this.hideConfirmBars();
            const txt = document.getElementById('draw-confirm-text');
            const confirmBtn = document.getElementById('btn-confirm-draw');
            if (this.gameMode === 'multiplayer') {
                if (txt) txt.textContent = this.tr('confirmDrawOnlineText');
                if (confirmBtn) confirmBtn.textContent = this.tr('confirmDrawOnlineBtn');
            } else {
                if (txt) txt.textContent = this.tr('confirmDrawLocalText');
                if (confirmBtn) confirmBtn.textContent = this.tr('confirmDrawLocalBtn');
            }
            document.getElementById('draw-confirm-bar')?.classList.add('visible');
        });

        document.getElementById('btn-cancel-draw')?.addEventListener('click', () => this.hideConfirmBars());

        document.getElementById('btn-confirm-draw')?.addEventListener('click', async () => {
            this.hideConfirmBars();
            if (this.gameMode === 'multiplayer') {
                this.socket?.emit('offer_draw', { room: this.roomID });
                this.updateStatusBanner({ type: 'info', text: this.tr('drawOfferSent') });
                return;
            }
            try {
                const res = await postJson('/api/guest/draw', { reason: 'agreement' });
                const data = await res.json();
                this.updateGameState(data, false, false, false);
            } catch {
                this.gameState.game_over = true;
                this.gameState.winner = 'draw';
                this.gameState.end_reason = 'agreement';
                this.updateStatusBanner();
                this.updateActionStates();
                this.updateNavLock();
            }
        });

        document.getElementById('btn-accept-draw')?.addEventListener('click', () => {
            this.socket?.emit('respond_draw', { room: this.roomID, accept: true });
        });
        document.getElementById('btn-decline-draw')?.addEventListener('click', () => {
            this.socket?.emit('respond_draw', { room: this.roomID, accept: false });
        });

        // Resign Confirmation
        document.getElementById('btn-resign')?.addEventListener('click', () => {
            if (this.gameState.game_over) return;
            this.hideConfirmBars();
            document.getElementById('resign-confirm-bar')?.classList.add('visible');
        });

        document.getElementById('btn-cancel-resign')?.addEventListener('click', () => this.hideConfirmBars());

        document.getElementById('btn-confirm-resign')?.addEventListener('click', async () => {
            this.hideConfirmBars();
            if (this.gameMode === 'multiplayer') {
                this.socket?.emit('resign', { room: this.roomID });
                return;
            }
            const resigningSide = this.gameMode === 'local' ? this.gameState.turn : this.playerColor;
            try {
                const res = await postJson('/api/guest/resign', { side: resigningSide });
                const data = await res.json();
                this.hintMove = null;
                this.updateGameState(data, false, false, false);
            } catch {
                this.gameState.game_over = true;
                this.gameState.winner = resigningSide === 'red' ? 'black' : 'red';
                this.gameState.end_reason = 'resign';
                this.hintMove = null;
                this.viewPly = null;
                this.animateLastMove = false;
                this.renderBoard();
                this.updateStatusBanner();
                this.updateActionStates();
                this.updateEvalBar();
                this.updateNavLock();
            }
        });

        document.getElementById('btn-replay-first')?.addEventListener('click', () => this.jumpToPly(0));
        document.getElementById('btn-replay-prev')?.addEventListener('click', () => this.stepReplay(-1));
        document.getElementById('btn-replay-next')?.addEventListener('click', () => this.stepReplay(1));
        document.getElementById('btn-replay-live')?.addEventListener('click', () => this.jumpToLive());

        document.getElementById('btn-copy-room')?.addEventListener('click', async () => {
            if (!this.roomID) return;
            const btn = document.getElementById('btn-copy-room');
            try {
                await navigator.clipboard.writeText(this.roomID);
                btn.textContent = this.tr('copied');
                setTimeout(() => { btn.textContent = this.tr('copyCode'); }, 1800);
            } catch {
                btn.textContent = this.roomID;
                setTimeout(() => { btn.textContent = this.tr('copyCode'); }, 2400);
            }
        });
    }

    hideConfirmBars() {
        document.getElementById('quit-confirm-bar')?.classList.remove('visible');
        document.getElementById('resign-confirm-bar')?.classList.remove('visible');
        document.getElementById('draw-confirm-bar')?.classList.remove('visible');
    }

    updateIncomingDrawBar() {
        const bar = document.getElementById('incoming-draw-bar');
        if (!bar) return;
        const from = this.gameState.draw_offer_from;
        const showIncoming =
            this.gameMode === 'multiplayer' &&
            !this.gameState.game_over &&
            Boolean(from) &&
            from !== this.playerColor;
        bar.classList.toggle('visible', showIncoming);
    }

    toggleCoords() {
        this.showCoordinates = !this.showCoordinates;
        this.animateLastMove = false;
        this.updatePrefButtons();
        this.renderBoard();
    }

    /* --- Evaluation Bar --- */

    updateEvalBar() {
        const wrap = document.getElementById('eval-bar-wrap');
        const track = wrap?.querySelector('.eval-bar-track');
        const fill = document.getElementById('eval-bar-fill');
        const label = document.getElementById('eval-score-label');
        if (!wrap || !fill || !label) return;

        const visible = this.showEvalBar && this.gameMode !== 'multiplayer';
        wrap.classList.toggle('hidden', !visible);
        if (!visible) return;

        const score = this.gameState.eval_score || 0;
        let pct = 50 + 46 * Math.tanh(score / 700);
        let text = `${score > 0 ? '+' : ''}${(score / 100).toFixed(1)}`;

        if (this.gameState.game_over) {
            if (this.gameState.winner === 'red') {
                pct = 98;
                text = '1-0';
            } else if (this.gameState.winner === 'black') {
                pct = 2;
                text = '0-1';
            } else {
                pct = 50;
                text = '½';
            }
        }

        pct = Math.max(4, Math.min(96, pct));
        fill.style.height = `${pct}%`;
        label.textContent = text;
        if (track) track.classList.toggle('inverted', this.boardFlipped);
    }

    /* --- Drag-and-Drop Pointer Mechanics --- */

    initDragListeners() {
        document.addEventListener('pointermove', (e) => {
            const d = this.dragState;
            if (!d) return;
            const dist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
            if (!d.dragging && dist > 6) {
                d.dragging = true;
                d.el.classList.add('dragging');
            }
            if (d.dragging) {
                const rect = this.boardEl.getBoundingClientRect();
                const xPct = ((e.clientX - rect.left) / rect.width) * 100;
                const yPct = ((e.clientY - rect.top) / rect.height) * 100;
                d.el.style.left = `${xPct}%`;
                d.el.style.top = `${yPct}%`;
            }
        });

        document.addEventListener('pointerup', async (e) => {
            const d = this.dragState;
            if (!d) return;
            this.dragState = null;

            if (!d.dragging) {
                this.handleCellClick(d.r, d.c);
                return;
            }

            d.el.classList.remove('dragging');
            const rect = this.boardEl.getBoundingClientRect();
            const dc = Math.round(((e.clientX - rect.left) / rect.width) * 8);
            const dr = Math.round(((e.clientY - rect.top) / rect.height) * 9);

            if (d.movesPromise) {
                await d.movesPromise;
            }

            if (dc >= 0 && dc <= 8 && dr >= 0 && dr <= 9) {
                const target = this.fromDisplay(dr, dc);
                const isLegal = this.validMoves.some((m) => m.r === target.r && m.c === target.c);
                if (isLegal && (target.r !== d.r || target.c !== d.c)) {
                    this.commitMove(d.r, d.c, target.r, target.c, false);
                    return;
                }
            }
            this.renderBoard();
        });
    }

    async beginPiecePointerDown(e, r, c, pieceEl) {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        if (this.viewPly !== null || this.gameState.game_over || this.aiThinking) return;

        if (this.gameMode === 'local') {
            this.playerColor = this.gameState.turn;
        }
        const piece = this.gameState.board[r]?.[c];
        const pieceColor = piece ? (piece === piece.toUpperCase() ? 'red' : 'black') : null;

        if (pieceColor !== this.playerColor || this.gameState.turn !== this.playerColor) {
            this.handleCellClick(r, c);
            return;
        }

        e.preventDefault();
        const drag = {
            r, c,
            startX: e.clientX,
            startY: e.clientY,
            dragging: false,
            el: pieceEl,
            movesPromise: null,
        };
        this.dragState = drag;

        if (!this.selectedCell || this.selectedCell.r !== r || this.selectedCell.c !== c) {
            this.selectedCell = { r, c };
            this.validMoves = [];
            const seq = ++this._validMovesSeq;
            drag.movesPromise = (async () => {
                try {
                    const res = await postJson('/api/valid_moves', {
                        r,
                        c,
                        room: this.isGuest ? 'guest' : this.roomID,
                    });
                    const moves = res.ok ? await res.json() : [];
                    if (seq !== this._validMovesSeq) return;
                    this.validMoves = Array.isArray(moves) ? moves : [];
                    if (this.selectedCell && this.selectedCell.r === r && this.selectedCell.c === c) {
                        this.renderValidMoveDotsOnly();
                    }
                } catch {
                    if (seq === this._validMovesSeq) this.validMoves = [];
                }
            })();
            await drag.movesPromise;
        }
    }

    renderValidMoveDotsOnly() {
        this.boardEl.querySelectorAll('.valid-move, .valid-capture').forEach((el) => el.remove());
        const board = this.gameState.board;
        if (!board || !this.validMoves) return;
        this.validMoves.forEach((m) => {
            const { dr, dc } = this.toDisplay(m.r, m.c);
            const hasEnemy = board[m.r][m.c] !== null;
            const dot = document.createElement('div');
            dot.className = hasEnemy ? 'valid-capture' : 'valid-move';
            dot.style.left = `${(dc * 100) / 8}%`;
            dot.style.top = `${(dr * 100) / 9}%`;
            dot.addEventListener('click', (e) => {
                e.stopPropagation();
                this.handleCellClick(m.r, m.c);
            });
            this.boardEl.appendChild(dot);
        });
    }

    /* --- Move History Replay Logic --- */

    getTotalPlies() {
        const snaps = this.gameState.snapshots;
        return snaps && snaps.length > 0 ? snaps.length - 1 : 0;
    }

    getDisplaySnapshot() {
        const snaps = this.gameState.snapshots;
        if (this.viewPly !== null && snaps && snaps[this.viewPly]) {
            return snaps[this.viewPly];
        }
        return {
            board: this.gameState.board,
            last_move: this.gameState.last_move,
            in_check: this.gameState.in_check,
            captured: this.gameState.captured,
            turn: this.gameState.turn,
        };
    }

    jumpToPly(ply) {
        const maxPly = this.getTotalPlies();
        if (maxPly === 0) return;
        const clamped = Math.max(0, Math.min(ply, maxPly));
        this.viewPly = clamped === maxPly ? null : clamped;
        this.selectedCell = null;
        this.validMoves = [];
        this.animateLastMove = false;
        this.renderBoard();
        this.updatePlayerCards();
        this.updateHistory();
        this.updateStatusBanner();
        this.updateReplayButtons();
    }

    stepReplay(delta) {
        const maxPly = this.getTotalPlies();
        if (maxPly === 0) return;
        const current = this.viewPly === null ? maxPly : this.viewPly;
        this.jumpToPly(current + delta);
    }

    jumpToLive() {
        if (this.viewPly === null) return;
        this.viewPly = null;
        this.animateLastMove = false;
        this.renderBoard();
        this.updatePlayerCards();
        this.updateHistory();
        this.updateStatusBanner();
        this.updateReplayButtons();
    }

    updateReplayButtons() {
        const maxPly = this.getTotalPlies();
        const current = this.viewPly === null ? maxPly : this.viewPly;
        const firstBtn = document.getElementById('btn-replay-first');
        const prevBtn = document.getElementById('btn-replay-prev');
        const nextBtn = document.getElementById('btn-replay-next');
        const liveBtn = document.getElementById('btn-replay-live');

        if (firstBtn) firstBtn.disabled = maxPly === 0 || current === 0;
        if (prevBtn) prevBtn.disabled = maxPly === 0 || current === 0;
        if (nextBtn) nextBtn.disabled = maxPly === 0 || current >= maxPly;
        if (liveBtn) liveBtn.disabled = maxPly === 0 || this.viewPly === null;
    }

    async showHint() {
        if (this.gameState.game_over || this.aiThinking || this.gameMode === 'multiplayer') return;
        if (this.viewPly !== null) this.jumpToLive();

        const reqSeq = this.matchSeq;
        const btn = document.getElementById('btn-hint');
        btn.disabled = true;
        btn.textContent = this.tr('btnThinking');

        try {
            const res = await postJson('/api/guest/hint', { level: 'hard' });
            const data = await res.json();
            if (reqSeq !== this.matchSeq) return;
            if (data.hint) {
                this.hintMove = data.hint;
                this.renderHintArrow();
                const moveLabel = this.useTraditionalNotation && data.hint.notation_trad
                    ? data.hint.notation_trad
                    : data.hint.notation;
                this.updateStatusBanner({
                    type: 'hint',
                    text: this.tr('suggestedMove', moveLabel),
                });
            }
        } catch (err) {
            if (err?.name !== 'AbortError') console.error('Hint failed', err);
        } finally {
            btn.disabled = this.gameMode === 'multiplayer' || this.gameState.game_over || this.aiThinking;
            btn.textContent = this.tr('btnHint');
        }
    }

    async handleUndo() {
        if (this.gameMode === 'multiplayer' || this.aiThinking || !this.gameState.can_undo) return;

        const steps = (this.gameMode === 'ai' && this.gameState.turn === this.playerColor && this.gameState.history.length >= 2)
            ? 2
            : 1;

        try {
            const res = await postJson('/api/guest/undo', { steps });
            const data = await res.json();
            if (data.success) {
                this.hintMove = null;
                this.viewPly = null;
                this.updateGameState(data, false, false, false);
            }
        } catch (err) {
            console.error('Undo failed', err);
        }
    }

    /* --- Timers --- */

    startTimer() {
        setInterval(() => {
            if (this.gameState.game_over || !this.isTimed || this.currentView !== 'game') return;
            if (!this.gameState.board || this.gameState.board.length === 0) return;

            if (this.gameMode === 'multiplayer' && (!this.gameState.players?.black || !this.gameState.players?.red)) {
                return;
            }

            const turn = this.gameState.turn;
            if (this.gameState.timers[turn] > 0) {
                this.gameState.timers[turn]--;
                this.updatePlayerCards();
                if (this.gameMode !== 'multiplayer' && this.gameState.timers[turn] % 5 === 0) {
                    this.persistSessionMeta();
                }
            } else if (this.gameMode === 'multiplayer') {
                const now = Date.now();
                if (this.roomID && now - this._lastTimeoutPing > 2000) {
                    this._lastTimeoutPing = now;
                    this.socket?.emit('check_timeout', { room: this.roomID });
                }
            } else {
                this.gameState.game_over = true;
                this.gameState.winner = turn === 'red' ? 'black' : 'red';
                this.gameState.end_reason = 'timeout';
                this.updateStatusBanner();
                this.updateActionStates();
                this.updateEvalBar();
                this.updateNavLock();
                postJson('/api/guest/timeout', { side: turn }).catch(() => {});
            }
        }, 1000);
    }

    formatTime(seconds) {
        if (!this.isTimed) return '∞';
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    /* --- Board SVG Grid & Rendering --- */

    initBoardGraphics() {
        const stroke = '#9C8253';
        let svg = `<svg width="100%" height="100%" viewBox="0 0 800 900" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">`;

        svg += `<rect x="-10" y="-10" width="820" height="920" fill="none" stroke="${stroke}" stroke-width="3.5" />`;
        svg += `<rect x="0" y="0" width="800" height="900" fill="none" stroke="${stroke}" stroke-width="2" />`;

        for (let i = 1; i < 8; i++) {
            const x = i * 100;
            svg += `<line x1="${x}" y1="0" x2="${x}" y2="400" stroke="${stroke}" stroke-width="1.8" />`;
            svg += `<line x1="${x}" y1="500" x2="${x}" y2="900" stroke="${stroke}" stroke-width="1.8" />`;
        }

        for (let j = 1; j < 9; j++) {
            const y = j * 100;
            svg += `<line x1="0" y1="${y}" x2="800" y2="${y}" stroke="${stroke}" stroke-width="1.8" />`;
        }

        svg += `<line x1="300" y1="0" x2="500" y2="200" stroke="${stroke}" stroke-width="1.8" />`;
        svg += `<line x1="500" y1="0" x2="300" y2="200" stroke="${stroke}" stroke-width="1.8" />`;
        svg += `<line x1="300" y1="700" x2="500" y2="900" stroke="${stroke}" stroke-width="1.8" />`;
        svg += `<line x1="500" y1="700" x2="300" y2="900" stroke="${stroke}" stroke-width="1.8" />`;

        const stars = [
            [2, 1], [2, 7], [7, 1], [7, 7],
            [3, 0], [3, 2], [3, 4], [3, 6], [3, 8],
            [6, 0], [6, 2], [6, 4], [6, 6], [6, 8],
        ];
        const d = 10;
        const len = 18;
        stars.forEach(([r, c]) => {
            const cx = c * 100;
            const cy = r * 100;
            if (c > 0) {
                svg += `<path d="M ${cx - d - len} ${cy - d} H ${cx - d} V ${cy - d - len}" fill="none" stroke="${stroke}" stroke-width="2" />`;
                svg += `<path d="M ${cx - d - len} ${cy + d} H ${cx - d} V ${cy + d + len}" fill="none" stroke="${stroke}" stroke-width="2" />`;
            }
            if (c < 8) {
                svg += `<path d="M ${cx + d + len} ${cy - d} H ${cx + d} V ${cy - d - len}" fill="none" stroke="${stroke}" stroke-width="2" />`;
                svg += `<path d="M ${cx + d + len} ${cy + d} H ${cx + d} V ${cy + d + len}" fill="none" stroke="${stroke}" stroke-width="2" />`;
            }
        });

        svg += `<text x="200" y="454" text-anchor="middle" dominant-baseline="middle" class="river-text-svg">楚 河</text>`;
        svg += `<text x="600" y="454" text-anchor="middle" dominant-baseline="middle" class="river-text-svg">漢 界</text>`;
        svg += `</svg>`;
        this.boardLinesEl.innerHTML = svg;
    }

    initGrid() {
        this.intersectionsEl.innerHTML = '';
        for (let dr = 0; dr < 10; dr++) {
            for (let dc = 0; dc < 9; dc++) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'intersection';
                btn.dataset.dr = String(dr);
                btn.dataset.dc = String(dc);
                btn.style.left = `${(dc * 100) / 8}%`;
                btn.style.top = `${(dr * 100) / 9}%`;
                btn.addEventListener('click', () => {
                    const { r, c } = this.fromDisplay(dr, dc);
                    this.handleCellClick(r, c);
                });
                this.intersectionsEl.appendChild(btn);
            }
        }
    }

    renderHintArrow() {
        if (!this.hintLayerEl) return;
        if (!this.hintMove || this.viewPly !== null) {
            this.hintLayerEl.innerHTML = '';
            return;
        }
        const src = this.toDisplay(this.hintMove.r1, this.hintMove.c1);
        const dst = this.toDisplay(this.hintMove.r2, this.hintMove.c2);
        const x1 = src.dc * 100;
        const y1 = src.dr * 100;
        const x2 = dst.dc * 100;
        const y2 = dst.dr * 100;

        this.hintLayerEl.innerHTML = `
            <svg width="100%" height="100%" viewBox="0 0 800 900" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <marker id="hint-arrowhead" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                        <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#6FD1B0" />
                    </marker>
                </defs>
                <circle cx="${x1}" cy="${y1}" r="26" fill="none" stroke="#6FD1B0" stroke-width="5" stroke-dasharray="8 6" />
                <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#6FD1B0" stroke-width="7" stroke-dasharray="14 10" marker-end="url(#hint-arrowhead)" opacity="0.92" />
            </svg>
        `;
    }

    renderBoard() {
        this.boardEl.querySelectorAll('.piece, .coord-label, .valid-move, .valid-capture, .last-move-origin').forEach((el) => el.remove());

        const snap = this.getDisplaySnapshot();
        const board = snap.board;
        if (!board || board.length === 0) return;

        if (this.showCoordinates) {
            for (let dc = 0; dc < 9; dc++) {
                const { c } = this.fromDisplay(0, dc);
                const labelText = FILES[c];

                const topLabel = document.createElement('div');
                topLabel.className = 'coord-label coord-h';
                topLabel.style.left = `${(dc * 100) / 8}%`;
                topLabel.style.top = 'calc(var(--board-frame) * -0.78)';
                topLabel.textContent = labelText;
                this.boardEl.appendChild(topLabel);

                const botLabel = document.createElement('div');
                botLabel.className = 'coord-label coord-h';
                botLabel.style.left = `${(dc * 100) / 8}%`;
                botLabel.style.bottom = 'calc(var(--board-frame) * -0.78)';
                botLabel.textContent = labelText;
                this.boardEl.appendChild(botLabel);
            }

            for (let dr = 0; dr < 10; dr++) {
                const { r } = this.fromDisplay(dr, 0);
                const rankText = String(9 - r);

                const leftLabel = document.createElement('div');
                leftLabel.className = 'coord-label coord-v';
                leftLabel.style.top = `${(dr * 100) / 9}%`;
                leftLabel.style.left = 'calc(var(--board-frame) * -0.82)';
                leftLabel.textContent = rankText;
                this.boardEl.appendChild(leftLabel);

                const rightLabel = document.createElement('div');
                rightLabel.className = 'coord-label coord-v';
                rightLabel.style.top = `${(dr * 100) / 9}%`;
                rightLabel.style.right = 'calc(var(--board-frame) * -0.82)';
                rightLabel.textContent = rankText;
                this.boardEl.appendChild(rightLabel);
            }
        }

        this.intersectionsEl.querySelectorAll('.intersection').forEach((btn) => {
            const dr = parseInt(btn.dataset.dr, 10);
            const dc = parseInt(btn.dataset.dc, 10);
            const { r, c } = this.fromDisplay(dr, dc);
            const piece = board[r][c];
            const coord = `${FILES[c]}${9 - r}`;
            btn.setAttribute(
                'aria-label',
                piece ? `${PIECE_ENGLISH[piece]} at ${coord}` : `Empty intersection ${coord}`
            );
        });

        const lm = snap.last_move;
        if (lm) {
            const origin = this.toDisplay(lm.r1, lm.c1);
            const originEl = document.createElement('div');
            originEl.className = 'last-move-origin';
            originEl.style.left = `${(origin.dc * 100) / 8}%`;
            originEl.style.top = `${(origin.dr * 100) / 9}%`;
            this.boardEl.appendChild(originEl);
        }

        const shouldAnimate = this.animateLastMove && lm && this.viewPly === null;
        this.animateLastMove = false;
        const boardRect = shouldAnimate ? this.boardEl.getBoundingClientRect() : null;
        const activeTurnColor = this.gameMode === 'local' ? this.gameState.turn : this.playerColor;

        for (let r = 0; r < 10; r++) {
            for (let c = 0; c < 9; c++) {
                const piece = board[r][c];
                if (!piece) continue;

                const { dr, dc } = this.toDisplay(r, c);
                const isRed = piece === piece.toUpperCase();
                const pieceColor = isRed ? 'red' : 'black';
                const canDrag =
                    this.viewPly === null &&
                    !this.gameState.game_over &&
                    !this.aiThinking &&
                    this.gameState.turn === activeTurnColor &&
                    pieceColor === activeTurnColor;

                const pieceEl = document.createElement('div');
                pieceEl.className = `piece ${pieceColor}${canDrag ? ' draggable' : ''}`;
                pieceEl.style.left = `${(dc * 100) / 8}%`;
                pieceEl.style.top = `${(dr * 100) / 9}%`;
                pieceEl.textContent = PIECE_NAMES[piece] || '';
                pieceEl.setAttribute('aria-hidden', 'true');

                if (this.viewPly === null && this.selectedCell && this.selectedCell.r === r && this.selectedCell.c === c) {
                    pieceEl.classList.add('selected');
                }
                if (lm && lm.r2 === r && lm.c2 === c) {
                    pieceEl.classList.add('just-moved');

                    if (shouldAnimate && boardRect && boardRect.width > 0) {
                        const src = this.toDisplay(lm.r1, lm.c1);
                        const dx = ((src.dc - dc) * boardRect.width) / 8;
                        const dy = ((src.dr - dr) * boardRect.height) / 9;
                        pieceEl.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
                        requestAnimationFrame(() => {
                            requestAnimationFrame(() => {
                                pieceEl.classList.add('sliding');
                                pieceEl.style.transform = '';
                            });
                        });
                    }
                }
                if (
                    (snap.in_check === 'red' && piece === 'K') ||
                    (snap.in_check === 'black' && piece === 'k')
                ) {
                    pieceEl.classList.add('in-check');
                }

                pieceEl.addEventListener('pointerdown', (e) => {
                    e.stopPropagation();
                    this.beginPiecePointerDown(e, r, c, pieceEl);
                });

                this.boardEl.appendChild(pieceEl);
            }
        }

        if (this.viewPly === null && this.validMoves && this.validMoves.length > 0) {
            this.renderValidMoveDotsOnly();
        }

        this.renderHintArrow();
    }

    /* --- Gameplay Interaction --- */

    async commitMove(r1, c1, r2, c2, animate = true) {
        const board = this.gameState.board;
        const wasCapture = board[r2][c2] !== null;
        const movePayload = { r1, c1, r2, c2 };

        this.selectedCell = null;
        this.validMoves = [];
        this.hintMove = null;
        this.hideConfirmBars();

        if (this.isGuest) {
            const reqSeq = this.matchSeq;
            const res = await postJson('/api/guest/move', movePayload);
            const result = await res.json();
            if (reqSeq !== this.matchSeq) return;
            this.updateGameState(result, true, wasCapture, animate);

            if (!result.game_over && result.turn !== this.playerColor && this.gameMode === 'ai') {
                setTimeout(() => {
                    if (this.matchSeq === reqSeq) this.makeGuestAiMove();
                }, 120);
            }
        } else {
            this.socket?.emit('move', {
                room: this.roomID,
                ...movePayload,
            });
        }
    }

    async handleCellClick(r, c) {
        if (this.viewPly !== null) {
            this.jumpToLive();
            return;
        }
        if (this.gameState.game_over || this.aiThinking) return;

        if (this.gameMode === 'local') {
            this.playerColor = this.gameState.turn;
        }
        if (this.gameState.turn !== this.playerColor) return;

        const board = this.gameState.board;
        const piece = board[r][c];
        const pieceColor = piece ? (piece === piece.toUpperCase() ? 'red' : 'black') : null;
        const isOwnPiece = pieceColor === this.playerColor;

        if (isOwnPiece) {
            if (this.selectedCell && this.selectedCell.r === r && this.selectedCell.c === c) {
                this.selectedCell = null;
                this.validMoves = [];
                this._validMovesSeq += 1;
                this.renderBoard();
                return;
            }

            this.selectedCell = { r, c };
            this.validMoves = [];
            const seq = ++this._validMovesSeq;
            try {
                const res = await postJson('/api/valid_moves', {
                    r,
                    c,
                    room: this.isGuest ? 'guest' : this.roomID,
                });
                const moves = res.ok ? await res.json() : [];
                if (seq !== this._validMovesSeq) return;
                this.validMoves = Array.isArray(moves) ? moves : [];
            } catch {
                if (seq === this._validMovesSeq) this.validMoves = [];
            }
            if (seq === this._validMovesSeq) this.renderBoard();
            return;
        }

        if (this.selectedCell) {
            const isMoveValid = this.validMoves.some((m) => m.r === r && m.c === c);
            if (!isMoveValid) {
                this.selectedCell = null;
                this.validMoves = [];
                this._validMovesSeq += 1;
                this.renderBoard();
                return;
            }
            await this.commitMove(this.selectedCell.r, this.selectedCell.c, r, c, true);
        }
    }

    getLevelLabel(level) {
        const keyMap = { easy: 'levelEasy', medium: 'levelMedium', hard: 'levelHard' };
        return this.tr(keyMap[level] || 'levelHard');
    }

    async makeGuestAiMove() {
        if (this.gameState.game_over || !this.hasActiveGame) return;
        const reqSeq = this.matchSeq;
        if (this._aiAbort) this._aiAbort.abort();
        const controller = new AbortController();
        this._aiAbort = controller;

        this.aiThinking = true;
        this.updateStatusBanner({
            type: 'info',
            html: `<span>${this.tr('aiThinking', this.getLevelLabel(this.aiLevel))}<span class="thinking-dots"><span></span><span></span><span></span></span></span>`,
        });
        this.updateActionStates();

        try {
            const prevCapturedCount =
                (this.gameState.captured?.red?.length || 0) +
                (this.gameState.captured?.black?.length || 0);
            const res = await postJson(
                '/api/guest/ai_move',
                { level: this.aiLevel },
                { signal: controller.signal }
            );
            const result = await res.json();
            if (reqSeq !== this.matchSeq) return;
            const newCapturedCount =
                (result.captured?.red?.length || 0) +
                (result.captured?.black?.length || 0);
            this.aiThinking = false;
            this._aiAbort = null;
            this.updateGameState(result, true, newCapturedCount > prevCapturedCount, true);
        } catch (err) {
            if (reqSeq !== this.matchSeq || err?.name === 'AbortError') return;
            console.error('AI move failed', err);
            this.aiThinking = false;
            this._aiAbort = null;
            this.updateStatusBanner();
            this.updateActionStates();
        }
    }

    updateGameState(result, withSound = false, wasCapture = false, animate = false) {
        this.gameState.board = result.board || [];
        this.gameState.turn = result.turn || 'red';
        this.gameState.game_over = Boolean(result.game_over);
        this.gameState.winner = result.winner || null;
        this.gameState.end_reason = result.end_reason || this.gameState.end_reason || null;
        if (!this.gameState.game_over) this.gameState.end_reason = null;
        this.gameState.history = result.history || [];
        this.gameState.history_trad = result.history_trad || [];
        this.gameState.last_move = result.last_move || null;
        this.gameState.in_check = result.in_check || null;
        this.gameState.captured = result.captured || { red: [], black: [] };
        this.gameState.can_undo = Boolean(result.can_undo);
        this.gameState.eval_score = result.eval_score ?? 0;
        this.gameState.draw_offer_from = result.draw_offer_from || null;
        if (result.players) this.gameState.players = result.players;
        this.gameState.snapshots = result.snapshots || [];
        if (result.timers && this.gameMode === 'multiplayer') {
            this.gameState.timers = result.timers;
        }

        this.selectedCell = null;
        this.validMoves = [];
        this.viewPly = null;
        this.animateLastMove = animate;

        this.renderBoard();
        this.updatePlayerCards();
        this.updateHistory();
        this.updateStatusBanner();
        this.updateIncomingDrawBar();
        this.updateActionStates();
        this.updateReplayButtons();
        this.updateEvalBar();
        this.updateNavLock();
        this.persistSessionMeta();

        if (withSound) {
            this.playMoveSound(wasCapture);
        }
    }

    /* --- Sidebar UI Updates --- */

    getSideLabel(side) {
        if (this.gameMode === 'ai') {
            if (side === this.playerColor) return this.username || this.tr('you');
            return `${this.tr('enginePrefix')} · ${this.getLevelLabel(this.aiLevel)}`;
        }
        if (this.gameMode === 'multiplayer') {
            const p = this.gameState.players?.[side];
            if (p) return `${p.username} (${p.rating})`;
            const sideText = side === 'red' ? this.tr('sideRed') : this.tr('sideBlack');
            return side === this.playerColor
                ? `${this.username || this.tr('you')} (${sideText})`
                : this.tr('waitingOpponent');
        }
        return side === 'red' ? this.tr('redPlayer') : this.tr('blackPlayer');
    }

    computeMaterial(capturedObj, side) {
        const cap = capturedObj?.[side] || [];
        return cap.reduce((sum, p) => sum + (PIECE_POINTS[p.toLowerCase()] || 0), 0);
    }

    renderCapturedTray(container, capturedObj, captorSide, advantage) {
        if (!container) return;
        const pieces = capturedObj?.[captorSide] || [];
        const capturedColor = captorSide === 'red' ? 'black' : 'red';
        const chips = pieces
            .map((p) => `<span class="captured-piece ${capturedColor}">${PIECE_NAMES[p] || p}</span>`)
            .join('');
        const advBadge = advantage > 0
            ? `<span class="material-adv">+${Number.isInteger(advantage) ? advantage : advantage.toFixed(1)}</span>`
            : '';
        container.innerHTML = chips + advBadge;
    }

    updatePlayerCards() {
        const snap = this.getDisplaySnapshot();
        const bottomSide = this.boardFlipped ? 'black' : 'red';
        const topSide = bottomSide === 'red' ? 'black' : 'red';

        const redMat = this.computeMaterial(snap.captured, 'red');
        const blackMat = this.computeMaterial(snap.captured, 'black');

        [{ pos: 'top', side: topSide }, { pos: 'bottom', side: bottomSide }].forEach(({ pos, side }) => {
            const card = document.getElementById(`card-${pos}`);
            const emblem = document.getElementById(`emblem-${pos}`);
            const nameEl = document.getElementById(`name-${pos}`);
            const timerEl = document.getElementById(`timer-${pos}`);
            const trayEl = document.getElementById(`captured-${pos}`);
            if (!card) return;

            const isActive = !this.gameState.game_over && snap.turn === side;
            const timeVal = this.gameState.timers[side] ?? 0;
            const lowTime = this.isTimed && timeVal > 0 && timeVal < 60;

            card.className = `player-card ${side}${isActive ? ' active' : ''}${!this.isTimed ? ' untimed' : ''}${lowTime ? ' low-time' : ''}`;
            if (emblem) emblem.textContent = side === 'red' ? '帥' : '將';
            if (nameEl) nameEl.textContent = this.getSideLabel(side);
            if (timerEl) timerEl.textContent = this.formatTime(timeVal);

            const adv = side === 'red' ? redMat - blackMat : blackMat - redMat;
            this.renderCapturedTray(trayEl, snap.captured, side, adv);
        });
    }

    updateStatusBanner(override = null) {
        const banner = document.getElementById('game-status-banner');
        if (!banner) return;

        if (this.viewPly !== null) {
            const total = this.getTotalPlies();
            const label = this.viewPly === 0
                ? this.tr('viewingStart')
                : this.tr('viewingMove', this.viewPly, total);
            banner.className = 'status-banner visible replay';
            banner.innerHTML = `
                <span>${label}</span>
                <button type="button" id="btn-banner-live" class="btn btn-secondary btn-sm">${this.tr('returnLive')}</button>
            `;
            document.getElementById('btn-banner-live')?.addEventListener('click', () => this.jumpToLive());
            return;
        }

        if (override) {
            banner.className = `status-banner visible ${override.type}`;
            if (override.html) banner.innerHTML = override.html;
            else banner.textContent = override.text;
            return;
        }

        if (this.gameState.game_over) {
            const isDraw = this.gameState.winner === 'draw';
            const sideName = this.gameState.winner === 'red' ? this.tr('redSideName') : this.tr('blackSideName');
            const title = isDraw ? this.tr('matchDrawn') : this.tr('sideWins', sideName);

            const reasons = this.tr('reasons');
            const subtitle = reasons[this.gameState.end_reason] || (isDraw ? this.tr('resultDraw') : reasons.checkmate);

            banner.className = 'status-banner visible victory';
            banner.innerHTML = `
                <div>
                    <div class="victory-title">${title}</div>
                    <div class="victory-subtitle">${subtitle}</div>
                </div>
                <div class="victory-actions">
                    <button type="button" id="btn-banner-rematch" class="btn btn-primary btn-sm">${this.tr('rematch')}</button>
                    <button type="button" id="btn-banner-setup" class="btn btn-secondary btn-sm">${this.tr('newSetup')}</button>
                </div>
            `;
            document.getElementById('btn-banner-rematch')?.addEventListener('click', () => {
                if (this.gameMode === 'ai') this.startAiMatch();
                else if (this.gameMode === 'local') this.startLocalMatch();
                else this.openOverlay('setup-overlay');
            });
            document.getElementById('btn-banner-setup')?.addEventListener('click', () => {
                this.openOverlay('setup-overlay');
            });
            return;
        }

        if (this.gameState.in_check) {
            const checkedSide = this.gameState.in_check === 'red' ? this.tr('redSideName') : this.tr('blackSideName');
            banner.className = 'status-banner visible check';
            banner.textContent = this.tr('checkBanner', checkedSide);
            return;
        }

        banner.className = 'status-banner';
        banner.innerHTML = '';
    }

    updateActionStates() {
        const undoBtn = document.getElementById('btn-undo');
        const hintBtn = document.getElementById('btn-hint');
        const evalBtn = document.getElementById('btn-eval-toggle');
        const drawBtn = document.getElementById('btn-draw');
        const resignBtn = document.getElementById('btn-resign');

        if (undoBtn) {
            undoBtn.disabled = this.gameMode === 'multiplayer' || !this.gameState.can_undo || this.aiThinking;
        }
        if (hintBtn) {
            hintBtn.disabled = this.gameMode === 'multiplayer' || this.gameState.game_over || this.aiThinking;
        }
        if (evalBtn) {
            evalBtn.disabled = this.gameMode === 'multiplayer';
        }
        if (drawBtn) {
            drawBtn.disabled = this.gameState.game_over || this.aiThinking;
        }
        if (resignBtn) {
            resignBtn.disabled = this.gameState.game_over;
        }
    }

    updateHistory() {
        const countEl = document.getElementById('move-count');
        const useTrad = this.useTraditionalNotation && this.gameState.history_trad?.length === this.gameState.history?.length;
        const history = useTrad ? this.gameState.history_trad : (this.gameState.history || []);

        if (countEl) {
            countEl.textContent = this.tr('movesCount', history.length);
        }

        if (!this.historyBodyEl) return;
        if (history.length === 0) {
            this.historyBodyEl.innerHTML = `<tr><td colspan="3" class="history-empty">${this.tr('historyEmpty')}</td></tr>`;
            return;
        }

        const activePly = this.viewPly === null ? history.length : this.viewPly;
        let rowsHtml = '';
        for (let i = 0; i < history.length; i += 2) {
            const round = Math.floor(i / 2) + 1;
            const redPly = i + 1;
            const blkPly = i + 2;
            const redMove = history[i] || '';
            const blackMove = history[i + 1] || '';

            const redCls = `history-red-move history-cell${activePly === redPly ? ' active-ply' : ''}`;
            const blkCls = blackMove
                ? `history-black-move history-cell${activePly === blkPly ? ' active-ply' : ''}`
                : 'history-black-move';

            rowsHtml += `
                <tr>
                    <td class="history-move-num">${round}</td>
                    <td class="${redCls}" data-ply="${redPly}">${redMove}</td>
                    <td class="${blkCls}" ${blackMove ? `data-ply="${blkPly}"` : ''}>${blackMove}</td>
                </tr>
            `;
        }
        this.historyBodyEl.innerHTML = rowsHtml;

        this.historyBodyEl.querySelectorAll('.history-cell[data-ply]').forEach((cell) => {
            cell.addEventListener('click', () => {
                const ply = parseInt(cell.dataset.ply, 10);
                if (!Number.isNaN(ply)) this.jumpToPly(ply);
            });
        });

        const container = document.querySelector('.history-table-container');
        if (container && this.viewPly === null) {
            container.scrollTop = container.scrollHeight;
        }
    }
}

export default UI;
