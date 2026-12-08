# DriveSafe – Real-Time Driver Safety Monitoring System

DriveSafe is an end-to-end driver safety application designed to improve road safety through real-time driver monitoring and drowsiness detection. The system uses computer vision to monitor driver alertness and provides emergency alerts when potentially dangerous situations are detected.

The project combines a React frontend, Spring Boot backend, MySQL database, and Python-based drowsiness detection using OpenCV and MediaPipe.

## Technologies Used

### Frontend
- React.js
- Vite
- JavaScript
- HTML5
- CSS3

### Backend
- Java 21
- Spring Boot
- Spring Security
- Spring Data JPA
- JWT Authentication
- Maven

### Database
- MySQL

### Drowsiness Detection
- Python
- OpenCV
- MediaPipe
- Eye Aspect Ratio (EAR)

## Project Structure

```text
DriveSafe/
│
├── backend/
│   ├── src/
│   │   └── main/
│   │       └── java/com/drivesafe/
│   │           ├── config/
│   │           ├── controller/
│   │           ├── dto/
│   │           ├── entity/
│   │           ├── exception/
│   │           ├── repository/
│   │           ├── security/
│   │           └── service/
│   ├── pom.xml
│   └── mvnw
│
├── python_detector/
│   ├── drowsiness_detector.py
│   ├── requirements.txt
│   └── README.md
│
├── public/
│
├── src/
│   ├── assets/
│   ├── pages/
│   ├── services/
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
│
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

## Key Features

- Real-time driver monitoring
- Drowsiness detection using Computer Vision
- Eye Aspect Ratio (EAR)-based eye monitoring
- User registration and login
- JWT-based authentication
- Driver monitoring dashboard
- Monitoring session management
- Emergency alert generation
- Emergency contact notifications
- Backend API integration

## Prerequisites

Make sure the following are installed:

1. Node.js (v18 or later)
2. Java JDK 21 or later
3. MySQL Server
4. Python 3
5. Git

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/ashikasanraj-2006/DriveSafe.git
cd DriveSafe
```

### 2. Frontend Setup

Install the required dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Frontend will be available at:

```text
http://localhost:5173
```

### 3. Backend Setup

Configure your MySQL database and application credentials locally.

Navigate to the backend directory:

```bash
cd backend
```

Run the Spring Boot application:

```bash
.\mvnw.cmd spring-boot:run
```

Backend will be available at:

```text
http://localhost:8080
```

### 4. Python Detector Setup

Navigate to the Python detector directory:

```bash
cd python_detector
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Run the detection module:

```bash
python drowsiness_detector.py
```

## Security Configuration

- Configure database credentials locally.
- Use a secure JWT secret.
- Configure notification credentials if Twilio integration is required.
- Do not upload passwords, API tokens, or other sensitive credentials to GitHub.

## Project Objective

The main objective of DriveSafe is to support safer driving by monitoring driver alertness in real time, detecting signs of drowsiness, and triggering appropriate alerts to help reduce the risk of road accidents.
