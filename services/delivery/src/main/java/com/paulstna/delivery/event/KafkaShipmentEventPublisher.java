package com.paulstna.delivery.event;

import com.paulstna.delivery.constants.DeliveryConstants;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Component
@Slf4j
@RequiredArgsConstructor
public class KafkaShipmentEventPublisher implements ShipmentEventPublisher {

    private final KafkaTemplate<String, Object> kafkaTemplate;

    @Override
    public void publishShipmentStatusChanged(ShipmentStatusChangedEvent event) {
        String topic = DeliveryConstants.SHIPMENT_STATUS_CHANGED_TOPIC;
        try {
            kafkaTemplate.send(topic, event.orderId().toString(), event)
                    .whenComplete((result, ex) -> {
                        if (ex != null) {
                            log.error("Failed to publish to {}: {}", topic, ex.getMessage());
                        } else {
                            log.info("Event published to {} [partition={}, offset={}]", topic,
                                    result.getRecordMetadata().partition(),
                                    result.getRecordMetadata().offset());
                        }
                    });
        } catch (Exception ex) {
            log.error("Failed to publish to {}: {}", topic, ex.getMessage());
        }
    }
}