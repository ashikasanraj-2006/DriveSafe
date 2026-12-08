# DriveSafe - AI-Powered Driver Safety Assistance System

DriveSafe is an end-to-end driver safety and drowsiness detection application featuring a **React (Vite)** frontend and a **Spring Boot (Java 21/24 + MySQL)** backend.

## Project Structure

```
drivesafe/
├── backend/                  # Spring Boot backend application
│   ├── src/main/java/com/drivesafe/
│   │   ├── config/           # Security & CORS configuration
│   │   ├── controller/       # Auth, User, Monitoring & Alert controllers
│   │   ├── dto/              # Request & Response DTOs
│   │   ├── entity/           # JPA Entities (User, Session, Events, Alerts, Contacts)
│   │   ├── repository/       # Spring Data JPA repositories
│   │   ├── security/         # JWT Authentication Filter & Service
│   │   └── service/          # AuthService, MonitoringService, NotificationService
│   ├── src/main/resources/
│   │   └── application.properties # Database connection & app configuration
│   └── pom.xml
├── src/                      # React frontend application
│   ├── assets/               # Images and icons
│   ├── pages/                # Login, Signup, Dashboard, Monitoring
│   ├── services/
│   │   └── api.js            # Unified API service communicating with Spring Boot
│   ├── App.jsx
│   └── main.jsx
├── package.json
└── vite.config.js
```

---

## Prerequisites

1. **MySQL Server** (running on port 3306 with database `drivesafe_db`)
2. **Java 21+** (JDK installed)
3. **Node.js** (v18+)

---

## How to Run

### 1. Start the Backend Server (Spring Boot)

From project root:
```bash
# Build the backend jar
npm run backend:build

# Start the Spring Boot backend on port 8080
npm run backend:start
```

Or run directly from the `backend/` directory:
```bash
cd backend
.\mvnw.cmd spring-boot:run
```

The backend starts at `http://localhost:8080`.

### 2. Start the Frontend (React + Vite)

From the project root:
```bash
npm run dev
```

The frontend will run at `http://localhost:5173`.

---

## Key Features & Connected API Endpoints

### 🔐 Authentication & Profile
- **Registration**: `POST /api/auth/register` (creates user & primary emergency contact)
- **Login**: `POST /api/auth/login` (generates JWT bearer token)
- **User Profile**: `GET /api/users/me` (loads user profile and emergency contact details)

### 🚗 Real-Time Driver Monitoring Lifecycle
- **Start Session**: `POST /api/monitoring/start` (initiates active monitoring session in database)
- **Drowsiness Event**: `POST /api/monitoring/drowsiness` (records drowsiness event and begins buzzer countdown)
- **Driver Alarm Response**: `POST /api/monitoring/events/{eventId}/respond` (records driver response and silences alarm)
- **Emergency Alert Escalation**: `POST /api/alerts/emergency` or `POST /api/monitoring/events/{eventId}/critical` (creates emergency alert and logs emergency SMS/call notifications for emergency contacts)
- **Stop Session**: `POST /api/monitoring/{sessionId}/stop` (marks session completed with session statistics)

