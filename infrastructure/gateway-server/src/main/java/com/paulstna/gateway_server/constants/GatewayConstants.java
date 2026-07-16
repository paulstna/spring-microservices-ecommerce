package com.paulstna.gateway_server.constants;

import lombok.experimental.UtilityClass;

@UtilityClass
public class GatewayConstants {

    public static final String CORRELATION_ID_HEADER = "X-paulstna-Correlation-ID";

    /**
     * Carries the authenticated user's id to the downstream services. Only ever set by
     * {@link com.paulstna.gateway_server.filter.AuthenticationFilter} from the validated
     * JWT; any value a client sends is discarded.
     */
    public static final String USER_ID_HEADER = "X-paulstna-User-ID";
}
