package com.parkinson.benjamin.geogames;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import com.parkinson.benjamin.geogames.service.report.UsageReportService;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

/**
 * The daily email from the real beans and database, with no test transaction. The scheduled tick is
 * held back for a day so that only the explicit calls send.
 */
@SpringBootTest(
    properties = {
      "geogames.usage-report.enabled=true",
      "geogames.usage-report.initial-delay=P1D",
      "SMTP_HOST=localhost",
      "SMTP_PORT=25",
      "SMTP_USERNAME=user",
      "SMTP_PASSWORD=secret"
    })
class UsageReportIT {

  @TestConfiguration
  static class FixedClock {
    @Bean
    @Primary
    MutableClock fixedClock() {
      return new MutableClock(Instant.parse("2004-06-02T00:30:00Z"));
    }
  }

  @MockitoBean private JavaMailSender mail;

  @Autowired private UsageReportService service;
  @Autowired private Clock clock;
  @Autowired private JdbcClient jdbc;

  @Test
  void theFirstTickSendsOneMessageAndTheSecondSendsNothing() {
    service.tick();
    service.tick();

    ArgumentCaptor<SimpleMailMessage> sent = ArgumentCaptor.forClass(SimpleMailMessage.class);
    verify(mail, times(1)).send(sent.capture());
    assertThat(sent.getValue().getTo()).containsExactly("hello@geoggernaut.com");
    assertThat(sent.getValue().getSubject()).startsWith("Geoggernaut usage for 2004-06-01: ");
    assertThat(
            jdbc.sql("select count(*) from usage_report where report_date = :d")
                .param("d", LocalDate.of(2004, 6, 1))
                .query(Integer.class)
                .single())
        .isEqualTo(1);
    jdbc.sql("delete from usage_report where report_date = :d")
        .param("d", LocalDate.of(2004, 6, 1))
        .update();
  }
}
