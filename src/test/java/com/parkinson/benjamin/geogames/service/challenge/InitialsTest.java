package com.parkinson.benjamin.geogames.service.challenge;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.parkinson.benjamin.geogames.api.BadRequestException;
import java.util.Locale;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

class InitialsTest {

  private final Initials initials = new Initials(new String[0]);

  @Test
  void initialsAreTrimmedAndUpperCased() {
    assertThat(initials.normalise(" abc ")).isEqualTo("ABC");
    assertThat(initials.normalise("q")).isEqualTo("Q");
  }

  @ParameterizedTest
  @ValueSource(strings = {"A.", "o'b", "J-P", "M&S", "!?*", "_,_"})
  void punctuationIsAllowed(String text) {
    assertThat(initials.normalise(text)).isEqualTo(text.toUpperCase(Locale.ROOT));
  }

  @ParameterizedTest
  @NullAndEmptySource
  @ValueSource(
      strings = {
        "   ", "ABCD", "A...", "A1", "A B", "<b>", "A<", "A>", "A\"", "A;", "A\\", "A`", "A/", "A=",
        "A%", "A\nB", "A\0B", "\u2019", "\u00c9", "\u00df"
      })
  void anythingButOneToThreeAllowedCharactersIsRejected(String text) {
    assertThatThrownBy(() -> initials.normalise(text)).isInstanceOf(BadRequestException.class);
  }

  @ParameterizedTest
  @ValueSource(strings = {"ass", "FUK", "fgt", " kkk "})
  void blockedWordsAreRejected(String text) {
    assertThatThrownBy(() -> initials.normalise(text)).isInstanceOf(BadRequestException.class);
  }

  @Test
  void punctuationDoesNotGetABlockedWordThrough() {
    Initials extended = new Initials(new String[] {"XY", "F*K", ""});

    for (String word : new String[] {"x.y", "-XY", "f*k"}) {
      assertThatThrownBy(() -> extended.normalise(word)).isInstanceOf(BadRequestException.class);
    }
    assertThat(extended.visible("X.Y")).isNull();
    assertThat(extended.normalise("...")).isEqualTo("...");
  }

  @Test
  void extraWordsAreBlockedAndHiddenWhereAlreadyStored() {
    Initials extended = new Initials(new String[] {" abc", "XY "});

    for (String word : new String[] {"ABC", "xy", "ASS"}) {
      assertThatThrownBy(() -> extended.normalise(word)).isInstanceOf(BadRequestException.class);
    }
    assertThat(extended.visible("ABC")).isNull();
    assertThat(extended.visible("XY")).isNull();
    assertThat(extended.visible("QRS")).isEqualTo("QRS");
    assertThat(extended.visible(null)).isNull();
  }
}
