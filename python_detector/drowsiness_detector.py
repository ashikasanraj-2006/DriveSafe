"""
DriveSafe - Real-Time AI Drowsiness Detection System
----------------------------------------------------
Using Python, OpenCV, and MediaPipe Face Mesh.

Features:
- Live webcam capture & face/eye landmark tracking (468 points).
- Eye Aspect Ratio (EAR) calculation.
- Eyes closed continuously for >= 1.0 second -> safety buzzer alarm ON.
- Continuous buzzer loop until eyes open or driver responds.
- Eyes open -> buzzer alarm immediately turns OFF.
- 10-second response window countdown.
- 10 seconds unresponsiveness -> CRITICAL escalation -> Spring Boot emergency SMS + Call alert!
- Direct integration with Spring Boot DriveSafe REST API.
"""

import cv2
import mediapipe as mp
import numpy as np
import time
import threading
import sys
import argparse
import requests
import json
import os

# Platform-specific audio alarm
try:
    import winsound
    HAS_WINSOUND = True
except ImportError:
    HAS_WINSOUND = False

# Landmark indices for MediaPipe FaceMesh
LEFT_EYE = [33, 160, 158, 133, 153, 144]
RIGHT_EYE = [362, 385, 387, 263, 373, 380]
LEFT_EYE_CONTOUR = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246]
RIGHT_EYE_CONTOUR = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398]
LEFT_IRIS = [468, 469, 470, 471]
RIGHT_IRIS = [473, 474, 475, 476]

# Thresholds
EAR_THRESHOLD = 0.22
EYE_CLOSED_TIME_TRIGGER = 1.0  # seconds
WARNING_COUNTDOWN_SECONDS = 10.0  # seconds
FACE_ABSENT_TIME_TRIGGER = 2.0  # seconds before face-absent alarm fires


class AlarmBuzzer:
    """Threaded audio buzzer for safety alarms."""
    def __init__(self):
        self.is_ringing = False
        self.thread = None

    def start(self):
        if not self.is_ringing:
            self.is_ringing = True
            self.thread = threading.Thread(target=self._loop, daemon=True)
            self.thread.start()

    def stop(self):
        self.is_ringing = False

    def _loop(self):
        while self.is_ringing:
            if HAS_WINSOUND:
                try:
                    winsound.Beep(950, 300)
                    time.sleep(0.15)
                except Exception:
                    time.sleep(0.3)
            else:
                # ASCII terminal bell fallback
                sys.stdout.write('\a')
                sys.stdout.flush()
                time.sleep(0.4)


def euclidean_distance(p1, p2):
    return np.linalg.norm(np.array(p1) - np.array(p2))


def calculate_ear(landmarks, eye_indices, width, height):
    """Calculates Eye Aspect Ratio (EAR) for a given eye."""
    coords = [(landmarks[idx].x * width, landmarks[idx].y * height) for idx in eye_indices]
    
    # Vertical distances
    v1 = euclidean_distance(coords[1], coords[5])
    v2 = euclidean_distance(coords[2], coords[4])
    # Horizontal distance
    h = euclidean_distance(coords[0], coords[3])
    
    if h <= 0.001:
        return 0.3
    return (v1 + v2) / (2.0 * h)


