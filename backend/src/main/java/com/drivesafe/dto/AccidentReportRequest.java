package com.drivesafe.dto;

public record AccidentReportRequest(
        Double latitude,
        Double longitude,
        String address,
        Long sessionId,
        String severity,
        String notes
) {}
