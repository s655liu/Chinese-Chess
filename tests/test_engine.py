import pytest
from engine.xiangqi_engine import XiangqiEngine, RED, BLACK, MATE_SCORE
from matchmaking import Matchmaker


def make_empty_board():
    return [[None] * 9 for _ in range(10)]


def test_horse_leg_and_elephant_eye_blocking():
    eng = XiangqiEngine()
    # Initial Red Horse at (9, 1): can jump to (7, 0) and (7, 2), blocked horizontally by (9, 0) & (9, 2)
    moves = {(m['r'], m['c']) for m in eng.get_valid_moves_for_piece(9, 1)}
    assert moves == {(7, 0), (7, 2)}

    # Block the horse's upward leg at (8, 1) -> zero legal moves
    eng.board[8][1] = 'P'
    assert eng.get_valid_moves_for_piece(9, 1) == []

    # Elephant eye blocking & river restriction
    eng = XiangqiEngine()
    eng.board = make_empty_board()
    eng.board[9][4] = 'K'
    eng.board[0][3] = 'k'
    eng.board[5][2] = 'B'  # Red Elephant on river bank: cannot cross to row 3
    eng.board[6][3] = 'P'  # Blocks eye toward (7, 4)
    elephant_moves = {(m['r'], m['c']) for m in eng.get_valid_moves_for_piece(5, 2)}
    assert elephant_moves == {(7, 0)}


def test_flying_general_disallowed():
    eng = XiangqiEngine()
    eng.board = make_empty_board()
    eng.board[9][4] = 'K'
    eng.board[0][4] = 'k'
    eng.board[5][4] = 'R'  # Sole blocker between generals
    # Moving the chariot off file 4 exposes flying general -> illegal
    assert not eng.make_move(5, 4, 5, 3)
    # Moving along file 4 keeps generals blocked -> legal
    assert eng.make_move(5, 4, 4, 4)


def test_cannon_screen_capture_and_soldier_river():
    eng = XiangqiEngine()
    # Red Cannon at (7, 1) can capture Black Horse at (0, 1) using Black Cannon at (2, 1) as screen
    assert eng.make_move(7, 1, 0, 1)
    assert eng.captured[RED] == ['n']

    # Soldier before river cannot move sideways; after river can move sideways
    eng = XiangqiEngine()
    assert not eng.make_move(6, 0, 6, 1)
    assert eng.make_move(6, 0, 5, 0)  # Red soldier moves forward
    assert eng.make_move(3, 8, 4, 8)  # Black soldier moves forward
    assert eng.make_move(5, 0, 4, 0)  # Red crosses river
    assert eng.make_move(4, 8, 5, 8)  # Black crosses river
    assert eng.make_move(4, 0, 4, 1)  # Red soldier moves sideways across river


def test_valid_moves_bounds_and_type_safety():
    eng = XiangqiEngine()
    assert eng.get_valid_moves_for_piece(-1, 0) == []
    assert eng.get_valid_moves_for_piece(99, 99) == []
    assert eng.get_valid_moves_for_piece(True, False) == []
    assert eng.get_valid_moves_for_piece('7', '1') == []


def test_stalemate_wins_in_xiangqi():
    eng = XiangqiEngine()
    eng.board = make_empty_board()
    eng.board[0][3] = 'k'
    eng.board[9][4] = 'K'
    eng.board[1][8] = 'R'
    eng.board[2][5] = 'R'
    eng.current_turn = RED
    # Move chariot from (2,5) to (2,4) leaving Black king at (0,3) not in check,
    # while (0,4) is attacked by R at (2,4) and (1,3) is attacked by R at (1,8) -> stalemate!
    assert eng.make_move(2, 5, 2, 4)
    assert eng.game_over is True
    assert eng.winner == RED
    assert eng.end_reason == 'stalemate'


