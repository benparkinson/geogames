package com.parkinson.benjamin.geogames.service.stats;

import com.parkinson.benjamin.geogames.model.Difficulty;
import com.parkinson.benjamin.geogames.model.GameOrigin;
import java.time.LocalDate;

/**
 * Published when a game is created, and handled after the transaction commits. It holds no ids.
 *
 * @param startedOn the UTC date
 * @param difficulty null when unknown
 */
public record GameStarted(LocalDate startedOn, GameOrigin origin, Difficulty difficulty) {}
