
import { useState } from "react";
import API from "./api";

import {
  Building2, Plus, Search, Pencil, Trash2,
  Users, X, Briefcase, MoreHorizontal
} from "lucide-react";

import "./Departments.css";

function Departments({
  employees,
  setEmployees,
  departments,
  setDepartments
}) {

  const [search, setSearch] = useState("");
  const [modal, setModal] = useState("");
  const [selected, setSelected] = useState("");
  const [form, setForm] = useState("");
  const [saving, setSaving] = useState(false);

  const departmentColors = [
    "dept-purple",
    "dept-blue",
    "dept-green",
    "dept-orange",
    "dept-pink",
    "dept-cyan"
  ];

  // FILTER DEPARTMENTS
  const filteredDepartments = departments.filter(dept =>
    dept.toLowerCase().includes(search.toLowerCase())
  );

  // COUNT EMPLOYEES
  const getEmployeeCount = dept =>
    employees.filter(emp => emp.department === dept).length;

  // OPEN ADD
  const openAdd = () => {
    setSelected("");
    setForm("");
    setModal("add");
  };

  // OPEN EDIT
  const openEdit = dept => {
    setSelected(dept);
    setForm(dept);
    setModal("edit");
  };

  // ADD / UPDATE DEPARTMENT IN MONGODB
  const saveDepartment = async e => {
    e.preventDefault();

    if (saving) return;

    const newName = form.trim();

    if (!newName) return;

    const duplicate = departments.some(
      dept =>
        dept.toLowerCase() === newName.toLowerCase() &&
        dept !== selected
    );

    if (duplicate) {
      alert("This department already exists!");
      return;
    }

    setSaving(true);

    try {

      if (modal === "edit") {

        // UPDATE DEPARTMENT
        const response = await API.put(
          `/departments/${encodeURIComponent(selected)}`,
          { name: newName }
        );

        if (response.data.success) {

          setDepartments(prev =>
            prev.map(dept =>
              dept === selected ? newName : dept
            )
          );

          // Update employee department in frontend state
          setEmployees(prev =>
            prev.map(emp =>
              emp.department === selected
                ? { ...emp, department: newName }
                : emp
            )
          );

          alert("Department updated successfully!");
        }

      } else {

        // ADD DEPARTMENT
        const response = await API.post(
          "/departments",
          { name: newName }
        );

        if (response.data.success) {

          setDepartments(prev => [
            ...prev,
            response.data.department.name
          ]);

          alert("Department created successfully!");
        }
      }

      setModal("");
      setForm("");
      setSelected("");

    } catch (error) {

      console.error("Department save failed:", error);

      alert(
        error.response?.data?.message ||
        "Unable to save department. Please try again."
      );

    } finally {

      setSaving(false);

    }
  };

  // DELETE DEPARTMENT FROM MONGODB
  const deleteDepartment = async dept => {

    const count = getEmployeeCount(dept);

    if (count > 0) {
      alert(
        `Cannot delete ${dept}. ${count} employee(s) are assigned to this department. Reassign them first.`
      );
      return;
    }

    if (!window.confirm(`Delete ${dept} department?`)) {
      return;
    }

    try {

      const response = await API.delete(
        `/departments/${encodeURIComponent(dept)}`
      );

      if (response.data.success) {

        setDepartments(prev =>
          prev.filter(d => d !== dept)
        );

        alert("Department deleted successfully!");

      }

    } catch (error) {

      console.error("Department delete failed:", error);

      alert(
        error.response?.data?.message ||
        "Unable to delete department."
      );

    }
  };

  return (

    <div className="departments-page">

      {/* DEPARTMENT STATISTICS */}
      <div className="department-stats">

        <div className="department-stat-card">

          <div className="department-stat-icon violet">
            <Building2 />
          </div>

          <div>
            <strong>{departments.length}</strong>
            <span>Total Departments</span>
          </div>

        </div>

        <div className="department-stat-card">

          <div className="department-stat-icon green">
            <Users />
          </div>

          <div>
            <strong>{employees.length}</strong>
            <span>Total Employees</span>
          </div>

        </div>

        <div className="department-stat-card">

          <div className="department-stat-icon blue">
            <Briefcase />
          </div>

          <div>
            <strong>
              {
                departments.filter(
                  d => getEmployeeCount(d) > 0
                ).length
              }
            </strong>

            <span>Active Departments</span>
          </div>

        </div>

      </div>

      {/* DEPARTMENT DIRECTORY */}
      <section className="department-container">

        <div className="department-heading">

          <div>
            <h2>Organization Departments</h2>
            <p>
              Organize and manage your company departments.
            </p>
          </div>

          <button
            className="primary-button"
            onClick={openAdd}
          >
            <Plus size={17} />
            Add Department
          </button>

        </div>

        {/* SEARCH */}
        <div className="department-toolbar">

          <div className="department-search">

            <Search size={17} />

            <input
              placeholder="Search departments..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />

          </div>

          <span className="department-total">
            {filteredDepartments.length} Departments
          </span>

        </div>

        {/* DEPARTMENT CARDS */}
        <div className="department-grid">

          {filteredDepartments.map((dept, index) => {

            const count = getEmployeeCount(dept);

            return (

              <div
                className="department-card"
                key={dept}
              >

                <div className="department-card-top">

                  <div
                    className={`department-icon ${
                      departmentColors[
                        index % departmentColors.length
                      ]
                    }`}
                  >
                    <Building2 size={22} />
                  </div>

                  <div className="department-card-actions">

                    <button
                      title="Edit department"
                      onClick={() => openEdit(dept)}
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      title="Delete department"
                      onClick={() => deleteDepartment(dept)}
                    >
                      <Trash2 size={15} />
                    </button>

                  </div>

                </div>

                <h3>{dept}</h3>

                <p className="department-description">
                  Organization department
                </p>

                <div className="department-card-footer">

                  <div className="department-member-icon">
                    <Users size={15} />
                  </div>

                  <strong>{count}</strong>

                  <span>
                    {count === 1 ? "Employee" : "Employees"}
                  </span>

                  <MoreHorizontal size={18} />

                </div>

              </div>

            );

          })}

          {filteredDepartments.length === 0 && (

            <div className="department-empty">

              <Building2 size={30} />

              <h3>No departments found</h3>

              <p>
                Try another search or add a department.
              </p>

            </div>

          )}

        </div>

        <div className="department-footer">
          Showing {filteredDepartments.length} of{" "}
          {departments.length} departments
        </div>

      </section>

      {/* ADD / EDIT MODAL */}
      {modal && (

        <div
          className="modal-backdrop"
          onClick={() => {
            if (!saving) setModal("");
          }}
        >

          <form
            className="employee-modal"
            onSubmit={saveDepartment}
            onClick={e => e.stopPropagation()}
          >

            <div className="modal-heading">

              <div>

                <h2>
                  {modal === "edit"
                    ? "Edit Department"
                    : "Add Department"}
                </h2>

                <p>
                  {modal === "edit"
                    ? "Update department information."
                    : "Create a new organization department."}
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
              Department Name

              <input
                required
                autoFocus
                value={form}
                onChange={e => setForm(e.target.value)}
                placeholder="Enter department name"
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
                  : "Create Department"}
              </button>

            </div>

          </form>

        </div>

      )}

    </div>

  );
}

export default Departments;
