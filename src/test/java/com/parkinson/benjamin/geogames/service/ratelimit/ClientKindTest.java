package com.parkinson.benjamin.geogames.service.ratelimit;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.mock.web.MockHttpServletRequest;

class ClientKindTest {

  private static final String CHROME =
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)"
          + " Chrome/126.0.0.0 Safari/537.36";

  private static MockHttpServletRequest request(String agent, String mode, String origin) {
    MockHttpServletRequest request = new MockHttpServletRequest();
    if (agent != null) {
      request.addHeader("User-Agent", agent);
    }
    if (mode != null) {
      request.addHeader("Sec-Fetch-Mode", mode);
    }
    if (origin != null) {
      request.addHeader("Origin", origin);
    }
    return request;
  }

  @Test
  void aBrowserFetchIsABrowser() {
    assertThat(ClientKind.of(request(CHROME, "cors", "https://geoggernaut.example")))
        .isEqualTo(ClientKind.BROWSER);
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
        "Mozilla/5.0 HeadlessChrome/126.0.0.0 Safari/537.36",
        "curl/8.5.0",
        "python-requests/2.31",
        "Go-http-client/2.0",
        "CURL/8.5.0"
      })
  void aDeclaredBotIsOneEvenWithBrowserHeaders(String agent) {
    assertThat(ClientKind.of(request(agent, "cors", "https://geoggernaut.example")))
        .isEqualTo(ClientKind.DECLARED_BOT);
  }

  @Test
  void aBlankOrMissingUserAgentIsAScript() {
    assertThat(ClientKind.of(request(null, "cors", "https://x.example")))
        .isEqualTo(ClientKind.SCRIPT);
    assertThat(ClientKind.of(request("  ", "cors", "https://x.example")))
        .isEqualTo(ClientKind.SCRIPT);
  }

  @Test
  void aNormalAgentWithNeitherFetchModeNorOriginIsAScript() {
    assertThat(ClientKind.of(request(CHROME, null, null))).isEqualTo(ClientKind.SCRIPT);
  }

  @Test
  void partialHeadersAreOther() {
    assertThat(ClientKind.of(request(CHROME, null, "https://x.example")))
        .isEqualTo(ClientKind.OTHER);
    assertThat(ClientKind.of(request(CHROME, "navigate", null))).isEqualTo(ClientKind.OTHER);
    assertThat(ClientKind.of(request(CHROME, "cors", null))).isEqualTo(ClientKind.OTHER);
  }
}
