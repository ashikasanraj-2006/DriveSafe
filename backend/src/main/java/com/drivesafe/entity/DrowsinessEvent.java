package com.drivesafe.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "drowsiness_events")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class DrowsinessEvent {

    public enum Severity { WARNING, CRITICAL }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "event_id")
    private Long eventId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "session_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "user"})
    private MonitoringSession session;

    @Column(name = "eye_closed_duration", nullable = false)
    private double eyeClosedDuration;

    @Column(name = "detected_at", nullable = false)
    private LocalDateTime detectedAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Severity severity = Severity.WARNING;

    @Column(name = "buzzer_started", nullable = false)
    private boolean buzzerStarted;

    @Column(name = "buzzer_started_at")
    private LocalDateTime buzzerStartedAt;

    @PrePersist
    void prePersist() {
        detectedAt = LocalDateTime.now();
    }

    public Long getEventId() { return eventId; }
    public MonitoringSession getSession() { return session; }
    public void setSession(MonitoringSession session) { this.session = session; }
    public double getEyeClosedDuration() { return eyeClosedDuration; }
    public void setEyeClosedDuration(double value) { eyeClosedDuration = value; }
    public LocalDateTime getDetectedAt() { return detectedAt; }
    public Severity getSeverity() { return severity; }
    public void setSeverity(Severity severity) { this.severity = severity; }
    public boolean isBuzzerStarted() { return buzzerStarted; }
    public void setBuzzerStarted(boolean value) { buzzerStarted = value; }
    public LocalDateTime getBuzzerStartedAt() { return buzzerStartedAt; }
    public void setBuzzerStartedAt(LocalDateTime value) { buzzerStartedAt = value; }
}
