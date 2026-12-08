package com.drivesafe.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "alert_responses")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class AlertResponse {

    public enum FinalStatus { WAITING, STOPPED_BY_DRIVER, TIMEOUT, CRITICAL }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "response_id")
    private Long responseId;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "event_id", nullable = false, unique = true)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "session"})
    private DrowsinessEvent event;

    @Column(name = "buzzer_started_at", nullable = false)
    private LocalDateTime buzzerStartedAt;

    @Column(name = "response_deadline", nullable = false)
    private LocalDateTime responseDeadline;

    @Column(name = "driver_responded", nullable = false)
    private boolean driverResponded;

    @Column(name = "responded_at")
    private LocalDateTime respondedAt;

    @Column(name = "response_time_seconds")
    private Double responseTimeSeconds;

    @Enumerated(EnumType.STRING)
    @Column(name = "final_status", nullable = false)
    private FinalStatus finalStatus = FinalStatus.WAITING;

    public Long getResponseId() { return responseId; }
    public DrowsinessEvent getEvent() { return event; }
    public void setEvent(DrowsinessEvent event) { this.event = event; }
    public LocalDateTime getBuzzerStartedAt() { return buzzerStartedAt; }
    public void setBuzzerStartedAt(LocalDateTime value) { buzzerStartedAt = value; }
    public LocalDateTime getResponseDeadline() { return responseDeadline; }
    public void setResponseDeadline(LocalDateTime value) { responseDeadline = value; }
    public boolean isDriverResponded() { return driverResponded; }
    public void setDriverResponded(boolean value) { driverResponded = value; }
    public LocalDateTime getRespondedAt() { return respondedAt; }
    public void setRespondedAt(LocalDateTime value) { respondedAt = value; }
    public Double getResponseTimeSeconds() { return responseTimeSeconds; }
    public void setResponseTimeSeconds(Double value) { responseTimeSeconds = value; }
    public FinalStatus getFinalStatus() { return finalStatus; }
    public void setFinalStatus(FinalStatus value) { finalStatus = value; }
}
