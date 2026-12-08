package com.drivesafe.controller;

import com.drivesafe.dto.EmergencyAlertRequest;
import com.drivesafe.entity.EmergencyAlert;
import com.drivesafe.service.MonitoringService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/alerts")
public class AlertController {

    private final MonitoringService monitoringService;

    public AlertController(MonitoringService monitoringService) {
        this.monitoringService = monitoringService;
    }

    @PostMapping("/emergency")
    public EmergencyAlert triggerEmergency(
            Authentication authentication,
            @RequestBody(required = false) EmergencyAlertRequest request) {

        Long userId = (Long) authentication.getPrincipal();
        String alertType = request != null ? request.alertType() : "SMS_AND_CALL";
        String message = request != null ? request.message() : null;

        if (request != null && request.eventId() != null) {
            return monitoringService.makeCritical(userId, request.eventId());
        }

        return monitoringService.createDirectEmergencyAlert(userId, alertType, message);
    }
}
