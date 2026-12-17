package com.parkinson.benjamin.geogames.service.report;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.parkinson.benjamin.geogames.MutableClock;
import com.parkinson.benjamin.geogames.service.ratelimit.DailyNetworks;
import com.parkinson.benjamin.geogames.service.report.UsageReport.Games;
import com.parkinson.benjamin.geogames.service.report.UsageReport.Started;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

class UsageReportServiceTest {

  private static final LocalDate YESTERDAY = LocalDate.of(2026, 12, 16);

  private final MutableClock clock = new MutableClock(Instant.parse("2026-12-17T00:20:00Z"));
  private final UsageReportStore store = mock(UsageReportStore.class);
  private final UsageReportQueries queries = mock(UsageReportQueries.class);
  private final DailyNetworks networks = mock(DailyNetworks.class);
  private final JavaMailSender mail = mock(JavaMailSender.class);

  private final UsageReportService service =
      new UsageReportService(
          clock,
          store,
          queries,
          networks,
          mail,
          Duration.ofMinutes(15),
          "from@example.test",
          "to@example.test");

  UsageReportServiceTest() {
    when(networks.countFor(YESTERDAY)).thenReturn(Optional.empty());
    when(queries.read(any(), any()))
        .thenReturn(
            new UsageReport(
                YESTERDAY,
                new Started(5, Map.of(), Map.of(), 0, 0),
                Optional.empty(),
                new Games(0, 3, 0, 0, List.of()),
                List.of(),
                30,
                List.of(),
                0,
                0));
    when(store.claim(YESTERDAY)).thenReturn(true);
  }

  @Test
  void sendsNothingBeforeTheSendTime() {
    clock.set(Instant.parse("2026-12-17T00:14:59Z"));

    service.tick();

    verifyNoInteractions(store, queries, mail);
  }

  @Test
  void sendsOneMessageForYesterdayAndThenNoMore() {
    service.tick();
    service.tick();
    clock.advance(Duration.ofHours(3));
    service.tick();

    ArgumentCaptor<SimpleMailMessage> sent = ArgumentCaptor.forClass(SimpleMailMessage.class);
    verify(mail, times(1)).send(sent.capture());
    assertThat(sent.getValue().getTo()).containsExactly("to@example.test");
    assertThat(sent.getValue().getFrom()).isEqualTo("from@example.test");
    assertThat(sent.getValue().getSubject())
        .isEqualTo("Geoggernaut usage for 2026-12-16: 5 started, 3 finished");
    // After the first send the tick doesn't touch the database again.
    verify(store, times(1)).claim(any());
  }

  @Test
  void aDuplicateClaimSendsNothingAndStopsTrying() {
    when(store.claim(YESTERDAY)).thenReturn(false);

    service.tick();
    service.tick();

    verify(mail, never()).send(any(SimpleMailMessage.class));
    verify(store, times(1)).claim(YESTERDAY);
  }

  @Test
  void aFailedSendReleasesTheClaimAndStopsAfterThreeAttempts() {
    doThrow(new MailSendException("down")).when(mail).send(any(SimpleMailMessage.class));

    for (int i = 0; i < 5; i++) {
      service.tick();
    }

    verify(mail, times(UsageReportService.MAX_ATTEMPTS)).send(any(SimpleMailMessage.class));
    verify(store, times(UsageReportService.MAX_ATTEMPTS)).release(YESTERDAY);
  }

  @Test
  void aFailedSendIsTriedAgainAndASuccessEndsIt() {
    doThrow(new MailSendException("down"))
        .doNothing()
        .when(mail)
        .send(any(SimpleMailMessage.class));

    service.tick();
    service.tick();
    service.tick();

    verify(mail, times(2)).send(any(SimpleMailMessage.class));
  }

  @Test
  void aNewDayGetsItsOwnAttempts() {
    doThrow(new MailSendException("down")).when(mail).send(any(SimpleMailMessage.class));
    for (int i = 0; i < 4; i++) {
      service.tick();
    }
    clock.advance(Duration.ofDays(1));
    when(store.claim(YESTERDAY.plusDays(1))).thenReturn(true);
    when(networks.countFor(YESTERDAY.plusDays(1))).thenReturn(Optional.empty());

    service.tick();

    verify(mail, times(UsageReportService.MAX_ATTEMPTS + 1)).send(any(SimpleMailMessage.class));
  }
}
