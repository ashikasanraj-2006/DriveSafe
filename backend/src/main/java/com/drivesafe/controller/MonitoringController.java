package com.drivesafe.controller;

import com.drivesafe.dto.AccidentDispatchResponse;
import com.drivesafe.dto.AccidentReportRequest;
import com.drivesafe.dto.DrowsinessRequest;
import com.drivesafe.dto.StartSessionResponse;
import com.drivesafe.entity.AlertResponse;
import com.drivesafe.entity.DrowsinessEvent;
import com.drivesafe.entity.EmergencyAlert;
import com.drivesafe.entity.MonitoringSession;
import com.drivesafe.service.AccidentDispatchService;
import com.drivesafe.service.MonitoringService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/monitoring")
public class MonitoringController {

    private final MonitoringService monitoringService;
    private final AccidentDispatchService accidentDispatchService;

    public MonitoringController(
            MonitoringService monitoringService,
            AccidentDispatchService accidentDispatchService) {
        this.monitoringService = monitoringService;
        this.accidentDispatchService = accidentDispatchService;
    }

    @PostMapping("/start")
    public StartSessionResponse start(Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        MonitoringSession session = monitoringService.start(userId);

        return new StartSessionResponse(
                session.getSessionId(),
                session.getStatus().name(),
                "Monitoring started"
        );
    }

    @PostMapping("/{sessionId}/stop")
    public MonitoringSession stop(
            Authentication authentication,
            @PathVariable Long sessionId) {

        Long userId = (Long) authentication.getPrincipal();
        return monitoringService.stop(userId, sessionId);
    }

    @PostMapping("/drowsiness")
    public DrowsinessEvent drowsiness(
            Authentication authentication,
            @Valid @RequestBody DrowsinessRequest request) {

        Long userId = (Long) authentication.getPrincipal();
        return monitoringService.detect(userId, request);
    }

    @PostMapping("/events/{eventId}/respond")
    public AlertResponse respond(
            Authentication authentication,
            @PathVariable Long eventId) {

        Long userId = (Long) authentication.getPrincipal();
        return monitoringService.driverResponded(userId, eventId);
    }

    @PostMapping("/events/{eventId}/critical")
    public EmergencyAlert critical(
            Authentication authentication,
            @PathVariable Long eventId) {

        Long userId = (Long) authentication.getPrincipal();
        return monitoringService.makeCritical(userId, eventId);
    }

    @PostMapping("/events/{eventId}/escalate")
    public EmergencyAlert escalate(
            Authentication authentication,
            @PathVariable Long eventId) {

        Long userId = (Long) authentication.getPrincipal();
        return monitoringService.makeCritical(userId, eventId);
    }

    @PostMapping("/emergency")
    public EmergencyAlert triggerEmergency(
            Authentication authentication,
            @RequestBody(required = false) com.drivesafe.dto.EmergencyAlertRequest request) {

        Long userId = (Long) authentication.getPrincipal();
        String alertType = request != null ? request.alertType() : "SMS_AND_CALL";
        String message = request != null ? request.message() : null;

        if (request != null && request.eventId() != null) {
            return monitoringService.makeCritical(userId, request.eventId());
        }

        return monitoringService.createDirectEmergencyAlert(userId, alertType, message);
    }

    @PostMapping("/accident")
    public AccidentDispatchResponse reportAccident(
            Authentication authentication,
            @RequestBody(required = false) AccidentReportRequest request) {

        Long userId = (Long) authentication.getPrincipal();
        return accidentDispatchService.processAccidentDispatch(userId, request);
    }

    @GetMapping("/sessions")
    public List<MonitoringSession> sessions(Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return monitoringService.history(userId);
    }

    @GetMapping("/sessions/{sessionId}/events")
    public List<DrowsinessEvent> events(
            Authentication authentication,
            @PathVariable Long sessionId) {

        Long userId = (Long) authentication.getPrincipal();
        return monitoringService.events(userId, sessionId);
    }

    @GetMapping("/emergency-alerts")
    public List<EmergencyAlert> emergencyAlerts(Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return monitoringService.emergencyAlerts(userId);
    }
}
