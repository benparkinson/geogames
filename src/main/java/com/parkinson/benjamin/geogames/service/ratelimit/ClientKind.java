package com.parkinson.benjamin.geogames.service.ratelimit;

import jakarta.servlet.http.HttpServletRequest;
import java.util.regex.Pattern;

/**
 * The kind of client that sent a request, sorted from its headers alone. The header values are
 * never stored, logged or put in a tag: only the enum name leaves this class.
 */
public enum ClientKind {
  /** A {@code User-Agent} that says it is a bot, a crawler, a headless browser or an HTTP library. */
  DECLARED_BOT,
  /** No {@code User-Agent}, or neither {@code Sec-Fetch-Mode} nor {@code Origin}. */
  SCRIPT,
  /** A cross-origin {@code fetch} as a current browser sends it. */
  BROWSER,
  /** Anything else, such as partial headers. */
  OTHER;

  private static final Pattern DECLARED_BOT_AGENT =
      Pattern.compile(
          "bot|crawl|spider|slurp|headless|curl|wget|python|java/|go-http-client|okhttp"
              + "|node-fetch|axios|undici|libwww|httpclient|scrapy|phantomjs|puppeteer"
              + "|playwright|selenium",
          Pattern.CASE_INSENSITIVE);

  public static ClientKind of(HttpServletRequest request) {
    String agent = request.getHeader("User-Agent");
    if (agent != null && DECLARED_BOT_AGENT.matcher(agent).find()) {
      return DECLARED_BOT;
    }
    String mode = request.getHeader("Sec-Fetch-Mode");
    String origin = request.getHeader("Origin");
    if (agent == null || agent.isBlank() || (mode == null && origin == null)) {
      return SCRIPT;
    }
    if ("cors".equals(mode) && origin != null) {
      return BROWSER;
    }
    return OTHER;
  }
}
