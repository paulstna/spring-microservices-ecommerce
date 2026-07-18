package com.paulstna.notification.constants;

import lombok.experimental.UtilityClass;

@UtilityClass
public class NotificationTopics {
    public final String ORDER_CONFIRMED = "order-confirmed";
    public final String ORDER_FAILED = "order-failed";
    public final String SHIPMENT_STATUS_CHANGED = "shipment-status-changed";
}
