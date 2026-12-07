package com.parkinson.benjamin.geogames.config;

import com.parkinson.benjamin.geogames.service.ratelimit.RequestRateLimitInterceptor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

  private final String[] allowedOrigins;
  private final RequestRateLimitInterceptor rateLimit;

  public WebConfig(
      @Value("${geogames.cors.allowed-origins}") String[] allowedOrigins,
      RequestRateLimitInterceptor rateLimit) {
    this.allowedOrigins = allowedOrigins;
    this.rateLimit = rateLimit;
  }

  /** The per-client request limit on every API call (Render's /health check is outside /api). */
  @Override
  public void addInterceptors(InterceptorRegistry registry) {
    registry.addInterceptor(rateLimit).addPathPatterns("/api/**");
  }

  @Override
  public void addCorsMappings(CorsRegistry registry) {
    registry
        .addMapping("/api/**")
        .allowedOrigins(allowedOrigins)
        .allowedMethods("GET", "POST", "PUT", "HEAD");
  }

  /**
   * The static export writes privacy.html, daily.html and so on, which the jar would only serve at
   * /privacy.html and so on. These forwards make /privacy, /daily, /challenge and /intro load
   * directly too (the games pages have no such forward). /daily and /challenge are share links.
   */
  @Override
  public void addViewControllers(ViewControllerRegistry registry) {
    registry.addViewController("/privacy").setViewName("forward:/privacy.html");
    registry.addViewController("/daily").setViewName("forward:/daily.html");
    registry.addViewController("/challenge").setViewName("forward:/challenge.html");
    registry.addViewController("/intro").setViewName("forward:/intro.html");
  }
}
