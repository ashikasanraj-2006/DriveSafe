package com.drivesafe.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record RegisterRequest(

        @NotBlank
        @Size(max = 100)
        String fullName,

        // OPTIONAL - lekin phone bhi na ho to email required
        @Email
        @Size(max = 150)
        String email,

        // OPTIONAL - lekin email bhi na ho to phone required
        @Pattern(regexp = "^[0-9]{10,15}$")
        String phone,

        @NotBlank
        @Size(min = 8, max = 100)
        String password,

        @NotBlank
        @Size(min = 8, max = 100)
        String confirmPassword,

        String gender,

        LocalDate dateOfBirth,

        @NotBlank
        @Size(max = 100)
        String emergencyContactName,

        @NotBlank
        @Size(max = 50)
        String relationship,

        @NotBlank
        @Pattern(regexp = "^[0-9]{10,15}$")
        String emergencyPhone
) {}