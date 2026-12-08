package com.drivesafe.config;

import com.twilio.Twilio;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

@Configuration
public class TwilioConfig {

    @Value("${drivesafe.notifications.twilio.account-sid:}")
    private String accountSid;

    @Value("${drivesafe.notifications.twilio.auth-token:}")
    private String authToken;

    @PostConstruct
    public void initTwilio() {

        if (accountSid == null || accountSid.isBlank()
                || authToken == null || authToken.isBlank()) {

            System.out.println("Twilio credentials are not configured.");
            return;
        }

        Twilio.init(accountSid, authToken);

        System.out.println("Twilio initialized successfully.");
    }
}