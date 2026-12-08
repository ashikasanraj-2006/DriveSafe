package com.drivesafe.controller;

import com.drivesafe.dto.UserProfileResponse;
import com.drivesafe.entity.EmergencyContact;
import com.drivesafe.entity.User;
import com.drivesafe.repository.EmergencyContactRepository;
import com.drivesafe.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserRepository userRepository;
    private final EmergencyContactRepository emergencyContactRepository;

    public UserController(
            UserRepository userRepository,
            EmergencyContactRepository emergencyContactRepository) {
        this.userRepository = userRepository;
        this.emergencyContactRepository = emergencyContactRepository;
    }

    @GetMapping("/me")
    public ResponseEntity<UserProfileResponse> getCurrentUser(Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        EmergencyContact contact = emergencyContactRepository
                .findFirstByUser_UserIdAndPrimaryTrue(userId)
                .orElse(null);

        UserProfileResponse.EmergencyContactDto contactDto = null;
        String contactName = null;
        String relationship = null;
        String emergencyPhone = null;
        if (contact != null) {
            contactName = contact.getContactName();
            relationship = contact.getRelationship();
            emergencyPhone = contact.getPhoneNumber();
            contactDto = new UserProfileResponse.EmergencyContactDto(
                    contact.getContactName(),
                    contact.getContactName(),
                    contact.getRelationship(),
                    contact.getPhoneNumber(),
                    contact.getPhoneNumber()
            );
        }

        UserProfileResponse response = new UserProfileResponse(
                user.getUserId(),
                user.getFullName(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getGender(),
                user.getDateOfBirth(),
                user.isActive(),
                contactName,
                relationship,
                emergencyPhone,
                contactDto
        );

        return ResponseEntity.ok(response);
    }
}