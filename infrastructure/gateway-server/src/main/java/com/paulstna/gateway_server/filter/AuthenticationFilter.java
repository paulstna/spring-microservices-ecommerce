package com.paulstna.gateway_server.filter;

import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import static com.paulstna.gateway_server.constants.GatewayConstants.USER_ID_HEADER;

/**
 * Establishes who the caller is, once, at the edge.
 *
 * <p>The downstream services read the caller's identity from {@code X-paulstna-User-ID}. That
 * header used to travel straight through from the client, which meant any authenticated user
 * could read another user's data simply by putting someone else's id in it — authentication
 * without authorization (an IDOR). This filter makes the header trustworthy: the value is
 * taken from the {@code sub} claim of the JWT that Spring Security has already validated
 * against Keycloak, and anything the client sent under that name is dropped.
 *
 * <p>The header is stripped even for anonymous requests (the public catalog, Swagger,
 * actuator). A route being public must not become a way to smuggle an identity inwards.
 *
 * <p>Runs after Spring Security's filter chain has authenticated the exchange — global
 * filters execute inside the gateway handler, by which point the security context is
 * populated — and before routing, so the services only ever see the derived value.
 */
@Order(Ordered.HIGHEST_PRECEDENCE)
@Component
@Slf4j
public class AuthenticationFilter implements GlobalFilter {

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        return ReactiveSecurityContextHolder.getContext()
                .map(context -> userIdFrom(context.getAuthentication()))
                // No security context at all: an anonymous route.
                .defaultIfEmpty("")
                .flatMap(userId -> chain.filter(withUserId(exchange, userId)));
    }

    /**
     * @return the {@code sub} claim, or an empty string when the request is not authenticated
     * with a JWT.
     */
    private String userIdFrom(Authentication authentication) {
        if (!(authentication instanceof JwtAuthenticationToken jwtAuth) || !authentication.isAuthenticated()) {
            return "";
        }
        Jwt jwt = jwtAuth.getToken();
        String subject = jwt.getSubject();
        return subject == null ? "" : subject;
    }

    /**
     * Replaces {@value com.paulstna.gateway_server.constants.GatewayConstants#USER_ID_HEADER}
     * with the derived value, discarding whatever the client sent. When there is no
     * authenticated user the header is removed outright rather than left as the client set it.
     */
    private ServerWebExchange withUserId(ServerWebExchange exchange, String userId) {
        return exchange.mutate()
                .request(request -> {
                    request.headers(headers -> {
                        headers.remove(USER_ID_HEADER);
                        if (!userId.isEmpty()) {
                            headers.add(USER_ID_HEADER, userId);
                        }
                    });
                })
                .build();
    }
}
