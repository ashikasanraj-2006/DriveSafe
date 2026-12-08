package com.drivesafe.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

public record DrowsinessRequest(
        @NotNull Long sessionId,
        @DecimalMin("1.0") double eyeClosedDuration
) {}
