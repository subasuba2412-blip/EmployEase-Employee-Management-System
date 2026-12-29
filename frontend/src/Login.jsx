
import { useState } from "react";

import {
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  KeyRound,
  Copy,
  CheckCircle2
} from "lucide-react";

import API from "./api";
import "./Login.css";

function Login({ onLogin }) {

  const [mode, setMode] = useState("login");

  // LOGIN FIELDS
  const [email, setEmail] = useState("subasuba2412@gmail.com");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // RECOVERY FIELDS
  const [recoveryCode, setRecoveryCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  // UI STATE
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [newRecoveryCode, setNewRecoveryCode] = useState("");
  const [copied, setCopied] = useState(false);

  // ADMIN LOGIN
  const handleLogin = async (e) => {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {

      const response = await API.post("/auth/login", {
        email: email.trim(),
        password
      });

      if (response.data.success) {

        sessionStorage.setItem(
          "employease_token",
          response.data.token
        );

        onLogin(response.data.admin);
      }

    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Unable to login. Please try again."
      );

    } finally {

      setLoading(false);

    }
  };

  // FORGOT PASSWORD
  const handleForgotPassword = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");
    setSuccess("");

    if (!email.trim() || !recoveryCode.trim() ||
        !newPassword || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }

    if (newPassword.length < 12) {
      setError("New password must contain at least 12 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    setLoading(true);

    try {

      const response = await API.post(
        "/auth/forgot-password",
        {
          email: email.trim(),
          recoveryCode: recoveryCode.trim().toUpperCase(),
          newPassword,
          confirmPassword
        }
      );

      if (response.data.success) {

        // SHOW THE NEW ONE-TIME RECOVERY CODE
        setNewRecoveryCode(
          response.data.newRecoveryCode
        );

        setSuccess(
          "Password reset successful! Save your new recovery code."
        );

        setPassword("");
        setRecoveryCode("");
        setNewPassword("");
        setConfirmPassword("");

      }

    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Password reset failed. Please check your details."
      );

    } finally {

      setLoading(false);

    }
  };

  // COPY NEW RECOVERY CODE
  const copyRecoveryCode = async () => {

    try {

      await navigator.clipboard.writeText(
        newRecoveryCode
      );

      setCopied(true);

    } catch (error) {

      setError(
        "Copy failed. Please select and copy the recovery code manually."
      );

    }

  };

  // RETURN TO LOGIN
  const backToLogin = () => {

    setMode("login");
    setError("");
    setSuccess("");
    setRecoveryCode("");
    setNewPassword("");
    setConfirmPassword("");
    setNewRecoveryCode("");
    setCopied(false);

  };

  return (

    <div className="login-page">

      <div className="login-background-glow glow-one" />
      <div className="login-background-glow glow-two" />

      <div className="login-container">

        {/* BRAND */}
        <div className="login-brand">

          <div className="login-brand-icon">
            <ShieldCheck size={27} />
          </div>

          <h1>
            Employ<span>Ease</span>
          </h1>

          <p>Smart Employee Management Platform</p>

        </div>

        {/* LOGIN CARD */}
        <div className="login-card">

          {/* SUCCESS RECOVERY CODE */}
          {newRecoveryCode ? (

            <div className="recovery-success">

              <div className="recovery-success-icon">
                <CheckCircle2 size={28} />
              </div>

              <h2>Password Reset Successful!</h2>

              <p>
                Your password has been changed.
                Save your new recovery code safely.
              </p>

              <label>New Recovery Code</label>

              <div className="recovery-code-display">
                <span>{newRecoveryCode}</span>
              </div>

              <button
                type="button"
                className="login-submit-btn"
                onClick={copyRecoveryCode}
              >
                <Copy size={17} />
                {copied ? "Copied Successfully" : "Copy Recovery Code"}
              </button>

              <p className="recovery-warning">
                This code is shown only once.
                Store it somewhere secure.
              </p>

              <button
                type="button"
                className="recovery-back-btn"
                onClick={backToLogin}
              >
                <ArrowLeft size={16} />
                Back to Login
              </button>

            </div>

          ) : (

            <>

              {/* FORM HEADING */}
              <div className="login-card-heading">

                <div className="login-security-icon">
                  {mode === "login"
                    ? <Lock size={21} />
                    : <KeyRound size={21} />}
                </div>

                <h2>
                  {mode === "login"
                    ? "Welcome back!"
                    : "Reset Password"}
                </h2>

                <p>
                  {mode === "login"
                    ? "Sign in to access your admin workspace."
                    : "Verify your recovery code and create a new password."}
                </p>

              </div>

              {/* MESSAGES */}
              {error && (
                <div className="login-error" role="alert">
                  {error}
                </div>
              )}

              {success && (
                <div className="login-success" role="status">
                  {success}
                </div>
              )}

              {/* LOGIN FORM */}
              {mode === "login" && (

                <form onSubmit={handleLogin}>

                  <div className="login-field">

                    <label htmlFor="login-email">
                      Email Address
                    </label>

                    <div className="login-input-wrapper">

                      <Mail size={18} />

                      <input
                        id="login-email"
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="Enter your email"
                        autoComplete="username"
                        required
                      />

                    </div>

                  </div>

                  <div className="login-field">

                    <label htmlFor="login-password">
                      Password
                    </label>

                    <div className="login-input-wrapper">

                      <Lock size={18} />

                      <input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        autoComplete="current-password"
                        required
                      />

                      <button
                        type="button"
                        className="login-password-toggle"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label="Toggle password visibility"
                      >
                        {showPassword
                          ? <EyeOff size={18} />
                          : <Eye size={18} />}
                      </button>

                    </div>

                  </div>

                  <div className="forgot-password-row">

                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot");
                        setError("");
                        setSuccess("");
                      }}
                    >
                      Forgot Password?
                    </button>

                  </div>

                  <button
                    type="submit"
                    className="login-submit-btn"
                    disabled={loading}
                  >
                    {loading ? (
                      "Signing in..."
                    ) : (
                      <>
                        Sign In
                        <ArrowRight size={18} />
                      </>
                    )}
                  </button>

                </form>

              )}

              {/* FORGOT PASSWORD FORM */}
              {mode === "forgot" && (

                <form onSubmit={handleForgotPassword}>

                  <div className="login-field">

                    <label htmlFor="recovery-email">
                      Admin Email
                    </label>

                    <div className="login-input-wrapper">

                      <Mail size={18} />

                      <input
                        id="recovery-email"
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="Enter admin email"
                        autoComplete="email"
                        required
                      />

                    </div>

                  </div>

                  <div className="login-field">

                    <label htmlFor="recovery-code">
                      Recovery Code
                    </label>

                    <div className="login-input-wrapper">

                      <KeyRound size={18} />

                      <input
                        id="recovery-code"
                        type="text"
                        value={recoveryCode}
                        onChange={e => setRecoveryCode(e.target.value)}
                        placeholder="Enter your recovery code"
                        autoComplete="off"
                        required
                      />

                    </div>

                  </div>

                  <div className="login-field">

                    <label htmlFor="new-password">
                      New Password
                    </label>

                    <div className="login-input-wrapper">

                      <Lock size={18} />

                      <input
                        id="new-password"
                        type={showNewPassword ? "text" : "password"}
                        value={newPassword}
                        onChange={e => setNewPassword(e.target.value)}
                        placeholder="At least 12 characters"
                        autoComplete="new-password"
                        minLength={12}
                        required
                      />

                      <button
                        type="button"
                        className="login-password-toggle"
                        onClick={() =>
                          setShowNewPassword(!showNewPassword)
                        }
                      >
                        {showNewPassword
                          ? <EyeOff size={18} />
                          : <Eye size={18} />}
                      </button>

                    </div>

                  </div>

                  <div className="login-field">

                    <label htmlFor="confirm-password">
                      Confirm Password
                    </label>

                    <div className="login-input-wrapper">

                      <Lock size={18} />

                      <input
                        id="confirm-password"
                        type="password"
                        value={confirmPassword}
                        onChange={e => setConfirmPassword(e.target.value)}
                        placeholder="Confirm new password"
                        autoComplete="new-password"
                        minLength={12}
                        required
                      />

                    </div>

                  </div>

                  <button
                    type="submit"
                    className="login-submit-btn"
                    disabled={loading}
                  >
                    {loading
                      ? "Resetting Password..."
                      : "Reset Password"}
                  </button>

                  <button
                    type="button"
                    className="recovery-back-btn"
                    onClick={backToLogin}
                  >
                    <ArrowLeft size={16} />
                    Back to Login
                  </button>

                </form>

              )}

              <div className="login-card-footer">
                <ShieldCheck size={15} />
                Secure Administrator Access
              </div>

            </>

          )}

        </div>

        <div className="login-footer">
          © 2026 EmployEase. All rights reserved.
        </div>

      </div>

    </div>

  );
}

export default Login;
