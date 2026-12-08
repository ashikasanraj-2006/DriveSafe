package com.drivesafe.dto;

public record AccidentDispatchResponse(
        Long accidentId,
        String status,
        String driverName,
        String driverPhone,
        LocationInfo accidentLocation,
        ContactInfo emergencyContact,
        FacilityDispatch nearestHospital,
        FacilityDispatch nearestPoliceStation,
        String dispatchedAt
) {
    public record LocationInfo(
            Double latitude,
            Double longitude,
            String address,
            String mapUrl
    ) {}

    public record ContactInfo(
            String contactName,
            String phoneNumber,
            String relationship
    ) {}

    public record FacilityDispatch(
            String name,
            String type,
            Double distanceKm,
            String phoneNumber,
            String address,
            String dispatchStatus,
            String messageSent
    ) {}
}
