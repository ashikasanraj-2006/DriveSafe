package com.drivesafe.service;

import com.drivesafe.entity.EmergencyAlert;
import com.drivesafe.entity.NotificationLog;
import com.drivesafe.repository.NotificationLogRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Base64;

@Service
public class NotificationService {

    private final NotificationLogRepository notificationLogRepository;

    private final HttpClient httpClient = HttpClient.newHttpClient();

    @Value("${drivesafe.notifications.enabled:false}")
    private boolean notificationsEnabled;

    @Value("${drivesafe.notifications.twilio.account-sid:}")
    private String twilioAccountSid;

    @Value("${drivesafe.notifications.twilio.auth-token:}")
    private String twilioAuthToken;

    @Value("${drivesafe.notifications.twilio.from-number:}")
    private String twilioFromNumber;

    public NotificationService(
            NotificationLogRepository notificationLogRepository) {

        this.notificationLogRepository = notificationLogRepository;
    }

    /**
     * Sends the notification according to the EmergencyAlert type.
     *
     * SMS          -> SMS only
     * CALL         -> Phone call only
     * SMS_AND_CALL -> SMS + phone call
     */
    public void sendEmergencyNotifications(EmergencyAlert alert) {

        if (alert == null) {
            throw new IllegalArgumentException("Emergency alert cannot be null");
        }

        if (alert.getContact() == null) {
            throw new IllegalArgumentException(
                    "Emergency contact is required");
        }

        String phone = alert.getContact().getPhoneNumber();

        if (phone == null || phone.isBlank()) {
            throw new IllegalArgumentException(
                    "Emergency contact phone number is missing");
        }

        /*
         * Local testing mode.
         * No real SMS or phone call will be made.
         */
        if (!notificationsEnabled) {

            EmergencyAlert.AlertType type = alert.getAlertType();

            if (type == EmergencyAlert.AlertType.SMS
                    || type == EmergencyAlert.AlertType.SMS_AND_CALL) {

                createLog(
                        alert,
                        NotificationLog.NotificationType.SMS,
                        "LOCAL TEST MODE: SMS would be sent to " + phone
                );
            }

            if (type == EmergencyAlert.AlertType.CALL
                    || type == EmergencyAlert.AlertType.SMS_AND_CALL) {

                createLog(
                        alert,
                        NotificationLog.NotificationType.CALL,
                        "LOCAL TEST MODE: Call would be made to " + phone
                );
            }

            alert.setStatus(EmergencyAlert.Status.SENT);
            return;
        }

        /*
         * Real Twilio configuration is required.
         */
        requireTwilioConfiguration();

        EmergencyAlert.AlertType alertType = alert.getAlertType();

        try {

            /*
             * SMS
             */
            if (alertType == EmergencyAlert.AlertType.SMS
                    || alertType == EmergencyAlert.AlertType.SMS_AND_CALL) {

                sendSms(alert, phone);
            }

            /*
             * Phone Call
             */
            if (alertType == EmergencyAlert.AlertType.CALL
                    || alertType == EmergencyAlert.AlertType.SMS_AND_CALL) {

                sendCall(alert, phone);
            }

            /*
             * If everything reached this point,
             * mark the emergency alert as sent.
             */
            alert.setStatus(EmergencyAlert.Status.SENT);

        } catch (Exception exception) {

            alert.setStatus(EmergencyAlert.Status.FAILED);

            createLog(
                    alert,
                    NotificationLog.NotificationType.SMS,
                    "Emergency notification failed: "
                            + exception.getMessage()
            );
        }
    }

    /**
     * Sends SMS using Twilio Messages API.
     */
    private void sendSms(
            EmergencyAlert alert,
            String phone) throws Exception {

        String endpoint =
                "https://api.twilio.com/2010-04-01/Accounts/"
                        + twilioAccountSid
                        + "/Messages.json";

        String body =
                formValue("To", phone)
                        + "&"
                        + formValue("From", twilioFromNumber)
                        + "&"
                        + formValue("Body", alert.getMessage());

        HttpRequest request =
                HttpRequest.newBuilder(URI.create(endpoint))
                        .header(
                                "Authorization",
                                "Basic " + createTwilioCredentials()
                        )
                        .header(
                                "Content-Type",
                                "application/x-www-form-urlencoded"
                        )
                        .POST(
                                HttpRequest.BodyPublishers.ofString(body)
                        )
                        .build();

        HttpResponse<String> response =
                httpClient.send(
                        request,
                        HttpResponse.BodyHandlers.ofString()
                );

        if (response.statusCode() < 200
                || response.statusCode() >= 300) {

            createLog(
                    alert,
                    NotificationLog.NotificationType.SMS,
                    "Twilio SMS failed. HTTP "
                            + response.statusCode()
                            + " - "
                            + response.body()
            );

            throw new IllegalStateException(
                    "Twilio SMS failed with HTTP "
                            + response.statusCode()
            );
        }

        createLog(
                alert,
                NotificationLog.NotificationType.SMS,
                "SMS sent by Twilio to " + phone
        );
    }

