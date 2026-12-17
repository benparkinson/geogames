-- How many games were started each UTC day, by origin and difficulty. A started game can't be read
-- back afterwards (games are deleted after a day, and only finished rounds reach stat_round), so it
-- is counted here. Totals only: no game, player or time, so it is kept indefinitely. No foreign keys.
create table stat_games_started (
    started_on date        not null,
    origin     varchar(20) not null,  -- the GameOrigin name
    difficulty varchar(10) not null,  -- EASY, NORMAL, HARD or UNKNOWN (the game had none)
    games      integer     not null default 0,
    primary key (started_on, origin, difficulty)
);
