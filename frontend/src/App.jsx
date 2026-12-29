
import { useState, useEffect } from "react";

import Employees from "./Employees";
import Departments from "./Departments";
import Attendance from "./Attendance";
import SettingsPage from "./Settings";
import Login from "./Login";
import API from "./api";
import Payroll from "./Payroll";

import {
  LayoutDashboard,
  Users,
  Building2,
  CalendarDays,
  Settings,
  Search,
  Bell,
  Plus,
  MoreHorizontal,
  UserCheck,
  UserX,
  TrendingUp,
  ChevronDown,
  Menu,
  X,
  ArrowUpRight,
  LogOut,
  Wallet
} from "lucide-react";

import "./App.css";

// DEFAULT DEPARTMENTS
const DEFAULT_DEPARTMENTS = [
  "Engineering",
  "Design",
  "Human Resources",
  "Marketing",
  "Finance",
  "Sales"
];

// FORMAT EMPLOYEE DATA FROM MONGODB
const formatEmployee = (employee) => ({
  ...employee,
  id: employee._id || employee.id,
  role: employee.position || employee.role || "",
  initials:
    employee.name
      ?.trim()
      .split(/\s+/)
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "EM",
  color: employee.color || "purple"
});


// =====================================================
// DASHBOARD COMPONENT
// =====================================================

