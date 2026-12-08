package com.drivesafe.repository;

import com.drivesafe.entity.EmergencyContact;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EmergencyContactRepository
        extends JpaRepository<EmergencyContact, Long> {

    List<EmergencyContact> findByUser_UserId(Long userId);

    Optional<EmergencyContact> findFirstByUser_UserIdAndPrimaryTrue(Long userId);
}