
import { useEffect, useState } from "react";
import API from "./api";

import {
  Search,
  CalendarDays,
  Users,
  UserCheck,
  UserX,
  Clock,
  LogIn,
  LogOut,
  RefreshCw
} from "lucide-react";

import "./Attendance.css";

// LOCAL DATE: YYYY-MM-DD
const getTodayKey = () => {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// CURRENT MONTH
const getCurrentMonth = () => getTodayKey().slice(0, 7);

// CHECK WEEKEND
const isWeekend = (dateKey) => {
  const [year, month, day] = dateKey.split("-").map(Number);

  const weekday = new Date(year, month - 1, day).getDay();

  return weekday === 0 || weekday === 6;
};

// COUNT WEEKDAYS
const countWorkingDays = (startKey, endKey) => {
  if (!startKey || !endKey || startKey > endKey) return 0;

  const [sy, sm, sd] = startKey.split("-").map(Number);
  const [ey, em, ed] = endKey.split("-").map(Number);

  const current = new Date(sy, sm - 1, sd);
  const end = new Date(ey, em - 1, ed);

  let count = 0;

  while (current <= end) {
    const day = current.getDay();

    if (day !== 0 && day !== 6) {
      count++;
    }

    current.setDate(current.getDate() + 1);
  }

  return count;
};

// FORMAT TIME
const formatTime = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit"
  });
};

