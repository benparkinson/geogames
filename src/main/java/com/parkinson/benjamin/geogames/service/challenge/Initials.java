package com.parkinson.benjamin.geogames.service.challenge;

import com.parkinson.benjamin.geogames.service.challenge.InitialsRejectedException.Problem;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Arcade-style initials for a challenge's leaderboard: one to three characters, each a letter A to Z
 * or one of {@code . , ' - _ ! ? & *}. The only free text the server keeps, and shown to anyone with
 * the link, hence the allowlist and the blocklist. More words can be blocked without a release: set
 * {@code BLOCKED_INITIALS} (comma separated) and restart.
 */
@Component
public class Initials {

  /** An allowlist: nothing else (markup, quotes, control or non-ASCII characters) is stored. */
  private static final Pattern ALLOWED = Pattern.compile("[A-Za-z.,'_!?&*-]{1,3}");

  private static final Pattern NOT_LETTERS = Pattern.compile("[^A-Z]");

  private static final Set<String> BUILT_IN =
      Set.of(
          "ASS", "CNT", "COK", "CUM", "DIK", "FAG", "FCK", "FGT", "FUC", "FUK", "FUQ", "KKK", "KYS",
          "NGA", "NGR", "NIG", "PIS", "TIT", "WOG");

  private final Set<String> blocked = new HashSet<>(BUILT_IN);

  public Initials(@Value("${geogames.challenges.blocked-initials}") String[] extra) {
    Arrays.stream(extra)
        .map(word -> word.strip().toUpperCase(Locale.ROOT))
        // An empty word would match every entry made only of punctuation.
        .filter(word -> !word.isEmpty())
        .forEach(blocked::add);
  }

  /**
   * The initials trimmed and upper-cased.
   *
   * @throws InitialsRejectedException if they are missing, not one to three allowed characters, or blocked
   */
  public String normalise(String initials) {
    String trimmed = initials == null ? "" : initials.strip();
    // Matched before upper-casing, which turns some other characters into A-Z (a sharp s into SS).
    if (!ALLOWED.matcher(trimmed).matches()) {
      throw new InitialsRejectedException(
          Problem.INVALID, "Initials must be one to three letters (A to Z) or . , ' - _ ! ? & *");
    }
    String upper = trimmed.toUpperCase(Locale.ROOT);
    if (isBlocked(upper)) {
      throw new InitialsRejectedException(Problem.BLOCKED, "Choose different initials");
    }
    return upper;
  }

  /** Stored initials as they may be shown: null if they have been blocked since they were set. */
  public String visible(String stored) {
    return stored == null || isBlocked(stored) ? null : stored;
  }

  /** Also checks the letters alone, so punctuation can't get a blocked word through. */
  private boolean isBlocked(String upper) {
    return blocked.contains(upper) || blocked.contains(NOT_LETTERS.matcher(upper).replaceAll(""));
  }
}
