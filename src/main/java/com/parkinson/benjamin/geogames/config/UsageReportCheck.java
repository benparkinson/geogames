package com.parkinson.benjamin.geogames.config;

import java.util.List;
import org.springframework.beans.factory.config.BeanFactoryPostProcessor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;

/**
 * Stops the app from starting with the daily usage email on but its SMTP settings missing, naming
 * the variables, as {@link ProdDatabaseCheck} does for the database.
 */
@Configuration(proxyBeanMethods = false)
@ConditionalOnProperty(name = "geogames.usage-report.enabled", havingValue = "true")
class UsageReportCheck {

  private static final List<String> REQUIRED =
      List.of("SMTP_HOST", "SMTP_PORT", "SMTP_USERNAME", "SMTP_PASSWORD");

  @Bean
  static BeanFactoryPostProcessor requireSmtpSettings(Environment environment) {
    return beanFactory -> require(environment);
  }

  static void require(Environment environment) {
    List<String> missing =
        REQUIRED.stream()
            .filter(
                name -> {
                  String value = environment.getProperty(name);
                  return value == null || value.isBlank();
                })
            .toList();
    if (!missing.isEmpty()) {
      throw new IllegalStateException(
          "The daily usage email is on (USAGE_REPORT_ENABLED), but these environment variables are"
              + " not set: "
              + String.join(", ", missing));
    }
  }
}
