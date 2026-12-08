package com.drivesafe.service;

import com.drivesafe.entity.EmergencyContact;
import com.drivesafe.repository.EmergencyContactRepository;
import org.springframework.stereotype.Service;

@Service
public class EmergencyAlertService {

    private final EmergencyContactRepository emergencyContactRepository;
    private final TwilioSmsService twilioSmsService;

    public EmergencyAlertService(
            EmergencyContactRepository emergencyContactRepository,
            TwilioSmsService twilioSmsService) {

        this.emergencyContactRepository = emergencyContactRepository;
        this.twilioSmsService = twilioSmsService;
    }

    public String sendEmergencyAlert(Long userId) {

        EmergencyContact contact =
                emergencyContactRepository
                        .findFirstByUser_UserIdAndPrimaryTrue(userId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Primary emergency contact not found"
                                ));

        String emergencyNumber = contact.getPhoneNumber();

        return twilioSmsService.sendEmergencySms(emergencyNumber);
    }
}