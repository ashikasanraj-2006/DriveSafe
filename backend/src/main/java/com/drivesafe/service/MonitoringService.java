package com.drivesafe.service;

import com.drivesafe.dto.DrowsinessRequest;
import com.drivesafe.entity.*;
import com.drivesafe.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.scheduling.annotation.Scheduled;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class MonitoringService {

    private final UserRepository userRepository;
    private final EmergencyContactRepository contactRepository;
    private final MonitoringSessionRepository sessionRepository;
    private final DrowsinessEventRepository eventRepository;
    private final AlertResponseRepository responseRepository;
    private final EmergencyAlertRepository emergencyAlertRepository;
    private final NotificationService notificationService;

    public MonitoringService(
            UserRepository userRepository,
            EmergencyContactRepository contactRepository,
            MonitoringSessionRepository sessionRepository,
            DrowsinessEventRepository eventRepository,
            AlertResponseRepository responseRepository,
            EmergencyAlertRepository emergencyAlertRepository,
            NotificationService notificationService) {
        this.userRepository = userRepository;
        this.contactRepository = contactRepository;
        this.sessionRepository = sessionRepository;
        this.eventRepository = eventRepository;
        this.responseRepository = responseRepository;
        this.emergencyAlertRepository = emergencyAlertRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public MonitoringSession start(Long userId) {
        User user = getUser(userId);

        if (sessionRepository.existsByUserUserIdAndStatus(
                userId, MonitoringSession.Status.ACTIVE)) {
            throw new IllegalArgumentException("An active monitoring session already exists");
        }

        MonitoringSession session = new MonitoringSession();
        session.setUser(user);
        session.setStatus(MonitoringSession.Status.ACTIVE);

        return sessionRepository.save(session);
    }

    @Transactional
    public MonitoringSession stop(Long userId, Long sessionId) {
        MonitoringSession session = sessionRepository
                .findBySessionIdAndUserUserId(sessionId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Session not found"));

        if (session.getStatus() != MonitoringSession.Status.ACTIVE) {
            throw new IllegalArgumentException("Session is not active");
        }

        session.setStatus(MonitoringSession.Status.COMPLETED);
        session.setEndedAt(LocalDateTime.now());

        return sessionRepository.save(session);
    }

    @Transactional
    public DrowsinessEvent detect(Long userId, DrowsinessRequest request) {

        MonitoringSession session = sessionRepository
                .findBySessionIdAndUserUserId(request.sessionId(), userId)
                .orElseThrow(() -> new IllegalArgumentException("Session not found"));

        if (session.getStatus() != MonitoringSession.Status.ACTIVE) {
            throw new IllegalArgumentException("Monitoring session is not active");
        }

        if (request.eyeClosedDuration() < 1.0) {
            throw new IllegalArgumentException("Eye closure must be at least 1 second");
        }

        DrowsinessEvent event = new DrowsinessEvent();
        event.setSession(session);
        event.setEyeClosedDuration(request.eyeClosedDuration());
        event.setSeverity(DrowsinessEvent.Severity.WARNING);
        event.setBuzzerStarted(true);
        event.setBuzzerStartedAt(LocalDateTime.now());

        DrowsinessEvent savedEvent = eventRepository.save(event);

        session.setTotalDrowsinessEvents(session.getTotalDrowsinessEvents() + 1);
        sessionRepository.save(session);

        AlertResponse response = new AlertResponse();
        response.setEvent(savedEvent);
        response.setBuzzerStartedAt(savedEvent.getBuzzerStartedAt());
        response.setResponseDeadline(
                savedEvent.getBuzzerStartedAt().plusSeconds(10));
        response.setFinalStatus(AlertResponse.FinalStatus.WAITING);

        responseRepository.save(response);

        return savedEvent;
    }

    @Transactional
    public AlertResponse driverResponded(Long userId, Long eventId) {

        AlertResponse response = responseRepository
                .findByEventEventIdAndEventSessionUserUserId(eventId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Alert response not found"));

        if (response.getFinalStatus() != AlertResponse.FinalStatus.WAITING) {
            throw new IllegalArgumentException("Alert has already been completed");
        }

        LocalDateTime now = LocalDateTime.now();

        if (!now.isBefore(response.getResponseDeadline())) {
            return escalateResponse(response, userId);
        }

        response.setDriverResponded(true);
        response.setRespondedAt(now);
        response.setResponseTimeSeconds(
                Duration.between(response.getBuzzerStartedAt(), now).toMillis() / 1000.0);
        response.setFinalStatus(AlertResponse.FinalStatus.STOPPED_BY_DRIVER);

        return responseRepository.save(response);
    }

    @Transactional
    public EmergencyAlert makeCritical(Long userId, Long eventId) {

        AlertResponse response = responseRepository
                .findByEventEventIdAndEventSessionUserUserId(eventId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Alert response not found"));

        if (response.getFinalStatus() == AlertResponse.FinalStatus.STOPPED_BY_DRIVER) {
            throw new IllegalArgumentException("Driver already stopped the alert");
        }

        escalateResponse(response, userId);
        return emergencyAlertRepository
                .findByEventSessionUserUserIdOrderByTriggeredAtDesc(userId)
                .stream()
                .filter(alert -> alert.getEvent().getEventId().equals(eventId))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("Emergency alert was not created"));
    }

    @Transactional
    @Scheduled(fixedDelay = 1000)
    public void escalateExpiredAlerts() {
        List<AlertResponse> expiredResponses = responseRepository
                .findByFinalStatusAndResponseDeadlineBefore(
                        AlertResponse.FinalStatus.WAITING, LocalDateTime.now());

        for (AlertResponse response : expiredResponses) {
            Long userId = response.getEvent().getSession().getUser().getUserId();
            escalateResponse(response, userId);
        }
    }

    private AlertResponse escalateResponse(
            AlertResponse response,
            Long userId) {

        if (response.getFinalStatus()
                != AlertResponse.FinalStatus.WAITING) {
            return response;
        }

        response.setFinalStatus(
                AlertResponse.FinalStatus.CRITICAL
        );

        responseRepository.save(response);

        DrowsinessEvent event = response.getEvent();

        event.setSeverity(
                DrowsinessEvent.Severity.CRITICAL
        );

        eventRepository.save(event);

        EmergencyContact contact =
                contactRepository
                        .findFirstByUser_UserIdAndPrimaryTrue(userId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "No primary emergency contact registered"
                                ));

        EmergencyAlert alert = new EmergencyAlert();

        alert.setEvent(event);

        alert.setContact(contact);

        // SMS AND CALL
        alert.setAlertType(
                EmergencyAlert.AlertType.SMS_AND_CALL
        );

        String relationship = contact.getRelationship();

        String registeredRelationship =
                relationship == null || relationship.isBlank()
                        ? "emergency contact"
                        : relationship;

        alert.setMessage(
                "DRIVESAFE EMERGENCY ALERT! "
                        + "Your "
                        + registeredRelationship
                        + " may be facing a road emergency. "
                        + "Please contact the driver immediately."
        );

        alert.setStatus(
                EmergencyAlert.Status.PENDING
        );

        EmergencyAlert savedAlert =
                emergencyAlertRepository.save(alert);

        MonitoringSession session =
                event.getSession();

        session.setTotalEmergencyAlerts(
                session.getTotalEmergencyAlerts() + 1
        );

        sessionRepository.save(session);

        // Twilio SMS
        notificationService.sendEmergencyNotifications(
                savedAlert
        );

        emergencyAlertRepository.save(savedAlert);

        return response;
    }

    @Transactional
    public EmergencyAlert createDirectEmergencyAlert(Long userId, String alertType, String message) {
        User user = getUser(userId);

        MonitoringSession session = sessionRepository
                .findByUserUserIdOrderByStartedAtDesc(userId)
                .stream()
                .filter(s -> s.getStatus() == MonitoringSession.Status.ACTIVE)
                .findFirst()
                .orElseGet(() -> {
                    MonitoringSession newSession = new MonitoringSession();
                    newSession.setUser(user);
                    newSession.setStatus(MonitoringSession.Status.ACTIVE);
                    return sessionRepository.save(newSession);
                });

        DrowsinessEvent event = new DrowsinessEvent();
        event.setSession(session);
        event.setEyeClosedDuration(3.0);
        event.setSeverity(DrowsinessEvent.Severity.CRITICAL);
        event.setBuzzerStarted(true);
        event.setBuzzerStartedAt(LocalDateTime.now());
        DrowsinessEvent savedEvent = eventRepository.save(event);

        session.setTotalDrowsinessEvents(session.getTotalDrowsinessEvents() + 1);
        session.setTotalEmergencyAlerts(session.getTotalEmergencyAlerts() + 1);
        sessionRepository.save(session);

        EmergencyContact contact = contactRepository
                .findFirstByUser_UserIdAndPrimaryTrue(userId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "No primary emergency contact registered"));

        EmergencyAlert.AlertType type = EmergencyAlert.AlertType.SMS_AND_CALL;
        if (alertType != null) {
            try {
                type = EmergencyAlert.AlertType.valueOf(alertType.toUpperCase());
            } catch (Exception ignored) {}
        }

        EmergencyAlert alert = new EmergencyAlert();
        alert.setEvent(savedEvent);
        alert.setContact(contact);
        alert.setAlertType(type);
        alert.setMessage(
                message != null && !message.isBlank()
                        ? message
                        : "DriveSafe Emergency Alert! Driver alertness alert triggered."
        );
        alert.setStatus(EmergencyAlert.Status.PENDING);

        EmergencyAlert savedAlert = emergencyAlertRepository.save(alert);
        notificationService.sendEmergencyNotifications(savedAlert);

        return emergencyAlertRepository.save(savedAlert);
    }

    public List<MonitoringSession> history(Long userId) {
        return sessionRepository.findByUserUserIdOrderByStartedAtDesc(userId);
    }

    public List<DrowsinessEvent> events(Long userId, Long sessionId) {
        sessionRepository.findBySessionIdAndUserUserId(sessionId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Session not found"));

        return eventRepository.findBySessionSessionIdOrderByDetectedAtDesc(sessionId);
    }

    public List<EmergencyAlert> emergencyAlerts(Long userId) {
        return emergencyAlertRepository
                .findByEventSessionUserUserIdOrderByTriggeredAtDesc(userId);
    }

    private User getUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
    }
}
