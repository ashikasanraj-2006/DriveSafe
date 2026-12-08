package com.drivesafe.dto;

public record RegisterResponse(
        Long userId,
        String name,
        String email,
        String message
) {}
