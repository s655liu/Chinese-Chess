class Matchmaker:
    """Handles rating-based matchmaking for competitive games."""

    def __init__(self):
        self.queue = []

    def join_queue(self, player_id, rating, username=None):
        """Adds or updates a player in the global queue (deduplicated)."""
        self.leave_queue(player_id)
        self.queue.append({
            "id": player_id,
            "rating": rating,
            "username": username or f"Player {player_id}",
        })
        return True

    def leave_queue(self, player_id):
        """Removes a player from the queue if present."""
        before = len(self.queue)
        self.queue = [p for p in self.queue if p["id"] != player_id]
        return len(self.queue) < before

    def is_queued(self, player_id):
        return any(p["id"] == player_id for p in self.queue)

    def find_match(self):
        """Pairs the two queued players with the closest Elo ratings."""
        if len(self.queue) < 2:
            return None
        sorted_q = sorted(self.queue, key=lambda p: p["rating"])
        best_pair = (0, 1)
        best_diff = abs(sorted_q[1]["rating"] - sorted_q[0]["rating"])
        for i in range(len(sorted_q) - 1):
            diff = abs(sorted_q[i + 1]["rating"] - sorted_q[i]["rating"])
            if diff < best_diff:
                best_diff = diff
                best_pair = (i, i + 1)
        p1 = sorted_q[best_pair[0]]
        p2 = sorted_q[best_pair[1]]
        self.leave_queue(p1["id"])
        self.leave_queue(p2["id"])
        return [p1, p2]
