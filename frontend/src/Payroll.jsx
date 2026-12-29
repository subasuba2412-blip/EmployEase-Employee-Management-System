
import { useEffect, useState } from "react";
import API from "./api";

import {
  Wallet,
  Users,
  CalendarDays,
  UserCheck,
  UserX,
  Clock,
  IndianRupee,
  Search,
  RefreshCw,
  TrendingUp,
  AlertCircle,
  FileDown,
  FileSpreadsheet
} from "lucide-react";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import "./Payroll.css";


// =====================================================
// DATE AND CURRENCY HELPERS
// =====================================================

const getCurrentMonth = () => {
  const date = new Date();

  return `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}`;
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Number(amount || 0));

const formatMonth = (month) => {
  if (!month) return "";

  const [year, value] = month.split("-");

  return new Date(
    Number(year),
    Number(value) - 1,
    1
  ).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric"
  });
};

const formatPdfAmount = (amount) =>
  `INR ${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

const formatPdfTime = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit"
  });
};

const formatPdfDate = (dateKey) => {
  if (!dateKey) return "—";

  const [year, month, day] = dateKey.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric"
    }
  );
};


// =====================================================
// DOWNLOAD COMPLETE MONTHLY PDF REPORT
// =====================================================

const downloadMonthlyReport = (
  payroll,
  summary,
  month,
  period
) => {

  if (!payroll.length) {
    alert("No employee payroll records available.");
    return;
  }

  const isFinal =
    period.completed &&
    payroll.every(
      employee => employee.pendingDays === 0
    );

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4"
  });

  // HEADER
  doc.setFont("helvetica", "bold");
  doc.setFontSize(21);
  doc.text("EmployEase", 14, 18);

  doc.setFontSize(13);
  doc.text("MONTHLY PAYROLL REPORT", 14, 27);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);

  doc.text(`Month: ${formatMonth(month)}`, 14, 35);

  doc.text(
    `Period: ${period.start} to ${period.end}`,
    14,
    41
  );

  doc.setFont("helvetica", "bold");
  doc.text(
    isFinal ? "FINAL REPORT" : "PROVISIONAL REPORT",
    280,
    19,
    { align: "right" }
  );

  doc.setFont("helvetica", "normal");
  doc.text(
    `Generated: ${new Date().toLocaleDateString("en-IN")}`,
    280,
    27,
    { align: "right" }
  );

  doc.line(14, 47, 283, 47);

  // MONTHLY SUMMARY
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Monthly Summary", 14, 55);

  autoTable(doc, {
    startY: 60,

    head: [[
      "Employees",
      "Working Days",
      "Present",
      "Absent",
      "Pending",
      "Monthly Salary",
      "Absent Deduction",
      "Payable Salary"
    ]],

    body: [[
      summary.totalEmployees || 0,
      summary.totalWorkingDays || 0,
      summary.totalPresentDays || 0,
      summary.totalAbsentDays || 0,
      summary.totalPendingDays || 0,
      formatPdfAmount(summary.totalMonthlySalary),
      formatPdfAmount(summary.totalAbsentDeduction),
      formatPdfAmount(summary.totalPayableSalary)
    ]],

    theme: "grid",

    styles: {
      fontSize: 7,
      cellPadding: 3,
      overflow: "linebreak"
    },

    headStyles: {
      fillColor: [35, 48, 70]
    }
  });

  // EMPLOYEE-WISE TABLE
  const tableStart =
    (doc.lastAutoTable?.finalY || 80) + 9;

  autoTable(doc, {
    startY: tableStart,

    head: [[
      "Employee",
      "Email",
      "Department",
      "Working",
      "Present",
      "Absent",
      "Pending",
      "Monthly Salary",
      "Deduction",
      "Payable",
      "Status"
    ]],

    body: payroll.map(employee => [
      employee.name || "",
      employee.email || "",
      employee.department || "",
      employee.workingDays,
      employee.presentDays,
      employee.absentDays,
      employee.pendingDays,
      formatPdfAmount(employee.monthlySalary),
      formatPdfAmount(employee.absentDeduction),
      formatPdfAmount(employee.payableSalary),
      employee.payrollStatus
    ]),

    theme: "grid",

    styles: {
      fontSize: 6.5,
      cellPadding: 2.5,
      overflow: "linebreak"
    },

    headStyles: {
      fillColor: [35, 48, 70],
      fontSize: 6.5
    },

    alternateRowStyles: {
      fillColor: [240, 244, 248]
    },

    margin: {
      left: 14,
      right: 14
    },

    didDrawPage: () => {
      const page = doc.internal.getCurrentPageInfo().pageNumber;
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.text(
        `EmployEase Payroll | Page ${page}`,
        280,
        202,
        { align: "right" }
      );
    }
  });

  // FOOTNOTE
  const finalY = doc.lastAutoTable?.finalY || 180;

  if (finalY > 187) {
    doc.addPage();
  }

  const noteY =
    finalY > 187 ? 20 : finalY + 10;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);

  doc.text(
    "Calculation: Monthly salary / full-month weekday count x present days.",
    14,
    noteY
  );

  doc.text(
    "Pending attendance is not treated as a confirmed absence. Provisional amounts require verification.",
    14,
    noteY + 5
  );

  doc.save(`EmployEase_Monthly_Payroll_${month}.pdf`);
};


// =====================================================
// DOWNLOAD EXCEL-COMPATIBLE CSV REPORT
// =====================================================

const downloadMonthlyCSV = (payroll, month) => {

  if (!payroll.length) {
    alert("No employee records available.");
    return;
  }

  const headers = [
    "Employee Name",
    "Email",
    "Department",
    "Position",
    "Monthly Salary",
    "Working Days",
    "Present Days",
    "Absent Days",
    "Pending Days",
    "Daily Salary",
    "Absent Deduction",
    "Payable Salary",
    "Payroll Status"
  ];

  const escapeCSV = (value) => {
    let text = String(value ?? "");

    // Reduce spreadsheet formula injection risk.
    if (/^[=+\-@\t\r]/.test(text)) {
      text = `'${text}`;
    }

    return `"${text.replace(/"/g, '""')}"`;
  };

  const rows = payroll.map(employee => [
    employee.name,
    employee.email,
    employee.department,
    employee.position,
    employee.monthlySalary,
    employee.workingDays,
    employee.presentDays,
    employee.absentDays,
    employee.pendingDays,
    employee.dailySalary,
    employee.absentDeduction,
    employee.payableSalary,
    employee.payrollStatus
  ]);

  const csvContent = [
    headers,
    ...rows
  ]
    .map(row => row.map(escapeCSV).join(","))
    .join("\r\n");

  const blob = new Blob(
    ["\uFEFF" + csvContent],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `EmployEase_Payroll_${month}.csv`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
};


