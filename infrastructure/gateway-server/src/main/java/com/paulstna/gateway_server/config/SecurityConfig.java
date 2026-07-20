package com.paulstna.gateway_server.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.oauth2.server.resource.authentication.ReactiveJwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.ReactiveJwtGrantedAuthoritiesConverterAdapter;
import org.springframework.security.config.Customizer;
import org.springframework.security.web.server.SecurityWebFilterChain;

@Configuration
@EnableWebFluxSecurity
public class SecurityConfig {

    @Bean
    SecurityWebFilterChain securityWebFilterChain(ServerHttpSecurity http) {
        http
                // Picks up the CorsConfigurationSource bean; Security answers preflights itself.
                .cors(Customizer.withDefaults())
                .authorizeExchange(exchange -> exchange
                        .pathMatchers("/actuator/**", "/eureka/**").permitAll()
                        .pathMatchers("/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**",
                                "/*/v3/api-docs/**", "/scalar/**").permitAll()

                        .pathMatchers(HttpMethod.POST, "/inventory/api/v1/inventory/reserve").denyAll()
                        .pathMatchers(HttpMethod.POST, "/inventory/api/v1/inventory/release").denyAll()
                        .pathMatchers(HttpMethod.POST, "/inventory/api/v1/inventory/confirm").denyAll()

                        // Admin back-office (must precede the public catalog rule below).
                        .pathMatchers(HttpMethod.GET, "/inventory/api/v1/products/admin").hasRole("ADMIN")
                        // Review moderation must precede the shopper review rules below.
                        .pathMatchers(HttpMethod.DELETE, "/inventory/api/v1/products/*/reviews/*/moderation").hasRole("ADMIN")

                        // Public storefront: anyone can browse the catalog (list, detail,
                        // slug page, related, facets) and read reviews without logging in.
                        // Stock levels stay behind auth; catalog writes stay ADMIN (below).
                        .pathMatchers(HttpMethod.GET, "/inventory/api/v1/products/**").permitAll()

                        // Writing a review is for any authenticated shopper, not just ADMIN.
                        .pathMatchers(HttpMethod.POST,   "/inventory/api/v1/products/*/reviews/**").authenticated()
                        .pathMatchers(HttpMethod.PUT,    "/inventory/api/v1/products/*/reviews/**").authenticated()
                        .pathMatchers(HttpMethod.DELETE, "/inventory/api/v1/products/*/reviews/**").authenticated()

                        // Admin stock overview (exact path: does not shadow GET /inventory/{productId}).
                        .pathMatchers(HttpMethod.GET,    "/inventory/api/v1/inventory").hasRole("ADMIN")
                        .pathMatchers(HttpMethod.GET,    "/inventory/**").authenticated()
                        .pathMatchers(HttpMethod.POST,   "/inventory/**").hasRole("ADMIN")
                        .pathMatchers(HttpMethod.PUT,    "/inventory/**").hasRole("ADMIN")
                        .pathMatchers(HttpMethod.DELETE, "/inventory/**").hasRole("ADMIN")
                        .pathMatchers(HttpMethod.PATCH, "/delivery/api/v1/deliveries/*/status").hasRole("ADMIN")

                        .pathMatchers("/cart/**").authenticated()
                        // Admin order management (exact path: keeps POST /orders and /orders/** for users).
                        .pathMatchers(HttpMethod.GET, "/order/api/v1/orders").hasRole("ADMIN")
                        // Admin order detail and store-wide dashboard stats.
                        .pathMatchers(HttpMethod.GET, "/order/api/v1/orders/*/admin").hasRole("ADMIN")
                        .pathMatchers(HttpMethod.GET, "/order/api/v1/orders/stats").hasRole("ADMIN")
                        // Forcing an order's status is an operator tool, not a shopper action:
                        // it bypasses the saga. Gated like delivery's equivalent below.
                        .pathMatchers(HttpMethod.PATCH, "/order/api/v1/orders/*/status").hasRole("ADMIN")
                        .pathMatchers("/order/**").authenticated()
                        .pathMatchers("/notification/**").authenticated()
                        .pathMatchers("/user/**").authenticated()
                        // Keycloak Admin API proxy for the user-management back-office.
                        // Double gate: the gateway requires ADMIN here, and Keycloak itself
                        // requires realm-management roles on the caller's token.
                        .pathMatchers("/iam/**").hasRole("ADMIN")

                        .anyExchange().authenticated())
                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthConverter())))
                .csrf(ServerHttpSecurity.CsrfSpec::disable);
        return http.build();
    }

    private ReactiveJwtAuthenticationConverter jwtAuthConverter() {
        ReactiveJwtAuthenticationConverter converter = new ReactiveJwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(
                new ReactiveJwtGrantedAuthoritiesConverterAdapter(new KeycloackRoleConverter()));
        return converter;
    }
}