function Attendance({ employees = [] }) {

  const todayKey = getTodayKey();

  const [month, setMonth] = useState(getCurrentMonth());
  const [selectedDate, setSelectedDate] = useState(todayKey);

  const [search, setSearch] = useState("");
  const [attendance, setAttendance] = useState([]);

  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");

  // MONTH DATE RANGE
  const [year, monthNumber] = month.split("-").map(Number);

  const daysInMonth = new Date(
    year,
    monthNumber,
    0
  ).getDate();

  const firstDate = `${month}-01`;

  const lastDate = `${month}-${String(daysInMonth).padStart(2, "0")}`;

  // DISPLAY ALL DAYS OF THE SELECTED MONTH
  const monthDays = Array.from(
    { length: daysInMonth },
    (_, index) => {
      const day = index + 1;

      return `${month}-${String(day).padStart(2, "0")}`;
    }
  );

  const periodEnd = month === getCurrentMonth()
    ? todayKey
    : lastDate;

  const selectedDateIsToday = selectedDate === todayKey;

  const selectedDateIsWorkingDay =
    !isWeekend(selectedDate);

  // MONTH LABEL
  const monthLabel = new Date(
    year,
    monthNumber - 1,
    1
  ).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric"
  });

  // LOAD MONTHLY ATTENDANCE FROM MONGODB
  useEffect(() => {

    let active = true;

    const fetchAttendance = async () => {

      setLoading(true);
      setError("");

      try {

        const response = await API.get(
          `/attendance?month=${month}`
        );

        if (active && response.data.success) {
          setAttendance(response.data.attendance || []);
        }

      } catch (err) {

        console.error("Attendance loading failed:", err);

        if (active) {
          setError(
            err.response?.data?.message ||
            "Unable to load attendance records."
          );
          setAttendance([]);
        }

      } finally {

        if (active) {
          setLoading(false);
        }

      }
    };

    fetchAttendance();

    return () => {
      active = false;
    };

  }, [month]);

  // CHANGE MONTH
  const changeMonth = (value) => {

    if (!value) return;

    setMonth(value);

    if (value === getCurrentMonth()) {
      setSelectedDate(getTodayKey());
    } else {
      const [y, m] = value.split("-").map(Number);
      const last = new Date(y, m, 0).getDate();

      setSelectedDate(
        `${value}-${String(last).padStart(2, "0")}`
      );
    }

  };

  // FIND EMPLOYEE'S RECORD FOR A PARTICULAR DATE
  const getRecord = (employeeId, dateKey) => {
    return attendance.find(record =>
      String(record.employeeId) === String(employeeId) &&
      record.dateKey === dateKey
    );
  };

  // SAVE DAILY ATTENDANCE
  const updateAttendance = async (employee, action) => {

    const employeeId = String(employee._id || employee.id);

    if (!selectedDateIsToday) {
      alert("Check In, Check Out and Absent actions are available for today's date only.");
      return;
    }

    if (!selectedDateIsWorkingDay) {
      alert("Weekend attendance marking is disabled.");
      return;
    }

    if (savingId) return;

    setSavingId(employeeId);
    setError("");

    try {

      const response = await API.post(
        `/attendance/${employeeId}/${action}`,
        {
          dateKey: selectedDate
        }
      );

      if (response.data.success) {

        const savedRecord = response.data.attendance;

        setAttendance(previous => {

          const index = previous.findIndex(record =>
            String(record.employeeId) === employeeId &&
            record.dateKey === selectedDate
          );

          if (index >= 0) {
            return previous.map((record, i) =>
              i === index ? savedRecord : record
            );
          }

          return [...previous, savedRecord];
        });

      }

    } catch (err) {

      console.error("Attendance update failed:", err);

      alert(
        err.response?.data?.message ||
        "Unable to update attendance."
      );

    } finally {

      setSavingId(null);

    }
  };

  // SEARCH EMPLOYEES
  const filteredEmployees = employees.filter(employee =>
    `${employee.name} ${employee.email} ${employee.department}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // SELECTED DATE SUMMARY
  const dailyRecords = employees.map(employee => {
    const id = String(employee._id || employee.id);

    return getRecord(id, selectedDate);
  });

  const presentCount = dailyRecords.filter(
    record => record?.status === "Present"
  ).length;

  const absentCount = dailyRecords.filter(
    record => record?.status === "Absent"
  ).length;

  const notMarkedCount = employees.length -
    presentCount -
    absentCount;

  // EMPLOYEE-WISE MONTHLY SUMMARY
  const getEmployeeSummary = (employee) => {

    const id = String(employee._id || employee.id);

    const joiningKey = employee.joiningDate
      ? String(employee.joiningDate).slice(0, 10)
      : firstDate;

    const startDate = joiningKey > firstDate
      ? joiningKey
      : firstDate;

    const workingDays = countWorkingDays(
      startDate,
      periodEnd
    );

    const records = attendance.filter(record =>
      String(record.employeeId) === id &&
      record.dateKey >= startDate &&
      record.dateKey <= periodEnd &&
      !isWeekend(record.dateKey)
    );

    const present = records.filter(
      record => record.status === "Present"
    ).length;

    const absent = records.filter(
      record => record.status === "Absent"
    ).length;

    const pending = Math.max(
      workingDays - present - absent,
      0
    );

    return {
      present,
      absent,
      pending,
      workingDays
    };
  };

  // DAILY ACTION RECORD
  const getDailyRecord = (employee) => {
    const id = String(employee._id || employee.id);

    return getRecord(id, selectedDate);
  };

  // SELECTED DATE ACTION BUTTONS
  const canMarkToday =
    selectedDateIsToday && selectedDateIsWorkingDay;

  return (

    <div className="attendance-page">

      {/* HEADER */}
      <div className="attendance-heading">

        <div>
          <h1>Monthly Attendance Register</h1>
          <p>
            View all employee attendance records in one sheet.
          </p>
        </div>

        <div className="attendance-register-controls">

          <div className="attendance-date">
            <CalendarDays size={18} />

            <input
              type="month"
              value={month}
              max={getCurrentMonth()}
              onChange={e => changeMonth(e.target.value)}
            />

          </div>

          <div className="attendance-date">

            <CalendarDays size={18} />

            <input
              type="date"
              value={selectedDate}
              min={firstDate}
              max={periodEnd}
              onChange={e => setSelectedDate(e.target.value)}
            />

          </div>

        </div>

      </div>

      {/* DAILY SUMMARY */}
      <div className="attendance-stats">

        <div className="attendance-stat-card">
          <div className="attendance-stat-icon total-icon">
            <Users size={22} />
          </div>

          <div>
            <p>Total Employees</p>
            <h2>{employees.length}</h2>
          </div>
        </div>

        <div className="attendance-stat-card">
          <div className="attendance-stat-icon present-icon">
            <UserCheck size={22} />
          </div>

          <div>
            <p>Present</p>
            <h2>{presentCount}</h2>
          </div>
        </div>

        <div className="attendance-stat-card">
          <div className="attendance-stat-icon absent-icon">
            <UserX size={22} />
          </div>

          <div>
            <p>Absent</p>
            <h2>{absentCount}</h2>
          </div>
        </div>

        <div className="attendance-stat-card">
          <div className="attendance-stat-icon pending-icon">
            <Clock size={22} />
          </div>

          <div>
            <p>Not Marked</p>
            <h2>{notMarkedCount}</h2>
          </div>
        </div>

      </div>

      {/* SHEET INFORMATION */}
      <div className="attendance-sheet-info">

        <div>
          <h2>{monthLabel} Attendance Sheet</h2>
          <p>
            P = Present · A = Absent · — = Not Marked · W = Weekend
          </p>
        </div>

        <div className="attendance-search">
          <Search size={18} />

          <input
            placeholder="Search employee..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

      </div>

      {/* DAILY ENTRY PANEL */}
      <section className="attendance-daily-entry">

        <div>
          <strong>
            Daily Attendance Entry
          </strong>

          <p>
            Selected date: {selectedDate}
          </p>

          <small>
            Check In / Check Out records the current time.
            Historical dates are view-only in this version.
          </small>
        </div>

        {!canMarkToday && (
          <span className="attendance-readonly-label">
            {isWeekend(selectedDate)
              ? "Weekend"
              : "View Only"}
          </span>
        )}

      </section>

      {/* ERROR */}
      {error && (
        <div className="attendance-error">
          {error}
        </div>
      )}

      {/* MONTHLY SHEET */}
      <section className="attendance-register-card">

        {loading ? (

          <div className="attendance-register-loading">
            <RefreshCw size={23} />
            Loading monthly attendance...
          </div>

        ) : (

          <div className="attendance-register-scroll">

            <table className="attendance-register-table">

              <thead>
                <tr>
                  <th className="attendance-sticky-employee">
                    EMPLOYEE
                  </th>

                  <th>DEPARTMENT</th>

                  {monthDays.map(dateKey => {

                    const day = Number(dateKey.slice(-2));
                    const weekend = isWeekend(dateKey);

                    return (
                      <th
                        key={dateKey}
                        className={
                          weekend ? "attendance-weekend-heading" : ""
                        }
                        title={dateKey}
                      >
                        {day}
                      </th>
                    );
                  })}

                  <th className="attendance-total-heading">PRESENT</th>
                  <th className="attendance-total-heading">ABSENT</th>
                  <th className="attendance-total-heading">PENDING</th>
                  <th className="attendance-action-heading">DAILY ACTION</th>
                </tr>
              </thead>

              <tbody>

                {filteredEmployees.map(employee => {

                  const id = String(employee._id || employee.id);
                  const summary = getEmployeeSummary(employee);
                  const dailyRecord = getDailyRecord(employee);

                  return (

                    <tr key={id}>

                      <td className="attendance-sticky-employee">

                        <div className="attendance-employee">

                          <div className="attendance-avatar">
                            {employee.name?.charAt(0).toUpperCase()}
                          </div>

                          <div>
                            <strong>{employee.name}</strong>
                            <small>{employee.email}</small>
                          </div>

                        </div>

                      </td>

                      <td>
                        {employee.department || "Not assigned"}
                      </td>

                      {/* EACH DAY */}
                      {monthDays.map(dateKey => {

                        const record = getRecord(id, dateKey);
                        const weekend = isWeekend(dateKey);
                        const futureDate = dateKey > periodEnd;

                        let cell = "—";
                        let cellClass = "attendance-cell-pending";

                        if (weekend) {
                          cell = "W";
                          cellClass = "attendance-cell-weekend";

                        } else if (futureDate) {
                          cell = "—";
                          cellClass = "attendance-cell-future";

                        } else if (record?.status === "Present") {
                          cell = "P";
                          cellClass = "attendance-cell-present";

                        } else if (record?.status === "Absent") {
                          cell = "A";
                          cellClass = "attendance-cell-absent";
                        }

                        return (

                          <td
                            key={dateKey}
                            className="attendance-register-day"
                            title={
                              record
                                ? `${record.status} | In: ${formatTime(record.checkIn)} | Out: ${formatTime(record.checkOut)}`
                                : weekend
                                ? "Weekend"
                                : futureDate
                                ? "Future date"
                                : "Not marked"
                            }
                          >

                            <span className={cellClass}>
                              {cell}
                            </span>

                          </td>

                        );

                      })}

                      {/* MONTHLY TOTALS */}
                      <td className="attendance-total-present">
                        {summary.present}
                      </td>

                      <td className="attendance-total-absent">
                        {summary.absent}
                      </td>

                      <td className="attendance-total-pending">
                        {summary.pending}
                      </td>

                      {/* DAILY ACTIONS */}
                      <td>

                        <div className="attendance-actions">

                          <button
                            className="checkin-btn"
                            disabled={
                              !canMarkToday ||
                              !!savingId ||
                              dailyRecord?.status === "Absent" ||
                              !!dailyRecord?.checkIn
                            }
                            onClick={() =>
                              updateAttendance(employee, "check-in")
                            }
                            title="Check In"
                          >
                            <LogIn size={14} />
                            In
                          </button>

                          <button
                            className="checkout-btn"
                            disabled={
                              !canMarkToday ||
                              !!savingId ||
                              !dailyRecord?.checkIn ||
                              !!dailyRecord?.checkOut
                            }
                            onClick={() =>
                              updateAttendance(employee, "check-out")
                            }
                            title="Check Out"
                          >
                            <LogOut size={14} />
                            Out
                          </button>

                          <button
                            className="absent-btn"
                            disabled={
                              !canMarkToday ||
                              !!savingId ||
                              !!dailyRecord?.checkIn ||
                              dailyRecord?.status === "Absent"
                            }
                            onClick={() =>
                              updateAttendance(employee, "absent")
                            }
                          >
                            Absent
                          </button>

                        </div>

                        {savingId === id && (
                          <small className="attendance-saving">
                            Saving...
                          </small>
                        )}

                      </td>

                    </tr>

                  );

                })}

                {filteredEmployees.length === 0 && (

                  <tr>
                    <td
                      colSpan={monthDays.length + 6}
                      className="attendance-empty"
                    >
                      No employees found.
                    </td>
                  </tr>

                )}

              </tbody>

            </table>

          </div>

        )}

        {/* SHEET FOOTER */}
        <div className="attendance-register-footer">

          <span>
            {filteredEmployees.length} employees
          </span>

          <span>
            {summaryText(employees, attendance, month, periodEnd)}
          </span>

        </div>

      </section>

    </div>

  );

}


// MONTHLY SUMMARY FOOTER
function summaryText(employees, attendance, month, periodEnd) {

  const present = attendance.filter(
    record =>
      record.dateKey.startsWith(month) &&
      record.dateKey <= periodEnd &&
      record.status === "Present"
  ).length;

  const absent = attendance.filter(
    record =>
      record.dateKey.startsWith(month) &&
      record.dateKey <= periodEnd &&
      record.status === "Absent"
  ).length;

  return `Recorded entries: ${present} Present · ${absent} Absent`;
}

export default Attendance;
