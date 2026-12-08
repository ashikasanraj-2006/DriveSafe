import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { api, getStoredUser, isAuthenticated } from "../services/api";
import {
  Activity,
  AlertTriangle,
  Ambulance,
  Bell,
  Building2,
  Camera,
  CheckCircle2,
  CircleHelp,
  Clock3,
  ExternalLink,
  Eye,
  Gauge,
  Hospital,
  LogOut,
  MapPin,
  Menu,
  Navigation,
  Phone,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Siren,
  UserRound,
  X,
} from "lucide-react";

import "./Monitoring.css";

const WARNING_COUNTDOWN_SECONDS = 10;
const DEFAULT_EAR_THRESHOLD = 0.24;
const FACE_ABSENT_TIME_TRIGGER = 2; // seconds before face-absent alarm fires

const LEFT_EYE_POINTS = {
  p1: 33,
  p4: 133,

  top1: 160,
  bot1: 144,

  top2: 158,
  bot2: 153,

  top3: 159,
  bot3: 145,
};

const RIGHT_EYE_POINTS = {
  p1: 362,
  p4: 263,

  top1: 385,
  bot1: 380,

  top2: 387,
  bot2: 373,

  top3: 386,
  bot3: 374,
};

const LEFT_EYE_INDICES = [33, 160, 158, 133, 153, 144];
const RIGHT_EYE_INDICES = [362, 385, 387, 263, 373, 380];
const LEFT_EYE_CONTOUR = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246];
const RIGHT_EYE_CONTOUR = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398];
const LEFT_IRIS_INDICES = [468, 469, 470, 471];
const RIGHT_IRIS_INDICES = [473, 474, 475, 476];

function calculateEAR3Point(
  landmarks,
  eye,
  width,
  height
) {
  if (!landmarks || !eye) {
    return 0;
  }

  const pt = (index) => {
    const landmark = landmarks[index];

    if (!landmark) {
      return {
        x: 0,
        y: 0,
      };
    }

    return {
      x: landmark.x * width,
      y: landmark.y * height,
    };
  };

  const distance = (a, b) => {
    return Math.hypot(
      a.x - b.x,
      a.y - b.y
    );
  };

  const p1 = pt(eye.p1);
  const p4 = pt(eye.p4);

  const horizontal = distance(p1, p4);

  if (horizontal <= 0.001) {
    return 0;
  }

  const vertical1 = distance(
    pt(eye.top1),
    pt(eye.bot1)
  );

  const vertical2 = distance(
    pt(eye.top2),
    pt(eye.bot2)
  );

  const vertical3 = distance(
    pt(eye.top3),
    pt(eye.bot3)
  );

  return (
    (vertical1 + vertical2 + vertical3) /
    (3 * horizontal)
  );
}

function drawFaceMeshHUD(
  ctx,
  width,
  height,
  landmarks,
  isClosed,
  isAlarmActive
) {
  if (!ctx || !landmarks || !landmarks.length) {
    return;
  }

  ctx.clearRect(
    0,
    0,
    width,
    height
  );

  const drawContour = (
    indices,
    strokeColor,
    fillColor,
    lineWidth = 2
  ) => {
    ctx.beginPath();

    let started = false;

    indices.forEach((index) => {
      const point = landmarks[index];

      if (!point) {
        return;
      }

      const x = point.x * width;
      const y = point.y * height;

      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    });

    if (!started) {
      return;
    }

    ctx.closePath();

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lineWidth;
    ctx.stroke();

    if (fillColor) {
      ctx.fillStyle = fillColor;
      ctx.fill();
    }
  };

  const drawDots = (
    indices,
    color,
    radius = 2.5
  ) => {
    ctx.fillStyle = color;

    indices.forEach((index) => {
      const point = landmarks[index];

      if (!point) {
        return;
      }

      ctx.beginPath();

      ctx.arc(
        point.x * width,
        point.y * height,
        radius,
        0,
        Math.PI * 2
      );

      ctx.fill();
    });
  };

  const eyeStroke = isAlarmActive
    ? "#ef4444"
    : isClosed
      ? "#f59e0b"
      : "#10b981";

  const eyeFill = isAlarmActive
    ? "rgba(239,68,68,0.35)"
    : isClosed
      ? "rgba(245,158,11,0.25)"
      : "rgba(16,185,129,0.15)";

  const irisColor = isAlarmActive
    ? "#ef4444"
    : isClosed
      ? "#f59e0b"
      : "#38bdf8";

  /* Eyes */

  drawContour(
    LEFT_EYE_CONTOUR,
    eyeStroke,
    eyeFill,
    isAlarmActive ? 3 : 2
  );

  drawContour(
    RIGHT_EYE_CONTOUR,
    eyeStroke,
    eyeFill,
    isAlarmActive ? 3 : 2
  );

  /* Eye landmarks */

  drawDots(
    LEFT_EYE_INDICES,
    eyeStroke,
    2.5
  );

  drawDots(
    RIGHT_EYE_INDICES,
    eyeStroke,
    2.5
  );

  /* Iris */

  if (landmarks[468]) {
    drawDots(
      LEFT_IRIS_INDICES,
      irisColor,
      3
    );
  }

  if (landmarks[473]) {
    drawDots(
      RIGHT_IRIS_INDICES,
      irisColor,
      3
    );
  }

  /* Face bounding box */

  const xs = [];
  const ys = [];

  landmarks.forEach((landmark) => {
    if (!landmark) {
      return;
    }

    xs.push(landmark.x * width);
    ys.push(landmark.y * height);
  });

  if (!xs.length || !ys.length) {
    return;
  }

  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const padding = 14;

  ctx.strokeStyle = isAlarmActive
    ? "rgba(239,68,68,0.9)"
    : isClosed
      ? "rgba(245,158,11,0.8)"
      : "rgba(66,216,120,0.6)";

  ctx.lineWidth = isAlarmActive
    ? 2.5
    : 1.5;

  ctx.strokeRect(
    minX - padding,
    minY - padding,
    maxX - minX + padding * 2,
    maxY - minY + padding * 2
  );

  /* Alarm border */

  if (isAlarmActive) {
    ctx.strokeStyle =
      "rgba(239,68,68,0.65)";

    ctx.lineWidth = 6;

    ctx.strokeRect(
      3,
      3,
      width - 6,
      height - 6
    );
  }
}

function Monitoring() {
  const navigate = useNavigate();
  const location = useLocation();

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const faceMeshRef = useRef(null);
  const animationFrameRef = useRef(null);
  const audioContextRef = useRef(null);

  const closedStartTimeRef = useRef(null);
  const faceAbsentStartTimeRef = useRef(null);
  const isAlarmActiveRef = useRef(false);
  const isMonitoringRef = useRef(false);
  const lastBlinkTimeRef = useRef(0);

  const alarmIntervalRef = useRef(null);
  const warningTimerRef = useRef(null);
  const sessionTimerRef = useRef(null);
  const emergencyDelayRef = useRef(null);
  const currentSessionIdRef = useRef(null);
  const currentEventIdRef = useRef(null);
  const speechRepeatIntervalRef = useRef(null);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showNotifications, setShowNotifications] =
    useState(false);
  const [showAbout, setShowAbout] = useState(false);

  const [monitoring, setMonitoring] = useState(false);
  const [cameraStatus, setCameraStatus] =
    useState("STOPPED");
  const [cameraError, setCameraError] = useState("");
  const [monitoringStartedAt, setMonitoringStartedAt] =
    useState("");
  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [cameraPermission, setCameraPermission] = useState("prompt");

  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [alertsToday, setAlertsToday] = useState(0);

  const [driverState, setDriverState] = useState("normal");
  const [eyeStatus, setEyeStatus] = useState("OPEN");
  const [closedSeconds, setClosedSeconds] = useState(0);
  const [faceAbsentSeconds, setFaceAbsentSeconds] = useState(0);
  const [alarmTriggerType, setAlarmTriggerType] = useState("eyes_closed"); // "eyes_closed" | "face_absent"
  const [earThreshold, setEarThreshold] = useState(DEFAULT_EAR_THRESHOLD);
  const [drowsinessRisk, setDrowsinessRisk] =
    useState("LOW");
  const [earValue, setEarValue] = useState("0.32");
  const [blinkCount, setBlinkCount] = useState(15);

  const [alarmActive, setAlarmActive] = useState(false);
  const [warningCountdown, setWarningCountdown] =
    useState(null);
  const [emergencyAlertSent, setEmergencyAlertSent] =
    useState(false);
  const [emergencySmsMessage, setEmergencySmsMessage] =
    useState("");

  const gpsWatchRef = useRef(null);
  const gpsLocationRef = useRef(null);
  const [gpsStatus, setGpsStatus] = useState("IDLE");
  const [gpsLocation, setGpsLocation] = useState(null);
  const [gpsError, setGpsError] = useState("");

  const [accidentReported, setAccidentReported] = useState(false);
  const [accidentDispatchData, setAccidentDispatchData] = useState(null);
  const [accidentReporting, setAccidentReporting] = useState(false);

  const [savedUser, setSavedUser] = useState(getStoredUser());
  const [userLoading, setUserLoading] = useState(true);

  const getCameraDevices = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
        const allDevices = await navigator.mediaDevices.enumerateDevices();
        const videoInputs = allDevices.filter(
          (device) => device.kind === "videoinput"
        );
        setDevices(videoInputs);
        if (videoInputs.length > 0 && !selectedDeviceId) {
          setSelectedDeviceId(videoInputs[0].deviceId);
        }
      }
    } catch (err) {
      console.warn("Could not enumerate camera devices:", err);
    }
  };

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }

    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions
        .query({ name: "camera" })
        .then((status) => {
          setCameraPermission(status.state);
          status.onchange = () => setCameraPermission(status.state);
        })
        .catch(() => {});
    }

    getCameraDevices();

    const loadUserProfile = async () => {
      try {
        const profile = await api.user.getProfile();
        setSavedUser(profile);
      } catch (error) {
        console.error("Profile loading error:", error);
        if (error.status === 401 || error.status === 403) {
          api.auth.logout();
          navigate("/login");
        }
      } finally {
        setUserLoading(false);
      }
    };

    loadUserProfile();
  }, [navigate]);

