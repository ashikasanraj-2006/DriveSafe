# DriveSafe Backend

Spring Boot + MySQL backend for DriveSafe.

## Stack
- Java 25
- Spring Boot 3.5.4
- Spring Data JPA
- Spring Security
- JWT
- BCrypt
- MySQL
- Maven

## 1. Create database

Run your DriveSafe MySQL schema in MySQL Workbench:

```sql
CREATE DATABASE drivesafe_db;
```

Or run the complete SQL supplied with the project.

## 2. Configure MySQL

Open:

`src/main/resources/application.properties`

Change:

```properties
spring.datasource.username=root
spring.datasource.password=YOUR_MYSQL_PASSWORD
```

## 3. Run

From project root:

```bash
mvn clean spring-boot:run
```

Backend:

`http://localhost:8080`

## 4. Register

POST:

`/api/auth/register`

JSON:

```json
{
  "fullName": "Sumit Kumar",
  "email": "sumit@gmail.com",
  "phone": "9876543210",
  "password": "Sumit@123",
  "confirmPassword": "Sumit@123",
  "emergencyContactName": "Rahul Kumar",
  "relationship": "Brother",
  "emergencyPhone": "9123456780"
}
```

## 5. Login

POST:

`/api/auth/login`

```json
{
  "email": "sumit@gmail.com",
  "password": "Sumit@123"
}
```

Copy the returned JWT token.

For protected APIs send:

```http
Authorization: Bearer YOUR_TOKEN
```

## 6. Start monitoring

POST:

`/api/monitoring/start`

## 7. Send drowsiness event

POST:

`/api/monitoring/drowsiness`

```json
{
  "sessionId": 1,
  "eyeClosedDuration": 1.35
}
```

This creates the warning event and a 10-second response window.

## 8. Driver presses STOP

POST:

`/api/monitoring/events/1/respond`

If called within 10 seconds, the event becomes:

`STOPPED_BY_DRIVER`

No emergency escalation is made.

## 9. Driver does not respond

After the 10-second deadline:

POST:

`/api/monitoring/events/1/critical`

This changes the event to CRITICAL and creates an SMS_AND_CALL emergency alert for the user's primary emergency contact.

By default:

```properties
drivesafe.notifications.enabled=false
```

so local testing only writes notification logs. It does NOT call a real phone.

A real SMS/voice provider must be configured before enabling real emergency communication.

## Important architecture

Python/OpenCV/MediaPipe should detect eye closure and call:

`POST /api/monitoring/drowsiness`

The React app/device should play the buzzer and provide the 10-second STOP button.

Spring Boot is responsible for authentication, database storage, session/event state, escalation, and notification-provider integration.
