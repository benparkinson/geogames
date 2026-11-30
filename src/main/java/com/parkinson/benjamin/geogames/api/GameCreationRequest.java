package com.parkinson.benjamin.geogames.api;

import java.util.List;

/**
 * @param difficulty {@code EASY}, {@code NORMAL} or {@code HARD}, or null, which is stored as
 *     unknown
 * @param gameTypes the {@code GameType} names a {@code RANDOM} game may mix, or null for every
 *     type; ignored for any other {@code gameType}
 */
public record GameCreationRequest(
    String gameType, int numberOfRounds, String difficulty, List<String> gameTypes) {}