function Dashboard({ onLogout, admin }) {

  // EMPLOYEE STATE
  const [employees, setEmployees] = useState([]);

  // DEPARTMENT STATE
  const [departmentList, setDepartmentList] = useState(
    DEFAULT_DEPARTMENTS
  );

  // GENERAL STATE
  const [search, setSearch] = useState("");
  const [activePage, setActivePage] = useState("Dashboard");
  const [showModal, setShowModal] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    name: "",
    role: "",
    department: "",
    email: ""
  });

  // ADMIN DISPLAY DETAILS
  const adminName = admin?.name || "Admin";

  const adminInitial =
    adminName.charAt(0).toUpperCase() || "A";


  // =====================================================
  // LOAD EMPLOYEES FROM MONGODB
  // =====================================================

  useEffect(() => {

    let active = true;

    const fetchEmployees = async () => {

      try {

        const response = await API.get("/employees");

        if (active && response.data.success) {

          setEmployees(
            response.data.employees.map(formatEmployee)
          );

        }

      } catch (error) {

        console.error(
          "Employee loading failed:",
          error
        );

        if (active) {
          alert(
            error.response?.data?.message ||
            "Unable to load employees. Please check backend connection."
          );
        }

      } finally {

        if (active) {
          setLoading(false);
        }

      }

    };

    fetchEmployees();

    return () => {
      active = false;
    };

  }, []);


  // =====================================================
  // LOAD DEPARTMENTS FROM MONGODB
  // =====================================================

  useEffect(() => {

    let active = true;

    const fetchDepartments = async () => {

      try {

        const response = await API.get("/departments");

        let names = response.data.departments || [];

        // CREATE DEFAULT DEPARTMENTS IF DATABASE IS EMPTY
        if (names.length === 0) {

          const created = [];

          for (const name of DEFAULT_DEPARTMENTS) {

            const result = await API.post(
              "/departments",
              { name }
            );

            created.push(
              result.data.department.name
            );

          }

          names = created;

        }

        if (active) {
          setDepartmentList(names);
        }

      } catch (error) {

        console.error(
          "Department loading failed:",
          error
        );

      }

    };

    fetchDepartments();

    return () => {
      active = false;
    };

  }, []);


  // =====================================================
  // SEARCH EMPLOYEES
  // =====================================================

  const filteredEmployees = employees.filter(employee =>
    `${employee.name} ${employee.role} ${employee.department}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );


  // =====================================================
  // DASHBOARD STATISTICS
  // =====================================================

  const activeCount = employees.filter(
    e => e.status === "Active"
  ).length;

  const inactiveCount = employees.filter(
    e => e.status !== "Active"
  ).length;

  const departmentCount = departmentList.length;


  // =====================================================
  // ADD EMPLOYEE TO MONGODB
  // =====================================================

  const addEmployee = async (e) => {

    e.preventDefault();

    try {

      const response = await API.post(
        "/employees",
        {
          name: form.name.trim(),
          email: form.email.trim(),
          department: form.department,
          position: form.role,
          status: "Active"
        }
      );

      if (response.data.success) {

        const newEmployee = formatEmployee(
          response.data.employee
        );

        setEmployees(prev => [
          newEmployee,
          ...prev
        ]);

        setForm({
          name: "",
          role: "",
          department: "",
          email: ""
        });

        setShowModal(false);

        alert("Employee added successfully!");

      }

    } catch (error) {

      console.error(
        "Add employee failed:",
        error
      );

      alert(
        error.response?.data?.message ||
        "Unable to add employee. Please try again."
      );

    }

  };


  // =====================================================
  // DELETE EMPLOYEE FROM MONGODB
  // =====================================================

  const deleteEmployee = async (employee) => {

    const confirmed = window.confirm(
      `Delete ${employee.name}?`
    );

    if (!confirmed) return;

    try {

      await API.delete(
        `/employees/${employee._id || employee.id}`
      );

      setEmployees(prev =>
        prev.filter(
          e =>
            String(e.id) !== String(employee.id)
        )
      );

      alert("Employee deleted successfully!");

    } catch (error) {

      console.error(
        "Delete employee failed:",
        error
      );

      alert(
        error.response?.data?.message ||
        "Unable to delete employee."
      );

    }

  };


  // =====================================================
  // SIDEBAR NAVIGATION
  // =====================================================

  const navigation = [
    {
      title: "MAIN MENU",
      items: [
        { name: "Dashboard", icon: LayoutDashboard },
        { name: "Employees", icon: Users },
        { name: "Departments", icon: Building2 },
        { name: "Attendance", icon: CalendarDays },
        { name: "Payroll", icon: Wallet }
      ]
    },
    {
      title: "PREFERENCES",
      items: [
        { name: "Settings", icon: Settings }
      ]
    }
  ];


  // =====================================================
  // DASHBOARD UI
  // =====================================================

  return (

    <div className="app-shell">

      {/* MOBILE OVERLAY */}
      {mobileMenu && (

        <div
          className="mobile-overlay"
          onClick={() => setMobileMenu(false)}
        />

      )}


      {/* SIDEBAR */}
      <aside
        className={`sidebar ${
          mobileMenu ? "sidebar-open" : ""
        }`}
      >

        {/* BRAND */}
        <div className="brand">

          <div className="brand-icon">
            <Users size={23} />
          </div>

          <span>
            Employ<span className="brand-accent">Ease</span>
          </span>

          <button
            className="mobile-close"
            onClick={() => setMobileMenu(false)}
          >
            <X />
          </button>

        </div>


        {/* WORKSPACE */}
        <div className="workspace">

          <div className="workspace-avatar">
            {adminInitial}
          </div>

          <div>
            <strong>{adminName}'s Workspace</strong>
            <small>Admin Account</small>
          </div>

          <ChevronDown size={16} />

        </div>


        {/* NAVIGATION */}
        {navigation.map(group => (

          <div
            className="nav-group"
            key={group.title}
          >

            <p className="nav-heading">
              {group.title}
            </p>

            {group.items.map(item => {

              const Icon = item.icon;

              return (

                <button
                  key={item.name}
                  className={`nav-item ${
                    activePage === item.name
                      ? "active"
                      : ""
                  }`}
                  onClick={() => {

                    setActivePage(item.name);
                    setMobileMenu(false);
                    setShowModal(false);

                  }}
                >

                  <Icon size={19} />

                  <span>{item.name}</span>

                  {item.name === "Employees" && (

                    <span className="nav-count">
                      {employees.length}
                    </span>

                  )}

                </button>

              );

            })}

          </div>

        ))}


        {/* SIDEBAR BOTTOM */}
        <div className="sidebar-bottom">

          {/* HELP CARD */}
          <div className="help-card">

            <div className="help-icon">✦</div>

            <strong>Need assistance?</strong>

            <p>
              We're here to help you manage your team.
            </p>

            <button
              onClick={() => setActivePage("Settings")}
            >
              Get support <ArrowUpRight size={14} />
            </button>

          </div>


          {/* ADMIN PROFILE */}
          <div className="profile">

            <div className="profile-avatar">
              {adminInitial}
            </div>

            <div>
              <strong>{adminName}</strong>
              <small>{admin?.role || "Administrator"}</small>
            </div>

            <MoreHorizontal size={19} />

          </div>

        </div>

      </aside>


      {/* MAIN CONTENT */}
      <main className="main-content">


        {/* TOPBAR */}
        <header className="topbar">

          <button
            className="menu-toggle"
            onClick={() => setMobileMenu(true)}
          >
            <Menu />
          </button>


          {/* BREADCRUMB */}
          <div className="breadcrumb">

            Workspace <span>/</span>

            <strong>{activePage}</strong>

          </div>


          {/* TOPBAR ACTIONS */}
          <div className="topbar-actions">

            <div className="top-search">

              <Search size={17} />

              <input
                placeholder="Search anything..."
                value={search}
                onChange={e =>
                  setSearch(e.target.value)
                }
              />

              <kbd>⌘ K</kbd>

            </div>


            {/* NOTIFICATIONS */}
            <div className="notification-wrapper">
              <button
                className="notification"
                title="Notifications"
                aria-label="Open notifications"
                aria-expanded={showNotifications}
                onClick={() => setShowNotifications(prev => !prev)}
              >
                <Bell size={19} />
                <i />
              </button>

              {showNotifications && (
                <div className="notification-dropdown">
                  <div className="notification-header">
                    <h3>Notifications</h3>
                    <button
                      type="button"
                      aria-label="Close notifications"
                      onClick={() => setShowNotifications(false)}
                    >
                      <X size={17} />
                    </button>
                  </div>

                  <div className="notification-item">
                    <UserCheck size={19} />
                    <div>
                      <strong>Employee Management</strong>
                      <p>Manage your employees from the Employees page.</p>
                    </div>
                  </div>

                  <div className="notification-item">
                    <CalendarDays size={19} />
                    <div>
                      <strong>Attendance Reminder</strong>
                      <p>Remember to update daily attendance.</p>
                    </div>
                  </div>

                  <div className="notification-item">
                    <Wallet size={19} />
                    <div>
                      <strong>Payroll Reminder</strong>
                      <p>Review employee salary and payroll details.</p>
                    </div>
                  </div>
                </div>
              )}
            </div>


            {/* LOGOUT */}
            <button
              className="notification"
              title="Logout"
              aria-label="Logout"
              onClick={onLogout}
            >
              <LogOut size={19} />
            </button>


            {/* ADMIN AVATAR */}
            <div className="top-avatar">
              {adminInitial}
            </div>

          </div>

        </header>


        {/* PAGE CONTENT */}
        <div className="page-content">


          {/* PAGE HEADING */}
          <section className="welcome-row">

            <div>

              <p className="eyebrow">

                {activePage === "Dashboard"
                  ? "OVERVIEW"
                  : "MANAGEMENT"}

              </p>

              <h1>

                {activePage === "Dashboard"
                  ? `Good morning, ${adminName}! 👋`
                  : activePage}

              </h1>

              <p className="welcome-subtitle">
                Here's what's happening with your team today.
              </p>

            </div>


            {/* DASHBOARD ADD BUTTON */}
            {activePage === "Dashboard" && (

              <button
                className="primary-button"
                onClick={() => setShowModal(true)}
              >
                <Plus size={18} />
                Add Employee
              </button>

            )}

          </section>


          {/* PAGE LOADING */}
          {loading ? (

            <section
              className="content-card"
              style={{
                padding: "35px",
                textAlign: "center"
              }}
            >
              Loading employee data...
            </section>

          ) : (

            <>


              {/* =================================================
                  EMPLOYEES PAGE
              ================================================= */}

              {activePage === "Employees" ? (

                <Employees
                  employees={employees}
                  setEmployees={setEmployees}
                  departments={departmentList}
                />


              ) : activePage === "Departments" ? (


                /* DEPARTMENTS PAGE */

                <Departments
                  employees={employees}
                  setEmployees={setEmployees}
                  departments={departmentList}
                  setDepartments={setDepartmentList}
                />


              ) : activePage === "Attendance" ? (


                /* ATTENDANCE PAGE */

                <Attendance
                  employees={employees}
                />


              ) : activePage === "Payroll" ? (

                <Payroll />

              ) : activePage === "Settings" ? (


                /* SETTINGS PAGE */

                <SettingsPage />


              ) : activePage === "Dashboard" ? (


                /* =================================================
                   DASHBOARD PAGE
                ================================================= */

                <>

                  {/* STATISTICS */}
                  <section className="stats-grid">


                    {/* TOTAL EMPLOYEES */}
                    <div className="stat-card">

                      <div className="stat-top">

                        <span>Total Employees</span>

                        <div className="stat-icon violet">
                          <Users />
                        </div>

                      </div>

                      <h2>{employees.length}</h2>

                      <p className="stat-note">
                        <TrendingUp size={14} />
                        <b>Team overview</b>
                        <span>registered members</span>
                      </p>

                      <div className="stat-decoration decoration-one" />

                    </div>


                    {/* ACTIVE EMPLOYEES */}
                    <div className="stat-card">

                      <div className="stat-top">

                        <span>Active Employees</span>

                        <div className="stat-icon green">
                          <UserCheck />
                        </div>

                      </div>

                      <h2>{activeCount}</h2>

                      <p className="stat-note">
                        <span>Currently working</span>
                      </p>

                      <div className="stat-decoration decoration-two" />

                    </div>


                    {/* DEPARTMENTS */}
                    <div className="stat-card">

                      <div className="stat-top">

                        <span>Departments</span>

                        <div className="stat-icon blue">
                          <Building2 />
                        </div>

                      </div>

                      <h2>{departmentCount}</h2>

                      <p className="stat-note">
                        <span>Across the organization</span>
                      </p>

                      <div className="stat-decoration decoration-three" />

                    </div>


                    {/* INACTIVE EMPLOYEES */}
                    <div className="stat-card">

                      <div className="stat-top">

                        <span>Inactive Employees</span>

                        <div className="stat-icon orange">
                          <UserX />
                        </div>

                      </div>

                      <h2>{inactiveCount}</h2>

                      <p className="stat-note">
                        <span>Leave or inactive</span>
                      </p>

                      <div className="stat-decoration decoration-four" />

                    </div>

                  </section>


                  {/* RECENT EMPLOYEES */}
                  <section className="content-card">

                    <div className="card-heading">

                      <div>
                        <h3>Recent Employees</h3>

                        <p>
                          Manage and monitor your team members.
                        </p>
                      </div>


                      {/* TABLE ACTIONS */}
                      <div className="table-actions">

                        <button
                          className="filter-button"
                          onClick={() => setSearch("")}
                        >
                          <X size={15} />
                          Clear search
                        </button>

                        <button
                          className="view-button"
                          onClick={() => {

                            setSearch("");
                            setActivePage("Employees");

                          }}
                        >
                          View all <ArrowUpRight size={15} />
                        </button>

                      </div>

                    </div>


                    {/* EMPLOYEE TABLE */}
                    <div className="table-wrapper">

                      <table>

                        <thead>

                          <tr>
                            <th>EMPLOYEE</th>
                            <th>ROLE</th>
                            <th>DEPARTMENT</th>
                            <th>STATUS</th>
                            <th></th>
                          </tr>

                        </thead>


                        <tbody>

                          {filteredEmployees.map(employee => (

                            <tr key={employee.id}>

                              <td>

                                <div className="employee-cell">

                                  <div
                                    className={`employee-avatar ${
                                      employee.color
                                    }`}
                                  >
                                    {employee.initials}
                                  </div>

                                  <div>
                                    <strong>{employee.name}</strong>
                                    <small>{employee.email}</small>
                                  </div>

                                </div>

                              </td>


                              <td>{employee.role}</td>


                              <td>
                                <span className="department-tag">
                                  {employee.department}
                                </span>
                              </td>


                              <td>

                                <span
                                  className={`status ${
                                    employee.status === "Active"
                                      ? "status-active"
                                      : employee.status === "On Leave"
                                      ? "status-leave"
                                      : "status-inactive"
                                  }`}
                                >
                                  <i />
                                  {employee.status}
                                </span>

                              </td>


                              <td>

                                <button
                                  className="more-button"
                                  title="Delete employee"
                                  onClick={() =>
                                    deleteEmployee(employee)
                                  }
                                >
                                  <MoreHorizontal />
                                </button>

                              </td>

                            </tr>

                          ))}


                          {filteredEmployees.length === 0 && (

                            <tr>
                              <td
                                colSpan="5"
                                className="empty-state"
                              >
                                No employees found.
                              </td>
                            </tr>

                          )}

                        </tbody>

                      </table>

                    </div>


                    {/* TABLE FOOTER */}
                    <div className="table-footer">

                      <span>
                        Showing <b>{filteredEmployees.length}</b> of{" "}
                        <b>{employees.length}</b> employees
                      </span>

                      <span>Updated just now</span>

                    </div>

                  </section>


                  {/* FOOTER */}
                  <footer className="footer">

                    © 2026 EmployEase. Designed for better workplaces.

                    <span>Made with care ✦</span>

                  </footer>

                </>


              ) : (


                /* OTHER PAGES */
                <section
                  className="content-card"
                  style={{ padding: "35px" }}
                >

                  <h3>{activePage}</h3>

                  <p
                    style={{
                      color: "#85889d",
                      marginTop: "10px",
                      fontSize: "12px"
                    }}
                  >
                    This section is coming soon.
                    We're building more features for EmployEase!
                  </p>

                </section>

              )}

            </>

          )}

        </div>

      </main>


      {/* =====================================================
          ADD EMPLOYEE MODAL
      ===================================================== */}

      {showModal && (

        <div
          className="modal-backdrop"
          onClick={() => setShowModal(false)}
        >

          <form
            className="employee-modal"
            onSubmit={addEmployee}
            onClick={e => e.stopPropagation()}
          >

            <div className="modal-heading">

              <div>
                <h2>Add new employee</h2>

                <p>
                  Enter the employee's information below.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowModal(false)}
              >
                <X />
              </button>

            </div>


            {/* NAME */}
            <label>
              Full name

              <input
                required
                value={form.name}
                onChange={e =>
                  setForm({
                    ...form,
                    name: e.target.value
                  })
                }
                placeholder="Enter full name"
              />
            </label>


            {/* EMAIL */}
            <label>
              Email address

              <input
                required
                type="email"
                value={form.email}
                onChange={e =>
                  setForm({
                    ...form,
                    email: e.target.value
                  })
                }
                placeholder="name@company.com"
              />
            </label>


            {/* ROLE */}
            <label>
              Job role

              <input
                required
                value={form.role}
                onChange={e =>
                  setForm({
                    ...form,
                    role: e.target.value
                  })
                }
                placeholder="e.g. Software Developer"
              />
            </label>


            {/* DEPARTMENT */}
            <label>
              Department

              <select
                required
                value={form.department}
                onChange={e =>
                  setForm({
                    ...form,
                    department: e.target.value
                  })
                }
              >

                <option value="">
                  Select department
                </option>

                {departmentList.map(dept => (

                  <option
                    key={dept}
                    value={dept}
                  >
                    {dept}
                  </option>

                ))}

              </select>

            </label>


            {/* BUTTONS */}
            <div className="modal-actions">

              <button
                type="button"
                className="cancel-button"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
              >
                Add Employee
              </button>

            </div>

          </form>

        </div>

      )}

    </div>

  );

}


// =====================================================
// MAIN APP - AUTHENTICATION
// =====================================================

function App() {

  const [admin, setAdmin] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);


  // VERIFY EXISTING LOGIN SESSION
  useEffect(() => {

    let active = true;

    const verifySession = async () => {

      const token = sessionStorage.getItem(
        "employease_token"
      );

      if (!token) {

        if (active) {
          setCheckingAuth(false);
        }

        return;

      }

      try {

        const response = await API.get("/auth/me");

        if (active && response.data.success) {
          setAdmin(response.data.admin);
        }

      } catch (error) {

        console.error(
          "Authentication verification failed:",
          error
        );

        sessionStorage.removeItem("employease_token");

        if (active) {
          setAdmin(null);
        }

      } finally {

        if (active) {
          setCheckingAuth(false);
        }

      }

    };

    verifySession();

    return () => {
      active = false;
    };

  }, []);


  // LOGIN SUCCESS
  const handleLogin = (adminData) => {
    setAdmin(adminData);
  };


  // LOGOUT
  const handleLogout = () => {

    sessionStorage.removeItem("employease_token");

    setAdmin(null);

  };


  // CHECKING SESSION
  if (checkingAuth) {

    return (

      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#070b16",
          color: "#5eead4",
          fontSize: "14px"
        }}
      >
        Checking authentication...

      </div>

    );

  }


  // SHOW LOGIN PAGE
  if (!admin) {
    return <Login onLogin={handleLogin} />;
  }


  // SHOW DASHBOARD AFTER LOGIN
  return (
    <Dashboard
      admin={admin}
      onLogout={handleLogout}
    />
  );

}

export default App;

