window.MOCK_ROLES = [
  { id: "admin", label: "School Owner / Admin", name: "Perf Owner", email: "perf-owner@perf.test", initials: "PO" },
  { id: "principal", label: "Principal", name: "Dr. Ayesha Khan", email: "perf-principal@perf.test", initials: "AK" },
  { id: "teacher", label: "Teacher", name: "Rahim Uddin", email: "perf-teacher@perf.test", initials: "RU" },
  { id: "accountant", label: "Accountant", name: "Nadia Islam", email: "perf-accountant@perf.test", initials: "NI" },
  { id: "student", label: "Student", name: "Ayaan Rahman", email: "perf-student@perf.test", initials: "AR" },
  { id: "guardian", label: "Guardian", name: "Tariq Rahman", email: "perf-guardian@perf.test", initials: "TR" },
  { id: "super_admin", label: "Platform Super Admin", name: "Super Admin", email: "admin@biprodas.dev", initials: "SA" },
];

window.NAV_CONFIG = [
  {
    category: "Overview",
    menus: [
      { id: "dashboard", label: "Dashboard", icon: "📊", route: "/dashboard" },
    ],
  },
  {
    category: "Academics",
    menus: [
      {
        id: "academicSetup",
        label: "Academic setup",
        icon: "📘",
        items: [
          { label: "Sessions", route: "/dashboard/academics/sessions" },
          { label: "Classes", route: "/dashboard/academics/classes" },
          { label: "Subjects", route: "/dashboard/academics/subjects" },
          { label: "Curriculum", route: "/dashboard/academics/curriculum" },
          { label: "Teacher assignments", route: "/dashboard/academics/teachers" },
          { label: "Shifts & rooms", route: "/dashboard/academics/shifts-rooms" },
        ],
      },
      {
        id: "attendance",
        label: "Attendance",
        icon: "📅",
        items: [
          { label: "Take attendance", route: "/dashboard/attendance/take" },
          { label: "Registers", route: "/dashboard/attendance/registers" },
          { label: "Leave requests", route: "/dashboard/attendance/leaves" },
          { label: "Holidays", route: "/dashboard/attendance/holidays" },
        ],
      },
      {
        id: "exams",
        label: "Exams & results",
        icon: "📝",
        items: [
          { label: "Exams", route: "/dashboard/exams" },
          { label: "Mark entry", route: "/dashboard/exams/marks" },
          { label: "Results", route: "/dashboard/exams/results" },
          { label: "Report cards", route: "/dashboard/exams/report-cards" },
          { label: "Grading systems", route: "/dashboard/exams/grading" },
        ],
      },
    ],
  },
  {
    category: "People",
    menus: [
      {
        id: "students",
        label: "Students",
        icon: "🎓",
        items: [
          { label: "Student directory", route: "/dashboard/students" },
          { label: "Admit student", route: "/dashboard/students/new" },
          { label: "Import students", route: "/dashboard/students/import" },
          { label: "Promotions", route: "/dashboard/students/promotions" },
          { label: "ID cards", route: "/dashboard/students/id-cards" },
          { label: "Certificates", route: "/dashboard/students/certificates" },
        ],
      },
      { id: "guardians", label: "Guardians", icon: "👪", route: "/dashboard/guardians" },
      {
        id: "staff",
        label: "Staff",
        icon: "💼",
        items: [
          { label: "Staff directory", route: "/dashboard/staff" },
          { label: "Departments", route: "/dashboard/staff/departments" },
          { label: "Designations", route: "/dashboard/staff/designations" },
        ],
      },
    ],
  },
  {
    category: "Finance",
    menus: [
      {
        id: "fees",
        label: "Fees",
        icon: "💵",
        items: [
          { label: "Collect fees", route: "/dashboard/fees/collect" },
          { label: "Invoices", route: "/dashboard/fees/invoices" },
          { label: "Payments", route: "/dashboard/fees/payments" },
          { label: "Fee setup", route: "/dashboard/fees/setup" },
          { label: "Approvals", route: "/dashboard/fees/approvals" },
        ],
      },
      { id: "expenses", label: "Expenses", icon: "🧾", route: "/dashboard/expenses" },
      { id: "ledger", label: "Ledger", icon: "🏦", route: "/dashboard/ledger" },
    ],
  },
  {
    category: "Communication",
    menus: [
      { id: "notices", label: "Notices", icon: "📢", route: "/dashboard/notices" },
      {
        id: "communication",
        label: "Communication",
        icon: "💬",
        items: [
          { label: "Communication log", route: "/dashboard/communication/log" },
          { label: "Templates", route: "/dashboard/communication/templates" },
        ],
      },
    ],
  },
  {
    category: "Administration",
    menus: [
      {
        id: "usersAccess",
        label: "Users & access",
        icon: "🛡️",
        items: [
          { label: "Users", route: "/dashboard/admin/users" },
          { label: "Roles", route: "/dashboard/admin/roles" },
          { label: "Audit log", route: "/dashboard/admin/audit-log" },
        ],
      },
      {
        id: "settings",
        label: "Settings",
        icon: "⚙️",
        items: [
          { label: "School settings", route: "/dashboard/settings" },
          { label: "Home page", route: "/dashboard/settings/home-page" },
          { label: "Domains", route: "/dashboard/settings/domains" },
          { label: "Data export", route: "/dashboard/settings/export" },
        ],
      },
    ],
  },
];

