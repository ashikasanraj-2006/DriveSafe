package com.drivesafe.dto;

import java.time.LocalDate;

public record UserProfileResponse(
        Long userId,
        String fullName,
        String name,
        String email,
        String phone,
        String gender,
        LocalDate dateOfBirth,
        boolean active,
        String emergencyContactName,
        String relationship,
        String emergencyPhone,
        EmergencyContactDto emergencyContact
) {
    public record EmergencyContactDto(
            String name,
            String contactName,
            String relationship,
            String phone,
            String phoneNumber
    ) {}
}