    /**
     * Makes an automatic phone call using Twilio Voice API.
     *
     * Twilio will request the TwiML URL and speak the emergency message.
     */
    private void sendCall(
            EmergencyAlert alert,
            String phone) throws Exception {

        String endpoint =
                "https://api.twilio.com/2010-04-01/Accounts/"
                        + twilioAccountSid
                        + "/Calls.json";
        String spokenMessage =
                "Drive Safe emergency alert. "
                        + "The driver may be drowsy or unresponsive. "
                        + "Please contact the driver immediately.";


        /*
         * Twilio uses the "Url" parameter for the instructions
         * that should be executed during the call.
         *
         * This URL must be publicly accessible.
         */
        String twimlUrl =
                "https://handler.twilio.com/twiml/EHXXXXXXXXXXXXXXXXXXXXXXXX";

        String body =
                formValue("To", phone)
                        + "&"
                        + formValue("From", twilioFromNumber)
                        + "&"
                        + formValue("Url", twimlUrl);

        HttpRequest request =
                HttpRequest.newBuilder(URI.create(endpoint))
                        .header(
                                "Authorization",
                                "Basic " + createTwilioCredentials()
                        )
                        .header(
                                "Content-Type",
                                "application/x-www-form-urlencoded"
                        )
                        .POST(
                                HttpRequest.BodyPublishers.ofString(body)
                        )
                        .build();

        HttpResponse<String> response =
                httpClient.send(
                        request,
                        HttpResponse.BodyHandlers.ofString()
                );

        if (response.statusCode() < 200
                || response.statusCode() >= 300) {

            createLog(
                    alert,
                    NotificationLog.NotificationType.CALL,
                    "Twilio call failed. HTTP "
                            + response.statusCode()
                            + " - "
                            + response.body()
            );

            throw new IllegalStateException(
                    "Twilio call failed with HTTP "
                            + response.statusCode()
            );
        }

        createLog(
                alert,
                NotificationLog.NotificationType.CALL,
                "Automatic emergency call initiated by Twilio to "
                        + phone
        );
    }

    /**
     * Creates Twilio Basic Authentication credentials.
     */
    private String createTwilioCredentials() {

        return Base64.getEncoder().encodeToString(
                (
                        twilioAccountSid
                                + ":"
                                + twilioAuthToken
                ).getBytes(StandardCharsets.UTF_8)
        );
    }

    /**
     * Validates Twilio configuration.
     */
    private void requireTwilioConfiguration() {

        if (twilioAccountSid == null
                || twilioAccountSid.isBlank()
                || twilioAuthToken == null
                || twilioAuthToken.isBlank()
                || twilioFromNumber == null
                || twilioFromNumber.isBlank()) {

            throw new IllegalStateException(
                    "Twilio account SID, auth token, "
                            + "and from number are required"
            );
        }
    }

    /**
     * URL-encodes a form parameter.
     */
    private String formValue(
            String name,
            String value) {

        return URLEncoder.encode(
                name,
                StandardCharsets.UTF_8
        )
                + "="
                + URLEncoder.encode(
                value == null ? "" : value,
                StandardCharsets.UTF_8
        );
    }

    /**
     * Saves notification history in database.
     */
    private void createLog(
            EmergencyAlert alert,
            NotificationLog.NotificationType type,
            String response) {

        NotificationLog log = new NotificationLog();

        log.setAlert(alert);
        log.setNotificationType(type);
        log.setPhoneNumber(
                alert.getContact().getPhoneNumber()
        );
        log.setProviderResponse(response);
        log.setSentAt(LocalDateTime.now());
        log.setStatus(NotificationLog.Status.SENT);

        notificationLogRepository.save(log);
    }
}