def test_perpetual_check_forfeits_checker_and_quiet_repetition_draws():
    # Quiet 3-fold repetition -> draw (initial position is occurrence #1)
    eng = XiangqiEngine()
    assert eng.make_move(9, 0, 8, 0)
    assert eng.make_move(0, 0, 1, 0)
    assert eng.make_move(8, 0, 9, 0)
    assert eng.make_move(1, 0, 0, 0)  # occurrence #2
    assert eng.game_over is False
    assert eng.make_move(9, 0, 8, 0)
    assert eng.make_move(0, 0, 1, 0)
    assert eng.make_move(8, 0, 9, 0)
    assert eng.make_move(1, 0, 0, 0)  # occurrence #3 -> repetition draw
    assert eng.game_over is True
    assert eng.winner == 'draw'
    assert eng.end_reason == 'repetition'

    # Perpetual check loop -> checker loses
    eng2 = XiangqiEngine()
    eng2.board = make_empty_board()
    eng2.board[0][4] = 'k'
    eng2.board[9][3] = 'K'
    eng2.board[2][4] = 'R'  # Red chariot checking Black king on file 4
    eng2.board[1][3] = 'a'  # Black advisor
    eng2.current_turn = BLACK
    # Cycle: k moves (0,4)->(0,5), R checks (2,4)->(2,5), k moves (0,5)->(0,4), R checks (2,5)->(2,4)
    eng2._position_counts = {}
    moves = [
        (0, 4, 0, 5), (2, 4, 2, 5),
        (0, 5, 0, 4), (2, 5, 2, 4),
        (0, 4, 0, 5), (2, 4, 2, 5),
        (0, 5, 0, 4), (2, 5, 2, 4),
        (0, 4, 0, 5), (2, 4, 2, 5),
        (0, 5, 0, 4), (2, 5, 2, 4),
    ]
    for m in moves:
        if eng2.game_over:
            break
        assert eng2.make_move(*m)
    assert eng2.game_over is True
    assert eng2.winner == BLACK
    assert eng2.end_reason == 'perpetual_check'


def test_traditional_notation_and_persistent_roundtrip():
    eng = XiangqiEngine()
    assert eng.make_move(7, 7, 7, 4)  # 炮二平五
    assert eng.history_trad[-1] == '炮二平五'
    assert eng.make_move(0, 7, 2, 6)  # 馬8進7
    assert eng.history_trad[-1] == '馬8進7'
    assert eng.make_move(7, 1, 0, 1)  # capture Black horse
    eng.timers = {RED: 742, BLACK: 815}
    eng.draw_offer_from = RED

    exported = eng.export_persistent_state()
    rebuilt = XiangqiEngine()
    assert rebuilt.load_persistent_state(exported) is True
    assert rebuilt.board == eng.board
    assert rebuilt.history == eng.history
    assert rebuilt.history_trad == eng.history_trad
    assert rebuilt.captured == eng.captured
    assert len(rebuilt.snapshots) == len(eng.snapshots) == 4
    assert rebuilt.timers == {RED: 742, BLACK: 815}
    assert rebuilt.draw_offer_from == RED


def test_ai_finds_mate_in_one_and_tt_mate_normalization():
    # Verify TT mate score normalization roundtrip
    ply = 5
    raw = -MATE_SCORE + ply
    stored = XiangqiEngine._score_to_tt(raw, ply)
    assert XiangqiEngine._score_from_tt(stored, ply) == raw
    assert XiangqiEngine._score_from_tt(stored, 2) == -MATE_SCORE + 2

    # Position where Red has a mate in 1 with Chariot to (0, 4) supported by Red King on file 4
    eng = XiangqiEngine()
    eng.board = make_empty_board()
    eng.board[0][4] = 'k'
    eng.board[9][4] = 'K'
    eng.board[1][0] = 'R'
    eng.board[0][3] = 'a'
    eng.board[0][5] = 'a'
    eng.board[2][4] = 'C'  # Blocks flying general while allowing R to deliver mate on (1,4)
    eng.current_turn = RED
    best = eng.get_best_move(level='hard', color=RED)
    assert best is not None
    assert eng.make_move(*best)
    assert eng.game_over is True
    assert eng.winner == RED


def test_ai_endgame_without_major_pieces_and_move_ordering():
    eng = XiangqiEngine()
    eng.board = make_empty_board()
    eng.board[0][4] = 'k'
    eng.board[9][4] = 'K'
    eng.board[3][4] = 'P'
    eng.board[6][2] = 'p'
    assert eng._has_major_piece(eng.board, True) is False
    assert eng._has_major_piece(eng.board, False) is False
    move = eng.get_best_move(level='hard', color=RED)
    assert move is not None
    assert eng.is_valid_move(*move)


def test_matchmaker_elo_proximity_and_deduplication():
    mm = Matchmaker()
    mm.join_queue(1, 1200, 'a')
    mm.join_queue(1, 1250, 'a')  # deduplicated
    assert len(mm.queue) == 1
    mm.join_queue(2, 1800, 'b')
    mm.join_queue(3, 1260, 'c')
    pair = mm.find_match()
    assert pair is not None
    ids = {p['id'] for p in pair}
    assert ids == {1, 3}
    assert mm.is_queued(2) is True