// =====================================================
// INDIVIDUAL EMPLOYEE PAYSLIP
// =====================================================

const downloadPayslip = (employee, month, period) => {

  const isFinal =
    period.completed &&
    employee.pendingDays === 0;

  const doc = new jsPDF();

  // HEADER
  doc.setFont("helvetica", "bold");
  doc.setFontSize(23);
  doc.text("EmployEase", 14, 20);

  doc.setFontSize(14);
  doc.text("Employee Monthly Payslip", 14, 30);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");

  doc.text(
    isFinal ? "FINAL PAYSLIP" : "PROVISIONAL PAYSLIP",
    196,
    20,
    { align: "right" }
  );

  doc.text(
    `Pay Period: ${formatMonth(month)}`,
    196,
    29,
    { align: "right" }
  );

  doc.line(14, 37, 196, 37);

  // EMPLOYEE INFORMATION
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Employee Information", 14, 48);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);

  doc.text(`Name: ${employee.name || "N/A"}`, 14, 58);
  doc.text(`Email: ${employee.email || "N/A"}`, 14, 66);
  doc.text(
    `Department: ${employee.department || "N/A"}`,
    14,
    74
  );
  doc.text(
    `Position: ${employee.position || "N/A"}`,
    14,
    82
  );

  // ATTENDANCE SUMMARY
  autoTable(doc, {
    startY: 91,

    head: [["Attendance Summary", "Days"]],

    body: [
      ["Scheduled Working Days", employee.workingDays],
      ["Present Days", employee.presentDays],
      ["Absent Days", employee.absentDays],
      ["Pending Attendance", employee.pendingDays]
    ],

    theme: "grid",

    styles: {
      fontSize: 9,
      cellPadding: 4
    },

    headStyles: {
      fillColor: [35, 48, 70]
    }
  });

  // SALARY SUMMARY
  autoTable(doc, {
    startY: (doc.lastAutoTable?.finalY || 130) + 9,

    head: [["Salary Description", "Amount"]],

    body: [
      [
        "Monthly Salary",
        formatPdfAmount(employee.monthlySalary)
      ],
      [
        "Daily Salary",
        formatPdfAmount(employee.dailySalary)
      ],
      [
        "Absent Deduction",
        formatPdfAmount(employee.absentDeduction)
      ],
      [
        "Calculated Payable Salary",
        formatPdfAmount(employee.payableSalary)
      ]
    ],

    theme: "grid",

    styles: {
      fontSize: 9,
      cellPadding: 4
    },

    headStyles: {
      fillColor: [35, 48, 70]
    }
  });

  // DATE-WISE ATTENDANCE DETAILS
  const attendanceDetails = employee.attendanceDetails || [];

  if (attendanceDetails.length > 0) {

    autoTable(doc, {
      startY: (doc.lastAutoTable?.finalY || 190) + 10,

      head: [[
        "Attendance Date",
        "Status",
        "Check In",
        "Check Out"
      ]],

      body: attendanceDetails.map(record => [
        formatPdfDate(record.date),
        record.status,
        formatPdfTime(record.checkIn),
        formatPdfTime(record.checkOut)
      ]),

      theme: "grid",

      styles: {
        fontSize: 8,
        cellPadding: 3
      },

      headStyles: {
        fillColor: [35, 48, 70]
      }
    });

  }

  // FINAL / PROVISIONAL NOTE
  const finalY = doc.lastAutoTable?.finalY || 230;

  if (finalY > 260) {
    doc.addPage();
  }

  const noteY = finalY > 260 ? 20 : finalY + 12;

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");

  doc.text(
    isFinal
      ? "Final calculation: All scheduled working days have attendance records."
      : "PROVISIONAL: Some attendance days are pending or the selected month is in progress.",
    14,
    noteY,
    { maxWidth: 180 }
  );

  const safeName = String(employee.name || "Employee")
    .replace(/[^a-z0-9]/gi, "_");

  doc.save(
    `EmployEase_Payslip_${safeName}_${month}.pdf`
  );
};


