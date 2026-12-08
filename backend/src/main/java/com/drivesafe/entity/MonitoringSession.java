package com.drivesafe.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "monitoring_sessions")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class MonitoringSession {

    public enum Status { ACTIVE, COMPLETED, CANCELLED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "session_id")
    private Long sessionId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    @JsonIgnore
    private User user;

    @Column(name = "started_at", nullable = false)
    private LocalDateTime startedAt;

    @Column(name = "ended_at")
    private LocalDateTime endedAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status = Status.ACTIVE;

    @Column(name = "total_drowsiness_events", nullable = false)
    private int totalDrowsinessEvents;

    @Column(name = "total_emergency_alerts", nullable = false)
    private int totalEmergencyAlerts;

    @PrePersist
    void prePersist() {
        startedAt = LocalDateTime.now();
    }

    public Long getSessionId() { return sessionId; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public LocalDateTime getStartedAt() { return startedAt; }
    public LocalDateTime getEndedAt() { return endedAt; }
    public void setEndedAt(LocalDateTime endedAt) { this.endedAt = endedAt; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
    public int getTotalDrowsinessEvents() { return totalDrowsinessEvents; }
    public void setTotalDrowsinessEvents(int value) { totalDrowsinessEvents = value; }
    public int getTotalEmergencyAlerts() { return totalEmergencyAlerts; }
    public void setTotalEmergencyAlerts(int value) { totalEmergencyAlerts = value; }
}