window.DB = {
  school: {
    name: "Performance School",
    slug: "perf-school",
    email: "office@perf-school.edu",
    phone: "+880 1711-000000",
    address: "House 42, Road 7, Dhanmondi, Dhaka",
    tagline: "Excellence in Academics & Character",
  },
  sessions: [
    { id: "ay-2026", name: "2026-2027", code: "AY26", startDate: "2026-01-01", endDate: "2026-12-31", isCurrent: true, isActive: true },
    { id: "ay-2025", name: "2025-2026", code: "AY25", startDate: "2025-01-01", endDate: "2025-12-31", isCurrent: false, isActive: true },
  ],
  classes: [
    { id: "c1", name: "Class 1", code: "C1", level: 1, sections: 10, students: 500, isActive: true },
    { id: "c2", name: "Class 2", code: "C2", level: 2, sections: 10, students: 500, isActive: true },
    { id: "c8", name: "Class 8", code: "C8", level: 8, sections: 10, students: 500, isActive: true },
    { id: "c9", name: "Class 9", code: "C9", level: 9, sections: 10, students: 500, isActive: true },
    { id: "c10", name: "Class 10", code: "C10", level: 10, sections: 10, students: 500, isActive: true },
  ],
  subjects: [
    { id: "sub-math", name: "Mathematics", code: "MATH-101", type: "core", credit: 4, isActive: true },
    { id: "sub-eng", name: "English", code: "ENG-101", type: "core", credit: 4, isActive: true },
    { id: "sub-sci", name: "Science", code: "SCI-102", type: "core", credit: 4, isActive: true },
    { id: "sub-ict", name: "ICT & Computing", code: "ICT-201", type: "elective", credit: 2, isActive: true },
  ],
  curriculum: [
    { id: "cur-1", class: "Class 10", subject: "Mathematics", code: "MATH-101", subjectType: "compulsory", group: "Science" },
    { id: "cur-2", class: "Class 10", subject: "English", code: "ENG-101", subjectType: "compulsory", group: "All" },
    { id: "cur-3", class: "Class 10", subject: "Science", code: "SCI-102", subjectType: "compulsory", group: "Science" },
    { id: "cur-4", class: "Class 10", subject: "ICT & Computing", code: "ICT-201", subjectType: "elective", group: "All" },
  ],
  teacherAssignments: [
    { id: "ta-1", teacher: "Rahim Uddin", class: "Class 10", section: "Section A", subject: "Mathematics", isPrimary: true },
    { id: "ta-2", teacher: "Farhana Akter", class: "Class 10", section: "Section B", subject: "English", isPrimary: true },
    { id: "ta-3", teacher: "Kamrul Hasan", class: "Class 9", section: "Section A", subject: "Science", isPrimary: false },
  ],
  shifts: [
    { id: "sh-1", name: "Morning Shift", startTime: "07:45", endTime: "12:15", sortOrder: 1 },
    { id: "sh-2", name: "Day Shift", startTime: "12:30", endTime: "17:00", sortOrder: 2 },
  ],
  rooms: [
    { id: "rm-1", name: "Room 101", building: "Main Block", capacity: 50, type: "classroom", isActive: true },
    { id: "rm-2", name: "Physics Lab", building: "Science Wing", capacity: 35, type: "lab", isActive: true },
    { id: "rm-3", name: "Auditorium", building: "Admin Block", capacity: 400, type: "hall", isActive: true },
  ],
  students: [
    { id: "st-1", admissionNumber: "ADM-2026-0001", fullName: "Ayaan Rahman", class: "Class 10", section: "Section A", roll: 1, gender: "male", status: "active", guardian: "Tariq Rahman", phone: "+8801711223344" },
    { id: "st-2", admissionNumber: "ADM-2026-0002", fullName: "Zara Chowdhury", class: "Class 10", section: "Section A", roll: 2, gender: "female", status: "active", guardian: "Nusrat Chowdhury", phone: "+8801711556677" },
    { id: "st-3", admissionNumber: "ADM-2026-0003", fullName: "Rafiul Islam", class: "Class 10", section: "Section A", roll: 3, gender: "male", status: "active", guardian: "Mizanur Islam", phone: "+8801819001122" },
    { id: "st-4", admissionNumber: "ADM-2026-0004", fullName: "Meher Afroz", class: "Class 10", section: "Section A", roll: 4, gender: "female", status: "active", guardian: "Salma Begum", phone: "+8801911334455" },
    { id: "st-5", admissionNumber: "ADM-2026-0005", fullName: "Tanvir Ahmed", class: "Class 9", section: "Section B", roll: 1, gender: "male", status: "active", guardian: "Kabir Ahmed", phone: "+8801611778899" },
  ],
  attendanceRoster: {
    "st-1": "present",
    "st-2": "present",
    "st-3": "late",
    "st-4": "present",
    "st-5": "absent",
  },
  registers: [
    { className: "Class 10", sectionName: "Section A", date: "2026-12-17", status: "submitted", present: 48, absent: 2, submittedAt: "2026-12-17 08:20" },
    { className: "Class 10", sectionName: "Section B", date: "2026-12-17", status: "submitted", present: 47, absent: 3, submittedAt: "2026-12-17 08:25" },
    { className: "Class 9", sectionName: "Section A", date: "2026-12-17", status: "pending", present: 0, absent: 0, submittedAt: null },
  ],
  leaves: [
    { id: "lv-1", student: "Rafiul Islam", fromDate: "2026-12-18", toDate: "2026-12-19", reason: "Family wedding", status: "pending" },
    { id: "lv-2", student: "Meher Afroz", fromDate: "2026-12-14", toDate: "2026-12-15", reason: "Fever", status: "approved" },
  ],
  holidays: [
    { id: "hol-1", name: "Winter Break", type: "school", dateFrom: "2026-12-25", dateTo: "2026-12-31" },
    { id: "hol-2", name: "Victory Day", type: "public", dateFrom: "2026-12-16", dateTo: "2026-12-16" },
  ],
  exams: [
    { id: "ex-1", name: "Annual Examination 2026", type: "Final", startsOn: "2026-11-15", endsOn: "2026-11-30", status: "published" },
    { id: "ex-2", name: "Mid-Term Assessment 2026", type: "Mid-Term", startsOn: "2026-07-10", endsOn: "2026-07-20", status: "open" },
  ],
  markSheetGrid: [
    { studentId: "st-1", adm: "ADM-2026-0001", name: "Ayaan Rahman", written: 74, mcq: 20 },
    { studentId: "st-2", adm: "ADM-2026-0002", name: "Zara Chowdhury", written: 68, mcq: 19 },
    { studentId: "st-3", adm: "ADM-2026-0003", name: "Rafiul Islam", written: 55, mcq: 16 },
    { studentId: "st-4", adm: "ADM-2026-0004", name: "Meher Afroz", written: 61, mcq: 18 },
  ],
  markSheetStatus: "submitted",
  results: [
    {
      id: "res-1",
      rank: 1,
      adm: "ADM-2026-0001",
      name: "Ayaan Rahman",
      class: "Class 10 — Section A",
      total: 368,
      outOf: 400,
      gpa: "5.00",
      grade: "A+",
      passed: true,
      attendance: "96%",
      remarks: "Outstanding performance across all subjects.",
      subjects: [
        { name: "Mathematics", written: 74, mcq: 20, total: 94, max: 100, grade: "A+", gpa: "5.00" },
        { name: "English", written: 69, mcq: 21, total: 90, max: 100, grade: "A+", gpa: "5.00" },
        { name: "Science", written: 72, mcq: 20, total: 92, max: 100, grade: "A+", gpa: "5.00" },
        { name: "ICT & Computing", written: 70, mcq: 22, total: 92, max: 100, grade: "A+", gpa: "5.00" },
      ],
    },
    {
      id: "res-2",
      rank: 2,
      adm: "ADM-2026-0002",
      name: "Zara Chowdhury",
      class: "Class 10 — Section A",
      total: 344,
      outOf: 400,
      gpa: "4.88",
      grade: "A+",
      passed: true,
      attendance: "94%",
      remarks: "Consistent effort and strong analytical skills.",
      subjects: [
        { name: "Mathematics", written: 68, mcq: 19, total: 87, max: 100, grade: "A+", gpa: "5.00" },
        { name: "English", written: 70, mcq: 18, total: 88, max: 100, grade: "A+", gpa: "5.00" },
        { name: "Science", written: 66, mcq: 19, total: 85, max: 100, grade: "A+", gpa: "5.00" },
        { name: "ICT & Computing", written: 64, mcq: 20, total: 84, max: 100, grade: "A", gpa: "4.50" },
      ],
    },
    {
      id: "res-3",
      rank: 3,
      adm: "ADM-2026-0004",
      name: "Meher Afroz",
      class: "Class 10 — Section A",
      total: 312,
      outOf: 400,
      gpa: "4.25",
      grade: "A",
      passed: true,
      attendance: "91%",
      remarks: "Good progress; keep practicing Mathematics.",
      subjects: [
        { name: "Mathematics", written: 61, mcq: 18, total: 79, max: 100, grade: "A", gpa: "4.00" },
        { name: "English", written: 63, mcq: 17, total: 80, max: 100, grade: "A+", gpa: "5.00" },
        { name: "Science", written: 58, mcq: 17, total: 75, max: 100, grade: "A", gpa: "4.00" },
        { name: "ICT & Computing", written: 60, mcq: 18, total: 78, max: 100, grade: "A", gpa: "4.00" },
      ],
    },
  ],
  grading: [
    { id: "gr-1", name: "National 5.0 GPA Scale", maxGpa: "5.00", isDefault: true, isActive: true, bands: [{ grade: "A+", minScore: 80, gpa: 5 }, { grade: "A", minScore: 70, gpa: 4 }, { grade: "A-", minScore: 60, gpa: 3.5 }, { grade: "B", minScore: 50, gpa: 3 }, { grade: "C", minScore: 40, gpa: 2 }, { grade: "D", minScore: 33, gpa: 1 }, { grade: "F", minScore: 0, gpa: 0 }] },
    { id: "gr-2", name: "4.0 GPA International", maxGpa: "4.00", isDefault: false, isActive: true, bands: [{ grade: "A", minScore: 85, gpa: 4 }, { grade: "B", minScore: 70, gpa: 3 }, { grade: "C", minScore: 55, gpa: 2 }, { grade: "D", minScore: 40, gpa: 1 }, { grade: "F", minScore: 0, gpa: 0 }] },
  ],
  imports: [
    { id: "imp-1", type: "students", status: "committed", totalRows: 5000, validRows: 5000, createdAt: "2026-12-16" },
  ],
  promotions: [
    { id: "pr-1", fromSession: "2025-2026", toSession: "2026-2027", class: "Class 9 → Class 10", status: "draft", count: 485 },
  ],
  certificates: [
    { id: "cert-1", serial: "CERT-2026-011", type: "Character Certificate", student: "Ayaan Rahman", status: "issued", issuedAt: "2026-12-10" },
    { id: "cert-2", serial: "TC-2026-004", type: "Transfer Certificate", student: "Tanvir Ahmed", status: "issued", issuedAt: "2026-12-12" },
  ],
  guardians: [
    { id: "g-1", fullName: "Tariq Rahman", phone: "+8801711223344", email: "tariq@example.com", occupation: "Engineer" },
    { id: "g-2", fullName: "Nusrat Chowdhury", phone: "+8801711556677", email: "nusrat@example.com", occupation: "Doctor" },
    { id: "g-3", fullName: "Mizanur Islam", phone: "+8801819001122", email: "mizan@example.com", occupation: "Business" },
  ],
  staff: [
    { id: "emp-1", employeeNumber: "EMP-001", fullName: "Dr. Ayesha Khan", email: "perf-principal@perf.test", department: "Administration", designation: "Principal", status: "active" },
    { id: "emp-2", employeeNumber: "EMP-002", fullName: "Rahim Uddin", email: "perf-teacher@perf.test", department: "Mathematics", designation: "Senior Teacher", status: "active" },
    { id: "emp-3", employeeNumber: "EMP-003", fullName: "Nadia Islam", email: "perf-accountant@perf.test", department: "Accounts", designation: "Chief Accountant", status: "active" },
    { id: "emp-4", employeeNumber: "EMP-004", fullName: "Farhana Akter", email: "farhana.akter@perf-school.edu", department: "English", designation: "Teacher", status: "active" },
    { id: "emp-5", employeeNumber: "EMP-005", fullName: "Kamrul Hasan", email: "kamrul.hasan@perf-school.edu", department: "Science", designation: "Teacher", status: "active" },
  ],
  departments: [
    { id: "dep-1", name: "Mathematics", code: "MATH", isActive: true },
    { id: "dep-2", name: "Science", code: "SCI", isActive: true },
    { id: "dep-3", name: "Accounts & Finance", code: "FIN", isActive: true },
  ],
  designations: [
    { id: "des-1", title: "Principal", description: "Head of School", isActive: true },
    { id: "des-2", title: "Senior Teacher", description: "Subject Lead", isActive: true },
    { id: "des-3", title: "Accountant", description: "Fees & Ledger", isActive: true },
  ],
  invoices: [
    { id: "inv-1", invoiceNumber: "INV-202612-001", studentId: "st-1", studentName: "Ayaan Rahman", period: "2026-12", netAmount: 5500, paidAmount: 5500, status: "paid" },
    { id: "inv-2", invoiceNumber: "INV-202612-002", studentId: "st-2", studentName: "Zara Chowdhury", period: "2026-12", netAmount: 5500, paidAmount: 2500, status: "partially_paid" },
    { id: "inv-3", invoiceNumber: "INV-202612-003", studentId: "st-3", studentName: "Rafiul Islam", period: "2026-12", netAmount: 5500, paidAmount: 0, status: "open" },
  ],
  payments: [
    { id: "pay-1", receiptNumber: "RCPT-2026-1963", studentName: "Ayaan Rahman", amount: 5500, channel: "cash", status: "completed", paidAt: "2026-12-05" },
    { id: "pay-2", receiptNumber: "RCPT-2026-1964", studentName: "Zara Chowdhury", amount: 2500, channel: "card", status: "completed", paidAt: "2026-12-10" },
  ],
  feeHeads: [
    { id: "fh-1", name: "Monthly Tuition Fee", frequency: "monthly", amount: 4500, isRefundable: false, isActive: true },
    { id: "fh-2", name: "Science Lab Fee", frequency: "monthly", amount: 500, isRefundable: false, isActive: true },
    { id: "fh-3", name: "Library & Sports", frequency: "monthly", amount: 500, isRefundable: false, isActive: true },
  ],
  approvals: [
    { id: "adj-1", type: "waiver", student: "Rafiul Islam", amount: 1000, reason: "Sibling discount", status: "pending" },
    { id: "adj-2", type: "discount", student: "Meher Afroz", amount: 1500, reason: "Merit scholarship", status: "approved" },
  ],
  expenses: [
    { id: "exp-1", voucher: "VCH-2026-041", date: "2026-12-05", account: "bank", category: "Utilities", description: "December Electricity Bill", amount: 18500, status: "posted" },
    { id: "exp-2", voucher: "VCH-2026-042", date: "2026-12-12", account: "cash", category: "Supplies", description: "Whiteboard Markers & Paper", amount: 4200, status: "posted" },
    { id: "exp-3", voucher: "VCH-2026-043", date: "2026-12-15", account: "bank", category: "Maintenance", description: "Classroom electrical repair", amount: 3200, status: "pending", submittedBy: "perf-accountant@perf.test" },
  ],
  ledger: [
    { id: "led-1", date: "2026-12-05", direction: "income", account: "cash", description: "Fee Receipt RCPT-2026-1963", amount: 5500, balanceAfter: 125500 },
    { id: "led-2", date: "2026-12-10", direction: "income", account: "bank", description: "Fee Receipt RCPT-2026-1964", amount: 2500, balanceAfter: 464000 },
    { id: "led-3", date: "2026-12-12", direction: "expense", account: "cash", description: "Supplies VCH-2026-042", amount: 4200, balanceAfter: 121300 },
    { id: "led-4", date: "2026-12-05", direction: "expense", account: "bank", description: "Utilities VCH-2026-041", amount: 18500, balanceAfter: 461500 },
  ],
  ledgerOpeningBalances: { cash: 120000, bank: 480000, mobile_wallet: 0 },
  notices: [
    { id: "not-1", title: "Winter Break Schedule 2026", audience: "all", status: "published", body: "School will remain closed from Dec 25 to Dec 31 for Winter Break." },
    { id: "not-2", title: "Annual Report Cards Published", audience: "guardians", status: "published", body: "Parents can now view and print Annual Examination 2026 report cards." },
  ],
  commLogs: [
    { id: "cl-1", channel: "email", recipient: "tariq@example.com", subject: "Annual Report Card Published", status: "delivered", sentAt: "2026-12-16 14:10" },
    { id: "cl-2", channel: "sms", recipient: "+8801711556677", subject: "Fee Reminder INV-202612-002", status: "sent", sentAt: "2026-12-15 09:30" },
  ],
  templates: [
    { id: "tpl-1", event: "invoice.issued", channel: "email", subject: "New Fee Invoice Available", body: "Hello {{guardian_name}}, the fee invoice {{invoice_number}} for {{student_name}} is ready. Amount due: {{amount_due}}.", isActive: true },
    { id: "tpl-2", event: "results.published", channel: "email", subject: "Exam Results & Report Card Ready", body: "Hello {{guardian_name}}, the report card for {{student_name}} is now available in the school portal.", isActive: true },
  ],
  users: [
    { id: "u-1", name: "Perf Owner", email: "perf-owner@perf.test", role: "admin", status: "active" },
    { id: "u-2", name: "Dr. Ayesha Khan", email: "perf-principal@perf.test", role: "principal", status: "active" },
    { id: "u-3", name: "Rahim Uddin", email: "perf-teacher@perf.test", role: "teacher", status: "active" },
    { id: "u-4", name: "Nadia Islam", email: "perf-accountant@perf.test", role: "accountant", status: "active" },
  ],
  roles: [
    { id: "r-1", name: "admin", description: "Full school administration", isSystem: true },
    { id: "r-2", name: "principal", description: "Academic & staff oversight", isSystem: true },
    { id: "r-3", name: "teacher", description: "Attendance & mark entry", isSystem: true },
    { id: "r-4", name: "accountant", description: "Fees, invoices, expenses & ledger", isSystem: true },
    { id: "r-5", name: "librarian", description: "Library inventory", isSystem: true },
    { id: "r-6", name: "student", description: "Student portal", isSystem: true },
    { id: "r-7", name: "guardian", description: "Parent portal", isSystem: true },
  ],
  auditLogs: [
    { id: "au-1", action: "results.publish", entity: "ResultDefinition", actor: "perf-owner@perf.test", timestamp: "2026-12-16 18:10:05" },
    { id: "au-2", action: "payment.record", entity: "Payment", actor: "perf-accountant@perf.test", timestamp: "2026-12-16 15:42:11" },
    { id: "au-3", action: "attendance.submit", entity: "AttendanceRegister", actor: "perf-teacher@perf.test", timestamp: "2026-12-16 08:20:00" },
  ],
  domains: [
    { id: "dom-1", domain: "perf-school.lvh.me", status: "verified", isPrimary: true },
    { id: "dom-2", domain: "portal.perfschool.edu", status: "pending", isPrimary: false, verificationToken: "school-verify-demo-2026", cnameTarget: "perf-school.school-erp.example" },
  ],
};
