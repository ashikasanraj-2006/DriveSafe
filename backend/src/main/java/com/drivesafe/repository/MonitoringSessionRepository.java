package com.drivesafe.repository;

import com.drivesafe.entity.MonitoringSession;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface MonitoringSessionRepository extends JpaRepository<MonitoringSession, Long> {
    Optional<MonitoringSession> findBySessionIdAndUserUserId(Long sessionId, Long userId);
    List<MonitoringSession> findByUserUserIdOrderByStartedAtDesc(Long userId);
    boolean existsByUserUserIdAndStatus(Long userId, MonitoringSession.Status status);
}