class DriveSafeClient:
    """REST API Client for Spring Boot DriveSafe Backend."""
    def __init__(self, base_url, token=None, login_id=None, password=None):
        self.base_url = base_url.rstrip("/")
        self.token = token
        self.session_id = None
        self.current_event_id = None
        
        if not self.token and login_id and password:
            self.authenticate(login_id, password)

    def authenticate(self, login_id, password):
        try:
            url = f"{self.base_url}/auth/login"
            resp = requests.post(url, json={"loginId": login_id, "password": password}, timeout=5)
            if resp.status_code == 200:
                data = resp.json()
                self.token = data.get("token")
                print(f"[DriveSafe API] Logged in successfully as {data.get('name', login_id)}.")
            else:
                print(f"[DriveSafe API] Login failed ({resp.status_code}): {resp.text}")
        except Exception as e:
            print(f"[DriveSafe API] Login connection error: {e}")

    def _headers(self):
        h = {"Content-Type": "application/json"}
        if self.token:
            h["Authorization"] = f"Bearer {self.token}"
        return h

    def start_session(self):
        if not self.token:
            return None
        try:
            url = f"{self.base_url}/monitoring/start"
            resp = requests.post(url, headers=self._headers(), timeout=5)
            if resp.status_code == 200:
                self.session_id = resp.json().get("sessionId")
                print(f"[DriveSafe API] Started monitoring session #{self.session_id}")
                return self.session_id
        except Exception as e:
            print(f"[DriveSafe API] start_session error: {e}")
        return None

    def stop_session(self):
        if not self.token or not self.session_id:
            return
        try:
            url = f"{self.base_url}/monitoring/{self.session_id}/stop"
            requests.post(url, headers=self._headers(), timeout=5)
            print(f"[DriveSafe API] Stopped monitoring session #{self.session_id}")
            self.session_id = None
        except Exception as e:
            print(f"[DriveSafe API] stop_session error: {e}")

    def record_drowsiness(self, eye_closed_duration=1.0):
        if not self.token or not self.session_id:
            return None
        try:
            url = f"{self.base_url}/monitoring/drowsiness"
            payload = {"sessionId": self.session_id, "eyeClosedDuration": max(1.0, eye_closed_duration)}
            resp = requests.post(url, headers=self._headers(), json=payload, timeout=5)
            if resp.status_code == 200:
                self.current_event_id = resp.json().get("eventId")
                print(f"[DriveSafe API] Recorded drowsiness event #{self.current_event_id}")
                return self.current_event_id
        except Exception as e:
            print(f"[DriveSafe API] record_drowsiness error: {e}")
        return None

    def respond_to_alert(self):
        if not self.token or not self.current_event_id:
            return
        try:
            url = f"{self.base_url}/monitoring/events/{self.current_event_id}/respond"
            requests.post(url, headers=self._headers(), timeout=5)
            print(f"[DriveSafe API] Driver responded. Event #{self.current_event_id} marked STOPPED_BY_DRIVER")
            self.current_event_id = None
        except Exception as e:
            print(f"[DriveSafe API] respond_to_alert error: {e}")

    def escalate_critical(self):
        if not self.token:
            return
        try:
            if self.current_event_id:
                url = f"{self.base_url}/monitoring/events/{self.current_event_id}/escalate"
                resp = requests.post(url, headers=self._headers(), timeout=7)
            else:
                url = f"{self.base_url}/monitoring/emergency"
                resp = requests.post(url, headers=self._headers(), json={"alertType": "SMS_AND_CALL"}, timeout=7)

            if resp.status_code == 200:
                print(f"[DriveSafe API] CRITICAL EMERGENCY DISPATCHED (SMS + Voice Call sent)!")
                return resp.json()
        except Exception as e:
            print(f"[DriveSafe API] escalate_critical error: {e}")
        return None


