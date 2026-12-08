package com.drivesafe.dto;

public record StartSessionResponse(
        Long sessionId,
        String status,
        String message
) {}
