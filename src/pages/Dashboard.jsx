import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api, isAuthenticated, getStoredUser } from "../services/api";
import {
  Activity,
  Bell,
  Camera,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Eye,
  Gauge,
  LogOut,
  Menu,
  MonitorCheck,
  Settings,
  Shield,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";

import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();

  const [showProfile, setShowProfile] = useState(false);
  const [showNotifications, setShowNotifications] =
    useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState(getStoredUser());
  const [loading, setLoading] = useState(true);

  const [settings, setSettings] = useState(() => {
    const savedSettings = localStorage.getItem(
      "driveSafeSettings"
    );

    if (savedSettings) {
      try {
        return JSON.parse(savedSettings);
      } catch {
        return {
          aiDetection: true,
          safetyAlerts: true,
          cameraAccess: true,
        };
      }
    }

    return {
      aiDetection: true,
      safetyAlerts: true,
      cameraAccess: true,
    };
  });

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }

    const loadProfile = async () => {
      try {
        const profile = await api.user.getProfile();
        setUser(profile);
      } catch (error) {
        console.error("Dashboard profile loading error:", error);
        if (error.status === 401 || error.status === 403) {
          api.auth.logout();
          navigate("/login");
        }
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [navigate]);

  const toggleSetting = (settingName) => {
    setSettings((previousSettings) => {
      const updatedSettings = {
        ...previousSettings,
        [settingName]: !previousSettings[settingName],
      };

      localStorage.setItem(
        "driveSafeSettings",
        JSON.stringify(updatedSettings)
      );

      return updatedSettings;
    });
  };

  const userName =
    user.fullName ||
    user.name ||
    "User";

  const loginId =
    user.loginId ||
    user.email ||
    user.phone ||
    "Not available";

  const emergencyContact =
    user.emergencyContact || {};

  const emergencyContactName =
    emergencyContact.name ||
    emergencyContact.contactName ||
    user.emergencyContactName ||
    "Not configured";

  const emergencyRelationship =
    emergencyContact.relationship ||
    user.relationship ||
    "Not configured";

  const emergencyPhone =
    emergencyContact.phone ||
    emergencyContact.phoneNumber ||
    user.emergencyPhone ||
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
    setShowSettings(false);
    setShowAbout(false);
  };

  const startMonitoring = () => {
    closePanels();

    navigate("/monitoring", {
      state: {
        autoStart: true,
      },
    });
  };

  const logout = () => {
    api.auth.logout();
    navigate("/login");
  };

  const openGuidelines = () => {
    setMobileMenuOpen(false);

    setTimeout(() => {
      document
        .getElementById("guidelines")
        ?.scrollIntoView({
          behavior: "smooth",
        });
    }, 50);
  };

  return (
    <div className="dashboard-page">
      <aside
        className={`dashboard-sidebar ${
          mobileMenuOpen ? "mobile-open" : ""
        }`}
      >
        <div className="dashboard-logo">
          <div className="dashboard-logo-icon">
            <ShieldCheck size={29} />
          </div>

          <div>
            <h1>
              Drive<span>Safe</span>
            </h1>

            <p>AI-POWERED DRIVER SAFETY</p>
          </div>

          <button
            className="mobile-menu-close"
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={21} />
          </button>
        </div>

        <nav className="dashboard-nav">
          <button
            className="dashboard-nav-item active"
            type="button"
          >
            <Activity size={21} />
            <span>Dashboard</span>
          </button>

          <button
            className="dashboard-nav-item"
            type="button"
            onClick={startMonitoring}
          >
            <Camera size={21} />
            <span>Monitoring</span>
          </button>

          <button
            className={`dashboard-nav-item ${
              showProfile ? "selected" : ""
            }`}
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
            className="dashboard-nav-item"
            type="button"
            onClick={openGuidelines}
          >
            <ShieldCheck size={21} />
            <span>Safety Guidelines</span>
          </button>

          <button
            className={`dashboard-nav-item ${
              showAbout ? "selected" : ""
            }`}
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
            className={`dashboard-nav-item ${
              showSettings ? "selected" : ""
            }`}
            type="button"
            onClick={() => {
              closePanels();
              setShowSettings(true);
              setMobileMenuOpen(false);
            }}
          >
            <Settings size={21} />
            <span>Settings</span>
          </button>
        </nav>

        <div className="sidebar-bottom">
          <button
            className="dashboard-nav-item logout-item"
            type="button"
            onClick={logout}
          >
            <LogOut size={21} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="mobile-topbar">
        <button
          className="mobile-menu-button"
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open menu"
        >
          <Menu size={22} />
        </button>

        <div className="mobile-brand">
          <ShieldCheck size={20} />

          <strong>
            Drive<span>Safe</span>
          </strong>
        </div>
      </div>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <p className="dashboard-small-title">
              DRIVER SAFETY SYSTEM
            </p>

            <h2>Dashboard</h2>
          </div>

          <div className="dashboard-header-right">
            <button
              className="notification-button"
              type="button"
              onClick={() => {
                closePanels();
                setShowNotifications(true);
              }}
              aria-label="Notifications"
            >
              <Bell size={20} />
              <span className="notification-dot"></span>
            </button>

            <button
              className="dashboard-user"
              type="button"
              onClick={() => {
                closePanels();
                setShowProfile(true);
              }}
            >
              <div className="dashboard-user-icon">
                <UserRound size={22} />
              </div>

              <div className="dashboard-user-info">
                <strong>{userName}</strong>
                <span>DriveSafe User</span>
              </div>
            </button>
          </div>
        </header>

        <section className="welcome-section">
          <div className="welcome-content">
            <span className="welcome-label">
              WELCOME TO DRIVESAFE
            </span>

            <h1>
              Drive smarter.
              <br />
              Stay safer.
            </h1>

            <p>
              Your intelligent driving companion is ready to help
              monitor driver alertness in real time.
            </p>
          </div>

          <div className="system-ready">
            <div className="ready-icon">
              <CheckCircle2 size={22} />
            </div>

            <div>
              <strong>System Ready</strong>

              <span>
                All safety components are ready for monitoring.
              </span>
            </div>
          </div>
        </section>

        <section className="status-section">
          <div className="section-heading">
            <span>SYSTEM OVERVIEW</span>
            <h3>Current Status</h3>
          </div>

          <div className="dashboard-status-grid">
            <div className="status-card">
              <div className="status-card-top">
                <div className="status-icon green">
                  <MonitorCheck size={22} />
                </div>

                <span className="status-badge">READY</span>
              </div>

              <h3>System Status</h3>

              <p>
                DriveSafe is ready to begin driver monitoring.
              </p>
            </div>

            <div className="status-card">
              <div className="status-card-top">
                <div className="status-icon blue">
                  <Camera size={22} />
                </div>

                <span className="status-badge blue-badge">
                  {settings.cameraAccess ? "READY" : "OFF"}
                </span>
              </div>

              <h3>Camera Status</h3>

              <p>
                {settings.cameraAccess
                  ? "Camera will activate when monitoring starts."
                  : "Camera access is currently disabled."}
              </p>
            </div>

            <div className="status-card">
              <div className="status-card-top">
                <div className="status-icon purple">
                  <Eye size={22} />
                </div>

                <span className="status-badge purple-badge">
                  {settings.aiDetection ? "READY" : "OFF"}
                </span>
              </div>

              <h3>AI Detection</h3>

              <p>
                {settings.aiDetection
                  ? "Driver alertness detection module is ready."
                  : "AI drowsiness detection is disabled."}
              </p>
            </div>

            <div className="status-card">
  <div className="status-card-top">
    <div className="status-icon orange">
      <Shield size={22} />
    </div>

    <span className="status-badge orange-badge">
      {hasEmergencyContact ? "SET" : "NOT SET"}
    </span>
  </div>

  <h3>Emergency Contact</h3>

  <p>
    {hasEmergencyContact
      ? `${emergencyContactName} (${emergencyRelationship}) is ready for safety alerts.`
      : "Emergency contact details are not configured."}
  </p>
</div>
          </div>
        </section>

        <section className="start-monitoring-card">
          <div className="start-monitoring-left">
            <div className="monitoring-main-icon">
              <Gauge size={31} />
            </div>

            <div className="start-monitoring-content">
              <span className="section-label">
                REAL-TIME SAFETY
              </span>

              <h2>Start Driver Monitoring</h2>

              <p>
                Start camera-based AI monitoring to detect signs
                of drowsiness while driving.
              </p>

              <div className="monitoring-features">
                <span>
                  <CheckCircle2 size={14} />
                  Eye monitoring
                </span>

                <span>
                  <CheckCircle2 size={14} />
                  Drowsiness detection
                </span>

                <span>
                  <CheckCircle2 size={14} />
                  Safety alerts
                </span>
              </div>
            </div>
          </div>

          <button
            className="start-monitoring-button"
            type="button"
            onClick={startMonitoring}
          >
            <span>Start Monitoring</span>
            <ChevronRight size={19} />
          </button>
        </section>

        <section className="how-section">
          <div className="section-heading centered-heading">
            <span>HOW IT WORKS</span>

            <h3>Simple. Smart. Safety-focused.</h3>

            <p>
              DriveSafe continuously checks driver alertness during
              monitoring.
            </p>
          </div>

          <div className="process-container">
            <div className="process-card">
              <span className="process-number">01</span>

              <div className="process-icon">
                <Camera size={26} />
              </div>

              <h4>Camera Starts</h4>

              <p>
                Camera access begins when monitoring is started.
              </p>
            </div>

            <div className="process-connector">
              <ChevronRight size={17} />
            </div>

            <div className="process-card">
              <span className="process-number">02</span>

              <div className="process-icon">
                <Eye size={26} />
              </div>

              <h4>Eyes Are Monitored</h4>

              <p>
                AI analyzes facial landmarks and eye activity.
              </p>
            </div>

            <div className="process-connector">
              <ChevronRight size={17} />
            </div>

            <div className="process-card">
              <span className="process-number">03</span>

              <div className="process-icon">
                <Activity size={26} />
              </div>

              <h4>Drowsiness Detected</h4>

              <p>
                Prolonged eye closure can trigger a safety warning.
              </p>
            </div>

            <div className="process-connector">
              <ChevronRight size={17} />
            </div>

            <div className="process-card">
              <span className="process-number">04</span>

              <div className="process-icon">
                <Bell size={26} />
              </div>

              <h4>Safety Alert</h4>

              <p>
                A warning is shown when unsafe conditions are
                detected.
              </p>
            </div>
          </div>
        </section>

        <section
          id="guidelines"
          className="guidelines-section"
        >
          <div className="section-heading">
            <span>SAFETY FIRST</span>
            <h3>Driving Guidelines</h3>
          </div>

          <div className="guidelines-grid">
            <div className="guideline-card">
              <div className="guideline-icon">
                <Eye size={21} />
              </div>

              <div>
                <h4>Stay Alert</h4>

                <p>
                  Keep your attention on the road and avoid driving
                  when very tired.
                </p>
              </div>
            </div>

            <div className="guideline-card">
              <div className="guideline-icon">
                <Shield size={21} />
              </div>

              <div>
                <h4>Drive Responsibly</h4>

                <p>
                  DriveSafe assists the driver but does not replace
                  responsible driving.
                </p>
              </div>
            </div>

            <div className="guideline-card">
              <div className="guideline-icon">
                <CircleHelp size={21} />
              </div>

              <div>
                <h4>Take Breaks</h4>

                <p>
                  During long journeys, take regular breaks and
                  rest when needed.
                </p>
              </div>
            </div>
          </div>
        </section>

        <footer className="dashboard-footer">
          <div className="footer-brand">
            <div className="footer-logo">
              <ShieldCheck size={18} />
            </div>

            <div>
              <strong>DriveSafe</strong>

              <span>
                AI-powered driver safety assistance
              </span>
            </div>
          </div>

          <div className="footer-message">
            <span>Stay Alert</span>
            <b>•</b>
            <span>Drive Safe</span>
            <b>•</b>
            <span>Reach Safe</span>
          </div>

          <div className="footer-right">
            <span>© 2026 DriveSafe</span>
            <span className="footer-divider"></span>
            <span>Safety comes first</span>
          </div>
        </footer>
      </main>

      {showProfile && (
        <>
          <div
            className="profile-overlay"
            onClick={() => setShowProfile(false)}
          />

          <aside className="profile-panel">
            <div className="profile-panel-header">
              <div>
                <span>ACCOUNT</span>
                <h2>My Profile</h2>
              </div>

              <button
                className="profile-close"
                type="button"
                onClick={() => setShowProfile(false)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="profile-avatar">
              <UserRound size={31} />
            </div>

            <h3>{userName}</h3>

            <p className="profile-role">DriveSafe User</p>

               <div className="profile-details">
  <div className="profile-detail">
    <span>FULL NAME</span>
    <strong>{userName}</strong>
  </div>

  <div className="profile-detail">
    <span>EMAIL / PHONE</span>
    <strong>{loginId}</strong>
  </div>

  <div className="profile-emergency-title">
    <ShieldCheck size={17} />
    <span>EMERGENCY CONTACT</span>
  </div>

  <div className="profile-detail">
    <span>CONTACT NAME</span>
    <strong>{emergencyContactName}</strong>
  </div>

  <div className="profile-detail">
    <span>RELATIONSHIP</span>
    <strong>{emergencyRelationship}</strong>
  </div>

  <div className="profile-detail">
    <span>CONTACT NUMBER</span>
    <strong>{emergencyPhone}</strong>
  </div>

  <div className="profile-detail">
    <span>ACCOUNT STATUS</span>
    <strong className="profile-active">
      ● Active
    </strong>
  </div>
</div>
          </aside>
        </>
      )}

      {showNotifications && (
        <>
          <div
            className="profile-overlay"
            onClick={() => setShowNotifications(false)}
          />

          <aside className="profile-panel">
            <div className="profile-panel-header">
              <div>
                <span>SAFETY</span>
                <h2>Notifications</h2>
              </div>

              <button
                className="profile-close"
                type="button"
                onClick={() => setShowNotifications(false)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="notification-empty">
              <div className="notification-large-icon">
                <Bell size={28} />
              </div>

              <h3>No active alerts</h3>

              <p>
                Safety notifications will appear here during
                monitoring.
              </p>
            </div>
          </aside>
        </>
      )}

      {showSettings && (
        <>
          <div
            className="profile-overlay"
            onClick={() => setShowSettings(false)}
          />

          <aside className="profile-panel">
            <div className="profile-panel-header">
              <div>
                <span>PREFERENCES</span>
                <h2>Settings</h2>
              </div>

              <button
                className="profile-close"
                type="button"
                onClick={() => setShowSettings(false)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="settings-list">
              <div className="settings-item">
                <div>
                  <strong>AI Detection</strong>

                  <span>
                    Real-time drowsiness detection
                  </span>
                </div>

                <button
                  type="button"
                  className={`toggle ${
                    settings.aiDetection
                      ? "active-toggle"
                      : ""
                  }`}
                  onClick={() =>
                    toggleSetting("aiDetection")
                  }
                >
                  <span></span>
                </button>
              </div>

              <div className="settings-item">
                <div>
                  <strong>Safety Alerts</strong>

                  <span>
                    Show warnings during monitoring
                  </span>
                </div>

                <button
                  type="button"
                  className={`toggle ${
                    settings.safetyAlerts
                      ? "active-toggle"
                      : ""
                  }`}
                  onClick={() =>
                    toggleSetting("safetyAlerts")
                  }
                >
                  <span></span>
                </button>
              </div>

              <div className="settings-item">
                <div>
                  <strong>Camera Access</strong>

                  <span>
                    {settings.cameraAccess
                      ? "Camera starts with monitoring"
                      : "Camera access is disabled"}
                  </span>
                </div>

                <button
                  type="button"
                  className={`toggle ${
                    settings.cameraAccess
                      ? "active-toggle"
                      : ""
                  }`}
                  onClick={() =>
                    toggleSetting("cameraAccess")
                  }
                >
                  <span></span>
                </button>
              </div>
            </div>
          </aside>
        </>
      )}

      {showAbout && (
        <>
          <div
            className="profile-overlay"
            onClick={() => setShowAbout(false)}
          />

          <aside className="profile-panel about-panel">
            <div className="profile-panel-header">
              <div>
                <span>DRIVESAFE</span>
                <h2>About Us</h2>
              </div>

              <button
                className="profile-close"
                type="button"
                onClick={() => setShowAbout(false)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="about-hero">
              <div className="about-hero-icon">
                <ShieldCheck size={34} />
              </div>

              <h3>DriveSafe</h3>
              <p>AI-POWERED DRIVER SAFETY</p>
            </div>

            <div className="about-content">
              <section className="about-section about-intro">
                <span className="about-label">
                  ABOUT DRIVESAFE
                </span>

                <h3>
                  AI-Based Real-Time Driver Drowsiness Detection
                  and Emergency Alert System
                </h3>

                <p>
                  DriveSafe is an intelligent driver safety system
                  designed to monitor driver alertness in real
                  time. By combining camera-based monitoring,
                  artificial intelligence, and computer vision, it
                  detects signs of drowsiness, warns the driver,
                  and supports an emergency response when critical
                  conditions continue.
                </p>
              </section>

              <section className="about-section">
                <span className="about-label">THE PROBLEM</span>

                <p>
                  Driver fatigue and drowsiness can reduce
                  concentration, delay reaction time, and increase
                  the risk of road accidents. A driver may not
                  always recognize when their alertness is
                  declining, especially during long journeys or
                  late-night driving.
                </p>
              </section>

              <section className="about-section">
                <span className="about-label">OUR SOLUTION</span>

                <p>
                  DriveSafe continuously observes the driver’s face
                  and eye activity during an active monitoring
                  session. When prolonged eye closure indicates
                  possible drowsiness, the system activates a
                  warning and safety alarm.
                </p>

                <p className="about-paragraph-gap">
                  If the driver does not respond to the warning,
                  the system moves into a Critical state and
                  initiates the emergency notification process for
                  the registered emergency contact.
                </p>
              </section>

              <section className="about-section">
                <span className="about-label">HOW IT WORKS</span>

                <div className="about-process">
                  <div className="about-process-item">
                    <strong>01</strong>

                    <div>
                      <h4>Monitor</h4>

                      <p>
                        The camera continuously captures the
                        driver’s face during an active monitoring
                        session.
                      </p>
                    </div>
                  </div>

                  <div className="about-process-item">
                    <strong>02</strong>

                    <div>
                      <h4>Detect</h4>

                      <p>
                        The AI system analyzes facial landmarks
                        and eye activity to identify prolonged eye
                        closure and possible drowsiness.
                      </p>
                    </div>
                  </div>

                  <div className="about-process-item">
                    <strong>03</strong>

                    <div>
                      <h4>Alert</h4>

                      <p>
                        A warning message and safety alarm are
                        activated to regain the driver’s attention.
                      </p>
                    </div>
                  </div>

                  <div className="about-process-item">
                    <strong>04</strong>

                    <div>
                      <h4>Emergency Response</h4>

                      <p>
                        If the driver remains unresponsive, the
                        system enters the Critical state and
                        automatically initiates the emergency
                        notification process.
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              <div className="about-flow">
                <span>SAFETY FLOW</span>

                <strong>
                  Normal → Warning → Critical → Emergency Alert
                  Sent
                </strong>
              </div>

              <section className="about-section">
                <span className="about-label">KEY FEATURES</span>

                <div className="about-feature-list">
                  <span>
                    Real-time driver alertness monitoring
                  </span>

                  <span>
                    AI-based eye-closure and drowsiness detection
                  </span>

                  <span>
                    Instant warning messages and safety alarms
                  </span>

                  <span>
                    Critical-state monitoring for continued risk
                  </span>

                  <span>Automatic emergency notification</span>
                  <span>Emergency contact management</span>
                  <span>Clear driver status indicators</span>

                  <span>
                    Responsive and safety-focused interface
                  </span>
                </div>
              </section>

              <section className="about-section">
                <span className="about-label">
                  PROJECT OBJECTIVE
                </span>

                <p>
                  The objective of DriveSafe is to develop a
                  reliable driver-assistance system that can
                  identify drowsiness at an early stage, provide
                  timely warnings, and support emergency
                  communication when the driver fails to respond.
                </p>

                <p className="about-paragraph-gap">
                  DriveSafe is designed to provide an additional
                  layer of protection while encouraging
                  responsible and attentive driving.
                </p>
              </section>

              <section className="about-section">
                <span className="about-label">
                  TECHNOLOGY USED
                </span>

                <div className="about-tech-group">
                  <h4>Frontend</h4>

                  <div className="about-tech-list">
                    <span>React.js</span>
                    <span>JavaScript</span>
                    <span>HTML & CSS</span>
                    <span>React Router</span>
                    <span>Browser Camera APIs</span>
                  </div>
                </div>

                <div className="about-tech-group">
                  <h4>AI & Computer Vision</h4>

                  <div className="about-tech-list">
                    <span>Python</span>
                    <span>Flask</span>
                    <span>OpenCV</span>
                    <span>MediaPipe</span>
                    <span>Eye Aspect Ratio (EAR)</span>
                    <span>NumPy</span>
                  </div>
                </div>

                <div className="about-tech-group">
                  <h4>Emergency Support</h4>

                  <div className="about-tech-list">
                    <span>
                      Emergency notification services
                    </span>

                    <span>
                      Registered emergency contact
                    </span>
                  </div>
                </div>
              </section>

              <section className="about-section about-team-section">
                <span className="about-label">
                  PROJECT TEAM
                </span>

                <h3>O(1) Visionaries</h3>

                <h4 className="about-subheading">
                  Team Members
                </h4>

                <div className="about-team-list">
                  <span>Aryan Sharma</span>
                  <span>Sumit Kumar Pandey</span>
                  <span>Ashika Sanraj</span>
                  <span>Riya Gupta</span>
                </div>

                <div className="about-institution">
                  <p>
                    <strong>Institution:</strong>
                    <br />
                    Bengal College of Engineering and Technology
                  </p>

                  <p>
                    <strong>Department:</strong>
                    <br />
                    Computer Science & Engineering
                  </p>
                </div>
              </section>
            </div>

            <div className="about-footer">
              <strong>DriveSafe</strong>

              <span>Stay Alert. Stay Safe. Reach Home Safe.</span>

              <p>
                DriveSafe combines intelligent monitoring, timely
                alerts, and emergency support to help make every
                journey safer.
              </p>
            </div>
          </aside>
        </>
      )}
    </div>
  );
}

export default Dashboard;