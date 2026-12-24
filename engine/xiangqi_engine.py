import random
import time

try:
    import gevent as _gevent
except ImportError:
    _gevent = None

RED = 'red'
BLACK = 'black'

INITIAL_BOARD = [
    ['r', 'n', 'b', 'a', 'k', 'a', 'b', 'n', 'r'],
    [None] * 9,
    [None, 'c', None, None, None, None, None, 'c', None],
    ['p', None, 'p', None, 'p', None, 'p', None, 'p'],
    [None] * 9,
    [None] * 9,
    ['P', None, 'P', None, 'P', None, 'P', None, 'P'],
    [None, 'C', None, None, None, None, None, 'C', None],
    [None] * 9,
    ['R', 'N', 'B', 'A', 'K', 'A', 'B', 'N', 'R']
]

PIECE_NAMES = {
    'K': '帥', 'k': '將',
    'A': '仕', 'a': '士',
    'B': '相', 'b': '象',
    'N': '傌', 'n': '馬',
    'R': '俥', 'r': '車',
    'C': '炮', 'c': '砲',
    'P': '兵', 'p': '卒',
}

FILES = 'abcdefghi'
RED_NUMS = ('', '一', '二', '三', '四', '五', '六', '七', '八', '九')
BLK_NUMS = ('', '1', '2', '3', '4', '5', '6', '7', '8', '9')

HORSE_LEGS = (
    (-1, 0, ((-2, -1), (-2, 1))),
    (1, 0, ((2, -1), (2, 1))),
    (0, -1, ((-1, -2), (1, -2))),
    (0, 1, ((-1, 2), (1, 2))),
)

HORSE_ATTACKERS = (
    (-2, -1, -1, -1),
    (-2, 1, -1, 1),
    (2, -1, 1, -1),
    (2, 1, 1, 1),
    (-1, -2, -1, -1),
    (1, -2, 1, -1),
    (-1, 2, -1, 1),
    (1, 2, 1, 1),
)

ELEPHANT_STEPS = (
    (-2, -2, -1, -1),
    (-2, 2, -1, 1),
    (2, -2, 1, -1),
    (2, 2, 1, 1),
)

ORTHO_DIRS = ((-1, 0), (1, 0), (0, -1), (0, 1))
DIAG_DIRS = ((-1, -1), (-1, 1), (1, -1), (1, 1))

# --- Piece Values & Sharpened Xiangqi Piece-Square Tables (Red perspective) ---
BASE_VALUES = {
    'k': 100000,
    'r': 900,
    'c': 460,
    'n': 410,
    'b': 200,
    'a': 200,
    'p': 100,
}

PST_RED = {
    'p': (
        ( 10,  20,  35,  45,  50,  45,  35,  20,  10),
        ( 45,  70,  95, 115, 125, 115,  95,  70,  45),
        ( 50,  75, 100, 125, 135, 125, 100,  75,  50),
        ( 40,  60,  80,  95, 110,  95,  80,  60,  40),
        ( 20,  35,  55,  65,  75,  65,  55,  35,  20),
        (  0,   0,  18,   0,  22,   0,  18,   0,   0),
        (  0,   0,   0,   0,   8,   0,   0,   0,   0),
        (  0,   0,   0,   0,   0,   0,   0,   0,   0),
        (  0,   0,   0,   0,   0,   0,   0,   0,   0),
        (  0,   0,   0,   0,   0,   0,   0,   0,   0),
    ),
    'n': (
        (  0,  15,  25,  30,  20,  30,  25,  15,   0),
        ( 15,  35,  65,  60,  50,  60,  65,  35,  15),
        ( 20,  45,  75,  85,  75,  85,  75,  45,  20),
        ( 15,  35,  65,  75,  75,  75,  65,  35,  15),
        ( 10,  30,  55,  65,  70,  65,  55,  30,  10),
        (  5,  20,  45,  55,  55,  55,  45,  20,   5),
        (  0,  15,  35,  38,  42,  38,  35,  15,   0),
        ( -8,  10,  42,  35,  25,  35,  42,  10,  -8),
        (-15,   0,  12,  15,  10,  15,  12,   0, -15),
        (-25, -10,   0,   5,   0,   5,   0, -10, -25),
    ),
    'r': (
        ( 30,  40,  45,  55,  55,  55,  45,  40,  30),
        ( 35,  50,  55,  65,  70,  65,  55,  50,  35),
        ( 30,  45,  50,  60,  60,  60,  50,  45,  30),
        ( 25,  40,  45,  55,  55,  55,  45,  40,  25),
        ( 25,  45,  50,  60,  60,  60,  50,  45,  25),
        ( 20,  38,  42,  52,  52,  52,  42,  38,  20),
        ( 10,  30,  32,  45,  45,  45,  32,  30,  10),
        (  5,  28,  28,  40,  40,  40,  28,  28,   5),
        ( 10,  32,  25,  42,  35,  42,  25,  32,  10),
        (-15,  25,  15,  35,  20,  35,  15,  25, -15),
    ),
    'c': (
        ( 15,  20,  25,  35,  40,  35,  25,  20,  15),
        ( 15,  20,  25,  35,  35,  35,  25,  20,  15),
        ( 15,  25,  30,  40,  45,  40,  30,  25,  15),
        ( 10,  15,  20,  28,  32,  28,  20,  15,  10),
        (  5,  15,  20,  25,  32,  25,  20,  15,   5),
        (  0,  10,  15,  22,  35,  22,  15,  10,   0),
        (  0,   8,  12,  18,  25,  18,  12,   8,   0),
        (  5,  15,  22,  30,  52,  30,  22,  15,   5),
        (  0,   8,  12,  18,  25,  18,  12,   8,   0),
        (  0,   5,  10,  15,  18,  15,  10,   5,   0),
    ),
    'b': (
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (0, 0, 8, 0, 0, 0, 8, 0, 0),
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (2, 0, 0, 0, 14, 0, 0, 0, 2),
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (0, 0, 10, 0, 0, 0, 10, 0, 0),
    ),
    'a': (
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (0, 0, 0, 5, 0, 5, 0, 0, 0),
        (0, 0, 0, 0, 12, 0, 0, 0, 0),
        (0, 0, 0, 10, 0, 10, 0, 0, 0),
    ),
    'k': (
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        (0, 0, 0, -15, -20, -15, 0, 0, 0),
        (0, 0, 0,  -5,   0,  -5, 0, 0, 0),
        (0, 0, 0,  10,  18,  10, 0, 0, 0),
    ),
}

