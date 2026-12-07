package com.parkinson.benjamin.geogames.service.intro;

import static org.assertj.core.api.Assertions.assertThat;

import com.parkinson.benjamin.geogames.model.GameData;
import com.parkinson.benjamin.geogames.service.RoundGenerators;
import com.parkinson.benjamin.geogames.service.daily.PinnedRound;
import java.util.List;
import java.util.Random;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

/** The intro's pinned rounds against the real data: a data change must not break them. */
@SpringBootTest
class IntroRoundsIT {

  @Autowired private RoundGenerators generators;

  @Test
  void everyRoundRebuildsAndTypesAndSubjectsAreDistinct() {
    List<GameData> rounds =
        IntroRounds.ROUNDS.stream()
            .map(round -> generators.rebuild(round.gameType(), round.roundKey()))
            .toList();

    assertThat(rounds).hasSize(5);
    assertThat(IntroRounds.ROUNDS).extracting(PinnedRound::gameType).doesNotHaveDuplicates();
    assertThat(rounds).extracting(GameData::subjectId).doesNotHaveDuplicates();
  }

  /**
   * A rebuild skips the eligibility filter, so each round is also looked for among those its
   * generator would pick.
   */
  @Test
  void everyRoundIsOneItsGameWouldAsk() {
    for (PinnedRound round : IntroRounds.ROUNDS) {
      assertThat(everyRound(round))
          .as(round.gameType().toString())
          .extracting(GameData::roundKey)
          .contains(round.roundKey());
    }
  }

  /** The generator refuses more rounds than it has candidates, so ask for ever fewer. */
  private List<GameData> everyRound(PinnedRound round) {
    for (int count = 2000; count > 0; count--) {
      try {
        return generators.generate(round.gameType(), count, Set.of(), new Random(1));
      } catch (IllegalArgumentException tooFewCandidates) {
        // Not that many.
      }
    }
    throw new AssertionError("no rounds for " + round.gameType());
  }
}
