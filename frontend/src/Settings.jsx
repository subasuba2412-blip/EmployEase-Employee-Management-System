
import { useEffect, useState } from "react";
import API from "./api";

import {
  User,
  Building2,
  Lock,
  Bell,
  Save,
  Eye,
  EyeOff,
  ShieldCheck
} from "lucide-react";

import "./Settings.css";

function Settings() {

  const [activeTab, setActiveTab] = useState("profile");
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const [profile, setProfile] = useState({
    name: "Suba",
    email: "admin@employease.com",
    phone: "",
    role: "Administrator"
  });

  const [company, setCompany] = useState({
    name: "EmployEase",
    email: "company@employease.com",
    phone: "",
    address: ""
  });

  const [password, setPassword] = useState({
    current: "",
    newPassword: "",
    confirm: ""
  });

  const [notifications, setNotifications] = useState({
    email: true,
    attendance: true,
    employee: true,
    department: false
  });

  // LOAD SETTINGS FROM MONGODB
  useEffect(() => {

    let active = true;

    const fetchSettings = async () => {

      try {

        const response = await API.get("/settings");

        if (active && response.data.success) {

          const saved = response.data.settings;

          if (saved.profile) {
            setProfile(prev => ({
              ...prev,
              ...saved.profile
            }));
          }

          if (saved.company) {
            setCompany(prev => ({
              ...prev,
              ...saved.company
            }));
          }

          if (saved.notifications) {
            setNotifications(prev => ({
              ...prev,
              ...saved.notifications
            }));
          }

        }

      } catch (error) {

        console.error("Settings loading failed:", error);

        if (active) {
          setMessage(
            error.response?.data?.message ||
            "Unable to load settings."
          );

          setMessageType("error");
        }

      } finally {

        if (active) {
          setLoading(false);
        }

      }
    };

    fetchSettings();

    return () => {
      active = false;
    };

  }, []);

  // UPDATE PROFILE INPUT
  const updateProfile = (field, value) => {
    setProfile(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // UPDATE COMPANY INPUT
  const updateCompany = (field, value) => {
    setCompany(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // DISPLAY MESSAGE
  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  // SAVE PROFILE TO MONGODB
  const saveProfile = async () => {

    if (!profile.name.trim() || !profile.email.trim()) {
      showMessage(
        "Name and email are required.",
        "error"
      );
      return;
    }

    setSaving(true);
    setMessage("");

    try {

      const response = await API.put("/settings", {
        profile
      });

      if (response.data.success) {
        setProfile(prev => ({
          ...prev,
          ...response.data.settings.profile
        }));

        showMessage(
          "Profile settings updated successfully!"
        );
      }

    } catch (error) {

      console.error("Profile save failed:", error);

      showMessage(
        error.response?.data?.message ||
        "Unable to save profile.",
        "error"
      );

    } finally {

      setSaving(false);

    }
  };

  // SAVE COMPANY DETAILS TO MONGODB
  const saveCompany = async () => {

    if (!company.name.trim() || !company.email.trim()) {
      showMessage(
        "Company name and email are required.",
        "error"
      );
      return;
    }

    setSaving(true);
    setMessage("");

    try {

      const response = await API.put("/settings", {
        company
      });

      if (response.data.success) {
        setCompany(prev => ({
          ...prev,
          ...response.data.settings.company
        }));

        showMessage(
          "Company information updated successfully!"
        );
      }

    } catch (error) {

      console.error("Company save failed:", error);

      showMessage(
        error.response?.data?.message ||
        "Unable to save company information.",
        "error"
      );

    } finally {

      setSaving(false);

    }
  };

  // PASSWORD FORM VALIDATION
  const savePassword = () => {

    if (
      !password.current ||
      !password.newPassword ||
      !password.confirm
    ) {
      showMessage(
        "Please fill in all password fields.",
        "error"
      );
      return;
    }

    if (password.newPassword.length < 8) {
      showMessage(
        "New password must contain at least 8 characters.",
        "error"
      );
      return;
    }

    if (password.newPassword !== password.confirm) {
      showMessage(
        "New password and confirm password do not match.",
        "error"
      );
      return;
    }

    showMessage(
      "Password validation successful. Admin login and authentication must be configured before securely changing your password.",
      "info"
    );
  };

  // TOGGLE NOTIFICATION
  const toggleNotification = (field) => {

    setNotifications(prev => ({
      ...prev,
      [field]: !prev[field]
    }));

    setMessage("");
  };

  // SAVE NOTIFICATION PREFERENCES
  const saveNotifications = async () => {

    setSaving(true);
    setMessage("");

    try {

      const response = await API.put("/settings", {
        notifications
      });

      if (response.data.success) {
        setNotifications(prev => ({
          ...prev,
          ...response.data.settings.notifications
        }));

        showMessage(
          "Notification preferences updated successfully!"
        );
      }

    } catch (error) {

      console.error("Notification save failed:", error);

      showMessage(
        error.response?.data?.message ||
        "Unable to save notification preferences.",
        "error"
      );

    } finally {

      setSaving(false);

    }
  };

  // SETTINGS TABS
  const tabs = [
    {
      id: "profile",
      label: "Admin Profile",
      icon: User
    },
    {
      id: "company",
      label: "Company Information",
      icon: Building2
    },
    {
      id: "password",
      label: "Change Password",
      icon: Lock
    },
    {
      id: "notifications",
      label: "Notifications",
      icon: Bell
    }
  ];

  return (

    <div className="settings-page">

      {/* SETTINGS HEADER */}
      <div className="settings-header">

        <div>
          <h1>Settings</h1>
          <p>
            Manage your account and application preferences.
          </p>
        </div>

        <div className="settings-security">
          <ShieldCheck size={19} />
          Admin Settings
        </div>

      </div>

      <div className="settings-layout">

        {/* SETTINGS SIDEBAR */}
        <aside className="settings-sidebar">

          <h3>GENERAL SETTINGS</h3>

          {tabs.map(tab => {

            const Icon = tab.icon;

            return (

              <button
                key={tab.id}
                className={`settings-tab ${
                  activeTab === tab.id ? "active" : ""
                }`}
                onClick={() => {
                  setActiveTab(tab.id);
                  setMessage("");
                }}
              >

                <Icon size={18} />
                <span>{tab.label}</span>

              </button>

            );

          })}

        </aside>

        {/* SETTINGS CONTENT */}
        <div className="settings-content">

          {message && (
            <div
              className="settings-message"
              role="status"
            >
              {message}
            </div>
          )}

          {loading ? (

            <section>
              <div className="settings-section-heading">
                <h2>Loading Settings...</h2>
                <p>Connecting to your database.</p>
              </div>
            </section>

          ) : (

            <>

              {/* ADMIN PROFILE */}
              {activeTab === "profile" && (

                <section>

                  <div className="settings-section-heading">
                    <h2>Admin Profile</h2>
                    <p>
                      Update your personal account information.
                    </p>
                  </div>

                  <div className="settings-profile-avatar">
                    {profile.name.charAt(0).toUpperCase() || "A"}
                  </div>

                  <div className="settings-form-grid">

                    <div className="settings-field">
                      <label>Full Name</label>

                      <input
                        value={profile.name}
                        onChange={e =>
                          updateProfile("name", e.target.value)
                        }
                        placeholder="Enter full name"
                      />
                    </div>

                    <div className="settings-field">
                      <label>Email Address</label>

                      <input
                        type="email"
                        value={profile.email}
                        onChange={e =>
                          updateProfile("email", e.target.value)
                        }
                        placeholder="Enter email"
                      />
                    </div>

                    <div className="settings-field">
                      <label>Phone Number</label>

                      <input
                        value={profile.phone}
                        onChange={e =>
                          updateProfile("phone", e.target.value)
                        }
                        placeholder="Enter phone number"
                      />
                    </div>

                    <div className="settings-field">
                      <label>Role</label>
                      <input value={profile.role} disabled />
                    </div>

                  </div>

                  <button
                    className="settings-save-btn"
                    onClick={saveProfile}
                    disabled={saving}
                  >
                    <Save size={17} />
                    {saving ? "Saving..." : "Save Profile"}
                  </button>

                </section>

              )}

              {/* COMPANY INFORMATION */}
              {activeTab === "company" && (

                <section>

                  <div className="settings-section-heading">
                    <h2>Company Information</h2>
                    <p>
                      Manage your organization details.
                    </p>
                  </div>

                  <div className="settings-form-grid">

                    <div className="settings-field">
                      <label>Company Name</label>

                      <input
                        value={company.name}
                        onChange={e =>
                          updateCompany("name", e.target.value)
                        }
                      />
                    </div>

                    <div className="settings-field">
                      <label>Company Email</label>

                      <input
                        type="email"
                        value={company.email}
                        onChange={e =>
                          updateCompany("email", e.target.value)
                        }
                      />
                    </div>

                    <div className="settings-field">
                      <label>Contact Number</label>

                      <input
                        value={company.phone}
                        onChange={e =>
                          updateCompany("phone", e.target.value)
                        }
                        placeholder="Enter contact number"
                      />
                    </div>

                    <div className="settings-field full-width">
                      <label>Company Address</label>

                      <textarea
                        rows="4"
                        value={company.address}
                        onChange={e =>
                          updateCompany("address", e.target.value)
                        }
                        placeholder="Enter company address"
                      />
                    </div>

                  </div>

                  <button
                    className="settings-save-btn"
                    onClick={saveCompany}
                    disabled={saving}
                  >
                    <Save size={17} />
                    {saving
                      ? "Saving..."
                      : "Save Company Details"}
                  </button>

                </section>

              )}

              {/* CHANGE PASSWORD */}
              {activeTab === "password" && (

                <section>

                  <div className="settings-section-heading">
                    <h2>Change Password</h2>
                    <p>
                      Update your account password securely.
                    </p>
                  </div>

                  <div className="settings-password-form">

                    <div className="settings-field">
                      <label>Current Password</label>

                      <div className="settings-password-input">

                        <input
                          type={showPassword ? "text" : "password"}
                          value={password.current}
                          onChange={e =>
                            setPassword(prev => ({
                              ...prev,
                              current: e.target.value
                            }))
                          }
                          placeholder="Enter current password"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setShowPassword(!showPassword)
                          }
                        >
                          {showPassword
                            ? <EyeOff size={18} />
                            : <Eye size={18} />}
                        </button>

                      </div>
                    </div>

                    <div className="settings-field">
                      <label>New Password</label>

                      <div className="settings-password-input">

                        <input
                          type={showNewPassword ? "text" : "password"}
                          value={password.newPassword}
                          onChange={e =>
                            setPassword(prev => ({
                              ...prev,
                              newPassword: e.target.value
                            }))
                          }
                          placeholder="Enter new password"
                        />

                        <button
                          type="button"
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

                    <div className="settings-field">
                      <label>Confirm New Password</label>

                      <input
                        type="password"
                        value={password.confirm}
                        onChange={e =>
                          setPassword(prev => ({
                            ...prev,
                            confirm: e.target.value
                          }))
                        }
                        placeholder="Confirm new password"
                      />
                    </div>

                    <p className="settings-hint">
                      Password must contain at least 8 characters.
                    </p>

                    <p className="settings-hint">
                      Secure password updating will be enabled
                      after admin authentication is implemented.
                    </p>

                  </div>

                  <button
                    className="settings-save-btn"
                    onClick={savePassword}
                  >
                    <Lock size={17} />
                    Validate Password
                  </button>

                </section>

              )}

              {/* NOTIFICATIONS */}
              {activeTab === "notifications" && (

                <section>

                  <div className="settings-section-heading">
                    <h2>Notification Preferences</h2>
                    <p>
                      Choose which notifications you want to receive.
                    </p>
                  </div>

                  <div className="notification-list">

                    {[
                      {
                        id: "email",
                        title: "Email Notifications",
                        description:
                          "Receive important updates through email."
                      },
                      {
                        id: "attendance",
                        title: "Attendance Updates",
                        description:
                          "Get updates about employee attendance."
                      },
                      {
                        id: "employee",
                        title: "Employee Activities",
                        description:
                          "Get notified about employee changes."
                      },
                      {
                        id: "department",
                        title: "Department Updates",
                        description:
                          "Receive department-related notifications."
                      }
                    ].map(item => (

                      <div
                        className="notification-item"
                        key={item.id}
                      >

                        <div>
                          <strong>{item.title}</strong>
                          <p>{item.description}</p>
                        </div>

                        <button
                          type="button"
                          className={`notification-toggle ${
                            notifications[item.id] ? "enabled" : ""
                          }`}
                          onClick={() =>
                            toggleNotification(item.id)
                          }
                          aria-label={`Toggle ${item.title}`}
                          aria-pressed={notifications[item.id]}
                        >
                          <span />
                        </button>

                      </div>

                    ))}

                  </div>

                  <button
                    className="settings-save-btn"
                    onClick={saveNotifications}
                    disabled={saving}
                  >
                    <Save size={17} />
                    {saving ? "Saving..." : "Save Preferences"}
                  </button>

                </section>

              )}

            </>

          )}

        </div>

      </div>

    </div>

  );
}

export default Settings;