# Precomputed combined static score per (piece_char, r, c)
PIECE_SQ_SCORE = {}
for ptype, base in BASE_VALUES.items():
    red_char = ptype.upper()
    blk_char = ptype
    tbl = PST_RED[ptype]
    PIECE_SQ_SCORE[red_char] = tuple(
        tuple(base + tbl[r][c] for c in range(9)) for r in range(10)
    )
    PIECE_SQ_SCORE[blk_char] = tuple(
        tuple(-(base + tbl[9 - r][c]) for c in range(9)) for r in range(10)
    )

# Deterministic 64-bit Zobrist tables for O(1) incremental hashing
_rng = random.Random(20260401)
ZOBRIST = {
    p: tuple(tuple(_rng.getrandbits(64) for _ in range(9)) for _ in range(10))
    for p in PIECE_NAMES.keys()
}
ZOBRIST_BLACK = _rng.getrandbits(64)

TT_EXACT = 0
TT_LOWER = 1
TT_UPPER = 2
INF = 10000000
MATE_SCORE = 990000
MATE_THRESHOLD = MATE_SCORE - 1000


def format_coord(r, c):
    return f"{FILES[c]}{9 - r}"


def compute_zobrist(board, turn):
    h = ZOBRIST_BLACK if turn == BLACK else 0
    z = ZOBRIST
    for r in range(10):
        row = board[r]
        for c in range(9):
            p = row[c]
            if p is not None:
                h ^= z[p][r][c]
    return h


def board_key(board, turn):
    """Exact position key for threefold repetition tracking."""
    return (turn, ''.join(p if p else '.' for row in board for p in row))


# Classic opening book keyed by move-tuple sequence (first 1-2 plies) for instant strong openings
OPENING_BOOK = {
    # Red move 1: Central Cannon (中炮), Pawn Opening (仙人指路), or Flying Elephant (飛相)
    (): ((7, 7, 7, 4), (7, 1, 7, 4), (6, 2, 5, 2), (6, 6, 5, 6)),
    # Black reply to Red Right Central Cannon (h2->e2): Screen Horse (馬8進7) or Same-Side Cannon (砲8平5)
    ((7, 7, 7, 4),): ((0, 7, 2, 6), (0, 1, 2, 2), (2, 7, 2, 4)),
    # Black reply to Red Left Central Cannon (b2->e2): Screen Horse (馬2進3) or Same-Side Cannon (砲2平5)
    ((7, 1, 7, 4),): ((0, 1, 2, 2), (0, 7, 2, 6), (2, 1, 2, 4)),
    # Red reply 2 after Central Cannon + Black Screen Horse: Develop Right Horse (傌二進三)
    ((7, 7, 7, 4), (0, 7, 2, 6)): ((9, 7, 7, 6),),
    ((7, 7, 7, 4), (0, 1, 2, 2)): ((9, 7, 7, 6), (9, 1, 7, 2)),
    ((7, 1, 7, 4), (0, 1, 2, 2)): ((9, 1, 7, 2),),
    # Black reply to Pawn Opening: Pawn reply (挺卒) or Central Cannon
    ((6, 2, 5, 2),): ((3, 2, 4, 2), (2, 1, 2, 4), (0, 1, 2, 2)),
    ((6, 6, 5, 6),): ((3, 6, 4, 6), (2, 7, 2, 4), (0, 7, 2, 6)),
}


