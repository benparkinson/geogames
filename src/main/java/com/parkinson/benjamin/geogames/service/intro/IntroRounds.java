package com.parkinson.benjamin.geogames.service.intro;

import com.parkinson.benjamin.geogames.model.GameType;
import com.parkinson.benjamin.geogames.service.daily.PinnedRound;
import java.util.List;

/**
 * The intro's rounds, the same for every new player: five game types about five well-known places,
 * in the order they are played. The frontend's tips go by this order.
 */
public final class IntroRounds {

  public static final List<PinnedRound> ROUNDS =
      List.of(
          new PinnedRound(GameType.COUNTRIES_BY_NEIGHBOURS, "country:Brazil"),
          new PinnedRound(GameType.MERGED_COUNTRIES, "pair:Portugal|Spain"),
          new PinnedRound(GameType.COUNTRIES_BY_CITIES, "country:Japan"),
          // Basel.
          new PinnedRound(
              GameType.TRIPOINT,
              "tripoint:France|Germany|Switzerland@47.58461854400011,7.586028488000125"),
          // The Nile.
          new PinnedRound(GameType.RIVERS_BY_COUNTRIES, "river:Q3392"));

  private IntroRounds() {}
}
