package com.drivesafe.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(

        @NotBlank
        String loginId,

        @NotBlank
        @Size(min = 8, max = 100)
        String password

) {}