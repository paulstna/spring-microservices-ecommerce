package com.paulstna.gateway_server;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.oauth2.jwt.ReactiveJwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

// The CORS origins are deliberately not defaulted in code: the gateway must refuse to start
// rather than come up silently allowing nothing (or everything). In production they arrive
// from the config server, so the test has to supply them.
@SpringBootTest(
		classes = GatewayServerApplication.class,
		properties = "app.cors.allowed-origins=http://localhost:5173")
class GatewayServerApplicationTests {

	@MockitoBean
	ReactiveJwtDecoder reactiveJwtDecoder;

	@Test
	void contextLoads() {
	}

}
