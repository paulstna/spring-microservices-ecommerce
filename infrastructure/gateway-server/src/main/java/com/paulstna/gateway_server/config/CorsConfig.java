package com.paulstna.gateway_server.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsConfigurationSource;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;

import java.util.List;

/**
 * Lets a browser front end call the gateway. Without this the SPA cannot make a single
 * request: the browser blocks it before it leaves the machine. Postman never sees this,
 * which is why the API looked complete without it.
 *
 * <p>The allowed origins are configuration, not a wildcard, and that is not optional here:
 * these requests carry an Authorization header, and the CORS spec forbids answering a
 * credentialed request with "*". Listing the front end's real origin is the only thing that
 * works, and it is also what stops any other site from calling this API with a user's token.
 *
 * <p>Handled in the Spring Security chain rather than through the gateway's own globalcors
 * property on purpose: the security filters run before the gateway's routing handler, so a
 * preflight OPTIONS — which by definition arrives with no Authorization header — would be
 * rejected with a 401 before the gateway ever saw it. Configuring CORS here makes Security
 * answer preflights itself, and keeps a single source of truth for the headers.
 */
@Configuration
public class CorsConfig {

    private final List<String> allowedOrigins;

    public CorsConfig(@Value("${app.cors.allowed-origins}") List<String> allowedOrigins) {
        this.allowedOrigins = allowedOrigins;
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(allowedOrigins);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        // Needed for the browser to send the bearer token.
        config.setAllowCredentials(true);
        // Cache the preflight so the browser does not re-ask before every request.
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
