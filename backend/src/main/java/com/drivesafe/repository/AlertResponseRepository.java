package com.drivesafe.repository;

import com.drivesafe.entity.AlertResponse;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface AlertResponseRepository extends JpaRepository<AlertResponse, Long> {
    Optional<AlertResponse> findByEventEventIdAndEventSessionUserUserId(Long eventId, Long userId);
    List<AlertResponse> findByFinalStatusAndResponseDeadlineBefore(
            AlertResponse.FinalStatus finalStatus, LocalDateTime deadline);
}
