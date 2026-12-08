package com.drivesafe.controller;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TwilioVoiceController {

    @PostMapping(
            value = "/api/twilio/voice",
            produces = MediaType.APPLICATION_XML_VALUE
    )
    public String emergencyVoice() {

        return """
                <?xml version="1.0" encoding="UTF-8"?>
                <Response>
                    <Say voice="alice">
                        Drive Safe emergency alert.
                        The driver may be drowsy or unresponsive.
                        Please contact the driver immediately.
                    </Say>
                </Response>
                """;
    }
}