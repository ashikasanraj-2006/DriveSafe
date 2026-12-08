import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
  AlertTriangle,
} from "lucide-react";

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api";

import safeDrivingImage from "../assets/safe-driving-green.jpg";

function Login() {
  const navigate = useNavigate();

  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    const value = loginId.trim();

    // =========================
    // REGEX
    // =========================

    const gmailRegex =
      /^[a-zA-Z0-9._%+-]+@gmail\.com$/;

    const phoneRegex =
      /^[6-9]\d{9}$/;

    // =========================
    // EMAIL / PHONE VALIDATION
    // =========================

    if (!value) {
      alert(
        "Please enter your email or phone number."
      );
      return;
    }

    if (
      !gmailRegex.test(value) &&
      !phoneRegex.test(value)
    ) {
      alert(
        "Please enter a valid Gmail address or 10-digit phone number."
      );
      return;
    }

    // =========================
    // PASSWORD VALIDATION
    // =========================

    if (!password) {
      alert("Please enter your password.");
      return;
    }

    if (password.length < 8) {
      alert(
        "Password must be at least 8 characters."
      );
      return;
    }

    // =========================
    // BACKEND LOGIN
    // =========================

    setLoading(true);
    try {
      await api.auth.login({
        loginId: value,
        password: password,
      });

      alert("Login successful!");
      navigate("/dashboard");
    } catch (error) {
      console.error("Login Error:", error);
      alert(
        error.message ||
        "Cannot connect to server. Please make sure Spring Boot backend is running."
      );
    } finally {
      setLoading(false);
    }
  };
  return (
    <div
      className="login-page"
      style={{
        "--background-image": `url(${safeDrivingImage})`,
      }}
    >
      {/* =========================
          BACKGROUND
      ========================= */}

      <div className="background-image"></div>

      <div className="page-overlay"></div>


      {/* =========================
          LEFT SIDE
      ========================= */}

      <section className="hero-content">

        <div className="hero-text">

          <h1>Safe Driving</h1>

          <h2>Secure Future</h2>

          <p>Stay Alert, Stay Safe</p>

          <div className="hero-line"></div>

        </div>


        <div className="safety-features">

          <div className="feature">
            <ShieldCheck size={30} />
            <span>AI Monitoring</span>
          </div>


          <div className="feature">
            <AlertTriangle size={30} />
            <span>Drowsiness Alert</span>
          </div>


          <div className="feature">
            <ShieldCheck size={30} />
            <span>Your Safety First</span>
          </div>

        </div>

      </section>


      {/* =========================
          LOGIN CARD
      ========================= */}

      <section className="login-card">

        {/* =========================
            BRAND
        ========================= */}

        <div className="brand">

          <div className="brand-icon">
            <ShieldCheck size={58} />
          </div>

          <h1>
            Drive<span>Safe</span>
          </h1>

          <p>
            AI-Powered Drowsiness Detection
          </p>

        </div>


        {/* =========================
            WELCOME
        ========================= */}

        <div className="welcome">

          <h2>
            Welcome Back <span>👋</span>
          </h2>

          <p>
            Login to continue your safety journey
          </p>

        </div>


        {/* =========================
            LOGIN FORM
        ========================= */}

        <form onSubmit={handleLogin}>

          {/* EMAIL OR PHONE */}

          <div className="form-group">

            <label htmlFor="loginId">
              Email or Phone Number
            </label>

            <div className="input-box">

              <Mail
                className="input-icon"
                size={20}
              />

              <input
                id="loginId"
                type="text"
                placeholder="Enter email or phone number"
                value={loginId}
                onChange={(e) =>
                  setLoginId(e.target.value)
                }
                autoComplete="username"
              />

            </div>

          </div>


          {/* PASSWORD */}

          <div className="form-group">

            <label htmlFor="password">
              Password
            </label>

            <div className="input-box">

              <LockKeyhole
                className="input-icon"
                size={20}
              />

              <input
                id="password"
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                placeholder="Enter your password"
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                autoComplete="current-password"
              />

              <button
                type="button"
                className="eye-button"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
                aria-label={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
              >
                {showPassword ? (
                  <EyeOff size={20} />
                ) : (
                  <Eye size={20} />
                )}
              </button>

            </div>

          </div>


          {/* REMEMBER ME */}

    <div className="login-options">


        <label className="remember">

        <input type="checkbox" />

        <span>
            Remember me
        </span>

        </label>

    </div>


          {/* LOGIN BUTTON */}

          <button
            type="submit"
            className="login-button"
            disabled={loading}
          >

            <span>{loading ? "Logging in..." : "Login"}</span>

            <ArrowRight size={21} />

          </button>

        </form>


        {/* DIVIDER */}

        <div className="divider">

          <span></span>

          <p>OR</p>

          <span></span>

        </div>


        {/* CREATE ACCOUNT */}

        <button
          type="button"
          className="create-account"
          onClick={() => navigate("/signup")}
        >

          <span>
            Create New Account
          </span>

          <UserRound size={19} />

        </button>


        {/* SAFETY MESSAGE */}

        <div className="safety-box">

          <div className="safety-box-icon">

            <ShieldCheck size={34} />

          </div>

          <div>

            <h3>
              Drive Safe, Arrive Safe
            </h3>

            <p>
              Your safety is our priority.
              Stay alert and let AI help
              you drive safely.
            </p>

          </div>

        </div>

      </section>

    </div>
  );
}

export default Login;