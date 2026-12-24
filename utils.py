def calculate_elo(rating1, rating2, score):
    """
    Standard Elo rating calculation.
    score: 1.0 for win, 0.5 for draw, 0.0 for loss.
    """
    k = 32
    expected = 1 / (1 + 10 ** ((rating2 - rating1) / 400))
    return round(rating1 + k * (score - expected))

def format_history(moves):
    """Converts a list of move objects into a readable notation."""
    return " -> ".join(moves)
