package com.parkinson.benjamin.geogames.config;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

class UsageReportCheckTest {

  @Test
  void namesEverySmtpVariableThatIsMissing() {
    MockEnvironment env = new MockEnvironment().withProperty("SMTP_HOST", "smtp.example.test");
    env.setProperty("SMTP_PASSWORD", " ");

    assertThatThrownBy(() -> UsageReportCheck.require(env))
        .isInstanceOf(IllegalStateException.class)
        .hasMessageContaining("SMTP_PORT, SMTP_USERNAME, SMTP_PASSWORD")
        .hasMessageNotContaining("SMTP_HOST");
  }

  @Test
  void passesWhenAllAreSet() {
    MockEnvironment env =
        new MockEnvironment()
            .withProperty("SMTP_HOST", "h")
            .withProperty("SMTP_PORT", "587")
            .withProperty("SMTP_USERNAME", "u")
            .withProperty("SMTP_PASSWORD", "p");

    assertThatCode(() -> UsageReportCheck.require(env)).doesNotThrowAnyException();
  }
}
