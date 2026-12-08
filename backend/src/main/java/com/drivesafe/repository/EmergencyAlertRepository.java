package com.drivesafe.repository;

import com.drivesafe.entity.EmergencyAlert;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EmergencyAlertRepository extends JpaRepository<EmergencyAlert, Long> {
    List<EmergencyAlert> findByEventSessionUserUserIdOrderByTriggeredAtDesc(Long userId);
}
