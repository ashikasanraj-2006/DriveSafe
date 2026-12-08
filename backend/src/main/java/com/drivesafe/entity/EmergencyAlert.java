package com.drivesafe.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "emergency_alerts")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class EmergencyAlert {

    public enum AlertType { SMS, CALL, SMS_AND_CALL }
    public enum Status { PENDING, SENT, FAILED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "alert_id")
    private Long alertId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "event_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "session"})
    private DrowsinessEvent event;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "contact_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "user"})
    private EmergencyContact contact;

    @Enumerated(EnumType.STRING)
    @Column(name = "alert_type", nullable = false)
    private AlertType alertType;

    @Column(columnDefinition = "TEXT")
    private String message;

    @Column(name = "triggered_at", nullable = false)
    private LocalDateTime triggeredAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status = Status.PENDING;

    @PrePersist
    void prePersist() {
        triggeredAt = LocalDateTime.now();
    }

    public Long getAlertId() { return alertId; }
    public DrowsinessEvent getEvent() { return event; }
    public void setEvent(DrowsinessEvent event) { this.event = event; }
    public EmergencyContact getContact() { return contact; }
    public void setContact(EmergencyContact contact) { this.contact = contact; }
    public AlertType getAlertType() { return alertType; }
    public void setAlertType(AlertType value) { alertType = value; }
    public String getMessage() { return message; }
    public void setMessage(String value) { message = value; }
    public LocalDateTime getTriggeredAt() { return triggeredAt; }
    public Status getStatus() { return status; }
    public void setStatus(Status value) { status = value; }
}
