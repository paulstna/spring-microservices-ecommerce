package com.paulstna.gateway_server.filter;

import org.junit.jupiter.api.Test;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

import static com.paulstna.gateway_server.constants.GatewayConstants.USER_ID_HEADER;
import static org.assertj.core.api.Assertions.assertThat;

/**
 * Guards the fix for an IDOR: the downstream services trust {@code X-paulstna-User-ID} to say
 * who the caller is, so the gateway must derive it from the validated JWT and never let a
 * client-supplied value survive.
 */
class AuthenticationFilterTest {

    private static final String SUBJECT = "11111111-1111-1111-1111-111111111111";
    private static final String VICTIM = "22222222-2222-2222-2222-222222222222";

    private final AuthenticationFilter filter = new AuthenticationFilter();

    @Test
    void forgedUserIdHeader_isReplacedWithTheJwtSubject() {
        // The attack: a valid token of my own, but someone else's id in the header.
        ServerWebExchange exchange = exchangeWith(USER_ID_HEADER, VICTIM);

        ServerHttpRequest forwarded = runAuthenticatedAs(SUBJECT, exchange);

        assertThat(forwarded.getHeaders().get(USER_ID_HEADER)).containsExactly(SUBJECT);
        assertThat(forwarded.getHeaders().get(USER_ID_HEADER)).doesNotContain(VICTIM);
    }

    @Test
    void authenticatedRequest_getsTheUserIdHeaderAdded() {
        ServerWebExchange exchange = exchangeWith(null, null);

        ServerHttpRequest forwarded = runAuthenticatedAs(SUBJECT, exchange);

        assertThat(forwarded.getHeaders().get(USER_ID_HEADER)).containsExactly(SUBJECT);
    }

    @Test
    void multipleForgedHeaderValues_areAllDiscarded() {
        // Header smuggling: several values, hoping a downstream reads the wrong one.
        MockServerHttpRequest request = MockServerHttpRequest.get("/order/api/v1/orders")
                .header(USER_ID_HEADER, VICTIM, "33333333-3333-3333-3333-333333333333")
                .build();

        ServerHttpRequest forwarded = runAuthenticatedAs(SUBJECT, MockServerWebExchange.from(request));

        assertThat(forwarded.getHeaders().get(USER_ID_HEADER)).containsExactly(SUBJECT);
    }

    @Test
    void anonymousRequest_hasTheForgedHeaderStripped() {
        // A public route (catalog, swagger) must not be a way to smuggle an identity inwards.
        ServerWebExchange exchange = exchangeWith(USER_ID_HEADER, VICTIM);
        AtomicReference<ServerWebExchange> forwarded = new AtomicReference<>();

        StepVerifier.create(filter.filter(exchange, capture(forwarded)))
                .verifyComplete();

        assertThat(forwarded.get().getRequest().getHeaders().get(USER_ID_HEADER)).isNull();
    }

    @Test
    void nonJwtAuthentication_doesNotProduceAUserIdHeader() {
        ServerWebExchange exchange = exchangeWith(USER_ID_HEADER, VICTIM);
        AtomicReference<ServerWebExchange> forwarded = new AtomicReference<>();
        Authentication notAJwt = new TestingAuthenticationToken("someone", "creds", "ROLE_USER");

        StepVerifier.create(filter.filter(exchange, capture(forwarded))
                        .contextWrite(ReactiveSecurityContextHolder.withAuthentication(notAJwt)))
                .verifyComplete();

        assertThat(forwarded.get().getRequest().getHeaders().get(USER_ID_HEADER)).isNull();
    }

    private ServerHttpRequest runAuthenticatedAs(String subject, ServerWebExchange exchange) {
        AtomicReference<ServerWebExchange> forwarded = new AtomicReference<>();

        StepVerifier.create(filter.filter(exchange, capture(forwarded))
                        .contextWrite(ReactiveSecurityContextHolder.withAuthentication(jwtAuth(subject))))
                .verifyComplete();

        return forwarded.get().getRequest();
    }

    private GatewayFilterChain capture(AtomicReference<ServerWebExchange> sink) {
        return exchange -> {
            sink.set(exchange);
            return Mono.empty();
        };
    }

    private ServerWebExchange exchangeWith(String header, String value) {
        MockServerHttpRequest.BaseBuilder<?> builder = MockServerHttpRequest.get("/order/api/v1/orders");
        if (header != null) {
            builder.header(header, value);
        }
        return MockServerWebExchange.from(builder.build());
    }

    private JwtAuthenticationToken jwtAuth(String subject) {
        Jwt jwt = Jwt.withTokenValue("token")
                .header("alg", "RS256")
                .subject(subject)
                .claim("scope", "openid")
                .build();
        return new JwtAuthenticationToken(jwt, List.of(new SimpleGrantedAuthority("ROLE_USER")));
    }
}
