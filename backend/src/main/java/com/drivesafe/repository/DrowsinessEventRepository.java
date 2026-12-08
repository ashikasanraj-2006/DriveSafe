package com.drivesafe.repository;

import com.drivesafe.entity.DrowsinessEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface DrowsinessEventRepository extends JpaRepository<DrowsinessEvent, Long> {
    Optional<DrowsinessEvent> findByEventIdAndSessionUserUserId(Long eventId, Long userId);
    List<DrowsinessEvent> findBySessionSessionIdOrderByDetectedAtDesc(Long sessionId);
}
