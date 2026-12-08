package com.drivesafe.service;

import com.drivesafe.dto.AccidentDispatchResponse;
import com.drivesafe.dto.AccidentReportRequest;
import com.drivesafe.entity.EmergencyContact;
import com.drivesafe.entity.User;
import com.drivesafe.repository.EmergencyContactRepository;
import com.drivesafe.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;

@Service
public class AccidentDispatchService {

    private final UserRepository userRepository;
    private final EmergencyContactRepository emergencyContactRepository;

    public AccidentDispatchService(
            UserRepository userRepository,
            EmergencyContactRepository emergencyContactRepository) {
        this.userRepository = userRepository;
        this.emergencyContactRepository = emergencyContactRepository;
    }

    private record Facility(
            String name,
            String type,
            double lat,
            double lng,
            String phone,
            String address
    ) {}

    // Regional directory of Hospitals and Police Stations
    private static final List<Facility> HOSPITALS = List.of(
            new Facility("Apex Trauma Care and Multispeciality Hospital", "HOSPITAL", 23.5350, 87.2950, "+91 94340 11001", "NH-19 Bypass Road, Emergency Care Wing"),
            new Facility("LifeLine Emergency and Critical Care Hospital", "HOSPITAL", 23.5120, 87.3250, "+91 94340 11002", "City Center Main Road, Trauma Ward"),
            new Facility("City General Hospital and Trauma Center", "HOSPITAL", 23.5480, 87.3400, "+91 94340 11003", "Station Road, Emergency Block"),
            new Facility("Metro Trauma and Emergency Medical Services", "HOSPITAL", 23.4950, 87.2800, "+91 94340 11004", "Industrial Area Road, Casualty Unit"),
            new Facility("St. Jude Emergency Hospital and Ambulance Corps", "HOSPITAL", 23.5600, 87.3100, "+91 94340 11005", "Civil Lines Highway Corridor")
    );

    private static final List<Facility> POLICE_STATIONS = List.of(
            new Facility("Central Police Station and Traffic Control Room", "POLICE", 23.5280, 87.3050, "112 / +91 94340 22001", "Civil Lines Police Headquarters"),
            new Facility("Highway Patrol and Traffic Enforcement Unit", "POLICE", 23.5420, 87.2890, "112 / +91 94340 22002", "National Highway Outpost 4"),
            new Facility("City Kotwali Police Station", "POLICE", 23.5150, 87.3320, "112 / +91 94340 22003", "Sector 3 Law Enforcement Complex"),
            new Facility("South Division Police Station and PCR Dispatch", "POLICE", 23.4900, 87.2950, "112 / +91 94340 22004", "Ring Road Chowk Station"),
            new Facility("Industrial Zone Police Station", "POLICE", 23.5550, 87.3250, "112 / +91 94340 22005", "Bypass Police Post 8")
    );

    public AccidentDispatchResponse processAccidentDispatch(Long userId, AccidentReportRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        EmergencyContact contact = emergencyContactRepository
                .findFirstByUser_UserIdAndPrimaryTrue(userId)
                .orElseGet(() -> emergencyContactRepository
                        .findByUser_UserId(userId)
                        .stream()
                        .findFirst()
                        .orElse(null));

        String driverName = user.getFullName() != null ? user.getFullName() : "Driver";
        String driverPhone = user.getPhone() != null ? user.getPhone() : user.getEmail();

        String contactName = contact != null ? contact.getContactName() : "Emergency Contact";
        String contactPhone = contact != null ? contact.getPhoneNumber() : "Not configured";
        String relationship = contact != null && contact.getRelationship() != null && !contact.getRelationship().isBlank()
                ? contact.getRelationship()
                : "Emergency Contact";

        double lat = request != null && request.latitude() != null ? request.latitude() : 23.520448;
        double lng = request != null && request.longitude() != null ? request.longitude() : 87.311928;
        String address = request != null && request.address() != null && !request.address().isBlank()
                ? request.address()
                : "Near NH-19 Highway Corridor";

        String mapUrl = String.format("https://maps.google.com/?q=%.6f,%.6f", lat, lng);

        // Calculate nearest hospital
        Facility nearestHospital = findNearest(HOSPITALS, lat, lng);
        double hospitalDistance = roundDistance(calculateDistanceKm(lat, lng, nearestHospital.lat(), nearestHospital.lng()));

        // Calculate nearest police station
        Facility nearestPolice = findNearest(POLICE_STATIONS, lat, lng);
        double policeDistance = roundDistance(calculateDistanceKm(lat, lng, nearestPolice.lat(), nearestPolice.lng()));

        String hospitalMessage = String.format(
                "CRITICAL ACCIDENT ALERT! Vehicle accident at: %s (%s). Driver: %s. Registered Emergency Contact: %s (Relationship: %s). Immediate ambulance dispatch required.",
                mapUrl, address, driverName, contactPhone, relationship
        );

        String policeMessage = String.format(
                "POLICE EMERGENCY DISPATCH! Vehicle accident at: %s (%s). Driver: %s. Registered Emergency Contact: %s (Relationship: %s). Immediate PCR unit dispatch required.",
                mapUrl, address, driverName, contactPhone, relationship
        );

        String now = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));

        long accidentId = System.currentTimeMillis();

        return new AccidentDispatchResponse(
                accidentId,
                "DISPATCHED",
                driverName,
                driverPhone,
                new AccidentDispatchResponse.LocationInfo(lat, lng, address, mapUrl),
                new AccidentDispatchResponse.ContactInfo(contactName, contactPhone, relationship),
                new AccidentDispatchResponse.FacilityDispatch(
                        nearestHospital.name(),
                        "TRAUMA CARE AND AMBULANCE",
                        hospitalDistance,
                        nearestHospital.phone(),
                        nearestHospital.address(),
                        "DISPATCHED",
                        hospitalMessage
                ),
                new AccidentDispatchResponse.FacilityDispatch(
                        nearestPolice.name(),
                        "POLICE CONTROL ROOM AND PCR",
                        policeDistance,
                        nearestPolice.phone(),
                        nearestPolice.address(),
                        "DISPATCHED",
                        policeMessage
                ),
                now
        );
    }

    private Facility findNearest(List<Facility> facilities, double lat, double lng) {
        return facilities.stream()
                .min(Comparator.comparingDouble(f -> calculateDistanceKm(lat, lng, f.lat(), f.lng())))
                .orElse(facilities.get(0));
    }

    private double calculateDistanceKm(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371; // Earth radius in km
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    private double roundDistance(double value) {
        return Math.round(value * 10.0) / 10.0;
    }
}
