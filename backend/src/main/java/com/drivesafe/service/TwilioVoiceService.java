package com.drivesafe.service;

import com.twilio.rest.api.v2010.account.Call;
import com.twilio.type.PhoneNumber;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;

@Service
public class TwilioVoiceService {

    @Value("${drivesafe.notifications.twilio.from-number:}")
    private String twilioPhoneNumber;

    @Value("${drivesafe.notifications.twilio.voice-url:}")
    private String voiceUrl;

    public String makeEmergencyCall(String emergencyPhone) {

        if (twilioPhoneNumber == null || twilioPhoneNumber.isBlank()) {
            throw new IllegalStateException(
                    "Twilio FROM phone number is not configured"
            );
        }

        if (emergencyPhone == null || emergencyPhone.isBlank()) {
            throw new IllegalArgumentException(
                    "Emergency phone number is empty"
            );
        }

        if (voiceUrl == null || voiceUrl.isBlank()) {
            throw new IllegalStateException(
                    "Twilio voice URL is not configured"
            );
        }

        Call call = Call.creator(
                new PhoneNumber(emergencyPhone),
                new PhoneNumber(twilioPhoneNumber),
                URI.create(voiceUrl)
        ).create();

        return call.getSid();
    }
}