class XiangqiEngine:
    PIECE_VALUES = BASE_VALUES

    def __init__(self):
        self.board = [row[:] for row in INITIAL_BOARD]
        self.current_turn = RED
        self.history = []
        self.history_trad = []
        self._move_coords = []
        self.game_over = False
        self.winner = None
        self.end_reason = None
        self.timers = {RED: 900, BLACK: 900}
        self.last_tick_ts = None
        self.draw_offer_from = None
        self.last_move = None
        self.captured = {RED: [], BLACK: []}
        self.halfmove_clock = 0
        self._position_counts = {board_key(self.board, self.current_turn): 1}
        self._check_history = []
        self._position_history = []
        self.snapshots = [self._make_public_snapshot()]
        self._undo_stack = []
        self._tt = {}
        self._nodes = 0
        self._timed_out = False
        self._deadline = 0.0
        self._killers = [[None, None] for _ in range(32)]
        self._last_search_depth = 0

    def _make_public_snapshot(self):
        return {
            'board': [row[:] for row in self.board],
            'last_move': dict(self.last_move) if self.last_move else None,
            'in_check': self.get_in_check(),
            'captured': {RED: list(self.captured[RED]), BLACK: list(self.captured[BLACK])},
            'turn': self.current_turn,
        }

    def get_piece_color(self, piece):
        if not piece:
            return None
        return RED if piece.isupper() else BLACK

    def get_piece_name(self, piece):
        return PIECE_NAMES.get(piece, '')

    def format_move(self, piece, r1, c1, r2, c2, target=None):
        piece_name = self.get_piece_name(piece)
        src = format_coord(r1, c1)
        dst = format_coord(r2, c2)
        if target:
            return f"{piece_name} {src}×{dst} ({self.get_piece_name(target)})"
        return f"{piece_name} {src}→{dst}"

    def format_move_traditional(self, piece, r1, c1, r2, c2, board=None):
        """Standard 4-character traditional Xiangqi notation (e.g., 炮二平五, 前車進二, 馬8進7)."""
        b = self.board if board is None else board
        is_red = piece.isupper()
        nums = RED_NUMS if is_red else BLK_NUMS
        src_file = (9 - c1) if is_red else (c1 + 1)
        dst_file = (9 - c2) if is_red else (c2 + 1)
        name = self.get_piece_name(piece)

        prefix = f"{name}{nums[src_file]}"
        if piece.lower() in ('r', 'c', 'n', 'p'):
            same_file_rows = [r for r in range(10) if b[r][c1] == piece]
            if len(same_file_rows) >= 2 and r1 in same_file_rows:
                # Front is smaller row for Red (towards row 0), larger row for Black (towards row 9)
                ordered = same_file_rows if is_red else list(reversed(same_file_rows))
                idx = ordered.index(r1)
                if len(ordered) == 2:
                    prefix = f"{'前' if idx == 0 else '後'}{name}"
                elif len(ordered) == 3:
                    prefix = f"{('前', '中', '後')[idx]}{name}"
                else:
                    prefix = f"{nums[min(idx + 1, 9)]}{name}"

        if r1 == r2:
            return f"{prefix}平{nums[dst_file]}"

        advancing = (r2 < r1) if is_red else (r2 > r1)
        verb = '進' if advancing else '退'
        if c1 == c2:
            steps = abs(r2 - r1)
            return f"{prefix}{verb}{nums[steps]}"
        return f"{prefix}{verb}{nums[dst_file]}"

    def sync_clock(self, active=True):
        """Authoritative server clock update for online rooms."""
        now = time.time()
        if self.game_over or not active:
            self.last_tick_ts = None
            return
        if self.last_tick_ts is None:
            self.last_tick_ts = now
            return
        elapsed = now - self.last_tick_ts
        if elapsed >= 1.0:
            whole = int(elapsed)
            self.timers[self.current_turn] = max(0, self.timers[self.current_turn] - whole)
            self.last_tick_ts += whole
            if self.timers[self.current_turn] <= 0:
                self.game_over = True
                self.winner = BLACK if self.current_turn == RED else RED
                self.end_reason = 'timeout'
                self.last_tick_ts = None

    def resign(self, side):
        if self.game_over or side not in (RED, BLACK):
            return False
        self.game_over = True
        self.winner = BLACK if side == RED else RED
        self.end_reason = 'resign'
        self.draw_offer_from = None
        self.last_tick_ts = None
        return True

    def timeout(self, side):
        if self.game_over or side not in (RED, BLACK):
            return False
        self.game_over = True
        self.winner = BLACK if side == RED else RED
        self.end_reason = 'timeout'
        self.draw_offer_from = None
        self.last_tick_ts = None
        return True

    def is_valid_move(self, r1, c1, r2, c2, board=None):
        if board is None:
            board = self.board
        if not (0 <= r1 < 10 and 0 <= c1 < 9 and 0 <= r2 < 10 and 0 <= c2 < 9):
            return False

        piece = board[r1][c1]
        if not piece:
            return False

        target = board[r2][c2]
        if target and (piece.isupper() == target.isupper()):
            return False

        dr, dc = r2 - r1, c2 - c1
        adr, adc = abs(dr), abs(dc)
        ptype = piece.lower()
        is_red = piece.isupper()

        if ptype == 'k':
            if adr + adc != 1 or not (3 <= c2 <= 5):
                return False
            return (r2 >= 7) if is_red else (r2 <= 2)

        elif ptype == 'a':
            if adr != 1 or adc != 1 or not (3 <= c2 <= 5):
                return False
            return (r2 >= 7) if is_red else (r2 <= 2)

        elif ptype == 'b':
            if adr != 2 or adc != 2:
                return False
            if (is_red and r2 < 5) or (not is_red and r2 > 4):
                return False
            return board[r1 + dr // 2][c1 + dc // 2] is None

        elif ptype == 'n':
            if not ((adr == 2 and adc == 1) or (adr == 1 and adc == 2)):
                return False
            if adr == 2 and board[r1 + dr // 2][c1]:
                return False
            if adc == 2 and board[r1][c1 + dc // 2]:
                return False
            return True

        elif ptype == 'r':
            if dr != 0 and dc != 0:
                return False
            step_r = 0 if dr == 0 else (1 if dr > 0 else -1)
            step_c = 0 if dc == 0 else (1 if dc > 0 else -1)
            curr_r, curr_c = r1 + step_r, c1 + step_c
            while curr_r != r2 or curr_c != c2:
                if board[curr_r][curr_c]:
                    return False
                curr_r += step_r
                curr_c += step_c
            return True

        elif ptype == 'c':
            if dr != 0 and dc != 0:
                return False
            step_r = 0 if dr == 0 else (1 if dr > 0 else -1)
            step_c = 0 if dc == 0 else (1 if dc > 0 else -1)
            curr_r, curr_c = r1 + step_r, c1 + step_c
            count = 0
            while curr_r != r2 or curr_c != c2:
                if board[curr_r][curr_c]:
                    count += 1
                curr_r += step_r
                curr_c += step_c
            return count == 1 if target else count == 0

        elif ptype == 'p':
            if is_red:
                if r2 > r1:
                    return False
                if r1 > 4:
                    return dr == -1 and dc == 0
                return (dr == -1 and dc == 0) or (dr == 0 and adc == 1)
            else:
                if r2 < r1:
                    return False
                if r1 < 5:
                    return dr == 1 and dc == 0
                return (dr == 1 and dc == 0) or (dr == 0 and adc == 1)

        return False

    def _find_king(self, is_red, board):
        king_char = 'K' if is_red else 'k'
        r_range = (7, 8, 9) if is_red else (0, 1, 2)
        for r in r_range:
            row = board[r]
            for c in (3, 4, 5):
                if row[c] == king_char:
                    return r, c
        return -1, -1

    def is_king_in_check(self, color, board=None, include_facing=False):
        if board is None:
            board = self.board
        is_red = (color == RED)
        kr, kc = self._find_king(is_red, board)
        if kr == -1:
            return True

        enemy_rook = 'r' if is_red else 'R'
        enemy_cannon = 'c' if is_red else 'C'
        enemy_horse = 'n' if is_red else 'N'
        enemy_pawn = 'p' if is_red else 'P'
        enemy_king = 'k' if is_red else 'K'

        for dr, dc in ORTHO_DIRS:
            r, c = kr + dr, kc + dc
            screen_seen = False
            while 0 <= r < 10 and 0 <= c < 9:
                p = board[r][c]
                if p is not None:
                    if not screen_seen:
                        if p == enemy_rook:
                            return True
                        if include_facing and p == enemy_king:
                            return True
                        screen_seen = True
                    else:
                        if p == enemy_cannon:
                            return True
                        break
                r += dr
                c += dc

        for ndr, ndc, ldr, ldc in HORSE_ATTACKERS:
            nr, nc = kr + ndr, kc + ndc
            if 0 <= nr < 10 and 0 <= nc < 9 and board[nr][nc] == enemy_horse:
                if board[kr + ldr][kc + ldc] is None:
                    return True

        pr = kr - 1 if is_red else kr + 1
        if 0 <= pr < 10 and board[pr][kc] == enemy_pawn:
            return True
        if kc > 0 and board[kr][kc - 1] == enemy_pawn:
            return True
        if kc < 8 and board[kr][kc + 1] == enemy_pawn:
            return True

        return False

    def get_in_check(self):
        if self.is_king_in_check(RED, self.board):
            return RED
        if self.is_king_in_check(BLACK, self.board):
            return BLACK
        return None

    def _gen_piece_pseudo_moves(self, board, r, c, is_red, captures_only=False):
        moves = []
        append = moves.append
        row = board[r]
        piece = row[c]
        if piece is None or (piece.isupper() != is_red):
            return moves
        ptype = piece.lower()

        if ptype == 'r':
            for dr, dc in ORTHO_DIRS:
                nr, nc = r + dr, c + dc
                while 0 <= nr < 10 and 0 <= nc < 9:
                    target = board[nr][nc]
                    if target is None:
                        if not captures_only:
                            append((r, c, nr, nc))
                    else:
                        if target.isupper() != is_red:
                            append((r, c, nr, nc))
                        break
                    nr += dr
                    nc += dc

        elif ptype == 'c':
            for dr, dc in ORTHO_DIRS:
                nr, nc = r + dr, c + dc
                while 0 <= nr < 10 and 0 <= nc < 9:
                    target = board[nr][nc]
                    if target is None:
                        if not captures_only:
                            append((r, c, nr, nc))
                    else:
                        nr += dr
                        nc += dc
                        while 0 <= nr < 10 and 0 <= nc < 9:
                            behind = board[nr][nc]
                            if behind is not None:
                                if behind.isupper() != is_red:
                                    append((r, c, nr, nc))
                                break
                            nr += dr
                            nc += dc
                        break
                    nr += dr
                    nc += dc

        elif ptype == 'n':
            for ldr, ldc, dests in HORSE_LEGS:
                lr, lc = r + ldr, c + ldc
                if 0 <= lr < 10 and 0 <= lc < 9 and board[lr][lc] is None:
                    for ddr, ddc in dests:
                        nr, nc = r + ddr, c + ddc
                        if 0 <= nr < 10 and 0 <= nc < 9:
                            target = board[nr][nc]
                            if target is None:
                                if not captures_only:
                                    append((r, c, nr, nc))
                            elif target.isupper() != is_red:
                                append((r, c, nr, nc))

        elif ptype == 'p':
            if is_red:
                if r > 0:
                    target = board[r - 1][c]
                    if target is None:
                        if not captures_only:
                            append((r, c, r - 1, c))
                    elif not target.isupper():
                        append((r, c, r - 1, c))
                if r <= 4:
                    if c > 0:
                        target = row[c - 1]
                        if target is None:
                            if not captures_only:
                                append((r, c, r, c - 1))
                        elif not target.isupper():
                            append((r, c, r, c - 1))
                    if c < 8:
                        target = row[c + 1]
                        if target is None:
                            if not captures_only:
                                append((r, c, r, c + 1))
                        elif not target.isupper():
                            append((r, c, r, c + 1))
            else:
                if r < 9:
                    target = board[r + 1][c]
                    if target is None:
                        if not captures_only:
                            append((r, c, r + 1, c))
                    elif target.isupper():
                        append((r, c, r + 1, c))
                if r >= 5:
                    if c > 0:
                        target = row[c - 1]
                        if target is None:
                            if not captures_only:
                                append((r, c, r, c - 1))
                        elif target.isupper():
                            append((r, c, r, c - 1))
                    if c < 8:
                        target = row[c + 1]
                        if target is None:
                            if not captures_only:
                                append((r, c, r, c + 1))
                        elif target.isupper():
                            append((r, c, r, c + 1))

        elif ptype == 'b':
            min_r, max_r = (5, 9) if is_red else (0, 4)
            for dr, dc, er, ec in ELEPHANT_STEPS:
                nr, nc = r + dr, c + dc
                if min_r <= nr <= max_r and 0 <= nc < 9 and board[r + er][c + ec] is None:
                    target = board[nr][nc]
                    if target is None:
                        if not captures_only:
                            append((r, c, nr, nc))
                    elif target.isupper() != is_red:
                        append((r, c, nr, nc))

        elif ptype == 'a':
            min_r, max_r = (7, 9) if is_red else (0, 2)
            for dr, dc in DIAG_DIRS:
                nr, nc = r + dr, c + dc
                if min_r <= nr <= max_r and 3 <= nc <= 5:
                    target = board[nr][nc]
                    if target is None:
                        if not captures_only:
                            append((r, c, nr, nc))
                    elif target.isupper() != is_red:
                        append((r, c, nr, nc))

        elif ptype == 'k':
            min_r, max_r = (7, 9) if is_red else (0, 2)
            for dr, dc in ORTHO_DIRS:
                nr, nc = r + dr, c + dc
                if min_r <= nr <= max_r and 3 <= nc <= 5:
                    target = board[nr][nc]
                    if target is None:
                        if not captures_only:
                            append((r, c, nr, nc))
                    elif target.isupper() != is_red:
                        append((r, c, nr, nc))

        return moves

    def _gen_pseudo_moves(self, board, is_red, captures_only=False):
        moves = []
        append = moves.append
        for r in range(10):
            row = board[r]
            for c in range(9):
                piece = row[c]
                if piece is None or (piece.isupper() != is_red):
                    continue
                ptype = piece.lower()

                if ptype == 'r':
                    for dr, dc in ORTHO_DIRS:
                        nr, nc = r + dr, c + dc
                        while 0 <= nr < 10 and 0 <= nc < 9:
                            target = board[nr][nc]
                            if target is None:
                                if not captures_only:
                                    append((r, c, nr, nc))
                            else:
                                if target.isupper() != is_red:
                                    append((r, c, nr, nc))
                                break
                            nr += dr
                            nc += dc

                elif ptype == 'c':
                    for dr, dc in ORTHO_DIRS:
                        nr, nc = r + dr, c + dc
                        while 0 <= nr < 10 and 0 <= nc < 9:
                            target = board[nr][nc]
                            if target is None:
                                if not captures_only:
                                    append((r, c, nr, nc))
                            else:
                                nr += dr
                                nc += dc
                                while 0 <= nr < 10 and 0 <= nc < 9:
                                    behind = board[nr][nc]
                                    if behind is not None:
                                        if behind.isupper() != is_red:
                                            append((r, c, nr, nc))
                                        break
                                    nr += dr
                                    nc += dc
                                break
                            nr += dr
                            nc += dc

                elif ptype == 'n':
                    for ldr, ldc, dests in HORSE_LEGS:
                        lr, lc = r + ldr, c + ldc
                        if 0 <= lr < 10 and 0 <= lc < 9 and board[lr][lc] is None:
                            for ddr, ddc in dests:
                                nr, nc = r + ddr, c + ddc
                                if 0 <= nr < 10 and 0 <= nc < 9:
                                    target = board[nr][nc]
                                    if target is None:
                                        if not captures_only:
                                            append((r, c, nr, nc))
                                    elif target.isupper() != is_red:
                                        append((r, c, nr, nc))

                elif ptype == 'p':
                    if is_red:
                        if r > 0:
                            target = board[r - 1][c]
                            if target is None:
                                if not captures_only:
                                    append((r, c, r - 1, c))
                            elif not target.isupper():
                                append((r, c, r - 1, c))
                        if r <= 4:
                            if c > 0:
                                target = row[c - 1]
                                if target is None:
                                    if not captures_only:
                                        append((r, c, r, c - 1))
                                elif not target.isupper():
                                    append((r, c, r, c - 1))
                            if c < 8:
                                target = row[c + 1]
                                if target is None:
                                    if not captures_only:
                                        append((r, c, r, c + 1))
                                elif not target.isupper():
                                    append((r, c, r, c + 1))
                    else:
                        if r < 9:
                            target = board[r + 1][c]
                            if target is None:
                                if not captures_only:
                                    append((r, c, r + 1, c))
                            elif target.isupper():
                                append((r, c, r + 1, c))
                        if r >= 5:
                            if c > 0:
                                target = row[c - 1]
                                if target is None:
                                    if not captures_only:
                                        append((r, c, r, c - 1))
                                elif target.isupper():
                                    append((r, c, r, c - 1))
                            if c < 8:
                                target = row[c + 1]
                                if target is None:
                                    if not captures_only:
                                        append((r, c, r, c + 1))
                                elif target.isupper():
                                    append((r, c, r, c + 1))

                elif ptype == 'b':
                    min_r, max_r = (5, 9) if is_red else (0, 4)
                    for dr, dc, er, ec in ELEPHANT_STEPS:
                        nr, nc = r + dr, c + dc
                        if min_r <= nr <= max_r and 0 <= nc < 9 and board[r + er][c + ec] is None:
                            target = board[nr][nc]
                            if target is None:
                                if not captures_only:
                                    append((r, c, nr, nc))
                            elif target.isupper() != is_red:
                                append((r, c, nr, nc))

                elif ptype == 'a':
                    min_r, max_r = (7, 9) if is_red else (0, 2)
                    for dr, dc in DIAG_DIRS:
                        nr, nc = r + dr, c + dc
                        if min_r <= nr <= max_r and 3 <= nc <= 5:
                            target = board[nr][nc]
                            if target is None:
                                if not captures_only:
                                    append((r, c, nr, nc))
                            elif target.isupper() != is_red:
                                append((r, c, nr, nc))

                elif ptype == 'k':
                    min_r, max_r = (7, 9) if is_red else (0, 2)
                    for dr, dc in ORTHO_DIRS:
                        nr, nc = r + dr, c + dc
                        if min_r <= nr <= max_r and 3 <= nc <= 5:
                            target = board[nr][nc]
                            if target is None:
                                if not captures_only:
                                    append((r, c, nr, nc))
                            elif target.isupper() != is_red:
                                append((r, c, nr, nc))

        return moves

    def get_board_valid_moves(self, board, color, captures_only=False):
        pseudo = self._gen_pseudo_moves(board, color == RED, captures_only=captures_only)
        legal = []
        for m in pseudo:
            r1, c1, r2, c2 = m
            piece = board[r1][c1]
            captured = board[r2][c2]
            board[r2][c2] = piece
            board[r1][c1] = None

            if not self.is_king_in_check(color, board, include_facing=True):
                legal.append(m)

            board[r1][c1] = piece
            board[r2][c2] = captured
        return legal

    def get_valid_moves_for_piece(self, r, c):
        if (
            isinstance(r, bool) or isinstance(c, bool)
            or not isinstance(r, int) or not isinstance(c, int)
            or not (0 <= r < 10 and 0 <= c < 9)
        ):
            return []
        if self.game_over:
            return []
        piece = self.board[r][c]
        if not piece or self.get_piece_color(piece) != self.current_turn:
            return []
        pseudo = self._gen_piece_pseudo_moves(self.board, r, c, self.current_turn == RED)
        legal = []
        for r1, c1, tr, tc in pseudo:
            captured = self.board[tr][tc]
            self.board[tr][tc] = piece
            self.board[r1][c1] = None
            if not self.is_king_in_check(self.current_turn, self.board, include_facing=True):
                legal.append({'r': tr, 'c': tc})
            self.board[r1][c1] = piece
            self.board[tr][tc] = captured
        return legal

    def declare_draw(self, reason='agreement'):
        if self.game_over:
            return False
        self.game_over = True
        self.winner = 'draw'
        self.end_reason = reason
        self.draw_offer_from = None
        self.last_tick_ts = None
        return True

    def make_move(self, r1, c1, r2, c2):
        if self.game_over:
            return False
        if not (0 <= r1 < 10 and 0 <= c1 < 9 and 0 <= r2 < 10 and 0 <= c2 < 9):
            return False
        piece = self.board[r1][c1]
        if not piece or self.get_piece_color(piece) != self.current_turn:
            return False
        if not self.is_valid_move(r1, c1, r2, c2):
            return False

        target = self.board[r2][c2]
        self.board[r2][c2] = piece
        self.board[r1][c1] = None

        if self.is_king_in_check(self.current_turn, self.board, include_facing=True):
            self.board[r1][c1] = piece
            self.board[r2][c2] = target
            return False

        self.board[r1][c1] = piece
        self.board[r2][c2] = target
        self._undo_stack.append({
            'board': [row[:] for row in self.board],
            'turn': self.current_turn,
            'history': list(self.history),
            'history_trad': list(self.history_trad),
            'move_coords': list(self._move_coords),
            'last_move': dict(self.last_move) if self.last_move else None,
            'captured': {RED: list(self.captured[RED]), BLACK: list(self.captured[BLACK])},
            'game_over': self.game_over,
            'winner': self.winner,
            'end_reason': self.end_reason,
            'halfmove_clock': self.halfmove_clock,
            'position_counts': dict(self._position_counts),
            'check_history': list(self._check_history),
            'position_history': list(self._position_history),
        })

        move_desc = self.format_move(piece, r1, c1, r2, c2, target)
        trad_desc = self.format_move_traditional(piece, r1, c1, r2, c2)

        self.board[r2][c2] = piece
        self.board[r1][c1] = None

        mover_color = self.current_turn
        if target:
            self.captured[mover_color].append(target)
            self.halfmove_clock = 0
        else:
            self.halfmove_clock += 1

        self.history.append(move_desc)
        self.history_trad.append(trad_desc)
        self._move_coords.append((r1, c1, r2, c2))
        self.last_move = {'r1': r1, 'c1': c1, 'r2': r2, 'c2': c2}
        self.draw_offer_from = None
        self.current_turn = BLACK if self.current_turn == RED else RED

        gave_check = self.is_king_in_check(self.current_turn, self.board)
        self._check_history.append((mover_color, gave_check))

        key = board_key(self.board, self.current_turn)
        self._position_counts[key] = self._position_counts.get(key, 0) + 1
        self._position_history.append((key, mover_color, gave_check))

        self.snapshots.append(self._make_public_snapshot())

        if self.is_checkmate(self.current_turn):
            self.game_over = True
            self.winner = mover_color
            self.end_reason = 'checkmate' if gave_check else 'stalemate'
        elif self._position_counts[key] >= 3:
            # Inspect the exact repeating cycle between the previous occurrence of `key` and now
            prev_idx = -1
            for idx in range(len(self._position_history) - 2, -1, -1):
                if self._position_history[idx][0] == key:
                    prev_idx = idx
                    break
            cycle = self._position_history[prev_idx + 1:]
            red_cycle = [chk for _, col, chk in cycle if col == RED]
            blk_cycle = [chk for _, col, chk in cycle if col == BLACK]
            red_perpetual = bool(red_cycle) and all(red_cycle)
            blk_perpetual = bool(blk_cycle) and all(blk_cycle)
            if red_perpetual and not blk_perpetual:
                self.game_over = True
                self.winner = BLACK
                self.end_reason = 'perpetual_check'
            elif blk_perpetual and not red_perpetual:
                self.game_over = True
                self.winner = RED
                self.end_reason = 'perpetual_check'
            else:
                self.game_over = True
                self.winner = 'draw'
                self.end_reason = 'repetition'
        elif self.halfmove_clock >= 120:
            self.game_over = True
            self.winner = 'draw'
            self.end_reason = 'sixty_move'

        return True

    def export_persistent_state(self):
        """Compact lossless state payload for persisting online rooms in the DB."""
        return {
            'move_coords': [list(m) for m in self._move_coords],
            'timers': {RED: int(self.timers.get(RED, 900)), BLACK: int(self.timers.get(BLACK, 900))},
            'last_tick_ts': self.last_tick_ts,
            'game_over': self.game_over,
            'winner': self.winner,
            'end_reason': self.end_reason,
            'draw_offer_from': self.draw_offer_from,
        }

    def load_persistent_state(self, data):
        """Rebuild full engine history, snapshots, captured trays, and clocks from persisted state."""
        if not isinstance(data, dict):
            return False
        coords = data.get('move_coords')
        if not isinstance(coords, list):
            return False

        fresh = XiangqiEngine()
        for move in coords:
            if not isinstance(move, (list, tuple)) or len(move) != 4:
                return False
            if not fresh.make_move(int(move[0]), int(move[1]), int(move[2]), int(move[3])):
                return False

        timers = data.get('timers')
        if isinstance(timers, dict):
            fresh.timers = {
                RED: max(0, int(timers.get(RED, 900))),
                BLACK: max(0, int(timers.get(BLACK, 900))),
            }
        fresh.last_tick_ts = data.get('last_tick_ts')
        fresh.draw_offer_from = data.get('draw_offer_from')
        if data.get('game_over'):
            fresh.game_over = True
            fresh.winner = data.get('winner')
            fresh.end_reason = data.get('end_reason')
            fresh.last_tick_ts = None

        self.__dict__.update(fresh.__dict__)
        return True

    def undo_move(self, steps=1):
        if not self._undo_stack:
            return False
        steps = max(1, min(int(steps), len(self._undo_stack)))
        snapshot = None
        for _ in range(steps):
            snapshot = self._undo_stack.pop()
            if len(self.snapshots) > 1:
                self.snapshots.pop()
        if snapshot:
            self.board = snapshot['board']
            self.current_turn = snapshot['turn']
            self.history = snapshot['history']
            self.history_trad = snapshot['history_trad']
            self._move_coords = snapshot['move_coords']
            self.last_move = snapshot['last_move']
            self.captured = snapshot['captured']
            self.game_over = snapshot['game_over']
            self.winner = snapshot['winner']
            self.end_reason = snapshot['end_reason']
            self.halfmove_clock = snapshot['halfmove_clock']
            self._position_counts = snapshot['position_counts']
            self._check_history = snapshot['check_history']
            self._position_history = snapshot['position_history']
            self.draw_offer_from = None
            return True
        return False

    def is_checkmate(self, color):
        pseudo = self._gen_pseudo_moves(self.board, color == RED, captures_only=False)
        for r1, c1, r2, c2 in pseudo:
            p = self.board[r1][c1]
            captured = self.board[r2][c2]
            self.board[r2][c2] = p
            self.board[r1][c1] = None
            safe = not self.is_king_in_check(color, self.board, include_facing=True)
            self.board[r1][c1] = p
            self.board[r2][c2] = captured
            if safe:
                return False
        return True

    def get_all_valid_moves(self, color):
        return self.get_board_valid_moves(self.board, color)

    def evaluate_board(self, board):
        score = 0
        psq = PIECE_SQ_SCORE
        for r in range(10):
            row = board[r]
            for c in range(9):
                p = row[c]
                if p is not None:
                    score += psq[p][r][c]
        return score

    # --- Fast Negamax Search with Incremental Eval, Zobrist TT, NMP, Killers & Quiescence ---

    @staticmethod
    def _score_to_tt(score, ply):
        if score > MATE_THRESHOLD:
            return score + ply
        if score < -MATE_THRESHOLD:
            return score - ply
        return score

    @staticmethod
    def _score_from_tt(score, ply):
        if score > MATE_THRESHOLD:
            return score - ply
        if score < -MATE_THRESHOLD:
            return score + ply
        return score

    @staticmethod
    def _has_major_piece(board, is_red):
        majors = ('R', 'C', 'N') if is_red else ('r', 'c', 'n')
        for row in board:
            for p in row:
                if p in majors:
                    return True
        return False

    def _check_time_and_yield(self):
        if (self._nodes & 511) == 0:
            if time.perf_counter() > self._deadline:
                self._timed_out = True
                return True
            if _gevent is not None and (self._nodes & 2047) == 0:
                _gevent.sleep(0)
        return False

    def _order_moves(self, board, moves, is_red, tt_move=None, ply=0):
        vals = BASE_VALUES
        k1, k2 = self._killers[ply] if ply < 32 else (None, None)

        def score_move(m):
            if m == tt_move:
                return 2000000
            target = board[m[2]][m[3]]
            if target is not None:
                attacker = board[m[0]][m[1]]
                return 100000 + vals[target.lower()] * 10 - vals[attacker.lower()]
            if m == k1:
                return 90000
            if m == k2:
                return 80000
            # Signed positional delta tie-breaker for quiet moves
            p = board[m[0]][m[1]]
            psq_p = PIECE_SQ_SCORE[p]
            delta = psq_p[m[2]][m[3]] - psq_p[m[0]][m[1]]
            return delta if is_red else -delta

        moves.sort(key=score_move, reverse=True)

    def _quiescence(self, board, alpha, beta, is_red, score_red, qdepth, ply):
        self._nodes += 1
        if self._check_time_and_yield():
            return 0

        color = RED if is_red else BLACK
        in_check = self.is_king_in_check(color, board)
        stand_pat = score_red if is_red else -score_red

        if not in_check:
            if stand_pat >= beta:
                return beta
            if stand_pat > alpha:
                alpha = stand_pat
            if qdepth <= 0:
                return stand_pat
            # Delta pruning margin (if even capturing a Chariot can't lift us to alpha, prune)
            if stand_pat + 950 < alpha:
                return alpha
            candidates = self._gen_pseudo_moves(board, is_red, captures_only=True)
            if not candidates:
                return stand_pat
            vals = BASE_VALUES
            candidates.sort(
                key=lambda m: vals[board[m[2]][m[3]].lower()] * 10 - vals[board[m[0]][m[1]].lower()],
                reverse=True,
            )
        else:
            # Never stand pat while in check: search legal evasions to avoid missing mates
            candidates = self._gen_pseudo_moves(board, is_red, captures_only=False)
            self._order_moves(board, candidates, is_red, tt_move=None, ply=ply)

        psq = PIECE_SQ_SCORE
        legal_count = 0

        for r1, c1, r2, c2 in candidates:
            piece = board[r1][c1]
            captured = board[r2][c2]
            if not in_check and captured is None:
                continue

            board[r2][c2] = piece
            board[r1][c1] = None

            if not self.is_king_in_check(color, board, include_facing=True):
                legal_count += 1
                if in_check and qdepth <= 0:
                    board[r1][c1] = piece
                    board[r2][c2] = captured
                    return stand_pat
                next_score_red = score_red + psq[piece][r2][c2] - psq[piece][r1][c1]
                if captured is not None:
                    next_score_red -= psq[captured][r2][c2]
                val = -self._quiescence(board, -beta, -alpha, not is_red, next_score_red, qdepth - 1, ply + 1)
            else:
                val = None

            board[r1][c1] = piece
            board[r2][c2] = captured

            if self._timed_out:
                return 0
            if val is None:
                continue
            if val >= beta:
                return beta
            if val > alpha:
                alpha = val

        if in_check and legal_count == 0:
            return -MATE_SCORE + ply

        return alpha

    def _negamax(self, board, depth, alpha, beta, is_red, score_red, zhash, ply, allow_null=True):
        self._nodes += 1
        if self._check_time_and_yield():
            return 0

        color = RED if is_red else BLACK
        in_check = self.is_king_in_check(color, board)

        # Check extension: never drop into quiescence while in check (prevents missed mates!)
        if in_check and depth == 0 and ply < 10:
            depth = 1

        if depth <= 0:
            return self._quiescence(board, alpha, beta, is_red, score_red, 4, ply)

        orig_alpha = alpha
        tt_entry = self._tt.get(zhash)
        tt_move = None
        if tt_entry is not None:
            tt_depth, tt_flag, raw_tt_val, tt_move = tt_entry
            tt_val = self._score_from_tt(raw_tt_val, ply)
            if tt_depth >= depth:
                if tt_flag == TT_EXACT:
                    return tt_val
                elif tt_flag == TT_LOWER and tt_val > alpha:
                    alpha = tt_val
                elif tt_flag == TT_UPPER and tt_val < beta:
                    beta = tt_val
                if alpha >= beta:
                    return tt_val

        # Null-Move Pruning (safe when depth >= 3, not in check, and side has a major piece)
        if allow_null and depth >= 3 and not in_check and ply > 0 and self._has_major_piece(board, is_red):
            val = -self._negamax(
                board, depth - 3, -beta, -beta + 1,
                not is_red, score_red, zhash ^ ZOBRIST_BLACK, ply + 1, allow_null=False
            )
            if self._timed_out:
                return 0
            if val >= beta:
                return beta

        moves = self._gen_pseudo_moves(board, is_red, captures_only=False)
        self._order_moves(board, moves, is_red, tt_move=tt_move, ply=ply)

        psq = PIECE_SQ_SCORE
        zob = ZOBRIST
        best_val = -INF
        best_move = None
        legal_count = 0

        for m in moves:
            r1, c1, r2, c2 = m
            piece = board[r1][c1]
            captured = board[r2][c2]

            board[r2][c2] = piece
            board[r1][c1] = None

            # Lazy legality check — skipped for moves pruned by earlier beta cutoffs!
            if self.is_king_in_check(color, board, include_facing=True):
                board[r1][c1] = piece
                board[r2][c2] = captured
                continue

            legal_count += 1
            next_score_red = score_red + psq[piece][r2][c2] - psq[piece][r1][c1]
            next_hash = zhash ^ zob[piece][r1][c1] ^ zob[piece][r2][c2] ^ ZOBRIST_BLACK
            if captured is not None:
                next_score_red -= psq[captured][r2][c2]
                next_hash ^= zob[captured][r2][c2]

            # Principal Variation Search (PVS): zero-window search on non-first moves
            if legal_count == 1:
                val = -self._negamax(board, depth - 1, -beta, -alpha, not is_red, next_score_red, next_hash, ply + 1, True)
            else:
                val = -self._negamax(board, depth - 1, -alpha - 1, -alpha, not is_red, next_score_red, next_hash, ply + 1, True)
                if not self._timed_out and alpha < val < beta:
                    val = -self._negamax(board, depth - 1, -beta, -alpha, not is_red, next_score_red, next_hash, ply + 1, True)

            board[r1][c1] = piece
            board[r2][c2] = captured

            if self._timed_out:
                return 0

            if val > best_val:
                best_val = val
                best_move = m
            if val > alpha:
                alpha = val
            if alpha >= beta:
                # Record killer move for quiet beta cutoffs
                if captured is None and ply < 32 and self._killers[ply][0] != m:
                    self._killers[ply][1] = self._killers[ply][0]
                    self._killers[ply][0] = m
                break

        if legal_count == 0:
            # Checkmate or Stalemate (both lose in Xiangqi!)
            return -MATE_SCORE + ply

        if best_val <= orig_alpha:
            flag = TT_UPPER
        elif best_val >= beta:
            flag = TT_LOWER
        else:
            flag = TT_EXACT

        if len(self._tt) > 120000:
            self._tt.clear()
        self._tt[zhash] = (depth, flag, self._score_to_tt(best_val, ply), best_move)
        return best_val

    def get_best_move(self, level='medium', color=None):
        """Compute a move without mutating self.board."""
        if self.game_over:
            return None
        side = color or self.current_turn
        is_red = (side == RED)
        work_board = [row[:] for row in self.board]
        moves = self.get_board_valid_moves(work_board, side)
        if not moves:
            return None

        if level == 'easy':
            return random.choice(moves)

        if level == 'medium':
            best_score = -INF
            best_moves = []
            for m in moves:
                r1, c1, r2, c2 = m
                piece = work_board[r1][c1]
                captured = work_board[r2][c2]
                work_board[r2][c2] = piece
                work_board[r1][c1] = None
                s = self.evaluate_board(work_board)
                score = s if is_red else -s
                work_board[r1][c1] = piece
                work_board[r2][c2] = captured
                if score > best_score:
                    best_score = score
                    best_moves = [m]
                elif score == best_score:
                    best_moves.append(m)
            return random.choice(best_moves)

        # Hard: Opening Book (first 2 plies from standard start) + Deep Iterative Negamax (depth 1..6, 0.85s budget)
        if len(self._move_coords) <= 2 and self.board[9][4] == 'K' and self.board[0][4] == 'k':
            book_candidates = OPENING_BOOK.get(tuple(self._move_coords))
            if book_candidates:
                legal_set = set(moves)
                valid_book = [m for m in book_candidates if m in legal_set]
                if valid_book:
                    self._last_search_depth = 0
                    return random.choice(valid_book)

        self._nodes = 0
        self._timed_out = False
        self._deadline = time.perf_counter() + 0.85
        self._killers = [[None, None] for _ in range(32)]
        self._tt.clear()

        root_score_red = self.evaluate_board(work_board)
        root_hash = compute_zobrist(work_board, side)
        next_side = BLACK if is_red else RED
        psq = PIECE_SQ_SCORE
        zob = ZOBRIST

        best_move_overall = moves[0]
        pv_move = None
        self._last_search_depth = 1

        for target_depth in (1, 2, 3, 4, 5, 6):
            if target_depth > 2 and time.perf_counter() > self._deadline:
                break

            self._order_moves(work_board, moves, is_red, tt_move=pv_move, ply=0)
            alpha = -INF
            beta = INF
            depth_best_val = -INF
            depth_best_move = None

            for idx, m in enumerate(moves):
                r1, c1, r2, c2 = m
                piece = work_board[r1][c1]
                captured = work_board[r2][c2]
                work_board[r2][c2] = piece
                work_board[r1][c1] = None

                next_score_red = root_score_red + psq[piece][r2][c2] - psq[piece][r1][c1]
                next_hash = root_hash ^ zob[piece][r1][c1] ^ zob[piece][r2][c2] ^ ZOBRIST_BLACK
                if captured is not None:
                    next_score_red -= psq[captured][r2][c2]
                    next_hash ^= zob[captured][r2][c2]

                # Discourage walking into a threefold draw when ahead
                rep_key = board_key(work_board, next_side)
                if self._position_counts.get(rep_key, 0) >= 2:
                    val = 0
                elif idx == 0:
                    val = -self._negamax(
                        work_board, target_depth - 1, -beta, -alpha,
                        not is_red, next_score_red, next_hash, 1, True
                    )
                else:
                    val = -self._negamax(
                        work_board, target_depth - 1, -alpha - 1, -alpha,
                        not is_red, next_score_red, next_hash, 1, True
                    )
                    if not self._timed_out and alpha < val < beta:
                        val = -self._negamax(
                            work_board, target_depth - 1, -beta, -alpha,
                            not is_red, next_score_red, next_hash, 1, True
                        )

                work_board[r1][c1] = piece
                work_board[r2][c2] = captured

                if self._timed_out and target_depth > 2:
                    break

                if val > depth_best_val:
                    depth_best_val = val
                    depth_best_move = m
                if val > alpha:
                    alpha = val

            if not self._timed_out and depth_best_move is not None:
                best_move_overall = depth_best_move
                pv_move = depth_best_move
                self._last_search_depth = target_depth
                if abs(depth_best_val) >= MATE_SCORE - 50:
                    break
            else:
                # If partial depth already found a forced mate on an earlier move, still take it
                if depth_best_move is not None and depth_best_val >= MATE_SCORE - 50:
                    best_move_overall = depth_best_move
                break

        return best_move_overall

    def ai_move(self, level='medium'):
        move = self.get_best_move(level=level, color=self.current_turn)
        if not move:
            return False
        return self.make_move(*move)

    def to_state_dict(self):
        return {
            'board': self.board,
            'turn': self.current_turn,
            'game_over': self.game_over,
            'winner': self.winner,
            'end_reason': self.end_reason,
            'history': self.history,
            'history_trad': self.history_trad,
            'last_move': self.last_move,
            'in_check': self.get_in_check(),
            'captured': self.captured,
            'can_undo': len(self._undo_stack) > 0,
            'halfmove_clock': self.halfmove_clock,
            'eval_score': self.evaluate_board(self.board),
            'draw_offer_from': self.draw_offer_from,
            'timers': dict(self.timers),
            'snapshots': self.snapshots,
        }
