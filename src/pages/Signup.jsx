import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api";
import safeDrivingImage from "../assets/safe-driving-green.jpg";

function Signup() {
  const navigate = useNavigate();

  // =========================
  // STATES
  // =========================

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [gender, setGender] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");

  const [emergencyContactName, setEmergencyContactName] =
    useState("");

  const [relationship, setRelationship] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [terms, setTerms] = useState(false);

  const [loading, setLoading] = useState(false);

  // =========================
  // SIGNUP FUNCTION
  // =========================

  const handleSignup = async (e) => {
    e.preventDefault();

    const name = fullName.trim();
    const emailValue = email.trim();
    const phoneValue = phone.trim();
    const emergencyNameValue =
      emergencyContactName.trim();
    const relationshipValue =
      relationship.trim();
    const emergencyValue =
      emergencyPhone.trim();

    // =========================
    // REGEX
    // =========================

    const gmailRegex =
      /^[a-zA-Z0-9._%+-]+@gmail\.com$/;

    const phoneRegex =
      /^[6-9]\d{9}$/;

    // =========================
    // FULL NAME
    // =========================

    if (!name) {
      alert("Please enter your full name.");
      return;
    }

    // =========================
    // EMAIL
    // =========================

    if (!emailValue) {
      alert("Please enter your email address.");
      return;
    }

    if (!gmailRegex.test(emailValue)) {
      alert(
        "Please enter a valid Gmail address."
      );
      return;
    }

    // =========================
    // PHONE
    // =========================

    if (!phoneValue) {
      alert("Please enter your phone number.");
      return;
    }

    if (!phoneRegex.test(phoneValue)) {
      alert(
        "Please enter a valid 10-digit Indian phone number."
      );
      return;
    }

    // =========================
    // GENDER
    // =========================

    if (!gender) {
      alert("Please select your gender.");
      return;
    }

    // =========================
    // DATE OF BIRTH
    // =========================

    if (!dateOfBirth) {
      alert("Please select your date of birth.");
      return;
    }

    // =========================
    // EMERGENCY CONTACT NAME
    // =========================

    if (!emergencyNameValue) {
      alert(
        "Please enter the emergency contact name."
      );
      return;
    }

    // =========================
    // RELATIONSHIP
    // =========================

    if (!relationshipValue) {
      alert(
        "Please enter the relationship with the emergency contact."
      );
      return;
    }

    // =========================
    // EMERGENCY PHONE
    // =========================

    if (!emergencyValue) {
      alert(
        "Please enter an emergency phone number."
      );
      return;
    }

    if (!phoneRegex.test(emergencyValue)) {
      alert(
        "Please enter a valid 10-digit emergency phone number."
      );
      return;
    }

    // =========================
    // PASSWORD
    // =========================

    if (!password) {
      alert("Please create a password.");
      return;
    }

    if (password.length < 8) {
      alert(
        "Password must be at least 8 characters."
      );
      return;
    }

    // =========================
    // CONFIRM PASSWORD
    // =========================

    if (!confirmPassword) {
      alert("Please confirm your password.");
      return;
    }

    if (password !== confirmPassword) {
      alert("Passwords do not match.");
      return;
    }

    // =========================
    // TERMS
    // =========================

    if (!terms) {
      alert(
        "Please accept the Terms & Conditions."
      );
      return;
    }

    // =========================
    // START LOADING
    // =========================

    setLoading(true);

    try {
      await api.auth.register({
        fullName: name,
        email: emailValue,
        phone: phoneValue,
        password: password,
        confirmPassword: confirmPassword,
        gender: gender,
        dateOfBirth: dateOfBirth,
        emergencyContactName: emergencyNameValue,
        relationship: relationshipValue,
        emergencyPhone: emergencyValue,
      });

      alert("Account created successfully! Logging you in...");

      // Automatically log in with new credentials
      try {
        await api.auth.login({
          loginId: emailValue,
          password: password,
        });
        navigate("/dashboard");
      } catch {
        navigate("/login");
      }
    } catch (error) {
      console.error("Registration error:", error);
      alert(
        error.message ||
          "Cannot connect to DriveSafe backend. Make sure Spring Boot is running."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="login-page signup-page"
      style={{
        "--background-image": `url(${safeDrivingImage})`,
      }}
    >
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

            <span>
              AI Monitoring
            </span>
          </div>

          <div className="feature">
            <Phone size={30} />

            <span>
              Emergency Protection
            </span>
          </div>

          <div className="feature">
            <ShieldCheck size={30} />

            <span>
              Your Safety First
            </span>
          </div>

        </div>
      </section>

      {/* =========================
          SIGNUP CARD
      ========================= */}

      <section className="login-card signup-card">

        {/* BRAND */}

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

        {/* WELCOME */}

        <div className="welcome">

          <h2>
            Create Account <span>🚗</span>
          </h2>

          <p>
            Join DriveSafe and make every journey safer
          </p>

        </div>

        {/* FORM */}

        <form onSubmit={handleSignup}>

          {/* FULL NAME */}

          <div className="form-group">

            <label htmlFor="fullName">
              Full Name
            </label>

            <div className="input-box">

              <User
                className="input-icon"
                size={20}
              />

              <input
                id="fullName"
                type="text"
                placeholder="Enter your full name"
                value={fullName}
                onChange={(e) =>
                  setFullName(
                    e.target.value
                  )
                }
                autoComplete="name"
              />

            </div>

          </div>

          {/* EMAIL */}

          <div className="form-group">

            <label htmlFor="email">
              Email Address
            </label>

            <div className="input-box">

              <Mail
                className="input-icon"
                size={20}
              />

              <input
                id="email"
                type="email"
                placeholder="Enter your Gmail address"
                value={email}
                onChange={(e) =>
                  setEmail(
                    e.target.value
                  )
                }
                autoComplete="email"
              />

            </div>

          </div>

          {/* PHONE */}

          <div className="form-group">

            <label htmlFor="phone">
              Phone Number
            </label>

            <div className="input-box">

              <Phone
                className="input-icon"
                size={20}
              />

              <input
                id="phone"
                type="tel"
                placeholder="Enter 10-digit phone number"
                value={phone}
                onChange={(e) => {
                  const value =
                    e.target.value.replace(
                      /\D/g,
                      ""
                    );

                  if (
                    value.length <= 10
                  ) {
                    setPhone(value);
                  }
                }}
                maxLength={10}
                inputMode="numeric"
                autoComplete="tel"
              />

            </div>

          </div>

          {/* GENDER */}

          <div className="form-group">

            <label htmlFor="gender">
              Gender
            </label>

            <div className="input-box">

              <User
                className="input-icon"
                size={20}
              />

              <select
                id="gender"
                value={gender}
                onChange={(e) =>
                  setGender(
                    e.target.value
                  )
                }
              >
                <option value="">
                  Select Gender
                </option>

                <option value="Male">
                  Male
                </option>

                <option value="Female">
                  Female
                </option>

                <option value="Other">
                  Other
                </option>

              </select>

            </div>

          </div>

          {/* DATE OF BIRTH */}

          <div className="form-group">

            <label htmlFor="dateOfBirth">
              Date of Birth
            </label>

            <div className="input-box">

              <input
                id="dateOfBirth"
                type="date"
                value={dateOfBirth}
                onChange={(e) =>
                  setDateOfBirth(
                    e.target.value
                  )
                }
              />

            </div>

          </div>

          {/* EMERGENCY CONTACT NAME */}

          <div className="form-group">

            <label htmlFor="emergencyContactName">
              Emergency Contact Name
            </label>

            <div className="input-box">

              <User
                className="input-icon"
                size={20}
              />

              <input
                id="emergencyContactName"
                type="text"
                placeholder="Enter emergency contact name"
                value={
                  emergencyContactName
                }
                onChange={(e) =>
                  setEmergencyContactName(
                    e.target.value
                  )
                }
                autoComplete="name"
              />

            </div>

          </div>

          {/* RELATIONSHIP */}

          <div className="form-group">

            <label htmlFor="relationship">
              Relationship
            </label>

            <div className="input-box">

              <User
                className="input-icon"
                size={20}
              />

              <input
                id="relationship"
                type="text"
                placeholder="Example: Father, Mother, Brother"
                value={relationship}
                onChange={(e) =>
                  setRelationship(
                    e.target.value
                  )
                }
              />

            </div>

          </div>

          {/* EMERGENCY PHONE */}

          <div className="form-group">

            <label htmlFor="emergencyPhone">
              Emergency Phone Number
            </label>

            <div className="input-box">

              <Phone
                className="input-icon"
                size={20}
              />

              <input
                id="emergencyPhone"
                type="tel"
                placeholder="Enter emergency phone number"
                value={emergencyPhone}
                onChange={(e) => {

                  const value =
                    e.target.value.replace(
                      /\D/g,
                      ""
                    );

                  if (
                    value.length <= 10
                  ) {
                    setEmergencyPhone(
                      value
                    );
                  }

                }}
                maxLength={10}
                inputMode="numeric"
                autoComplete="tel"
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
                placeholder="Create password (8+ characters)"
                value={password}
                onChange={(e) =>
                  setPassword(
                    e.target.value
                  )
                }
                autoComplete="new-password"
              />

              <button
                type="button"
                className="eye-button"
                onClick={() =>
                  setShowPassword(
                    !showPassword
                  )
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

          {/* CONFIRM PASSWORD */}

          <div className="form-group">

            <label htmlFor="confirmPassword">
              Confirm Password
            </label>

            <div className="input-box">

              <LockKeyhole
                className="input-icon"
                size={20}
              />

              <input
                id="confirmPassword"
                type={
                  showConfirmPassword
                    ? "text"
                    : "password"
                }
                placeholder="Confirm your password"
                value={confirmPassword}
                onChange={(e) =>
                  setConfirmPassword(
                    e.target.value
                  )
                }
                autoComplete="new-password"
              />

              <button
                type="button"
                className="eye-button"
                onClick={() =>
                  setShowConfirmPassword(
                    !showConfirmPassword
                  )
                }
              >
                {showConfirmPassword ? (
                  <EyeOff size={20} />
                ) : (
                  <Eye size={20} />
                )}
              </button>

            </div>

          </div>

          {/* TERMS */}

          <label className="signup-terms">

            <input
              type="checkbox"
              checked={terms}
              onChange={(e) =>
                setTerms(
                  e.target.checked
                )
              }
            />

            <span>
              I agree to the Terms & Conditions
            </span>

          </label>

          {/* CREATE ACCOUNT */}

          <button
            type="submit"
            className="login-button"
            disabled={loading}
          >

            <span>
              {loading
                ? "Creating Account..."
                : "Create Account"}
            </span>

            {!loading && (
              <ArrowRight size={21} />
            )}

          </button>

        </form>

        {/* LOGIN LINK */}

        <div className="signup-login">

          <span>
            Already have an account?
          </span>

          <button
            type="button"
            onClick={() =>
              navigate("/login")
            }
          >
            Login
          </button>

        </div>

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
              Your emergency contact helps us
              keep you and your loved ones safer.
            </p>

          </div>

        </div>

      </section>
    </div>
  );
}

export default Signup;