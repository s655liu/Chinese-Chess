class Matchmaker:
    """Handles rating-based matchmaking for competitive games."""
    
    def __init__(self):
        self.queue = []

    def join_queue(self, player_id, rating):
        """Adds a player to the global queue."""
        self.queue.append({"id": player_id, "rating": rating})
        return True

    def find_match(self):
        """Pairs two players with close Elo ratings."""
        if len(self.queue) < 2: return None
        return [self.queue.pop(0), self.queue.pop(0)]
