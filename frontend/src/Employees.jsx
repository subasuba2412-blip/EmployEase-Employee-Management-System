
import { useState } from "react";
import API from "./api";

import {
  Search, Plus, SlidersHorizontal, MoreHorizontal,
  Eye, Pencil, Trash2, X, Users, Mail, Building2
} from "lucide-react";

import "./Employees.css";

// FORMAT EMPLOYEE DATA
const formatEmployee = (employee) => ({
  ...employee,
  id: employee._id || employee.id,
  role: employee.position || employee.role || "",
  monthlySalary: Number(employee.monthlySalary ?? 0),
  initials:
    employee.name
      ?.trim()
      .split(/\s+/)
      .map(n => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "EM",
  color: employee.color || "purple"
});

// FORMAT CURRENCY
const formatSalary = (salary) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(salary || 0);

function Employees({
  employees,
  setEmployees,
  departments = []
}) {

  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("All");
  const [modal, setModal] = useState("");
  const [selected, setSelected] = useState(null);
  const [menuId, setMenuId] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    role: "",
    department: "",
    monthlySalary: ""
  });

  // DYNAMIC DEPARTMENTS
  const departmentOptions = [
    ...new Set(departments)
  ];

  // FILTER EMPLOYEES
  const filtered = employees.filter(employee =>
    `${employee.name} ${employee.email} ${employee.role}`
      .toLowerCase()
      .includes(search.toLowerCase()) &&
    (
      department === "All" ||
      employee.department === department
    )
  );

  // OPEN ADD MODAL
  const openAdd = () => {

    setForm({
      name: "",
      email: "",
      role: "",
      department: "",
      monthlySalary: ""
    });

    setSelected(null);
    setModal("add");
  };

  // OPEN EDIT MODAL
  const openEdit = (employee) => {

    setSelected(employee);

    setForm({
      name: employee.name || "",
      email: employee.email || "",
      role: employee.role || "",
      department: employee.department || "",
      monthlySalary: String(employee.monthlySalary ?? 0)
    });

    setModal("edit");
    setMenuId(null);
  };

  // ADD / UPDATE EMPLOYEE IN MONGODB
  const saveEmployee = async (e) => {

    e.preventDefault();

    if (saving) return;

    const salary = Number(form.monthlySalary);

    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.role.trim() ||
      !form.department
    ) {
      alert("Please fill in all employee details.");
      return;
    }

    if (
      form.monthlySalary.trim() === "" ||
      !Number.isFinite(salary) ||
      salary < 0
    ) {
      alert("Please enter a valid monthly salary.");
      return;
    }

    setSaving(true);

    try {

      const employeeData = {
        name: form.name.trim(),
        email: form.email.trim(),
        position: form.role.trim(),
        department: form.department,
        monthlySalary: salary
      };

      if (modal === "edit") {

        // UPDATE EMPLOYEE
        const employeeId = selected._id || selected.id;

        const response = await API.put(
          `/employees/${employeeId}`,
          employeeData
        );

        if (response.data.success) {

          const updatedEmployee = formatEmployee(
            response.data.employee
          );

          setEmployees(prev =>
            prev.map(emp =>
              String(emp._id || emp.id) === String(employeeId)
                ? updatedEmployee
                : emp
            )
          );

          alert("Employee updated successfully!");

        }

      } else {

        // ADD NEW EMPLOYEE
        const response = await API.post(
          "/employees",
          {
            ...employeeData,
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

          alert("Employee added successfully!");

        }

      }

      setForm({
        name: "",
        email: "",
        role: "",
        department: "",
        monthlySalary: ""
      });

      setSelected(null);
      setModal("");

    } catch (error) {

      console.error("Employee save failed:", error);

      alert(
        error.response?.data?.message ||
        "Unable to save employee. Please try again."
      );

    } finally {

      setSaving(false);

    }
  };

  // DELETE EMPLOYEE FROM MONGODB
  const deleteEmployee = async (id) => {

    if (
      !window.confirm(
        "Are you sure you want to delete this employee?"
      )
    ) {
      setMenuId(null);
      return;
    }

    try {

      const response = await API.delete(
        `/employees/${id}`
      );

      if (response.data.success) {

        setEmployees(prev =>
          prev.filter(employee =>
            String(employee._id || employee.id) !== String(id)
          )
        );

        alert("Employee deleted successfully!");

      }

    } catch (error) {

      console.error("Employee delete failed:", error);

      alert(
        error.response?.data?.message ||
        "Unable to delete employee."
      );

    } finally {

      setMenuId(null);

    }
  };

  return (

    <div className="employees-page">

      {/* EMPLOYEE SUMMARY */}
      <div className="employee-summary">

        <div>

          <div className="employee-summary-icon">
            <Users size={23} />
          </div>

          <div>
            <strong>{employees.length}</strong>
            <span>Total employees</span>
          </div>

        </div>

        <div>

          <div className="employee-summary-icon green">
            <Building2 size={23} />
          </div>

          <div>
            <strong>{departmentOptions.length}</strong>
            <span>Departments</span>
          </div>

        </div>

        <div>

          <div className="employee-summary-icon blue">
            <Mail size={23} />
          </div>

          <div>
            <strong>
              {employees.filter(
                e => e.status === "Active"
              ).length}
            </strong>
            <span>Active members</span>
          </div>

        </div>

      </div>

      {/* EMPLOYEE DIRECTORY */}
      <section className="employee-directory">

        <div className="directory-heading">

          <div>
            <h2>All Employees</h2>
            <p>
              View and manage all your organization members.
            </p>
          </div>

          <button
            className="primary-button"
            onClick={openAdd}
          >
            <Plus size={17} />
            Add Employee
          </button>

        </div>

        {/* SEARCH AND FILTER */}
        <div className="directory-toolbar">

          <div className="directory-search">

            <Search size={17} />

            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, email or role..."
            />

          </div>

          <div className="directory-filter">

            <SlidersHorizontal size={16} />

            <select
              value={department}
              onChange={e => setDepartment(e.target.value)}
            >

              <option value="All">All</option>

              {departmentOptions.map(d => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}

            </select>

          </div>

        </div>

        {/* EMPLOYEE TABLE */}
        <div className="table-wrapper">

          <table>

            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>JOB ROLE</th>
                <th>DEPARTMENT</th>
                <th>MONTHLY SALARY</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>

              {filtered.map(employee => (

                <tr key={employee._id || employee.id}>

                  <td>
                    <div className="employee-cell">

                      <div
                        className={`employee-avatar ${
                          employee.color || "purple"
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
                    <strong>
                      {formatSalary(employee.monthlySalary)}
                    </strong>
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

                  <td className="employee-actions">

                    <button
                      title="View"
                      onClick={() => {
                        setSelected(employee);
                        setModal("view");
                      }}
                    >
                      <Eye size={16} />
                    </button>

                    <button
                      title="Edit"
                      onClick={() => openEdit(employee)}
                    >
                      <Pencil size={16} />
                    </button>

                    <div className="action-menu-wrap">

                      <button
                        title="More"
                        onClick={() =>
                          setMenuId(
                            menuId === employee.id
                              ? null
                              : employee.id
                          )
                        }
                      >
                        <MoreHorizontal size={18} />
                      </button>

                      {menuId === employee.id && (

                        <div className="action-dropdown">

                          <button
                            onClick={() =>
                              deleteEmployee(
                                employee._id || employee.id
                              )
                            }
                          >
                            <Trash2 size={14} />
                            Delete
                          </button>

                        </div>

                      )}

                    </div>

                  </td>

                </tr>

              ))}

              {filtered.length === 0 && (

                <tr>
                  <td
                    colSpan="6"
                    className="empty-state"
                  >
                    No employees found. Try another search.
                  </td>
                </tr>

              )}

            </tbody>

          </table>

        </div>

        <div className="table-footer">

          <span>
            Showing <b>{filtered.length}</b> of{" "}
            <b>{employees.length}</b> employees
          </span>

          <span>Employee directory</span>

        </div>

      </section>

      {/* VIEW EMPLOYEE MODAL */}
      {modal === "view" && selected && (

        <div
          className="modal-backdrop"
          onClick={() => setModal("")}
        >

          <div
            className="employee-modal view-modal"
            onClick={e => e.stopPropagation()}
          >

            <div className="modal-heading">

              <div>
                <h2>Employee Profile</h2>
                <p>Employee information and details.</p>
              </div>

              <button onClick={() => setModal("")}>
                <X />
              </button>

            </div>

            <div className="view-profile">

              <div
                className={`employee-avatar large ${
                  selected.color || "purple"
                }`}
              >
                {selected.initials}
              </div>

              <h3>{selected.name}</h3>
              <p>{selected.role}</p>

              <span
                className={`status ${
                  selected.status === "Active"
                    ? "status-active"
                    : selected.status === "On Leave"
                    ? "status-leave"
                    : "status-inactive"
                }`}
              >
                <i />
                {selected.status}
              </span>

            </div>

            <div className="profile-detail">
              <Mail size={17} />
              <div>
                <small>Email address</small>
                <strong>{selected.email}</strong>
              </div>
            </div>

            <div className="profile-detail">
              <Building2 size={17} />
              <div>
                <small>Department</small>
                <strong>{selected.department}</strong>
              </div>
            </div>

            <div className="profile-detail">
              <Users size={17} />
              <div>
                <small>Monthly Salary</small>
                <strong>
                  {formatSalary(selected.monthlySalary)}
                </strong>
              </div>
            </div>

            <button
              className="primary-button full-button"
              onClick={() => openEdit(selected)}
            >
              <Pencil size={15} />
              Edit Employee
            </button>

          </div>

        </div>

      )}

      {/* ADD / EDIT EMPLOYEE MODAL */}
      {(modal === "add" || modal === "edit") && (

        <div
          className="modal-backdrop"
          onClick={() => {
            if (!saving) {
              setModal("");
              setSelected(null);
            }
          }}
        >

          <form
            className="employee-modal"
            onSubmit={saveEmployee}
            onClick={e => e.stopPropagation()}
          >

            <div className="modal-heading">

              <div>

                <h2>
                  {modal === "edit"
                    ? "Edit Employee"
                    : "Add New Employee"}
                </h2>

                <p>
                  {modal === "edit"
                    ? "Update employee information."
                    : "Enter the employee details below."}
                </p>

              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => setModal("")}
              >
                <X />
              </button>

            </div>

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

                {departmentOptions.map(dept => (
                  <option
                    key={dept}
                    value={dept}
                  >
                    {dept}
                  </option>
                ))}

              </select>
            </label>

            {/* MONTHLY SALARY */}
            <label>
              Monthly Salary (₹)

              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={form.monthlySalary}
                onChange={e =>
                  setForm({
                    ...form,
                    monthlySalary: e.target.value
                  })
                }
                placeholder="e.g. 25000"
              />
            </label>

            <div className="modal-actions">

              <button
                type="button"
                className="cancel-button"
                disabled={saving}
                onClick={() => setModal("")}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : modal === "edit"
                  ? "Save Changes"
                  : "Add Employee"}
              </button>

            </div>

          </form>

        </div>

      )}

    </div>

  );
}

export default Employees;
