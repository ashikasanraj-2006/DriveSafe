package com.drivesafe.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "notification_logs")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class NotificationLog {

    public enum NotificationType { SMS, CALL }
    public enum Status { PENDING, SENT, FAILED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "notification_id")
    private Long notificationId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "alert_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "event", "contact"})
    private EmergencyAlert alert;

    @Enumerated(EnumType.STRING)
    @Column(name = "notification_type", nullable = false)
    private NotificationType notificationType;

    @Column(name = "phone_number", nullable = false, length = 15)
    private String phoneNumber;

    @Column(name = "provider_response", columnDefinition = "TEXT")
    private String providerResponse;

    @Column(name = "provider_message_id", length = 150)
    private String providerMessageId;

    @Column(name = "sent_at")
    private LocalDateTime sentAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status = Status.PENDING;

    public Long getNotificationId() { return notificationId; }
    public void setAlert(EmergencyAlert value) { alert = value; }
    public void setNotificationType(NotificationType value) { notificationType = value; }
    public void setPhoneNumber(String value) { phoneNumber = value; }
    public void setProviderResponse(String value) { providerResponse = value; }
    public void setProviderMessageId(String value) { providerMessageId = value; }
    public void setSentAt(LocalDateTime value) { sentAt = value; }
    public void setStatus(Status value) { status = value; }
}