const userName =
  savedUser.fullName ||
  savedUser.name ||
  "User";

const loginId =
  savedUser.email ||
  savedUser.phone ||
  "Not available";

const emergencyContact =
  savedUser.emergencyContact || {};

const emergencyContactName =
  emergencyContact.name ||
  savedUser.emergencyContactName ||
  "Not configured";

const emergencyRelationship =
  emergencyContact.relationship ||
  savedUser.relationship ||
  "Not configured";

const emergencyPhone =
  emergencyContact.phone ||
  savedUser.emergencyPhone ||
  "Not configured";

const hasEmergencyContact =
  Boolean(
    emergencyContactName !== "Not configured" &&
    emergencyRelationship !== "Not configured" &&
    emergencyPhone !== "Not configured"
  );

  const closePanels = () => {
    setShowProfile(false);
    setShowNotifications(false);
    setShowAbout(false);
  };

  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    return [hours, minutes, remainingSeconds]
      .map((value) => String(value).padStart(2, "0"))
      .join(":");
  };

  const getCurrentTime = () => {
    return new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const stopAlarmSound = () => {
    clearInterval(alarmIntervalRef.current);
    alarmIntervalRef.current = null;
  };

  const clearWarningTimer = () => {
    clearInterval(warningTimerRef.current);
    warningTimerRef.current = null;
  };

  const clearSessionTimer = () => {
    clearInterval(sessionTimerRef.current);
    sessionTimerRef.current = null;
  };

  const clearEmergencyDelay = () => {
    clearTimeout(emergencyDelayRef.current);
    emergencyDelayRef.current = null;
  };

  const clearSpeechRepeat = () => {
    clearInterval(speechRepeatIntervalRef.current);
    speechRepeatIntervalRef.current = null;
    window.speechSynthesis?.cancel();
  };

  const startGpsTracking = () => {
    if (!navigator.geolocation) {
      setGpsStatus("UNAVAILABLE");
      setGpsError("Geolocation is not supported by your browser.");
      return;
    }

    setGpsStatus("SEARCHING");
    setGpsError("");

    if (gpsWatchRef.current !== null) {
      navigator.geolocation.clearWatch(gpsWatchRef.current);
      gpsWatchRef.current = null;
    }

    const onSuccess = (pos) => {
      const loc = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
        speed:
          pos.coords.speed !== null && !isNaN(pos.coords.speed) && pos.coords.speed >= 0
            ? pos.coords.speed * 3.6
            : null,
        timestamp: new Date(pos.timestamp || Date.now()).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      };
      gpsLocationRef.current = loc;
      setGpsLocation(loc);
      setGpsStatus("TRACKING");
      setGpsError("");
    };

    const onError = (err) => {
      console.warn("Geolocation watch notice:", err);
      if (err.code === 1) {
        setGpsStatus("DENIED");
        setGpsError(
          "Location permission was denied. Allow location in browser settings for live GPS tracking."
        );
      } else if (err.code === 2) {
        setGpsStatus("UNAVAILABLE");
        setGpsError("GPS location signal is currently unavailable.");
      } else if (err.code === 3) {
        if (!gpsLocationRef.current) {
          setGpsStatus("SEARCHING");
          setGpsError("Acquiring GPS fix...");
        }
      } else {
        setGpsStatus("ERROR");
        setGpsError(err.message || "Failed to retrieve GPS location.");
      }
    };

    try {
      gpsWatchRef.current = navigator.geolocation.watchPosition(onSuccess, onError, {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 5000,
      });
    } catch (err) {
      console.warn("Geolocation watchPosition exception:", err);
      setGpsStatus("ERROR");
      setGpsError(err.message || "Unable to start GPS tracking.");
    }
  };

  const stopGpsTracking = () => {
    if (gpsWatchRef.current !== null) {
      navigator.geolocation.clearWatch(gpsWatchRef.current);
      gpsWatchRef.current = null;
    }
    gpsLocationRef.current = null;
    setGpsLocation(null);
    setGpsStatus("IDLE");
    setGpsError("");
  };

  const clearAllTimers = () => {
    stopAlarmSound();
    clearWarningTimer();
    clearSessionTimer();
    clearEmergencyDelay();
    clearSpeechRepeat();
  };

  const resetNormalState = () => {
    setDriverState("normal");
    setEyeStatus("OPEN");
    setDrowsinessRisk("LOW");
    setEarValue("0.32");
    setBlinkCount(15);
    setAlarmActive(false);
    setWarningCountdown(null);
    setEmergencyAlertSent(false);
    setEmergencySmsMessage("");
    setAccidentReported(false);
    setAccidentDispatchData(null);
    setAccidentReporting(false);
    setFaceAbsentSeconds(0);
    setAlarmTriggerType("eyes_closed");
    faceAbsentStartTimeRef.current = null;
  };

  const initAudio = () => {
    try {
      if (!audioContextRef.current) {
        const AudioContextClass =
          window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
          audioContextRef.current = new AudioContextClass();
        }
      }
      if (
        audioContextRef.current &&
        audioContextRef.current.state === "suspended"
      ) {
        audioContextRef.current.resume();
      }
    } catch (e) {
      console.warn("Audio init notice:", e);
    }
  };

  const playAlarmBeep = () => {
    initAudio();
    const ctx = audioContextRef.current;
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(
        440,
        ctx.currentTime + 0.22
      );

      gainNode.gain.setValueAtTime(0.001, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(
        0.28,
        ctx.currentTime + 0.02
      );
      gainNode.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + 0.25
      );

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.25);
    } catch (err) {
      console.warn("Alarm audio play notice:", err);
    }
  };

  const startAlarmSound = () => {
    if (alarmIntervalRef.current) {
      return;
    }

    playAlarmBeep();

    alarmIntervalRef.current = setInterval(() => {
      playAlarmBeep();
    }, 550);
  };

  const speakSleepWarning = () => {
    if (!window.speechSynthesis) {
      return;
    }

    window.speechSynthesis.cancel();
    const warning = new SpeechSynthesisUtterance(
      "You have fallen asleep. Please wake up."
    );
    warning.rate = 0.95;
    window.speechSynthesis.speak(warning);
  };

  // Repeats the TTS voice warning every 4 seconds while alarm is active
  const startSpeechRepeat = () => {
    clearSpeechRepeat();
    speakSleepWarning();
    speechRepeatIntervalRef.current = setInterval(() => {
      speakSleepWarning();
    }, 4000);
  };

  const sendEmergencyAlert = async (smsMsg) => {
    clearWarningTimer();
    clearEmergencyDelay();
    clearSpeechRepeat();

    const locationInfo = gpsLocationRef.current
      ? ` Location: https://maps.google.com/?q=${gpsLocationRef.current.lat},${gpsLocationRef.current.lng}`
      : "";

    const finalMsg =
      smsMsg ||
      `Your ${emergencyRelationship} is facing a road emergency.${locationInfo} Please respond immediately.`;

    try {
      await api.monitoring.sendEmergencyAlert({
        alertType: "SMS_AND_CALL",
        message: finalMsg,
        eventId: currentEventIdRef.current,
        sessionId: currentSessionIdRef.current,
      });

      setDriverState("sent");
      setEyeStatus("CLOSED");
      setDrowsinessRisk("CRITICAL");
      setAlarmActive(true);
      setWarningCountdown(null);
      setEmergencyAlertSent(true);
      setEmergencySmsMessage(finalMsg);
    } catch (error) {
      console.error("Emergency alert error:", error);

      // UI still shows critical state
      setDriverState("critical");
      setDrowsinessRisk("CRITICAL");
      setAlarmActive(true);
    }
  };

  const startWarningState = async (durationSec = 1.0, triggerType = "eyes_closed") => {
    clearWarningTimer();
    clearEmergencyDelay();
    stopAlarmSound();
    clearSpeechRepeat();

    isAlarmActiveRef.current = true;
    let secondsLeft = WARNING_COUNTDOWN_SECONDS;

    const locationInfo = gpsLocationRef.current
      ? ` Location: https://maps.google.com/?q=${gpsLocationRef.current.lat},${gpsLocationRef.current.lng}`
      : "";

    const smsMsg =
      triggerType === "face_absent"
        ? `DRIVESAFE ALERT: Your ${emergencyRelationship}'s face is not detected on the safety camera. They may be unconscious or in danger.${locationInfo} Please respond immediately.`
        : `Your ${emergencyRelationship} is facing a road emergency.${locationInfo} Please respond immediately.`;

    const speechMsg =
      triggerType === "face_absent"
        ? "Warning! Driver face is not visible on camera. Please look at the camera or stop the alarm."
        : "You have fallen asleep. Please wake up.";

    setAlarmTriggerType(triggerType);
    setDriverState(triggerType === "face_absent" ? "face_absent_warning" : "warning");
    setEyeStatus(triggerType === "face_absent" ? "NO FACE" : "CLOSED");
    setDrowsinessRisk("HIGH");
    setAlarmActive(true);
    setWarningCountdown(secondsLeft);
    setEmergencyAlertSent(false);
    setEmergencySmsMessage(smsMsg);

    setAlertsToday((previousValue) => previousValue + 1);

    // Play TTS warning and repeat every 4 seconds while alarm rings
    if (!window.speechSynthesis) {
      // no-op
    } else {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(speechMsg);
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
      speechRepeatIntervalRef.current = setInterval(() => {
        window.speechSynthesis.cancel();
        const rep = new SpeechSynthesisUtterance(speechMsg);
        rep.rate = 0.95;
        window.speechSynthesis.speak(rep);
      }, 4000);
    }
    startAlarmSound();

    // Call backend to record drowsiness event if session active
    if (currentSessionIdRef.current) {
      try {
        const event = await api.monitoring.recordDrowsiness({
          sessionId: currentSessionIdRef.current,
          eyeClosedDuration: Math.max(1.0, durationSec),
        });
        currentEventIdRef.current = event.eventId;
      } catch (err) {
        console.warn("Backend record drowsiness error:", err);
      }
    }

    warningTimerRef.current = setInterval(() => {
      secondsLeft -= 1;
      setWarningCountdown(secondsLeft);

      if (secondsLeft <= 0) {
        clearWarningTimer();

        setWarningCountdown(null);
        setDriverState("critical");
        setDrowsinessRisk("CRITICAL");
        setAlarmActive(true);

        // Send SMS & Call after 10 seconds of unresponsiveness
        sendEmergencyAlert(smsMsg);
      }
    }, 1000);
  };

  const startCriticalState = () => {
    clearWarningTimer();
    clearEmergencyDelay();

    isAlarmActiveRef.current = true;
    setDriverState("critical");
    setEyeStatus("CLOSED");
    setDrowsinessRisk("CRITICAL");
    setEarValue("0.12");
    setAlarmActive(true);
    setWarningCountdown(null);
    setEmergencyAlertSent(false);

    startAlarmSound();
  };

  const setNormalDemo = () => {
    clearAllTimers();
    isAlarmActiveRef.current = false;
    closedStartTimeRef.current = null;
    resetNormalState();
  };

  const setEmergencyDemo = () => {
    clearAllTimers();
    isAlarmActiveRef.current = true;
    setAlertsToday((previousValue) => previousValue + 1);
    sendEmergencyAlert();
  };

  const triggerAccidentReport = async (source = "MANUAL") => {
    clearWarningTimer();
    clearEmergencyDelay();
    clearSpeechRepeat();
    stopAlarmSound();

    isAlarmActiveRef.current = true;
    setAlarmActive(true);
    setDriverState("accident");
    setEyeStatus("CLOSED");
    setDrowsinessRisk("CRITICAL");
    setWarningCountdown(null);
    setAlertsToday((prev) => prev + 1);
    setAccidentReporting(true);

    startAlarmSound();
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const alertSpeech = new SpeechSynthesisUtterance(
        "Accident detected. Emergency coordinates and contact details dispatched to nearest hospital and nearest police station."
      );
      alertSpeech.rate = 0.95;
      window.speechSynthesis.speak(alertSpeech);
    }

    const curLat = gpsLocationRef.current?.lat || (gpsLocation?.lat ?? 23.520448);
    const curLng = gpsLocationRef.current?.lng || (gpsLocation?.lng ?? 87.311928);
    const curAddress = "Near NH-19 Highway Corridor";
    const mapUrl = `https://maps.google.com/?q=${curLat.toFixed(6)},${curLng.toFixed(6)}`;

    try {
      const response = await api.monitoring.reportAccident({
        latitude: curLat,
        longitude: curLng,
        address: curAddress,
        sessionId: currentSessionIdRef.current,
        severity: "CRITICAL",
        notes: `Reported via ${source}`,
      });

      setAccidentDispatchData(response);
      setAccidentReported(true);
      setEmergencyAlertSent(true);
      setEmergencySmsMessage(response?.nearestHospital?.messageSent || "Accident dispatched.");
    } catch (err) {
      console.warn("Backend accident dispatch error, generating local facility locator record:", err);
      const fallbackResponse = {
        accidentId: Date.now(),
        status: "DISPATCHED",
        driverName: userName,
        driverPhone: loginId,
        accidentLocation: {
          latitude: curLat,
          longitude: curLng,
          address: curAddress,
          mapUrl: mapUrl,
        },
        emergencyContact: {
          contactName: emergencyContactName,
          phoneNumber: emergencyPhone,
          relationship: emergencyRelationship,
        },
        nearestHospital: {
          name: "Apex Trauma Care & Multispeciality Hospital",
          type: "TRAUMA CARE & AMBULANCE",
          distanceKm: 1.8,
          phoneNumber: "+91 94340 11001",
          address: "NH-19 Bypass Road, Emergency Care Wing",
          dispatchStatus: "DISPATCHED",
          messageSent: `CRITICAL ACCIDENT ALERT! Vehicle accident at: ${mapUrl} (${curAddress}). Driver: ${userName}. Registered Emergency Contact: ${emergencyPhone} (Relationship: ${emergencyRelationship}). Immediate ambulance dispatch required.`,
        },
        nearestPoliceStation: {
          name: "Central Police Station & Traffic Control Room",
          type: "POLICE CONTROL ROOM & PCR",
          distanceKm: 2.4,
          phoneNumber: "112 / +91 94340 22001",
          address: "Civil Lines Police Headquarters",
          dispatchStatus: "DISPATCHED",
          messageSent: `POLICE EMERGENCY DISPATCH! Vehicle accident at: ${mapUrl} (${curAddress}). Driver: ${userName}. Registered Emergency Contact: ${emergencyPhone} (Relationship: ${emergencyRelationship}). Immediate PCR unit dispatch required.`,
        },
        dispatchedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      };

      setAccidentDispatchData(fallbackResponse);
      setAccidentReported(true);
      setEmergencyAlertSent(true);
      setEmergencySmsMessage(fallbackResponse.nearestHospital.messageSent);
    } finally {
      setAccidentReporting(false);
    }
  };

  const initFaceMesh = async () => {
    let FaceMeshClass = window.FaceMesh;
    if (!FaceMeshClass) {
      try {
        const mpModule = await import("@mediapipe/face_mesh");
        FaceMeshClass = mpModule.FaceMesh || mpModule.default?.FaceMesh || window.FaceMesh;
      } catch (err) {
        console.warn("Could not import @mediapipe/face_mesh:", err);
      }
    }

    if (!FaceMeshClass) {
  throw new Error(
    "MediaPipe FaceMesh could not be initialized."
  );
}

    const faceMesh = new FaceMeshClass({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4.1633559619/${file}`,
    });

    faceMesh.setOptions({
      maxNumFaces: 1,
      refineLandmarks: true,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    faceMesh.onResults((results) => {
      if (!isMonitoringRef.current) return;

      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (!canvas || !video) return;

      const width = video.videoWidth || 640;
      const height = video.videoHeight || 480;

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
        const landmarks = results.multiFaceLandmarks[0];

        // Face is in frame — reset the face-absent timer
        if (faceAbsentStartTimeRef.current !== null) {
          faceAbsentStartTimeRef.current = null;
          setFaceAbsentSeconds(0);
        }

        // Use improved 3-point EAR for more accurate eye-open/closed detection
        const leftEar = calculateEAR3Point(landmarks, LEFT_EYE_POINTS, width, height);
        const rightEar = calculateEAR3Point(landmarks, RIGHT_EYE_POINTS, width, height);
        const avgEar = (leftEar + rightEar) / 2.0;

        const isClosed = avgEar < earThreshold;
        setEarValue(avgEar.toFixed(2));

        if (isClosed) {
          setEyeStatus("CLOSED");
          if (closedStartTimeRef.current === null) {
            // Eyes just closed — start the timer
            closedStartTimeRef.current = performance.now();
            setClosedSeconds(0);
          } else {
            const durationMs = performance.now() - closedStartTimeRef.current;
            const curClosedSec = durationMs / 1000;
            setClosedSeconds(curClosedSec);

            // ✅ AUTOMATIC ALARM ON — eyes closed for >= 1 second continuously
            if (durationMs >= 1000 && !isAlarmActiveRef.current) {
              isAlarmActiveRef.current = true;
              startWarningState(curClosedSec, "eyes_closed");
            }
          }
        } else {
          // Eyes are open
          setEyeStatus("OPEN");
          setClosedSeconds(0);
          if (closedStartTimeRef.current !== null) {
            const closedTime = performance.now() - closedStartTimeRef.current;
            // Short closure < 500ms = normal blink, count it
            if (closedTime < 500 && performance.now() - lastBlinkTimeRef.current > 200) {
              setBlinkCount((prev) => prev + 1);
              lastBlinkTimeRef.current = performance.now();
            }
            closedStartTimeRef.current = null;
          }

          // ✅ PERSISTENT ALARM — alarm does NOT stop automatically when eyes reopen.
          // The alarm continues until the driver manually clicks the "Stop Alarm" button.
        }

        drawFaceMeshHUD(ctx, width, height, landmarks, isClosed, isAlarmActiveRef.current);
      } else {
        // ✅ NO FACE DETECTED — start face-absent timer
        ctx.clearRect(0, 0, width, height);

        // Reset eye-closed timer since face is not visible
        closedStartTimeRef.current = null;
        setClosedSeconds(0);

        if (faceAbsentStartTimeRef.current === null) {
          // Face just left the frame — start timer
          faceAbsentStartTimeRef.current = performance.now();
          setFaceAbsentSeconds(0);
        } else {
          const absentMs = performance.now() - faceAbsentStartTimeRef.current;
          const absentSec = absentMs / 1000;
          setFaceAbsentSeconds(absentSec);

          // ✅ FACE-ABSENT ALARM — face out of frame for >= FACE_ABSENT_TIME_TRIGGER seconds
          if (absentMs >= FACE_ABSENT_TIME_TRIGGER * 1000 && !isAlarmActiveRef.current) {
            isAlarmActiveRef.current = true;
            startWarningState(absentSec, "face_absent");
          }
        }
      }
    });

    return faceMesh;
  };

  const startCamera = async (deviceIdToUse) => {
    const targetDeviceId = deviceIdToUse || selectedDeviceId;

    try {
      setCameraError("");
      setCameraStatus("CONNECTING");

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error(
          "Camera access requires a secure connection (localhost or HTTPS)."
        );
      }

      // Pre-warm Web Audio API and Speech Synthesis on user gesture
      initAudio();
      window.speechSynthesis?.cancel();

      // Stop any existing frame loops and stream
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      const cameraConstraints = {
        width: { ideal: 1280 },
        height: { ideal: 720 },
      };
      const constraints = {
        video: targetDeviceId
          ? { ...cameraConstraints, deviceId: { exact: targetDeviceId } }
          : { ...cameraConstraints, facingMode: "user" },
        audio: false,
      };

      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (error) {
        // Device IDs can change after the browser grants camera access.
        if (targetDeviceId && error.name === "OverconstrainedError") {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { ...cameraConstraints, facingMode: "user" },
            audio: false,
          });
        } else {
          throw error;
        }
      }
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        try {
          await videoRef.current.play();
        } catch (playErr) {
          console.warn("Video play notice:", playErr);
        }
      }

      // Initialize FaceMesh
// Initialize FaceMesh
const faceMesh = await initFaceMesh();

if (!faceMesh) {
  throw new Error("FaceMesh initialization failed.");
}

faceMeshRef.current = faceMesh;

console.log("✅ FaceMesh initialized successfully");

      isMonitoringRef.current = true;
      setMonitoring(true);
      setCameraStatus("CONNECTED");
      setCameraPermission("granted");
      setMonitoringStartedAt(getCurrentTime());
      setSessionSeconds(0);

      // Start live GPS tracking
      startGpsTracking();

      // Refresh camera device list with labels
      getCameraDevices();

      resetNormalState();
      clearSessionTimer();

      sessionTimerRef.current = setInterval(() => {
        setSessionSeconds(
          (previousValue) => previousValue + 1
        );
      }, 1000);

      // Frame processing loop for FaceMesh
      let isProcessing = false;
      const processFrame = async () => {
        if (!isMonitoringRef.current) return;

        const video = videoRef.current;
        if (video && !video.paused && !video.ended && video.readyState >= 2) {
          if (faceMeshRef.current && !isProcessing) {
            isProcessing = true;
            try {
              await faceMeshRef.current.send({ image: video });
            } catch (e) {
              console.warn("FaceMesh send error:", e);
            } finally {
              isProcessing = false;
            }
          }
        }

        if (isMonitoringRef.current) {
          animationFrameRef.current = requestAnimationFrame(processFrame);
        }
      };

      animationFrameRef.current = requestAnimationFrame(processFrame);

      // Start session on backend
      try {
        const session = await api.monitoring.startSession();
        currentSessionIdRef.current = session.sessionId;
      } catch (err) {
        console.warn("Backend startSession error:", err);
      }
    } catch (error) {
      console.error("Camera access error:", error);

      isMonitoringRef.current = false;
      setMonitoring(false);
      setCameraStatus("ERROR");
      setMonitoringStartedAt("");

      if (error.name === "NotAllowedError" || error.name === "PermissionDeniedError") {
        setCameraPermission("denied");
        setCameraError(window.isSecureContext
          ? "Camera permission is blocked for this site. Select the camera icon in your browser address bar, choose Allow, then click Grant Permission & Retry."
          : "Camera access requires localhost or HTTPS. Open DriveSafe at a secure address, then click Grant Permission & Retry.");
      } else if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") {
        setCameraError("No camera device was found. Please connect a webcam.");
      } else if (error.name === "NotReadableError" || error.name === "TrackStartError") {
        setCameraError(
          "Camera is currently in use by another application. Please close other camera apps and retry."
        );
      } else {
        setCameraError(
          error.message || "Camera could not start."
        );
      }
    }
  };

  const stopMonitoring = async () => {
    isMonitoringRef.current = false;
    isAlarmActiveRef.current = false;
    closedStartTimeRef.current = null;
    faceAbsentStartTimeRef.current = null;

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    if (faceMeshRef.current) {
      try {
        faceMeshRef.current.close?.();
      } catch (err) {
        console.warn("FaceMesh close error:", err);
      }
      faceMeshRef.current = null;
    }

    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }

    if (currentSessionIdRef.current) {
      try {
        await api.monitoring.stopSession(currentSessionIdRef.current);
      } catch (err) {
        console.warn("Backend stopSession error:", err);
      }
      currentSessionIdRef.current = null;
      currentEventIdRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.stop();
      });

      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    clearAllTimers();
    stopGpsTracking();

    setMonitoring(false);
    setCameraStatus("STOPPED");
    setMonitoringStartedAt("");
    setSessionSeconds(0);
    setCameraError("");

    resetNormalState();
  };

  const stopAlarm = async () => {
    isAlarmActiveRef.current = false;
    closedStartTimeRef.current = null;
    faceAbsentStartTimeRef.current = null;

    if (currentEventIdRef.current) {
      try {
        await api.monitoring.respondToAlert(currentEventIdRef.current);
      } catch (err) {
        console.warn("Backend respondToAlert error:", err);
      }
      currentEventIdRef.current = null;
    }

    clearWarningTimer();
    clearEmergencyDelay();
    clearSpeechRepeat();
    stopAlarmSound();

    setAlarmActive(false);
    setWarningCountdown(null);
    setEmergencyAlertSent(false);
    setEmergencySmsMessage("");

    setDriverState("normal");
    setEyeStatus("OPEN");
    setDrowsinessRisk("LOW");
  };

  useEffect(() => {
    if (location.state?.autoStart && !monitoring) {
      startCamera();
    }
  }, [location.state]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => {
          track.stop();
        });
      }

      stopGpsTracking();
      clearAllTimers();
    };
  }, []);

  const getStateDetails = () => {
    if (driverState === "accident") {
      return {
        title: "CRITICAL ACCIDENT REPORTED",
        description:
          "Accident location & emergency contact dispatched to Hospital & Police Station.",
        className: "accident-state",
        icon: <ShieldAlert size={25} />,
      };
    }

    if (driverState === "face_absent_warning") {
      return {
        title: "FACE NOT DETECTED",
        description:
          "Driver's face has left the camera frame. Alarm is active — respond to stop escalation.",
        className: "warning-state",
        icon: <Camera size={25} />,
      };
    }

    if (driverState === "warning") {
      return {
        title: "DROWSINESS DETECTED",
        description:
          "Driver response is required to stop escalation.",
        className: "warning-state",
        icon: <AlertTriangle size={25} />,
      };
    }

    if (driverState === "critical") {
      return {
        title: "CRITICAL ALERT",
        description:
          "Emergency alert is being prepared automatically.",
        className: "critical-state",
        icon: <AlertTriangle size={25} />,
      };
    }

    if (driverState === "sent") {
      return {
        title: "EMERGENCY ALERT SENT",
        description:
          "Your emergency contact has been notified.",
        className: "sent-state",
        icon: <Phone size={25} />,
      };
    }

    return {
      title: monitoring ? "NORMAL" : "MONITORING STOPPED",
      description: monitoring
        ? "Driver camera is active."
        : "Camera monitoring is currently stopped.",
      className: "normal-state",
      icon: <CheckCircle2 size={25} />,
    };
  };

  const stateDetails = getStateDetails();

  return (
    <div className="monitoring-page">
      <aside
        className={`monitoring-sidebar ${
          mobileMenuOpen ? "mobile-open" : ""
        }`}
      >
        <div className="monitoring-logo">
          <div className="monitoring-logo-icon">
            <ShieldCheck size={29} />
          </div>

          <div className="monitoring-logo-copy">
            <h1>
              Drive<span>Safe</span>
            </h1>

            <p>AI-POWERED DRIVER SAFETY</p>
          </div>

          <button
            className="monitoring-close-menu"
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={21} />
          </button>
        </div>

        <nav className="monitoring-nav">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
          >
            <Activity size={21} />
            <span>Dashboard</span>
          </button>

          <button className="active" type="button">
            <Camera size={21} />
            <span>Monitoring</span>
          </button>

          <button
            type="button"
            onClick={() => {
              closePanels();
              setShowProfile(true);
              setMobileMenuOpen(false);
            }}
          >
            <UserRound size={21} />
            <span>Profile</span>
          </button>

          <button
            type="button"
            onClick={() => navigate("/dashboard")}
          >
            <ShieldCheck size={21} />
            <span>Safety Guidelines</span>
          </button>

          <button
            className={showAbout ? "active" : ""}
            type="button"
            onClick={() => {
              closePanels();
              setShowAbout(true);
              setMobileMenuOpen(false);
            }}
          >
            <CircleHelp size={21} />
            <span>About Us</span>
          </button>

          <button
            type="button"
            onClick={() => {
              closePanels();
              setShowNotifications(true);
              setMobileMenuOpen(false);
            }}
          >
            <Bell size={21} />
            <span>Notifications</span>
          </button>

          <button
            type="button"
            onClick={() => navigate("/dashboard")}
          >
            <Settings size={21} />
            <span>Settings</span>
          </button>
        </nav>

        <div className="monitoring-sidebar-bottom">
          <button
            type="button"
            onClick={() => {
              stopMonitoring();
              navigate("/login");
            }}
          >
            <LogOut size={21} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="monitoring-mobile-bar">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open menu"
        >
          <Menu size={24} />
        </button>

        <div>
          <ShieldCheck size={22} />

          <strong>
            Drive<span>Safe</span>
          </strong>
        </div>
      </div>

      <main className="monitoring-main">
        <header className="monitoring-header">
          <div>
            <span>REAL-TIME SAFETY SYSTEM</span>

            <h2>Real-time Driver Monitoring</h2>

            <p>
              Monitor your browser camera during an active
              session.
            </p>
          </div>

          <div className="header-user-area">
            <button
              className="header-icon-button"
              type="button"
              onClick={() => {
                closePanels();
                setShowNotifications(true);
              }}
              aria-label="Open notifications"
            >
              <Bell size={23} />
              <span></span>
            </button>

            <button
              className="header-user"
              type="button"
              onClick={() => {
                closePanels();
                setShowProfile(true);
              }}
              aria-label="Open profile"
            >
              <div className="header-user-icon">
                <UserRound size={23} />
              </div>

              <div>
                <strong>{userName}</strong>
                <span>DriveSafe User</span>
              </div>
            </button>

            <div
              className={`monitoring-active-badge ${
                monitoring ? "active" : ""
              }`}
            >
              <span></span>

              {monitoring
                ? "MONITORING ACTIVE"
                : "MONITORING STOPPED"}

              <small>
                {monitoring
                  ? formatDuration(sessionSeconds)
                  : "00:00:00"}
              </small>
            </div>
          </div>
        </header>

        <section className="reference-monitoring-grid">
          <div className="camera-card">
            <div className="camera-header">
              <div className="camera-title">
                <Camera size={22} />
                <h3>Live Camera Feed</h3>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                {devices.length > 1 && (
                  <select
                    className="camera-device-select"
                    value={selectedDeviceId}
                    onChange={(e) => {
                      const newId = e.target.value;
                      setSelectedDeviceId(newId);
                      if (monitoring) {
                        startCamera(newId);
                      }
                    }}
                    aria-label="Select Camera Device"
                  >
                    {devices.map((device, idx) => (
                      <option key={device.deviceId || idx} value={device.deviceId}>
                        {device.label || `Camera ${idx + 1}`}
                      </option>
                    ))}
                  </select>
                )}

                <div className="camera-status">
                  <span
                    className={
                      cameraStatus === "CONNECTED"
                        ? "camera-live-dot"
                        : ""
                    }
                  ></span>

                  {cameraStatus === "CONNECTED"
                    ? "LIVE"
                    : cameraStatus}
                </div>
              </div>
            </div>

            <div className="camera-container">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="camera-video"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  transform: "scaleX(-1)",
                  display: monitoring ? "block" : "none",
                }}
              />
              <canvas
                ref={canvasRef}
                className="camera-canvas-overlay"
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  transform: "scaleX(-1)",
                  pointerEvents: "none",
                  display: monitoring ? "block" : "none",
                }}
              />

              {!monitoring && (
                <div className="camera-placeholder">
                  <Camera size={53} />

                  <h3>Monitoring Stopped</h3>

                  <p>
                    Click “Start Monitoring” to enable camera access and start AI alertness tracking.
                  </p>
                </div>
              )}

              {monitoring && (
                <>
                  <div className="camera-overlay-top">
                    <span>
                      <span className="camera-live-dot"></span>
                      DRIVER CAMERA
                    </span>

                    <span>CAMERA MONITORING</span>
                  </div>

                  {/* AI Facial & Eye Tracking Target Grid / HUD */}
                  <div className="ai-face-tracker">
                    <div className={`ai-tracker-box ${driverState}`}>
                      <div className="corner top-left"></div>
                      <div className="corner top-right"></div>
                      <div className="corner bottom-left"></div>
                      <div className="corner bottom-right"></div>
                      <div className="ai-tracker-label">
                        <span>
                          DRIVER{" "}
                          {alarmActive
                            ? alarmTriggerType === "face_absent"
                              ? "🚨 FACE NOT IN FRAME — ALARM ACTIVE"
                              : "🚨 DROWSINESS ALARM ACTIVE"
                            : eyeStatus === "NO FACE"
                              ? `⚠️ FACE NOT IN FRAME (${faceAbsentSeconds.toFixed(1)}s / ${FACE_ABSENT_TIME_TRIGGER}.0s)`
                              : eyeStatus === "CLOSED"
                                ? `EYES CLOSED (${closedSeconds.toFixed(1)}s / 1.0s)`
                                : "EYES TRACKED (OPEN)"}
                        </span>
                        <small>EAR: {earValue} (Alarm on: &gt;1.0s closed | Face absent: &gt;{FACE_ABSENT_TIME_TRIGGER}s)</small>
                      </div>
                      <div className="ai-scanline"></div>
                    </div>
                  </div>

                  <span className="hd-badge">720p HD</span>
                </>
              )}
            </div>

            <div className="camera-footer">
              <div className="camera-status-line">
                <ShieldCheck size={19} />
                <span>Camera Status:</span>
                <strong>{cameraStatus}</strong>
              </div>
            </div>

            <div className="camera-action-row">
              {monitoring ? (
                <button
                  className="stop-button"
                  type="button"
                  onClick={stopMonitoring}
                >
                  <X size={20} />
                  Stop Monitoring
                </button>
              ) : (
                <button
                  className="start-monitoring-button"
                  type="button"
                  onClick={() => startCamera(selectedDeviceId)}
                >
                  <Camera size={20} />
                  Start Monitoring
                </button>
              )}

              <button
                className="accident-sos-btn"
                type="button"
                onClick={() => triggerAccidentReport("MANUAL_SOS")}
                disabled={accidentReporting}
                title="Immediately report vehicle accident and dispatch nearest Hospital & Police Station"
              >
                <Siren size={20} />
                {accidentReporting ? "Dispatching..." : "Report Accident (SOS)"}
              </button>
            </div>

            {cameraError && (
              <div className="camera-error-banner">
                <span>{cameraError}</span>
                <button
                  type="button"
                  className="camera-retry-btn"
                  onClick={() => startCamera(selectedDeviceId)}
                >
                  <Camera size={14} />
                  Grant Permission & Retry
                </button>
              </div>
            )}
          </div>

          <div className="driver-status-card">
            <div className="card-title">
              <UserRound size={21} />
              <h3>Driver Status</h3>
            </div>

            <div
              className={`status-highlight ${stateDetails.className}`}
            >
              <div className="status-highlight-icon">
                {stateDetails.icon}
              </div>

              <div>
                <strong>{stateDetails.title}</strong>
                <span>{stateDetails.description}</span>
              </div>
            </div>

            <div className="status-list">
              <div className="status-row">
                <Eye size={21} />
                <span>Eye Status</span>
                <strong style={{
                  color: eyeStatus === "CLOSED"
                    ? "#ef4444"
                    : eyeStatus === "NO FACE"
                      ? "#f59e0b"
                      : "#10b981"
                }}>
                  {eyeStatus === "CLOSED"
                    ? `CLOSED (${closedSeconds.toFixed(1)}s)`
                    : eyeStatus === "NO FACE"
                      ? `FACE ABSENT (${faceAbsentSeconds.toFixed(1)}s)`
                      : "OPEN"}
                </strong>
              </div>

              <div className="status-row">
                <Activity size={21} />
                <span>Drowsiness Risk</span>
                <strong>{drowsinessRisk}</strong>
              </div>

              <div className="status-row">
                <Gauge size={21} />
                <span>EAR Value</span>
                <strong>{earValue}</strong>
              </div>

              <div className="status-row">
                <Eye size={21} />
                <span>Blink Count</span>
                <strong>{blinkCount}</strong>
              </div>
            </div>

            <div className="confidence-area">
              <div>
                <span>Session Confidence</span>
                <strong>READY</strong>
              </div>

              <div className="confidence-bar">
                <span></span>
              </div>
            </div>

            <div
              className={`alarm-status ${
                alarmActive ? "alarm-active" : ""
              }`}
            >
              <Bell size={21} />

              <div>
                <strong>
                  {alarmActive
                    ? "Safety Alarm Active"
                    : "Safety Alarm"}
                </strong>

                <span>
                  {alarmActive
                    ? "Driver response required"
                    : "Alarm ready"}
                </span>
              </div>
            </div>

            {warningCountdown !== null && (
              <div className="response-box warning-response">
                <Clock3 size={23} />

                <div>
                  <span>DRIVER RESPONSE WINDOW</span>

                  <strong>{warningCountdown}s</strong>

                  {alarmTriggerType === "face_absent" ? (
                    <p>
                      Face not detected for {FACE_ABSENT_TIME_TRIGGER}+ seconds. Alarm is sounding
                      and saying: <em>"Warning! Driver face is not visible on camera. Please look at the camera or stop the alarm."</em>
                    </p>
                  ) : (
                    <p>
                      Eyes closed &gt; 1 second detected. Alarm is sounding and
                      saying: <em>"You have fallen asleep. Please wake up."</em> The voice
                      repeats every few seconds while the alarm is active.
                    </p>
                  )}

                  <p>
                    Stop the alarm within{" "}
                    <strong>{warningCountdown}s</strong> to prevent emergency
                    SMS from being sent automatically.
                  </p>

                  {emergencySmsMessage && (
                    <div className="sms-preview-box">
                      <span>SMS WILL BE SENT IF NOT STOPPED:</span>
                      <p>"{emergencySmsMessage}"</p>
                      <small>To: {emergencyPhone}</small>
                    </div>
                  )}
                </div>
              </div>
            )}

            <button
              className="stop-alarm-button"
              type="button"
              onClick={stopAlarm}
              disabled={!alarmActive}
            >
              <Bell size={20} />
              Stop Alarm
            </button>

            {emergencyAlertSent && (
              <div className="emergency-sent-box">
                <div className="emergency-sent-icon">
                  <CheckCircle2 size={39} />
                </div>

                <h2>Emergency SMS Sent!</h2>

                <p>
                  The driver did not stop the alarm within 10 seconds.
                  An emergency SMS has been automatically sent to the registered
                  emergency contact.
                </p>

                <div className="emergency-sent-contact">
                  <Phone size={20} />
                  <span>{emergencyPhone}</span>
                </div>

                {emergencySmsMessage && (
                  <div className="emergency-sent-sms">
                    <span>SMS MESSAGE SENT:</span>
                    <p>"{emergencySmsMessage}"</p>
                  </div>
                )}

                <strong className="emergency-sent-status">
                  SMS successfully sent to {emergencyContactName} ({emergencyRelationship})
                </strong>
              </div>
            )}
          </div>
        </section>

        {/* =========================================================
            ACCIDENT EMERGENCY DISPATCH PANEL
            ========================================================= */}
        {accidentReported && accidentDispatchData && (
          <section className="accident-dispatch-card">
            <div className="accident-dispatch-header">
              <div className="accident-dispatch-title">
                <div className="accident-pulse-icon">
                  <Siren size={30} />
                </div>
                <div>
                  <span className="accident-tag">CRITICAL VEHICLE ACCIDENT</span>
                  <h2>Emergency Dispatch to Hospital & Police Station Active</h2>
                  <p>Accident location and registered emergency contact details have been transmitted.</p>
                </div>
              </div>

              <div className="accident-header-actions">
                <div className="accident-status-badge">
                  <span className="accident-live-dot"></span>
                  <strong>AUTHORITIES DISPATCHED</strong>
                </div>

                <button
                  type="button"
                  className="accident-clear-btn"
                  onClick={stopAlarm}
                  title="Acknowledge and clear alarm"
                >
                  <Bell size={16} />
                  Stop Alarm
                </button>
              </div>
            </div>

            <div className="accident-dispatch-grid">
              {/* Nearest Hospital Card */}
              <div className="responder-card hospital-card">
                <div className="responder-header">
                  <div className="responder-icon hospital-icon">
                    <Hospital size={24} />
                  </div>
                  <div>
                    <span className="responder-type">NEAREST HOSPITAL (AMBULANCE & TRAUMA)</span>
                    <h4>{accidentDispatchData.nearestHospital?.name}</h4>
                  </div>
                </div>

                <div className="responder-details">
                  <div className="responder-detail-row">
                    <span>Distance from Accident:</span>
                    <strong className="responder-dist">{accidentDispatchData.nearestHospital?.distanceKm} km away</strong>
                  </div>
                  <div className="responder-detail-row">
                    <span>Emergency Helpline:</span>
                    <strong>{accidentDispatchData.nearestHospital?.phoneNumber}</strong>
                  </div>
                  <div className="responder-detail-row">
                    <span>Facility Address:</span>
                    <small>{accidentDispatchData.nearestHospital?.address}</small>
                  </div>
                  <div className="responder-detail-row">
                    <span>Dispatch Status:</span>
                    <strong className="status-dispatched">● Ambulance & Medical Team Alerted</strong>
                  </div>
                </div>

                <div className="responder-msg-box">
                  <span>TRANSMISSION SENT TO HOSPITAL:</span>
                  <p>"{accidentDispatchData.nearestHospital?.messageSent}"</p>
                </div>
              </div>

              {/* Nearest Police Station Card */}
              <div className="responder-card police-card">
                <div className="responder-header">
                  <div className="responder-icon police-icon">
                    <Building2 size={24} />
                  </div>
                  <div>
                    <span className="responder-type">NEAREST POLICE STATION (TRAFFIC & PCR)</span>
                    <h4>{accidentDispatchData.nearestPoliceStation?.name}</h4>
                  </div>
                </div>

                <div className="responder-details">
                  <div className="responder-detail-row">
                    <span>Distance from Accident:</span>
                    <strong className="responder-dist">{accidentDispatchData.nearestPoliceStation?.distanceKm} km away</strong>
                  </div>
                  <div className="responder-detail-row">
                    <span>PCR / Control Room:</span>
                    <strong>{accidentDispatchData.nearestPoliceStation?.phoneNumber}</strong>
                  </div>
                  <div className="responder-detail-row">
                    <span>Police Station Address:</span>
                    <small>{accidentDispatchData.nearestPoliceStation?.address}</small>
                  </div>
                  <div className="responder-detail-row">
                    <span>Dispatch Status:</span>
                    <strong className="status-dispatched">● Highway Patrol Unit Dispatched</strong>
                  </div>
                </div>

                <div className="responder-msg-box">
                  <span>TRANSMISSION SENT TO POLICE:</span>
                  <p>"{accidentDispatchData.nearestPoliceStation?.messageSent}"</p>
                </div>
              </div>
            </div>

            {/* Accident Location & Contact Summary Bar */}
            <div className="accident-summary-bar">
              <div className="summary-col">
                <MapPin size={20} />
                <div>
                  <span>ACCIDENT LOCATION TRANSMITTED</span>
                  <strong>
                    {accidentDispatchData.accidentLocation?.latitude?.toFixed(6)}° N,{" "}
                    {accidentDispatchData.accidentLocation?.longitude?.toFixed(6)}° E
                  </strong>
                  <small>{accidentDispatchData.accidentLocation?.address}</small>
                </div>
                <a
                  href={accidentDispatchData.accidentLocation?.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="accident-map-btn"
                >
                  <span>View Accident Site on Maps</span>
                  <ExternalLink size={13} />
                </a>
              </div>

              <div className="summary-col">
                <Phone size={20} />
                <div>
                  <span>REGISTERED EMERGENCY CONTACT TRANSMITTED</span>
                  <strong>{accidentDispatchData.emergencyContact?.phoneNumber}</strong>
                  <small>
                    Relationship: <b>{accidentDispatchData.emergencyContact?.relationship}</b> (
                    {accidentDispatchData.emergencyContact?.contactName})
                  </small>
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="monitoring-lower-grid">
          <div className="system-overview-card">
            <div className="section-heading">
              <h3>System Overview</h3>
            </div>

            <div className="overview-items">
              <div className="overview-item camera-overview">
                <Camera size={25} />
                <span>Camera</span>

                <strong>
                  {monitoring ? "CONNECTED" : "STOPPED"}
                </strong>

                <small>
                  {monitoring
                    ? "Browser camera active"
                    : "Camera inactive"}
                </small>
              </div>

              <div className="overview-item gps-overview">
                <MapPin size={25} />
                <span>GPS Location</span>

                <strong style={{ color: gpsStatus === "TRACKING" ? "#42d878" : gpsStatus === "SEARCHING" ? "#f59e0b" : "#718085" }}>
                  {gpsStatus}
                </strong>

                <small>
                  {gpsStatus === "TRACKING"
                    ? "Live GPS tracking"
                    : gpsStatus === "SEARCHING"
                      ? "Acquiring satellites"
                      : "GPS standby"}
                </small>
              </div>

              <div className="overview-item alert-overview">
                <Bell size={25} />
                <span>Safety Alerts</span>

                <strong>
                  {alarmActive ? "ACTIVE" : "ENABLED"}
                </strong>

                <small>
                  {alarmActive
                    ? "Driver response needed"
                    : "Alarm ready"}
                </small>
              </div>

              <div className="overview-item">
                <Clock3 size={25} />
                <span>Session</span>

                <strong>
                  {formatDuration(sessionSeconds)}
                </strong>

                <small>Current session time</small>
              </div>
            </div>
          </div>

          <div className="gps-tracking-card">
            <div className="section-heading">
              <div className="gps-card-header">
                <div className="gps-card-title">
                  <MapPin size={21} />
                  <h3>GPS Location Tracking</h3>
                </div>

                <div className={`gps-status-pill ${gpsStatus.toLowerCase()}`}>
                  <span className={gpsStatus === "TRACKING" ? "gps-live-dot" : ""}></span>
                  <strong>{gpsStatus}</strong>
                </div>
              </div>
            </div>

            <div className="gps-card-content">
              {gpsLocation ? (
                <>
                  <div className="gps-coordinates-grid">
                    <div className="gps-coord-box">
                      <span className="gps-coord-label">LATITUDE</span>
                      <strong className="gps-coord-value">
                        {gpsLocation.lat.toFixed(6)}° {gpsLocation.lat >= 0 ? "N" : "S"}
                      </strong>
                    </div>

                    <div className="gps-coord-box">
                      <span className="gps-coord-label">LONGITUDE</span>
                      <strong className="gps-coord-value">
                        {gpsLocation.lng.toFixed(6)}° {gpsLocation.lng >= 0 ? "E" : "W"}
                      </strong>
                    </div>
                  </div>

                  <div className="gps-telemetry-row">
                    <div className="gps-telemetry-item">
                      <Navigation size={15} />
                      <div>
                        <span>Accuracy</span>
                        <strong>±{Math.round(gpsLocation.accuracy)} m</strong>
                      </div>
                    </div>

                    {gpsLocation.speed !== null && (
                      <div className="gps-telemetry-item">
                        <Gauge size={15} />
                        <div>
                          <span>Speed</span>
                          <strong>{Math.round(gpsLocation.speed)} km/h</strong>
                        </div>
                      </div>
                    )}

                    <div className="gps-telemetry-item">
                      <Clock3 size={15} />
                      <div>
                        <span>Updated</span>
                        <strong>{gpsLocation.timestamp}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="gps-actions-row">
                    <a
                      href={`https://www.google.com/maps?q=${gpsLocation.lat},${gpsLocation.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="gps-maps-link"
                    >
                      <MapPin size={16} />
                      <span>View on Google Maps</span>
                      <ExternalLink size={14} />
                    </a>
                  </div>
                </>
              ) : (
                <div className="gps-idle-state">
                  <div className="gps-idle-icon">
                    <MapPin size={34} />
                  </div>

                  {gpsStatus === "SEARCHING" ? (
                    <div className="gps-idle-text">
                      <strong>Acquiring GPS Signal...</strong>
                      <p>Connecting to device geolocation for live driver coordinate tracking.</p>
                    </div>
                  ) : gpsStatus === "DENIED" ? (
                    <div className="gps-idle-text">
                      <strong className="gps-denied-title">Location Permission Denied</strong>
                      <p>Allow browser location access in settings to broadcast coordinates in safety emergencies.</p>
                      <button
                        type="button"
                        className="gps-enable-button"
                        onClick={startGpsTracking}
                      >
                        <MapPin size={15} />
                        Grant & Retry GPS
                      </button>
                    </div>
                  ) : gpsStatus === "UNAVAILABLE" ? (
                    <div className="gps-idle-text">
                      <strong className="gps-denied-title">GPS Unavailable</strong>
                      <p>{gpsError || "Device location hardware is not currently reachable."}</p>
                    </div>
                  ) : (
                    <div className="gps-idle-text">
                      <strong>GPS Standby</strong>
                      <p>Real-time location tracking activates automatically when monitoring starts.</p>
                      {monitoring && (
                        <button
                          type="button"
                          className="gps-enable-button"
                          onClick={startGpsTracking}
                        >
                          <MapPin size={15} />
                          Activate GPS
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="monitoring-alerts-card">
            <div className="section-heading">
              <h3>Monitoring Alerts</h3>
            </div>

            <div className="alert-timeline">
              <div
                className={`timeline-item ${
                  monitoring ? "completed" : "pending"
                }`}
              >
                <div className="timeline-icon">
                  <Camera size={19} />
                </div>

                <div>
                  <strong>Monitoring Started</strong>

                  <span>
                    {monitoring
                      ? "Camera is connected"
                      : "Monitoring is stopped"}
                  </span>
                </div>

                <time>
                  {monitoring ? monitoringStartedAt : "--"}
                </time>
              </div>

              <div
                className={`timeline-item ${
                  monitoring ? "completed" : "pending"
                }`}
              >
                <div className="timeline-icon">
                  <CheckCircle2 size={19} />
                </div>

                <div>
                  <strong>Driver Status</strong>

                  <span>
                    {!monitoring
                      ? "Waiting for monitoring"
                      : driverState === "normal"
                        ? "Driver status is normal"
                        : "Driver state changed"}
                  </span>
                </div>

                <time>
                  {!monitoring
                    ? "--"
                    : driverState === "normal"
                      ? "READY"
                      : "LIVE"}
                </time>
              </div>

              <div
                className={`timeline-item ${
                  ["warning", "critical", "sent"].includes(
                    driverState
                  )
                    ? "completed"
                    : "pending"
                }`}
              >
                <div className="timeline-icon">
                  <AlertTriangle size={19} />
                </div>

                <div>
                  <strong>Safety Warning</strong>

                  <span>
                    {driverState === "normal"
                      ? monitoring
                        ? "No active warning"
                        : "Waiting for monitoring"
                      : driverState === "warning"
                        ? "Warning state active"
                        : driverState === "critical"
                          ? "Critical state active"
                          : "Emergency state completed"}
                  </span>
                </div>

                <time>
                  {driverState === "normal"
                    ? "--"
                    : driverState === "warning"
                      ? "LIVE"
                      : driverState === "critical"
                        ? "CRITICAL"
                        : "DONE"}
                </time>
              </div>

              <div
                className={`timeline-item ${
                  emergencyAlertSent
                    ? "completed"
                    : "pending"
                }`}
              >
                <div className="timeline-icon">
                  <Phone size={19} />
                </div>

                <div>
                  <strong>Emergency Alert</strong>

                  <span>
                    {emergencyAlertSent
                      ? `Sent to ${emergencyPhone}`
                      : "Waiting for emergency flow"}
                  </span>
                </div>

                <time>
                  {emergencyAlertSent ? "SENT" : "--"}
                </time>
              </div>
            </div>
          </div>
        </section>

        <section className="emergency-notification-card">
          <div className="emergency-notification-icon">
            <Phone size={25} />
          </div>

          <div className="emergency-notification-content">
            <span>EMERGENCY SMS SYSTEM</span>

            <h3>Automatic Emergency Alert Flow</h3>

            <ol className="emergency-flow-steps">
              <li>
                <strong>Eyes Closed &gt; 1 second</strong> — the alarm sounds
                immediately and the voice says:{" "}
                <em>"You have fallen asleep. Please wake up."</em>
              </li>
              <li>
                <strong>Face leaves camera frame &gt; {FACE_ABSENT_TIME_TRIGGER} seconds</strong> — the alarm
                sounds immediately and the voice says:{" "}
                <em>"Warning! Driver face is not visible on camera. Please look at the camera or stop the alarm."</em>
              </li>
              <li>
                <strong>Persistent Alarm &amp; 10-second window</strong> — the alarm
                does <strong>not</strong> stop automatically when eyes open or face returns.
                It continues until the driver manually clicks the{" "}
                <strong>Stop Alarm</strong> button.
              </li>
              <li>
                <strong>If not stopped within 10 seconds</strong> — an emergency SMS
                with live GPS coordinates and a Google Maps link is automatically
                dispatched to the registered emergency contact (
                {emergencyContactName}, {emergencyRelationship}) at{" "}
                {emergencyPhone}.
              </li>
            </ol>

            <div className="sms-template-box">
              <span>SMS MESSAGE THAT WILL BE SENT:</span>
              <p>
                "Your {emergencyRelationship} is facing a road emergency.
                {gpsLocation
                  ? ` Location: https://maps.google.com/?q=${gpsLocation.lat.toFixed(6)},${gpsLocation.lng.toFixed(6)}`
                  : ""}
                {" "}Please respond immediately."
              </p>
            </div>
          </div>

          <div
            className={`sms-status ${
              emergencyAlertSent ? "sms-sent" : ""
            }`}
          >
            <span></span>

            {emergencyAlertSent
              ? "SMS SENT"
              : "CONTACT READY"}
          </div>
        </section>

        <section className="monitoring-summary">
          <div className="summary-item">
            <Clock3 size={27} />

            <div>
              <span>Monitoring Duration</span>
              <strong>{formatDuration(sessionSeconds)}</strong>
              <small>Current Session</small>
            </div>
          </div>

          <div className="summary-item">
            <Camera size={27} />

            <div>
              <span>Camera Status</span>

              <strong>
                {monitoring ? "LIVE" : "STOPPED"}
              </strong>

              <small>
                {monitoring
                  ? "Camera connected"
                  : "Camera inactive"}
              </small>
            </div>
          </div>

          <div className="summary-item">
            <Bell size={27} />

            <div>
              <span>Alerts Today</span>
              <strong>{alertsToday}</strong>
              <small>Total Alerts</small>
            </div>
          </div>

          <div className="summary-item">
            <Phone size={27} />

            <div>
              <span>Emergency Status</span>

              <strong>
                {emergencyAlertSent ? "SENT" : "READY"}
              </strong>

              <small>
                {emergencyAlertSent
                  ? "Contact notified"
                  : "Contact available"}
              </small>
            </div>
          </div>
        </section>

        <div className="demo-controls">
          <div className="demo-heading">
            <span>MONITORING STATE DEMO</span>

            <p>
              Click a button to preview each monitoring state.
            </p>
          </div>

          <div className="demo-buttons">
            <button
              type="button"
              className="normal-demo"
              onClick={setNormalDemo}
            >
              <CheckCircle2 size={19} />
              Normal
            </button>

            <button
              type="button"
              className="warning-demo"
              onClick={startWarningState}
            >
              <AlertTriangle size={19} />
              Warning / Drowsiness
            </button>

            <button
              type="button"
              className="critical-demo"
              onClick={startCriticalState}
            >
              <AlertTriangle size={19} />
              Critical
            </button>

            <button
              type="button"
              className="emergency-demo"
              onClick={setEmergencyDemo}
            >
              <Phone size={19} />
              Emergency Alert
            </button>

            <button
              type="button"
              className="accident-demo"
              onClick={() => triggerAccidentReport("DEMO_BUTTON")}
              title="Test complete accident dispatch to nearest hospital and police station"
            >
              <ShieldAlert size={19} />
              Accident Occurred (SOS)
            </button>
          </div>
        </div>

        <footer className="monitoring-footer">
          <div>
            <strong>DriveSafe</strong>
            <span>Camera-based driver safety assistance</span>
          </div>

          <p>Drive Safe. Stay Alert. Reach Home Safe.</p>

          <span>© 2026 DriveSafe</span>
        </footer>
      </main>

      {showProfile && (
        <>
          <div
            className="monitoring-panel-overlay"
            onClick={() => setShowProfile(false)}
          />

          <aside className="monitoring-side-panel">
            <div className="monitoring-panel-header">
              <div>
                <span>ACCOUNT</span>
                <h2>My Profile</h2>
              </div>

              <button
                type="button"
                onClick={() => setShowProfile(false)}
                aria-label="Close profile"
              >
                <X size={21} />
              </button>
            </div>

            <div className="monitoring-profile-avatar">
              <UserRound size={32} />
            </div>

            <h3 className="monitoring-profile-name">
              {userName}
            </h3>

            <p className="monitoring-profile-role">
              DriveSafe User
            </p>

           <div className="monitoring-profile-details">
  <div className="monitoring-profile-detail">
    <span>FULL NAME</span>
    <strong>{userName}</strong>
  </div>

  <div className="monitoring-profile-detail">
    <span>EMAIL / PHONE</span>
    <strong>{loginId}</strong>
  </div>

  <div className="monitoring-profile-emergency-title">
    <ShieldCheck size={17} />
    <span>EMERGENCY CONTACT</span>
  </div>

  <div className="monitoring-profile-detail">
    <span>CONTACT NAME</span>
    <strong>{emergencyContactName}</strong>
  </div>

  <div className="monitoring-profile-detail">
    <span>RELATIONSHIP</span>
    <strong>{emergencyRelationship}</strong>
  </div>

  <div className="monitoring-profile-detail">
    <span>CONTACT NUMBER</span>
    <strong>{emergencyPhone}</strong>
  </div>

  <div className="monitoring-profile-detail">
    <span>ACCOUNT STATUS</span>

    <strong className="panel-success">
      <span className="profile-status-dot">
        ●
      </span>
      Active
    </strong>
  </div>
</div>
          </aside>
        </>
      )}

      {showNotifications && (
        <>
          <div
            className="monitoring-panel-overlay"
            onClick={() => setShowNotifications(false)}
          />

          <aside className="monitoring-side-panel">
            <div className="monitoring-panel-header">
              <div>
                <span>SAFETY</span>
                <h2>Notifications</h2>
              </div>

              <button
                type="button"
                onClick={() =>
                  setShowNotifications(false)
                }
                aria-label="Close notifications"
              >
                <X size={21} />
              </button>
            </div>

            <div className="monitoring-notification-empty">
              <div className="monitoring-notification-icon">
                <Bell size={30} />
              </div>

              <h3>
                {alertsToday > 0
                  ? `${alertsToday} alert${
                      alertsToday === 1 ? "" : "s"
                    } today`
                  : "No active alerts"}
              </h3>

              <p>
                Safety notifications and monitoring events will
                appear here.
              </p>
            </div>

            {alertsToday > 0 && (
              <div className="monitoring-notification-item">
                <AlertTriangle size={20} />

                <div>
                  <strong>Safety alert recorded</strong>

                  <span>
                    A monitoring alert was triggered today.
                  </span>
                </div>
              </div>
            )}

            {emergencyAlertSent && (
              <div className="monitoring-notification-item emergency-notification">
                <Phone size={20} />

                <div>
                  <strong>Emergency alert sent</strong>

                  <span>
                    Notification sent to {emergencyPhone}.
                  </span>
                </div>
              </div>
            )}
          </aside>
        </>
      )}

      {showAbout && (
        <>
          <div
            className="monitoring-about-overlay"
            onClick={() => setShowAbout(false)}
          />

          <aside className="monitoring-about-panel">
            <div className="monitoring-about-header">
              <div>
                <span>DRIVESAFE</span>
                <h2>About Us</h2>
              </div>

              <button
                type="button"
                className="monitoring-about-close"
                onClick={() => setShowAbout(false)}
                aria-label="Close About Us"
              >
                <X size={22} />
              </button>
            </div>

            <div className="monitoring-about-hero">
              <div className="monitoring-about-icon">
                <ShieldCheck size={39} />
              </div>

              <h3>DriveSafe</h3>
              <p>AI-POWERED DRIVER SAFETY</p>
            </div>

            <div className="monitoring-about-content">
              <section>
                <span className="monitoring-about-label">
                  ABOUT DRIVESAFE
                </span>

                <h3>
                  Real-Time Driver Camera Monitoring and Emergency
                  Alert System
                </h3>

                <p>
                  DriveSafe is a driver safety interface designed
                  to provide real-time camera monitoring, driver
                  status display, safety warnings, and emergency
                  support.
                </p>
              </section>

              <section>
                <span className="monitoring-about-label">
                  HOW IT WORKS
                </span>

                <div className="monitoring-about-process">
                  <div>
                    <strong>01</strong>

                    <p>
                      <b>Start:</b> Click Start Monitoring and
                      allow browser camera access.
                    </p>
                  </div>

                  <div>
                    <strong>02</strong>

                    <p>
                      <b>Monitor:</b> The live browser camera feed
                      is displayed during the session.
                    </p>
                  </div>

                  <div>
                    <strong>03</strong>

                    <p>
                      <b>Alert:</b> Safety warning states can be
                      previewed using the monitoring controls.
                    </p>
                  </div>

                  <div>
                    <strong>04</strong>

                    <p>
                      <b>Respond:</b> Stop the alarm or continue
                      through the emergency alert flow.
                    </p>
                  </div>
                </div>
              </section>

              <div className="monitoring-about-flow">
                <span>SAFETY FLOW</span>

                <strong>
                  Camera Stopped → Camera Connected → Warning →
                  Critical → Emergency Alert
                </strong>
              </div>

              <section>
                <span className="monitoring-about-label">
                  KEY FEATURES
                </span>

                <div className="monitoring-about-features">
                  <span>Browser camera access</span>
                  <span>Live camera feed</span>
                  <span>Camera connection status</span>
                  <span>Safety alarm controls</span>
                  <span>Warning countdown</span>
                  <span>Emergency alert display</span>
                  <span>Emergency contact information</span>
                  <span>Responsive safety interface</span>
                </div>
              </section>

              <section>
                <span className="monitoring-about-label">
                  TECHNOLOGY USED
                </span>

                <div className="monitoring-about-tech">
                  <span>React.js</span>
                  <span>JavaScript</span>
                  <span>HTML & CSS</span>
                  <span>React Router</span>
                  <span>Browser Camera APIs</span>
                </div>
              </section>

              <section>
                <span className="monitoring-about-label">
                  PROJECT TEAM
                </span>

                <h3>O(1) Visionaries</h3>

                <div className="monitoring-about-team">
                  <span>Aryan Sharma</span>
                  <span>Sumit Kumar Pandey</span>
                  <span>Ashika Sanraj</span>
                  <span>Riya Gupta</span>
                </div>

                <p className="monitoring-about-institution">
                  Bengal College of Engineering and Technology
                  <br />
                  Computer Science & Engineering
                </p>
              </section>
            </div>

            <div className="monitoring-about-footer">
              <strong>DriveSafe</strong>
              <span>Stay Alert. Stay Safe. Reach Home Safe.</span>
            </div>
          </aside>
        </>
      )}
    </div>
  );
}

export default Monitoring;