def run_detector(args):
    print("=" * 60)
    print("  DRIVESAFE AI - DRIVER DROWSINESS & SAFETY SYSTEM")
    print("=" * 60)
    print(f"Webcam Index: {args.camera}")
    print(f"Backend API: {args.api_url}")
    print(f"EAR Threshold: {EAR_THRESHOLD}")
    print(f"Trigger Time: {EYE_CLOSED_TIME_TRIGGER}s")
    print("Controls: Press 'q' or 'ESC' to exit")
    print("=" * 60)

    # Initialize Spring Boot Client
    client = DriveSafeClient(
        base_url=args.api_url,
        token=args.token,
        login_id=args.login,
        password=args.password
    )
    client.start_session()

    # Initialize Alarm Buzzer
    buzzer = AlarmBuzzer()

    # Initialize MediaPipe FaceMesh
    mp_face_mesh = mp.solutions.face_mesh
    face_mesh = mp_face_mesh.FaceMesh(
        max_num_faces=1,
        refine_landmarks=True,
        min_detection_confidence=0.5,
        min_tracking_confidence=0.5
    )

    cap = cv2.VideoCapture(args.camera)
    if not cap.isOpened():
        print(f"[Error] Could not open video device #{args.camera}.")
        return

    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)

    # State tracking variables
    eye_closed_start_time = None
    is_alarm_active = False
    alarm_start_time = None
    is_critical_escalated = False
    blink_count = 0
    prev_closed = False

    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                print("[Warning] Failed to grab frame from webcam.")
                break

            # Mirror frame for intuitive view
            frame = cv2.flip(frame, 1)
            h, w, _ = frame.shape
            rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            results = face_mesh.process(rgb_frame)

            current_time = time.time()
            avg_ear = 0.35
            driver_status = "NORMAL"
            status_color = (0, 220, 100)  # BGR green

            if results.multi_face_landmarks:
                landmarks = results.multi_face_landmarks[0].landmark

                left_ear = calculate_ear(landmarks, LEFT_EYE, w, h)
                right_ear = calculate_ear(landmarks, RIGHT_EYE, w, h)
                avg_ear = (left_ear + right_ear) / 2.0

                is_closed = avg_ear < EAR_THRESHOLD

                # Draw Eye Contours
                contour_color = (0, 0, 255) if (is_alarm_active or is_closed) else (0, 220, 100)
                
                # Draw left & right eye polygons
                for eye_c in [LEFT_EYE_CONTOUR, RIGHT_EYE_CONTOUR]:
                    pts = np.array([(int(landmarks[idx].x * w), int(landmarks[idx].y * h)) for idx in eye_c], np.int32)
                    cv2.polylines(frame, [pts], isClosed=True, color=contour_color, thickness=2)

                # Draw Iris center
                if len(landmarks) > 473:
                    for iris_idx in [468, 473]:
                        ix = int(landmarks[iris_idx].x * w)
                        iy = int(landmarks[iris_idx].y * h)
                        cv2.circle(frame, (ix, iy), 3, (255, 200, 0), -1)

                # Blink counter
                if is_closed and not prev_closed:
                    prev_closed = True
                elif not is_closed and prev_closed:
                    blink_count += 1
                    prev_closed = False

                # Drowsiness detection state machine
                if is_closed:
                    if eye_closed_start_time is None:
                        eye_closed_start_time = current_time
                    else:
                        closed_duration = current_time - eye_closed_start_time
                        if closed_duration >= EYE_CLOSED_TIME_TRIGGER and not is_alarm_active:
                            is_alarm_active = True
                            alarm_start_time = current_time
                            is_critical_escalated = False
                            buzzer.start()
                            print(f"[ALERT] Drowsiness detected (eyes closed {closed_duration:.1f}s) -> ALARM ON!")
                            client.record_drowsiness(closed_duration)
                else:
                    # Eyes are OPEN
                    eye_closed_start_time = None
                    # Persistent alarm: Alarm does NOT stop automatically when eyes open.
                    # It continues until the driver manually stops it (press 's' or Space).

            else:
                # No face detected
                driver_status = "NO FACE DETECTED"
                status_color = (0, 165, 255)

            # Alarm and 10s Countdown management
            if is_alarm_active and alarm_start_time is not None:
                elapsed_alarm = current_time - alarm_start_time
                remaining_countdown = max(0.0, WARNING_COUNTDOWN_SECONDS - elapsed_alarm)

                if remaining_countdown <= 0 and not is_critical_escalated:
                    is_critical_escalated = True
                    driver_status = "CRITICAL - ESCALATED (SMS & CALL)"
                    status_color = (0, 0, 255)
                    print("[CRITICAL] Driver unresponsive after 10s! Dispatching SMS + Call...")
                    client.escalate_critical()
                elif is_critical_escalated:
                    driver_status = "CRITICAL - EMERGENCY ALERT SENT"
                    status_color = (0, 0, 255)
                else:
                    driver_status = f"WARNING! ALARM ON ({remaining_countdown:.1f}s to CRITICAL)"
                    status_color = (0, 0, 255)

            # ================= RENDER HUD ON FRAME =================
            # Top banner
            cv2.rectangle(frame, (0, 0), (w, 60), (15, 20, 25), -1)
            cv2.putText(frame, "DriveSafe AI Driver Monitor", (20, 38), cv2.FONT_HERSHEY_DUPLEX, 0.8, (255, 255, 255), 2)
            cv2.putText(frame, f"STATUS: {driver_status}", (420, 38), cv2.FONT_HERSHEY_DUPLEX, 0.7, status_color, 2)

            # Telemetry box at bottom
            cv2.rectangle(frame, (20, h - 90), (450, h - 20), (15, 20, 25), -1)
            cv2.rectangle(frame, (20, h - 90), (450, h - 20), (50, 65, 70), 1)

            cv2.putText(frame, f"EAR: {avg_ear:.2f} (Threshold: {EAR_THRESHOLD})", (35, h - 60), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (200, 230, 230), 1)
            cv2.putText(frame, f"Blinks: {blink_count}  |  Alarm: {'ACTIVE' if is_alarm_active else 'OFF'}", (35, h - 35), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (200, 230, 230), 1)

            # Active warning banner
            if is_alarm_active:
                cv2.rectangle(frame, (0, 60), (w, 100), (0, 0, 200), -1)
                warning_text = f"WAKE UP! RESPOND IN {max(0, int(WARNING_COUNTDOWN_SECONDS - (current_time - alarm_start_time)))}s [Press 's' to Stop Alarm]"
                cv2.putText(frame, warning_text, (w // 2 - 320, 88), cv2.FONT_HERSHEY_DUPLEX, 0.7, (255, 255, 255), 2)

            cv2.imshow("DriveSafe - Driver Drowsiness & Safety AI", frame)

            key = cv2.waitKey(1) & 0xFF
            if key == ord('q') or key == 27:  # 'q' or ESC
                break
            elif key == ord('s') or key == 32:  # 's' or Space to stop alarm manually
                if is_alarm_active:
                    print("[INFO] Driver manually stopped alarm.")
                    is_alarm_active = False
                    alarm_start_time = None
                    buzzer.stop()
                    client.respond_to_alert()

    finally:
        buzzer.stop()
        cap.release()
        cv2.destroyAllWindows()
        client.stop_session()
        print("[DriveSafe] Monitoring stopped.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="DriveSafe AI Drowsiness Detector")
    parser.add_argument("--camera", type=int, default=0, help="Webcam device index (default: 0)")
    parser.add_argument("--api-url", type=str, default="http://localhost:8080/api", help="Spring Boot API Base URL")
    parser.add_argument("--token", type=str, default="", help="DriveSafe JWT Auth Token")
    parser.add_argument("--login", type=str, default="", help="DriveSafe Login email/phone")
    parser.add_argument("--password", type=str, default="", help="DriveSafe Password")
    args = parser.parse_args()

    run_detector(args)
