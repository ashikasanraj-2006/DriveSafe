package com.drivesafe.service;

import com.twilio.rest.api.v2010.account.Message;
import com.twilio.type.PhoneNumber;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class TwilioSmsService {

    @Value("${drivesafe.notifications.twilio.from-number:}")
    private String twilioPhoneNumber;

    public String sendEmergencySms(String emergencyPhone) {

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

        String messageBody =
                "DRIVESAFE EMERGENCY ALERT! " +
                        "The driver may be drowsy or unresponsive. " +
                        "Please contact the driver immediately.";

        Message message = Message.creator(
                new PhoneNumber(emergencyPhone),
                new PhoneNumber(twilioPhoneNumber),
                messageBody
        ).create();

        return message.getSid();
    }
}