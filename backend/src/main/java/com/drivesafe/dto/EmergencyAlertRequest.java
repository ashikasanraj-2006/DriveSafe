package com.drivesafe.dto;

public record EmergencyAlertRequest(
        String alertType,
        String message,
        Long eventId,
        Long sessionId
) {}