// =====================================================
// PAYROLL COMPONENT
// =====================================================

function Payroll() {

  const [month, setMonth] = useState(getCurrentMonth());
  const [payroll, setPayroll] = useState([]);
  const [summary, setSummary] = useState({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [period, setPeriod] = useState({
    start: "",
    end: "",
    completed: false
  });

  // LOAD MONTHLY PAYROLL
  useEffect(() => {

    let active = true;

    const fetchPayroll = async () => {

      setLoading(true);
      setError("");

      try {

        const response = await API.get(
          `/payroll?month=${month}`
        );

        if (active && response.data.success) {

          setPayroll(response.data.payroll || []);
          setSummary(response.data.summary || {});

          setPeriod({
            start: response.data.periodStart,
            end: response.data.periodEnd,
            completed: response.data.isCompletedMonth
          });

        }

      } catch (err) {

        console.error("Payroll loading failed:", err);

        if (active) {
          setError(
            err.response?.data?.message ||
            "Unable to load payroll data."
          );

          setPayroll([]);
          setSummary({});
        }

      } finally {

        if (active) {
          setLoading(false);
        }

      }

    };

    fetchPayroll();

    return () => {
      active = false;
    };

  }, [month]);


  // SEARCH EMPLOYEES
  const filteredPayroll = payroll.filter(employee =>
    `${employee.name} ${employee.email} ${employee.department}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const pendingEmployees =
    summary.pendingEmployees ??
    payroll.filter(employee => employee.pendingDays > 0).length;

  const reportIsFinal =
    period.completed &&
    payroll.length > 0 &&
    payroll.every(employee => employee.pendingDays === 0);


  return (

    <div className="payroll-page">

      {/* HEADER */}
      <div className="payroll-header">

        <div>
          <p className="payroll-eyebrow">
            SALARY MANAGEMENT
          </p>

          <h2>Monthly Payroll</h2>

          <p>
            Employee attendance and monthly salary report.
          </p>
        </div>

        <div className="payroll-month-picker">
          <CalendarDays size={18} />

          <input
            type="month"
            value={month}
            max={getCurrentMonth()}
            onChange={e => {
              if (e.target.value) {
                setMonth(e.target.value);
              }
            }}
          />
        </div>

      </div>


      {/* MONTH PERIOD */}
      <div className="payroll-period">

        <CalendarDays size={17} />

        <span>
          {formatMonth(month)}
          {period.start && period.end
            ? ` | ${period.start} to ${period.end}`
            : ""}
        </span>

        <span
          className={`payroll-period-badge ${
            reportIsFinal ? "completed" : "provisional"
          }`}
        >
          {reportIsFinal
            ? "Final Report"
            : "Provisional Report"}
        </span>

      </div>


      {/* ERROR */}
      {error && (
        <div className="payroll-error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}


      {/* LOADING */}
      {loading ? (

        <div className="payroll-loading">
          <RefreshCw className="payroll-spin" size={23} />
          Loading monthly payroll...
        </div>

      ) : (

        <>

          {/* SUMMARY CARDS */}
          <div className="payroll-summary-grid">

            <div className="payroll-summary-card">
              <div className="payroll-summary-top">
                <span>Total Employees</span>
                <div className="payroll-icon purple">
                  <Users size={21} />
                </div>
              </div>

              <h2>{summary.totalEmployees || 0}</h2>
              <p>Registered employees</p>
            </div>


            <div className="payroll-summary-card">
              <div className="payroll-summary-top">
                <span>Working Days</span>
                <div className="payroll-icon blue">
                  <CalendarDays size={21} />
                </div>
              </div>

              <h2>{summary.totalWorkingDays || 0}</h2>
              <p>Employee working days</p>
            </div>


            <div className="payroll-summary-card">
              <div className="payroll-summary-top">
                <span>Present Days</span>
                <div className="payroll-icon green">
                  <UserCheck size={21} />
                </div>
              </div>

              <h2>{summary.totalPresentDays || 0}</h2>
              <p>Recorded attendance</p>
            </div>


            <div className="payroll-summary-card">
              <div className="payroll-summary-top">
                <span>Absent Days</span>
                <div className="payroll-icon orange">
                  <UserX size={21} />
                </div>
              </div>

              <h2>{summary.totalAbsentDays || 0}</h2>
              <p>Recorded unpaid absences</p>
            </div>

          </div>


          {/* SALARY OVERVIEW */}
          <div className="payroll-finance-grid">

            <div className="payroll-finance-card">

              <div className="payroll-finance-icon">
                <Wallet size={22} />
              </div>

              <div>
                <p>Total Monthly Salary</p>
                <h2>
                  {formatCurrency(summary.totalMonthlySalary)}
                </h2>
                <span>Combined monthly salaries</span>
              </div>

            </div>


            <div className="payroll-finance-card payable-card">

              <div className="payroll-finance-icon">
                <IndianRupee size={22} />
              </div>

              <div>
                <p>Calculated Payable Salary</p>
                <h2>
                  {formatCurrency(summary.totalPayableSalary)}
                </h2>
                <span>Based on recorded present days</span>
              </div>

            </div>


            <div className="payroll-finance-card deduction-card">

              <div className="payroll-finance-icon">
                <TrendingUp size={22} />
              </div>

              <div>
                <p>Absent Deduction</p>
                <h2>
                  {formatCurrency(summary.totalAbsentDeduction)}
                </h2>
                <span>Calculated unpaid absence</span>
              </div>

            </div>

          </div>


          {/* PENDING ATTENDANCE */}
          {pendingEmployees > 0 && (

            <div className="payroll-warning">

              <AlertCircle size={19} />

              <div>
                <strong>Attendance verification required</strong>

                <p>
                  {pendingEmployees} employee(s) have unmarked working
                  days. Their salary is provisional until attendance
                  is completed.
                </p>
              </div>

            </div>

          )}


          {/* EMPLOYEE PAYROLL TABLE */}
          <section className="payroll-table-card">

            <div className="payroll-table-heading">

              <div>
                <h3>Monthly Employee Salary Report</h3>

                <p>
                  Individual attendance and salary calculation for
                  {` ${formatMonth(month)}`}.
                </p>
              </div>

              <div className="payroll-report-actions">

                <button
                  type="button"
                  className="payroll-report-btn"
                  disabled={payroll.length === 0}
                  onClick={() =>
                    downloadMonthlyReport(
                      payroll,
                      summary,
                      month,
                      period
                    )
                  }
                >
                  <FileDown size={16} />
                  Monthly PDF
                </button>

                <button
                  type="button"
                  className="payroll-csv-btn"
                  disabled={payroll.length === 0}
                  onClick={() =>
                    downloadMonthlyCSV(payroll, month)
                  }
                >
                  <FileSpreadsheet size={16} />
                  Excel CSV
                </button>

              </div>

              <div className="payroll-search">

                <Search size={17} />

                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search employees..."
                />

              </div>

            </div>


            {/* TABLE */}
            <div className="payroll-table-wrapper">

              <table className="payroll-table">

                <thead>
                  <tr>
                    <th>EMPLOYEE</th>
                    <th>MONTHLY SALARY</th>
                    <th>WORKING</th>
                    <th>PRESENT</th>
                    <th>ABSENT</th>
                    <th>PENDING</th>
                    <th>DAILY RATE</th>
                    <th>DEDUCTION</th>
                    <th>PAYABLE</th>
                    <th>STATUS</th>
                    <th>ACTION</th>
                  </tr>
                </thead>

                <tbody>

                  {filteredPayroll.map(employee => (

                    <tr key={employee.employeeId}>

                      <td>
                        <div className="payroll-employee">

                          <div className="payroll-avatar">
                            {employee.name?.charAt(0).toUpperCase()}
                          </div>

                          <div>
                            <strong>{employee.name}</strong>
                            <small>{employee.email}</small>
                          </div>

                        </div>
                      </td>

                      <td>{formatCurrency(employee.monthlySalary)}</td>

                      <td>{employee.workingDays}</td>

                      <td className="payroll-present">
                        {employee.presentDays}
                      </td>

                      <td className="payroll-absent">
                        {employee.absentDays}
                      </td>

                      <td>{employee.pendingDays}</td>

                      <td>{formatCurrency(employee.dailySalary)}</td>

                      <td>{formatCurrency(employee.absentDeduction)}</td>

                      <td>
                        <strong>
                          {formatCurrency(employee.payableSalary)}
                        </strong>
                      </td>

                      <td>
                        <span
                          className={`payroll-status ${
                            employee.payrollStatus === "Ready"
                              ? "ready"
                              : "pending"
                          }`}
                        >
                          {employee.payrollStatus}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="payroll-download-btn"
                          onClick={() =>
                            downloadPayslip(employee, month, period)
                          }
                        >
                          <FileDown size={15} />
                          Individual PDF
                        </button>
                      </td>

                    </tr>

                  ))}

                  {filteredPayroll.length === 0 && (

                    <tr>
                      <td colSpan="11" className="payroll-empty">
                        No employee records found.
                      </td>
                    </tr>

                  )}

                </tbody>

              </table>

            </div>


            {/* TABLE FOOTER */}
            <div className="payroll-table-footer">

              <span>
                Showing <strong>{filteredPayroll.length}</strong> of{" "}
                <strong>{payroll.length}</strong> employees
              </span>

              <span>
                {reportIsFinal
                  ? "Monthly attendance completed"
                  : "Salary report is provisional"}
              </span>

            </div>

          </section>


          {/* CALCULATION NOTE */}
          <div className="payroll-note">

            <strong>Monthly Salary Calculation</strong>

            <p>
              Daily salary = Monthly salary divided by full month's
              Monday–Friday working days. Payable salary = Daily salary
              multiplied by recorded present days. Absent days are
              deducted. Pending days are not treated as confirmed absence.
            </p>

          </div>

        </>

      )}

    </div>

  );

}

export default Payroll;
