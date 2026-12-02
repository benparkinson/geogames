-- Rounds are now scored out of 20 (a daily out of 100), not out of 10. Round points are computed
-- from the stored answers, so past games re-score themselves; double the stored totals so past
-- days and challenges stay roughly comparable. The daily buckets are tenths of the maximum:
-- unchanged. stat_round.points is left on its old scale.
update daily_score_by_difficulty set score_total = score_total * 2;
update challenge set max_score = max_score * 2;
update challenge_entry set score = score * 2;
update game_entity set challenge_score = challenge_score * 2 where challenge_score is not null;
