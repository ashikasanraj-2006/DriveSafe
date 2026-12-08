# DriveSafe Python AI Drowsiness Detector (OpenCV + MediaPipe)

This module provides a standalone desktop application for real-time driver drowsiness detection using **OpenCV** and **MediaPipe Face Mesh**. It communicates directly with the DriveSafe Spring Boot backend REST API.

---

## 📋 Features

- 👤 **Real-Time Face Mesh Tracking**: Detects 468 facial landmarks.
- 👁️ **Eye Landmark & EAR Extraction**: Calculates Eye Aspect Ratio (EAR) continuously.
- 😴 **1-Second Drowsiness Alarm**: Eyes closed continuously $\ge 1.0$s triggers an audio alarm buzzer.
- 🔊 **Continuous Buzzer Loop**: Alarm stays active while driver is asleep/unresponsive.
- 👀 **Auto-Alarm Off**: Eyes reopen $\rightarrow$ buzzer alarm stops immediately and logs driver response.
- ⏱️ **10-Second Countdown Window**: Gives the driver 10s to respond before escalation.
- 🚨 **Spring Boot Critical Escalation**: After 10s without response, escalates to `CRITICAL` and triggers Twilio SMS + Voice Call alert to the registered emergency contact.
- 🗄️ **Database Persistence**: Records sessions, drowsiness events, alert responses, emergency alerts, and notification logs in MySQL (`drivesafe_db`).

---

## 🚀 Setup & Execution

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Run the Detector

#### Option A: Run with User Login (Auto-connects to Spring Boot API)
```bash
python drowsiness_detector.py --login user@example.com --password YourPassword
```

#### Option B: Run with JWT Token
```bash
python drowsiness_detector.py --token YOUR_JWT_TOKEN
```

#### Option C: Standalone Test Mode (No backend authentication needed)
```bash
python drowsiness_detector.py
```

### 3. Custom Arguments
- `--camera`: Webcam index (default: `0`).
- `--api-url`: Spring Boot API endpoint (default: `http://localhost:8080/api`).
- `--login`: DriveSafe account email/phone.
- `--password`: DriveSafe account password.
- `--token`: Direct JWT auth token.

---

## ⌨️ Controls
- `q` or `ESC`: Stop monitoring and safely close the application.
