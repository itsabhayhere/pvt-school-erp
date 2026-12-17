(function () {
  let currentRole = window.MOCK_ROLES[0];
  let currentRoute = "/dashboard";
  let expandedGroups = new Set(["academicSetup", "attendance", "exams", "students", "fees"]);
  let selectedReportId = window.DB.results[0].id;
  let selectedIdCardStudent = window.DB.students[0].id;
  let selectedCertId = window.DB.certificates[0].id;
  let selectedFeeStudentId = "st-2";
  let selectedExamMarkId = window.DB.exams[0].id;
  let selectedSubjectMark = "Mathematics";
  let selectedAttClass = "Class 10 — Section A";
  let shiftsRoomsTab = "rooms";
  let reportOpts = { showRank: true, showAttendance: true, showLegend: true };
  let lastReceipt = null;
  let notifUnread = true;

  // Per-route table UI state (search, filter, sort)
  const tableState = {};

  const $ = (id) => document.getElementById(id);

  // Role-Based Access Control (RBAC) Policy Matrix
  const ALL_ROUTES = [];
  for (const cat of window.NAV_CONFIG) {
    for (const m of cat.menus) {
      if (m.route) ALL_ROUTES.push(m.route);
      if (m.items) m.items.forEach((it) => ALL_ROUTES.push(it.route));
    }
  }

  const ROLE_POLICIES = {
    admin: {
      scopeLabel: "Full Campus Access",
      routes: "*",
      canApproveLeaves: true,
      canApproveFees: true,
      canManageAcademics: true,
      canManageNotices: true,
    },
    principal: {
      scopeLabel: "Academics, Staff & Oversight",
      routes: [
        "/dashboard",
        "/dashboard/academics/sessions",
        "/dashboard/academics/classes",
        "/dashboard/academics/subjects",
        "/dashboard/academics/curriculum",
        "/dashboard/academics/teachers",
        "/dashboard/academics/shifts-rooms",
        "/dashboard/attendance/take",
        "/dashboard/attendance/registers",
        "/dashboard/attendance/leaves",
        "/dashboard/attendance/holidays",
        "/dashboard/exams",
        "/dashboard/exams/marks",
        "/dashboard/exams/results",
        "/dashboard/exams/report-cards",
        "/dashboard/exams/grading",
        "/dashboard/students",
        "/dashboard/students/new",
        "/dashboard/students/import",
        "/dashboard/students/promotions",
        "/dashboard/students/id-cards",
        "/dashboard/students/certificates",
        "/dashboard/guardians",
        "/dashboard/staff",
        "/dashboard/staff/departments",
        "/dashboard/staff/designations",
        "/dashboard/fees/invoices",
        "/dashboard/fees/payments",
        "/dashboard/fees/approvals",
        "/dashboard/expenses",
        "/dashboard/ledger",
        "/dashboard/notices",
        "/dashboard/communication/log",
        "/dashboard/admin/audit-log",
        "/dashboard/settings/home-page",
      ],
      canApproveLeaves: true,
      canApproveFees: true,
      canManageAcademics: true,
      canManageNotices: true,
    },
    teacher: {
      scopeLabel: "Classes, Attendance & Grading",
      routes: [
        "/dashboard",
        "/dashboard/academics/classes",
        "/dashboard/academics/subjects",
        "/dashboard/academics/curriculum",
        "/dashboard/academics/shifts-rooms",
        "/dashboard/attendance/take",
        "/dashboard/attendance/registers",
        "/dashboard/attendance/leaves",
        "/dashboard/attendance/holidays",
        "/dashboard/exams",
        "/dashboard/exams/marks",
        "/dashboard/exams/results",
        "/dashboard/exams/report-cards",
        "/dashboard/students",
        "/dashboard/students/id-cards",
        "/dashboard/notices",
      ],
      canApproveLeaves: true,
      canApproveFees: false,
      canManageAcademics: false,
      canManageNotices: false,
    },
    accountant: {
      scopeLabel: "Billing, Fees & Ledger",
      routes: [
        "/dashboard",
        "/dashboard/students",
        "/dashboard/guardians",
        "/dashboard/fees/collect",
        "/dashboard/fees/invoices",
        "/dashboard/fees/payments",
        "/dashboard/fees/setup",
        "/dashboard/fees/approvals",
        "/dashboard/expenses",
        "/dashboard/ledger",
        "/dashboard/notices",
        "/dashboard/communication/log",
        "/dashboard/settings/export",
      ],
      canApproveLeaves: false,
      canApproveFees: true,
      canManageAcademics: false,
      canManageNotices: false,
    },
    student: {
      scopeLabel: "Student Self-Service Portal",
      routes: [
        "/dashboard",
        "/dashboard/academics/subjects",
        "/dashboard/academics/curriculum",
        "/dashboard/academics/shifts-rooms",
        "/dashboard/attendance/leaves",
        "/dashboard/attendance/holidays",
        "/dashboard/exams",
        "/dashboard/exams/results",
        "/dashboard/exams/report-cards",
        "/dashboard/students/id-cards",
        "/dashboard/students/certificates",
        "/dashboard/fees/invoices",
        "/dashboard/fees/payments",
        "/dashboard/notices",
      ],
      canApproveLeaves: false,
      canApproveFees: false,
      canManageAcademics: false,
      canManageNotices: false,
      selfStudentId: "st-1",
    },
    guardian: {
      scopeLabel: "Parent & Ward Portal",
      routes: [
        "/dashboard",
        "/dashboard/attendance/leaves",
        "/dashboard/attendance/holidays",
        "/dashboard/exams",
        "/dashboard/exams/results",
        "/dashboard/exams/report-cards",
        "/dashboard/students/id-cards",
        "/dashboard/fees/invoices",
        "/dashboard/fees/payments",
        "/dashboard/notices",
      ],
      canApproveLeaves: false,
      canApproveFees: false,
      canManageAcademics: false,
      canManageNotices: false,
      selfStudentId: "st-1",
    },
    super_admin: {
      scopeLabel: "Platform Multi-Tenant Control",
      routes: [
        "/dashboard",
        "/dashboard/admin/users",
        "/dashboard/admin/roles",
        "/dashboard/admin/audit-log",
        "/dashboard/settings",
        "/dashboard/settings/home-page",
        "/dashboard/settings/domains",
        "/dashboard/settings/export",
      ],
      canApproveLeaves: false,
      canApproveFees: false,
      canManageAcademics: false,
      canManageNotices: false,
    },
  };

  function getPolicy(roleId = currentRole.id) {
    return ROLE_POLICIES[roleId] || ROLE_POLICIES.admin;
  }

  function canAccessRoute(roleId, route) {
    const p = getPolicy(roleId);
    if (p.routes === "*") return true;
    return p.routes.includes(route);
  }

  function isSelfServiceRole() {
    return Boolean(getPolicy().selfStudentId);
  }

  // Crisp Lucide-style SVG icons
  const ICONS = {
    dashboard: `<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>`,
    academicSetup: `<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>`,
    attendance: `<rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/><path d="m9 16 2 2 4-4"/>`,
    exams: `<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/>`,
    students: `<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>`,
    guardians: `<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>`,
    staff: `<rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>`,
    fees: `<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>`,
    expenses: `<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>`,
    ledger: `<line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/>`,
    notices: `<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>`,
    communication: `<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>`,
    usersAccess: `<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>`,
    settings: `<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>`,
    sun: `<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>`,
    moon: `<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>`,
    plus: `<path d="M5 12h14"/><path d="M12 5v14"/>`,
    search: `<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>`,
    download: `<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>`,
    printer: `<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/>`,
    check: `<polyline points="20 6 9 17 4 12"/>`,
    chevronDown: `<path d="m6 9 6 6 6-6"/>`,
    chevronRight: `<path d="m9 18 6-6-6-6"/>`,
    sort: `<path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/>`,
    eye: `<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>`,
    clock: `<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>`,
    wallet: `<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>`,
    trendUp: `<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>`,
    building: `<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>`,
    award: `<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>`,
    arrowRight: `<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>`,
  };

  function svgIcon(name, size = 15) {
    const body = ICONS[name] || ICONS.dashboard;
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  }

  function esc(v) {
    return String(v ?? "—")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtCurrency(val) {
    const n = Number(val || 0);
    return `৳${n.toLocaleString("en-US")}`;
  }

  function initials(name) {
    return String(name || "?")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join("");
  }

  function toast(msg, type = "success") {
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.innerHTML = `${svgIcon(type === "error" ? "notices" : "check", 15)}<span>${esc(msg)}</span>`;
    $("toast-container").appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function badgeHtml(val) {
    const s = String(val ?? "").toLowerCase();
    const cls = [
      "active", "paid", "approved", "published", "submitted", "completed",
      "verified", "delivered", "issued", "committed", "posted", "present", "yes", "income", "a+", "a"
    ].includes(s)
      ? "badge-green"
      : ["pending", "partially_paid", "draft", "open", "late", "sent", "elective", "a-"].includes(s)
      ? "badge-amber"
      : ["rejected", "absent", "void", "cancelled", "failed", "expense", "f"].includes(s)
      ? "badge-red"
      : ["core", "compulsory", "email", "sms", "public", "school", "cash", "bank", "card", "final", "mid-term"].includes(s)
      ? "badge-blue"
      : "";
    const label = String(val ?? "—").replace(/_/g, " ");
    return `<span class="badge ${cls}">${esc(label)}</span>`;
  }

  function openModal(title, desc, html, onMount) {
    $("modal-title").textContent = title;
    $("modal-desc").textContent = desc || "";
    $("modal-body").innerHTML = html;
    $("modal-backdrop").classList.remove("hidden");
    if (onMount) onMount();
  }

  function closeModal() {
    $("modal-backdrop").classList.add("hidden");
  }

  function openDrawer(eyebrow, title, html, onMount) {
    $("drawer-eyebrow").textContent = eyebrow || "Record Details";
    $("drawer-title").textContent = title || "Inspect";
    $("drawer-body").innerHTML = html;
    $("drawer-backdrop").classList.remove("hidden");
    if (onMount) onMount();
  }

  function closeDrawer() {
    $("drawer-backdrop").classList.add("hidden");
  }

  $("modal-close").onclick = closeModal;
  $("modal-backdrop").onclick = (e) => {
    if (e.target === $("modal-backdrop")) closeModal();
  };
  $("drawer-close").onclick = closeDrawer;
  $("drawer-backdrop").onclick = (e) => {
    if (e.target === $("drawer-backdrop")) closeDrawer();
  };

  function updateThemeIcon() {
    const isDark = document.documentElement.classList.contains("dark");
    $("theme-toggle").innerHTML = svgIcon(isDark ? "sun" : "moon", 15);
  }

  function downloadCsv(filename, rows, columns) {
    const header = columns.map((c) => `"${String(c.label).replace(/"/g, '""')}"`).join(",");
    const lines = rows.map((r) =>
      columns.map((c) => `"${String(r[c.key] ?? "").replace(/"/g, '""')}"`).join(",")
    );
    const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    toast(`Exported ${rows.length} rows to ${filename}`);
  }

  // Command Palette
  function openCmdPalette() {
    $("cmd-backdrop").classList.remove("hidden");
    const inp = $("cmd-input");
    inp.value = "";
    renderCmdResults("");
    setTimeout(() => inp.focus(), 20);
  }

  function closeCmdPalette() {
    $("cmd-backdrop").classList.add("hidden");
  }

  function renderCmdResults(q) {
    const query = q.trim().toLowerCase();
    const db = window.DB;
    const routes = [];
    for (const cat of window.NAV_CONFIG) {
      for (const m of cat.menus) {
        if (m.route && canAccessRoute(currentRole.id, m.route)) {
          routes.push({ label: m.label, sub: cat.category, route: m.route, icon: m.id });
        }
        if (m.items) {
          for (const it of m.items) {
            if (canAccessRoute(currentRole.id, it.route)) {
              routes.push({ label: it.label, sub: `${cat.category} / ${m.label}`, route: it.route, icon: m.id });
            }
          }
        }
      }
    }

    const matchedRoutes = routes.filter(
      (r) => !query || r.label.toLowerCase().includes(query) || r.sub.toLowerCase().includes(query)
    ).slice(0, 7);

    const canViewStudents = canAccessRoute(currentRole.id, "/dashboard/students");
    const canViewInvoices = canAccessRoute(currentRole.id, "/dashboard/fees/invoices");

    const matchedStudents = query && canViewStudents
      ? db.students.filter(
          (s) => s.fullName.toLowerCase().includes(query) || s.admissionNumber.toLowerCase().includes(query)
        ).slice(0, 4)
      : [];

    const matchedInvoices = query && canViewInvoices
      ? (isSelfServiceRole() ? db.invoices.filter((i) => i.studentId === getPolicy().selfStudentId) : db.invoices).filter(
          (i) => i.invoiceNumber.toLowerCase().includes(query) || i.studentName.toLowerCase().includes(query)
        ).slice(0, 3)
      : [];

    let html = "";
    if (matchedRoutes.length) {
      html += `<div class="cmd-section">Permitted Navigation</div>`;
      html += matchedRoutes
        .map(
          (r) => `<button class="cmd-item" data-cmd-route="${r.route}">
            <span class="row">${svgIcon(r.icon, 14)} <strong>${esc(r.label)}</strong></span>
            <span class="muted">${esc(r.sub)}</span>
          </button>`
        )
        .join("");
    }
    if (matchedStudents.length) {
      html += `<div class="cmd-section">Students</div>`;
      html += matchedStudents
        .map(
          (s) => `<button class="cmd-item" data-cmd-student="${s.id}">
            <span class="row">${svgIcon("students", 14)} <strong>${esc(s.fullName)}</strong> <span class="code-pill">${esc(s.admissionNumber)}</span></span>
            <span class="muted">${esc(s.class)}</span>
          </button>`
        )
        .join("");
    }
    if (matchedInvoices.length) {
      const invTarget = canAccessRoute(currentRole.id, "/dashboard/fees/collect")
        ? "/dashboard/fees/collect"
        : "/dashboard/fees/invoices";
      html += `<div class="cmd-section">Invoices</div>`;
      html += matchedInvoices
        .map(
          (inv) => `<button class="cmd-item" data-cmd-route="${invTarget}">
            <span class="row">${svgIcon("fees", 14)} <span class="mono">${esc(inv.invoiceNumber)}</span> ${esc(inv.studentName)}</span>
            <span>${badgeHtml(inv.status)}</span>
          </button>`
        )
        .join("");
    }
    if (!html) {
      html = `<div style="padding:28px;text-align:center;" class="muted">No matching modules or records found.</div>`;
    }

    $("cmd-results").innerHTML = html;
    $("cmd-results").querySelectorAll("[data-cmd-route]").forEach((b) => {
      b.onclick = () => {
        closeCmdPalette();
        navigate(b.dataset.cmdRoute);
      };
    });
    $("cmd-results").querySelectorAll("[data-cmd-student]").forEach((b) => {
      b.onclick = () => {
        closeCmdPalette();
        const st = db.students.find((s) => s.id === b.dataset.cmdStudent);
        navigate("/dashboard/students");
        if (st) inspectRecord("Student Profile", st.fullName, st);
      };
    });
  }

  $("cmd-palette-btn").onclick = openCmdPalette;
  $("cmd-backdrop").onclick = (e) => {
    if (e.target === $("cmd-backdrop")) closeCmdPalette();
  };
  $("cmd-input").oninput = (e) => renderCmdResults(e.target.value);

  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if ($("app-shell").classList.contains("hidden")) return;
      if ($("cmd-backdrop").classList.contains("hidden")) openCmdPalette();
      else closeCmdPalette();
    }
    if (e.key === "Escape") {
      closeCmdPalette();
      closeModal();
      closeDrawer();
    }
  });

  function inspectRecord(eyebrow, title, record) {
    const entries = Object.entries(record).filter(([k]) => k !== "subjects");
    const html = `
      <div class="kv-grid">
        ${entries
          .map(([k, v]) => {
            const label = k.replace(/([A-Z])/g, " $1").replace(/_/g, " ");
            let display = esc(v);
            if (typeof v === "boolean") display = badgeHtml(v ? "Yes" : "No");
            else if (["status", "type", "channel", "direction", "role", "gender", "audience"].includes(k)) display = badgeHtml(v);
            else if (["amount", "netAmount", "paidAmount", "balanceAfter"].includes(k)) display = `<span class="mono">${fmtCurrency(v)}</span>`;
            return `<div class="kv-row"><span class="kv-key" style="text-transform:capitalize;">${esc(label)}</span><span class="kv-val">${display}</span></div>`;
          })
          .join("")}
      </div>
    `;
    openDrawer(eyebrow, title, html);
  }

  function loginAs(roleId) {
    currentRole = window.MOCK_ROLES.find((r) => r.id === roleId) || window.MOCK_ROLES[0];
    $("login-view").classList.add("hidden");
    $("app-shell").classList.remove("hidden");
    $("sidebar-role-label").textContent = currentRole.label;
    $("user-name").textContent = currentRole.name;
    $("user-avatar").textContent = currentRole.initials;
    $("role-switcher").value = currentRole.id;
    toast(`Signed in as ${currentRole.label}`);
    navigate("/dashboard");
  }

  function initLogin() {
    updateThemeIcon();
    const pills = $("quick-role-buttons");
    pills.innerHTML = window.MOCK_ROLES.map(
      (r) => `<button type="button" class="role-pill" data-role="${r.id}">
        <span class="role-pill-title">${esc(r.label)}</span>
        <span class="role-pill-sub">${esc(getPolicy(r.id).scopeLabel)}</span>
      </button>`
    ).join("");
    pills.querySelectorAll(".role-pill").forEach((btn) => {
      btn.onclick = () => loginAs(btn.dataset.role);
    });
    $("login-form").onsubmit = (e) => {
      e.preventDefault();
      const email = $("login-email").value.trim().toLowerCase();
      const found = window.MOCK_ROLES.find((r) => r.email === email) || window.MOCK_ROLES[0];
      loginAs(found.id);
    };

    const switcher = $("role-switcher");
    switcher.innerHTML = window.MOCK_ROLES.map(
      (r) => `<option value="${r.id}">Role: ${esc(r.label)}</option>`
    ).join("");
    switcher.onchange = (e) => loginAs(e.target.value);

    $("logout-btn").onclick = () => {
      $("app-shell").classList.add("hidden");
      $("login-view").classList.remove("hidden");
    };
    $("theme-toggle").onclick = () => {
      document.documentElement.classList.toggle("dark");
      updateThemeIcon();
    };
    $("toggle-sidebar").onclick = () => {
      $("sidebar").classList.toggle("collapsed");
    };
    $("notif-btn").onclick = () => {
      notifUnread = false;
      $("notif-dot").classList.add("hidden");
      const db = window.DB;
      const policy = getPolicy();
      const pendingLeaves = db.leaves.filter((l) => l.status === "pending").length;
      const pendingFees = db.approvals.filter((a) => a.status === "pending").length;
      const cards = [];
      if (canAccessRoute(currentRole.id, "/dashboard/exams/report-cards")) {
        cards.push(`<div class="card stack-xs">
          <div class="between"><strong>Annual Exam Results Published</strong>${badgeHtml("published")}</div>
          <p class="muted">Report cards and tabulated merit lists are live for Class 10.</p>
          <button class="btn btn-outline btn-xs" data-notif-nav="/dashboard/exams/report-cards">Open Report Cards</button>
        </div>`);
      }
      if (policy.canApproveFees) {
        cards.push(`<div class="card stack-xs">
          <div class="between"><strong>Pending Fee Waivers (${pendingFees})</strong>${badgeHtml("pending")}</div>
          <p class="muted">Rafiul Islam requested sibling discount (৳1,000).</p>
          <button class="btn btn-outline btn-xs" data-notif-nav="/dashboard/fees/approvals">Review Approvals</button>
        </div>`);
      }
      if (policy.canApproveLeaves) {
        cards.push(`<div class="card stack-xs">
          <div class="between"><strong>Student Leave Requests (${pendingLeaves})</strong>${badgeHtml("pending")}</div>
          <p class="muted">New leave application awaiting review.</p>
          <button class="btn btn-outline btn-xs" data-notif-nav="/dashboard/attendance/leaves">Review Leaves</button>
        </div>`);
      }
      if (canAccessRoute(currentRole.id, "/dashboard/notices")) {
        cards.push(`<div class="card stack-xs">
          <div class="between"><strong>Winter Break Schedule 2026</strong>${badgeHtml("published")}</div>
          <p class="muted">${esc(db.notices[0].body)}</p>
          <button class="btn btn-outline btn-xs" data-notif-nav="/dashboard/notices">View Notices</button>
        </div>`);
      }
      openDrawer(
        "Inbox",
        "Role-Scoped Notifications",
        `<div class="stack-sm">${cards.join("") || `<div class="muted">No new notifications for your role.</div>`}</div>`,
        () => {
          $("drawer-body").querySelectorAll("[data-notif-nav]").forEach((btn) => {
            btn.onclick = () => {
              closeDrawer();
              navigate(btn.dataset.notifNav);
            };
          });
        }
      );
    };
    $("menu-search").oninput = renderSidebar;
  }

  function getRouteBadgeCount(route) {
    const db = window.DB;
    const policy = getPolicy();
    if (route === "/dashboard/attendance/leaves" && policy.canApproveLeaves) {
      return db.leaves.filter((l) => l.status === "pending").length;
    }
    if (route === "/dashboard/fees/approvals" && policy.canApproveFees) {
      return db.approvals.filter((a) => a.status === "pending").length;
    }
    return 0;
  }

  function renderSidebar() {
    const q = ($("menu-search").value || "").trim().toLowerCase();
    const nav = $("sidebar-nav");
    let html = "";
    for (const cat of window.NAV_CONFIG) {
      let catHtml = "";
      for (const menu of cat.menus) {
        if (menu.route) {
          if (!canAccessRoute(currentRole.id, menu.route)) continue;
          if (q && !menu.label.toLowerCase().includes(q)) continue;
          const active = currentRoute === menu.route ? "active" : "";
          catHtml += `<button class="nav-link ${active}" data-route="${menu.route}">
            <span class="nav-item-label">${svgIcon(menu.id, 15)}<span>${esc(menu.label)}</span></span>
          </button>`;
        } else if (menu.items) {
          const permitted = menu.items.filter((i) => canAccessRoute(currentRole.id, i.route));
          if (permitted.length === 0) continue;
          const filtered = q
            ? permitted.filter((i) => i.label.toLowerCase().includes(q) || menu.label.toLowerCase().includes(q))
            : permitted;
          if (filtered.length === 0) continue;
          const isOpen = q ? true : expandedGroups.has(menu.id);
          catHtml += `
            <div>
              <button class="nav-group-btn" data-group="${menu.id}">
                <span class="nav-item-label">${svgIcon(menu.id, 15)}<span>${esc(menu.label)}</span></span>
                <span class="muted">${svgIcon(isOpen ? "chevronDown" : "chevronRight", 13)}</span>
              </button>
              <div class="nav-sub ${isOpen ? "" : "hidden"}">
                ${filtered
                  .map((it) => {
                    const cnt = getRouteBadgeCount(it.route);
                    return `<button class="nav-link ${currentRoute === it.route ? "active" : ""}" data-route="${it.route}">
                      <span class="truncate">${esc(it.label)}</span>
                      ${cnt > 0 ? `<span class="nav-count">${cnt}</span>` : ""}
                    </button>`;
                  })
                  .join("")}
              </div>
            </div>`;
        }
      }
      if (catHtml) {
        html += `<div class="nav-cat">${esc(cat.category)}</div>${catHtml}`;
      }
    }
    nav.innerHTML = html;
    nav.querySelectorAll("[data-route]").forEach((el) => {
      el.onclick = () => navigate(el.dataset.route);
    });
    nav.querySelectorAll("[data-group]").forEach((el) => {
      el.onclick = () => {
        const g = el.dataset.group;
        if (expandedGroups.has(g)) expandedGroups.delete(g);
        else expandedGroups.add(g);
        renderSidebar();
      };
    });
  }

  function renderBreadcrumbs() {
    const parts = currentRoute.replace(/^\/dashboard\/?/, "").split("/").filter(Boolean);
    const items = [
      `<span class="breadcrumb-link" id="bc-home">Dashboard</span>`,
      ...parts.map((p, idx) =>
        idx === parts.length - 1
          ? `<span>/</span><strong>${esc(p.replace(/-/g, " "))}</strong>`
          : `<span>/</span><span>${esc(p.replace(/-/g, " "))}</span>`
      ),
    ];
    $("breadcrumbs").innerHTML = items.join(" ");
    $("bc-home").onclick = () => navigate("/dashboard");
  }

  function navigate(route) {
    currentRoute = route;
    // Auto-expand parent group of active route
    for (const cat of window.NAV_CONFIG) {
      for (const m of cat.menus) {
        if (m.items && m.items.some((it) => it.route === route)) {
          expandedGroups.add(m.id);
        }
      }
    }
    renderSidebar();
    renderBreadcrumbs();
    renderPage();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function computeGrade(total) {
    if (total >= 80) return { grade: "A+", gpa: "5.00" };
    if (total >= 70) return { grade: "A", gpa: "4.00" };
    if (total >= 60) return { grade: "A-", gpa: "3.50" };
    if (total >= 50) return { grade: "B", gpa: "3.00" };
    if (total >= 40) return { grade: "C", gpa: "2.00" };
    if (total >= 33) return { grade: "D", gpa: "1.00" };
    return { grade: "F", gpa: "0.00" };
  }

  // Enterprise Data Grid Component
  function renderCrudTable({
    eyebrow,
    title,
    desc,
    rows,
    columns,
    kpis,
    filterKey,
    createLabel,
    createFields,
    onCreate,
    rowActions,
    extraActionsHtml,
    exportName,
    onMount,
  }) {
    const state = (tableState[currentRoute] = tableState[currentRoute] || {
      q: "",
      filter: "all",
      sortKey: null,
      sortDir: "asc",
    });

    // Auto-detect a good filterKey if not provided
    const autoFilterCol = filterKey
      ? columns.find((c) => c.key === filterKey)
      : columns.find((c) => c.type === "badge" && ["status", "type", "channel", "direction"].includes(c.key));
    const activeFilterKey = autoFilterCol ? autoFilterCol.key : null;
    const filterValues = activeFilterKey
      ? ["all", ...Array.from(new Set(rows.map((r) => String(r[activeFilterKey] || "").toLowerCase()).filter(Boolean)))]
      : [];

    const filteredRows = rows
      .filter((r) => {
        if (activeFilterKey && state.filter !== "all") {
          if (String(r[activeFilterKey] || "").toLowerCase() !== state.filter) return false;
        }
        if (state.q.trim()) {
          const q = state.q.trim().toLowerCase();
          return columns.some((c) => String(r[c.key] ?? "").toLowerCase().includes(q));
        }
        return true;
      })
      .slice();

    if (state.sortKey) {
      filteredRows.sort((a, b) => {
        const av = a[state.sortKey];
        const bv = b[state.sortKey];
        const cmp =
          typeof av === "number" && typeof bv === "number"
            ? av - bv
            : String(av ?? "").localeCompare(String(bv ?? ""), undefined, { numeric: true });
        return state.sortDir === "asc" ? cmp : -cmp;
      });
    }

    const kpiHtml = kpis && kpis.length
      ? `<div class="grid-${Math.min(kpis.length, 4)}" style="margin-bottom:18px;">
          ${kpis
            .map(
              (k) => `<div class="kpi-card">
                <div class="kpi-top">
                  <span class="stat-label">${esc(k.label)}</span>
                  <span class="kpi-icon">${svgIcon(k.icon || "dashboard", 14)}</span>
                </div>
                <div class="stat-val">${esc(k.value)}</div>
                ${k.delta ? `<div class="stat-delta ${k.tone || ""}">${esc(k.delta)}</div>` : ""}
              </div>`
            )
            .join("")}
        </div>`
      : "";

    const html = `
      <div class="page-header between">
        <div>
          ${eyebrow ? `<div class="page-eyebrow">${esc(eyebrow)}</div>` : ""}
          <h1>${esc(title)}</h1>
          <p class="muted">${esc(desc)}</p>
        </div>
        <div class="row">
          ${extraActionsHtml || ""}
          <button class="btn btn-outline btn-sm" id="crud-export-btn">${svgIcon("download", 14)} Export CSV</button>
          ${createLabel ? `<button class="btn btn-primary btn-sm" id="crud-create-btn">${svgIcon("plus", 14)} ${esc(createLabel)}</button>` : ""}
        </div>
      </div>

      ${kpiHtml}

      <div class="table-shell">
        <div class="table-toolbar">
          <div class="table-toolbar-left">
            <div class="search-input-wrap" style="width:240px;">
              <span class="search-icon">${svgIcon("search", 14)}</span>
              <input id="crud-search" type="text" value="${esc(state.q)}" placeholder="Search ${esc(title.toLowerCase())}..." />
            </div>
            ${
              filterValues.length > 1
                ? `<div class="filter-pills">
                    ${filterValues
                      .map(
                        (fv) => `<button class="filter-pill ${state.filter === fv ? "active" : ""}" data-filter-val="${esc(fv)}">${esc(fv.replace(/_/g, " "))}</button>`
                      )
                      .join("")}
                  </div>`
                : ""
            }
          </div>
          <div class="table-toolbar-right">
            <span class="muted">${filteredRows.length} of ${rows.length} records</span>
          </div>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                ${columns
                  .map((c) => {
                    const align = c.type === "currency" ? "text-align:right;" : "";
                    const sorted = state.sortKey === c.key;
                    return `<th class="sortable" data-sort="${esc(c.key)}" style="${align}">
                      <span class="row" style="gap:4px;${c.type === "currency" ? "justify-content:flex-end;" : ""}">
                        ${esc(c.label)}
                        <span style="opacity:${sorted ? "1" : "0.35"};">${svgIcon("sort", 11)}</span>
                      </span>
                    </th>`;
                  })
                  .join("")}
                <th style="text-align:right">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${
                filteredRows.length === 0
                  ? `<tr><td colspan="${columns.length + 1}" style="text-align:center;padding:36px 16px;" class="muted">
                      No matching records found. Try clearing your search or filter.
                    </td></tr>`
                  : filteredRows
                      .map((r) => {
                        const origIdx = rows.indexOf(r);
                        return `<tr class="clickable-row" data-row-idx="${origIdx}">
                          ${columns
                            .map((c) => {
                              const val = r[c.key];
                              if (c.type === "person") {
                                const sub = c.subKey ? r[c.subKey] : "";
                                return `<td>
                                  <div class="person-cell">
                                    <span class="avatar avatar-sm">${esc(initials(val))}</span>
                                    <div>
                                      <div class="person-cell-name">${esc(val)}</div>
                                      ${sub ? `<div class="person-cell-sub">${esc(sub)}</div>` : ""}
                                    </div>
                                  </div>
                                </td>`;
                              }
                              if (c.type === "badge") return `<td>${badgeHtml(val)}</td>`;
                              if (c.type === "bool") return `<td>${badgeHtml(val ? "Yes" : "No")}</td>`;
                              if (c.type === "mono") return `<td><span class="code-pill">${esc(val)}</span></td>`;
                              if (c.type === "currency") return `<td class="mono" style="text-align:right;font-weight:600;">${fmtCurrency(val)}</td>`;
                              if (c.type === "progress") {
                                const max = Number(r[c.maxKey] || 100);
                                const pct = max > 0 ? Math.min(100, Math.round((Number(val || 0) / max) * 100)) : 0;
                                return `<td style="min-width:140px;">
                                  <div class="between" style="font-size:11.5px;margin-bottom:4px;">
                                    <span class="mono">${esc(val)} / ${esc(max)}</span>
                                    <span class="muted">${pct}%</span>
                                  </div>
                                  <div class="progress-track"><div class="progress-fill ${pct >= 100 ? "green" : ""}" style="width:${pct}%"></div></div>
                                </td>`;
                              }
                              return `<td>${c.bold ? `<strong>${esc(val)}</strong>` : esc(val)}</td>`;
                            })
                            .join("")}
                          <td style="text-align:right" class="row-actions-cell">
                            <div class="row" style="justify-content:flex-end;">
                              ${rowActions ? rowActions(r, origIdx) : ""}
                              <button class="btn btn-ghost btn-xs" data-inspect="${origIdx}" title="Inspect record">${svgIcon("eye", 13)} View</button>
                            </div>
                          </td>
                        </tr>`;
                      })
                      .join("")
              }
            </tbody>
          </table>
        </div>
        <div class="table-footer">
          <span>Click any row to inspect full metadata</span>
          <span class="mono">${esc(currentRoute)}</span>
        </div>
      </div>
    `;

    $("main-content").innerHTML = html;

    // Bind search, filter, sort, export, inspect
    const searchEl = $("crud-search");
    searchEl.oninput = (e) => {
      state.q = e.target.value;
      const pos = e.target.selectionStart;
      renderPage();
      const nextSearch = $("crud-search");
      if (nextSearch) {
        nextSearch.focus();
        nextSearch.setSelectionRange(pos, pos);
      }
    };

    $("main-content").querySelectorAll("[data-filter-val]").forEach((b) => {
      b.onclick = () => {
        state.filter = b.dataset.filterVal;
        renderPage();
      };
    });

    $("main-content").querySelectorAll("th[data-sort]").forEach((th) => {
      th.onclick = () => {
        const k = th.dataset.sort;
        if (state.sortKey === k) state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
        else {
          state.sortKey = k;
          state.sortDir = "asc";
        }
        renderPage();
      };
    });

    $("crud-export-btn").onclick = () => {
      downloadCsv(exportName || `${title.toLowerCase().replace(/\s+/g, "-")}.csv`, filteredRows, columns);
    };

    $("main-content").querySelectorAll("[data-inspect]").forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        const r = rows[b.dataset.inspect];
        if (r) inspectRecord(title, r[columns[0].key] || title, r);
      };
    });

    $("main-content").querySelectorAll("tr[data-row-idx]").forEach((tr) => {
      tr.onclick = (e) => {
        if (e.target.closest("button")) return;
        const r = rows[tr.dataset.rowIdx];
        if (r) inspectRecord(title, r[columns[0].key] || title, r);
      };
    });

    if (createLabel && createFields && onCreate) {
      $("crud-create-btn").onclick = () => {
        const formHtml = `
          <form id="modal-crud-form" class="stack-sm">
            ${createFields
              .map((f) => {
                if (f.type === "select") {
                  return `<div class="field"><label>${esc(f.label)}</label><select name="${f.name}">${f.options
                    .map((o) => `<option value="${esc(o)}">${esc(o)}</option>`)
                    .join("")}</select></div>`;
                }
                return `<div class="field"><label>${esc(f.label)}</label><input name="${f.name}" type="${f.type || "text"}" placeholder="${esc(f.placeholder || "")}" ${f.required ? "required" : ""} /></div>`;
              })
              .join("")}
            <div class="row" style="justify-content:flex-end;margin-top:8px;">
              <button type="button" class="btn btn-outline" id="modal-cancel">Cancel</button>
              <button type="submit" class="btn btn-primary">Save Record</button>
            </div>
          </form>
        `;
        openModal(createLabel, desc, formHtml, () => {
          $("modal-cancel").onclick = closeModal;
          $("modal-crud-form").onsubmit = (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const obj = Object.fromEntries(fd.entries());
            onCreate(obj);
            closeModal();
            toast(`${title} updated`);
            renderPage();
          };
        });
      };
    }
    if (onMount) onMount();
  }

  // Enterprise SVG Charts
  function renderFinanceChart() {
    const months = [
      { m: "Jul", inc: 1620, exp: 420 },
      { m: "Aug", inc: 1710, exp: 490 },
      { m: "Sep", inc: 1680, exp: 460 },
      { m: "Oct", inc: 1840, exp: 510 },
      { m: "Nov", inc: 1890, exp: 475 },
      { m: "Dec", inc: 1963, exp: 530 },
    ];
    const maxVal = 2200;
    const h = 150;
    const w = 460;
    const colW = w / months.length;

    const bars = months
      .map((d, i) => {
        const x = i * colW + 18;
        const incH = Math.round((d.inc / maxVal) * 118);
        const expH = Math.round((d.exp / maxVal) * 118);
        return `
          <g>
            <rect x="${x}" y="${126 - incH}" width="16" height="${incH}" rx="3" fill="var(--primary)" opacity="0.92"/>
            <rect x="${x + 20}" y="${126 - expH}" width="16" height="${expH}" rx="3" fill="var(--border-strong)"/>
            <text x="${x + 18}" y="144" text-anchor="middle" fill="var(--muted)" font-size="11" font-family="var(--font-sans)">${d.m}</text>
          </g>`;
      })
      .join("");

    return `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;">
        <line x1="0" y1="126" x2="${w}" y2="126" stroke="var(--border)" stroke-width="1"/>
        <line x1="0" y1="68" x2="${w}" y2="68" stroke="var(--border)" stroke-dasharray="3 3" stroke-width="1"/>
        <line x1="0" y1="12" x2="${w}" y2="12" stroke="var(--border)" stroke-dasharray="3 3" stroke-width="1"/>
        ${bars}
      </svg>`;
  }

  function renderAttendanceDonut(presentPct, latePct, absentPct) {
    const r = 42;
    const circ = 2 * Math.PI * r;
    const pLen = (presentPct / 100) * circ;
    const lLen = (latePct / 100) * circ;
    const aLen = (absentPct / 100) * circ;
    return `
      <svg width="116" height="116" viewBox="0 0 116 116">
        <circle cx="58" cy="58" r="${r}" fill="none" stroke="var(--surface-3)" stroke-width="12"/>
        <circle cx="58" cy="58" r="${r}" fill="none" stroke="var(--success)" stroke-width="12"
          stroke-dasharray="${pLen} ${circ}" transform="rotate(-90 58 58)"/>
        <circle cx="58" cy="58" r="${r}" fill="none" stroke="var(--warning)" stroke-width="12"
          stroke-dasharray="${lLen} ${circ}" stroke-dashoffset="${-pLen}" transform="rotate(-90 58 58)"/>
        <circle cx="58" cy="58" r="${r}" fill="none" stroke="var(--danger)" stroke-width="12"
          stroke-dasharray="${aLen} ${circ}" stroke-dashoffset="${-(pLen + lLen)}" transform="rotate(-90 58 58)"/>
        <text x="58" y="55" text-anchor="middle" fill="var(--text)" font-size="15" font-weight="700">${(presentPct + latePct).toFixed(1)}%</text>
        <text x="58" y="70" text-anchor="middle" fill="var(--muted)" font-size="10">Attended</text>
      </svg>`;
  }

  function renderPage() {
    const db = window.DB;
    const main = $("main-content");
    const policy = getPolicy();

    // RBAC Route Guard
    if (!canAccessRoute(currentRole.id, currentRoute)) {
      main.innerHTML = `
        <div class="card stack-md" style="max-width:520px;margin:48px auto;text-align:center;padding:32px;">
          <div style="width:48px;height:48px;border-radius:12px;background:var(--danger-soft);color:var(--danger);margin:0 auto;display:flex;align-items:center;justify-content:center;">
            ${svgIcon("usersAccess", 22)}
          </div>
          <div>
            <div class="page-eyebrow" style="color:var(--danger);">403 &bull; Access Restricted</div>
            <h1 style="font-size:20px;margin:4px 0 8px;">Permission Required</h1>
            <p class="muted">The active role <strong>${esc(currentRole.label)}</strong> does not have permission to access <span class="code-pill">${esc(currentRoute)}</span>.</p>
          </div>
          <div class="row" style="justify-content:center;">
            <button class="btn btn-primary btn-sm" id="rbac-back-btn">Return to Dashboard</button>
          </div>
        </div>`;
      $("rbac-back-btn").onclick = () => navigate("/dashboard");
      return;
    }

    // DASHBOARD
    if (currentRoute === "/dashboard") {
      if (currentRole.id === "super_admin") {
        main.innerHTML = `
          <div class="page-header between">
            <div>
              <div class="page-eyebrow">Multi-Tenant Control Plane</div>
              <h1>Platform Overview</h1>
              <p class="muted">Global tenant health, billing telemetry &amp; workspace provisioning</p>
            </div>
            <button class="btn btn-primary btn-sm" id="enter-school-top">${svgIcon("arrowRight", 14)} Impersonate Tenant</button>
          </div>
          <div class="grid-4" style="margin-bottom:18px;">
            <div class="kpi-card"><div class="kpi-top"><span class="stat-label">Active Tenants</span><span class="kpi-icon">${svgIcon("building", 14)}</span></div><div class="stat-val">1</div><div class="stat-delta up">100% healthy SLA</div></div>
            <div class="kpi-card"><div class="kpi-top"><span class="stat-label">Total Students</span><span class="kpi-icon">${svgIcon("students", 14)}</span></div><div class="stat-val">5,000</div><div class="stat-delta">Across 50 sections</div></div>
            <div class="kpi-card"><div class="kpi-top"><span class="stat-label">Platform Users</span><span class="kpi-icon">${svgIcon("guardians", 14)}</span></div><div class="stat-val">4,761</div><div class="stat-delta up">+142 active today</div></div>
            <div class="kpi-card"><div class="kpi-top"><span class="stat-label">Monthly ARR Run-Rate</span><span class="kpi-icon">${svgIcon("wallet", 14)}</span></div><div class="stat-val">৳2.4M</div><div class="stat-delta up">+12.4% MoM</div></div>
          </div>
          <div class="table-shell">
            <div class="table-toolbar">
              <strong>Provisioned School Workspaces</strong>
              <span class="muted">Cluster: ap-south-1</span>
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Tenant</th><th>Domain</th><th>Plan</th><th>Storage Quota</th><th>Status</th><th style="text-align:right">Action</th></tr></thead>
                <tbody>
                  <tr>
                    <td><strong>Performance School</strong><div class="muted">ID: org_perf_01</div></td>
                    <td><span class="code-pill">perf-school.lvh.me</span></td>
                    <td>${badgeHtml("enterprise")}</td>
                    <td style="min-width:160px;">
                      <div class="between" style="font-size:11.5px;margin-bottom:4px;"><span class="mono">1.8 GB / 10 GB</span><span class="muted">18%</span></div>
                      <div class="progress-track"><div class="progress-fill green" style="width:18%"></div></div>
                    </td>
                    <td>${badgeHtml("active")}</td>
                    <td style="text-align:right"><button class="btn btn-primary btn-xs" id="enter-school-btn">Open Workspace</button></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>`;
        $("enter-school-btn").onclick = () => loginAs("admin");
        $("enter-school-top").onclick = () => loginAs("admin");
        return;
      }

      if (isSelfServiceRole()) {
        const stu = db.students.find((s) => s.id === policy.selfStudentId) || db.students[0];
        const res = db.results.find((r) => r.adm === stu.admissionNumber) || db.results[0];
        const stuInvs = db.invoices.filter((i) => i.studentId === stu.id);
        const dueAmt = stuInvs.reduce((s, i) => s + Math.max(0, i.netAmount - i.paidAmount), 0);
        const myLeaves = db.leaves.filter((l) => l.student === stu.fullName);

        main.innerHTML = `
          <div class="page-header between">
            <div>
              <div class="page-eyebrow">${esc(db.school.name)} &bull; ${esc(policy.scopeLabel)}</div>
              <h1>Welcome, ${esc(currentRole.name)}</h1>
              <p class="muted">${currentRole.id === "guardian" ? `Ward: ${esc(stu.fullName)}` : esc(stu.fullName)} &bull; ${esc(stu.class)} (${esc(stu.section)}) &bull; <span class="code-pill">${esc(stu.admissionNumber)}</span></p>
            </div>
            <div class="row">
              <button class="btn btn-outline btn-sm" data-nav="/dashboard/students/id-cards">${svgIcon("students", 14)} Student ID Card</button>
              <button class="btn btn-outline btn-sm" data-nav="/dashboard/fees/invoices">${svgIcon("fees", 14)} Fee Invoices</button>
              <button class="btn btn-primary btn-sm" data-nav="/dashboard/exams/report-cards">${svgIcon("exams", 14)} View Report Card</button>
            </div>
          </div>

          <div class="grid-4" style="margin-bottom:18px;">
            <div class="kpi-card">
              <div class="kpi-top"><span class="stat-label">Latest GPA / Grade</span><span class="kpi-icon">${svgIcon("award", 14)}</span></div>
              <div class="stat-val">${esc(res.gpa)} <span style="font-size:15px;color:var(--success);">(${esc(res.grade)})</span></div>
              <div class="stat-delta up">Annual Exam 2026</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-top"><span class="stat-label">Class Merit Rank</span><span class="kpi-icon">${svgIcon("trendUp", 14)}</span></div>
              <div class="stat-val">#${res.rank}</div>
              <div class="stat-delta">${esc(res.total)} / ${esc(res.outOf)} total marks</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-top"><span class="stat-label">Attendance Rate</span><span class="kpi-icon">${svgIcon("attendance", 14)}</span></div>
              <div class="stat-val">${esc(res.attendance)}</div>
              <div class="stat-delta up">Good standing</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-top"><span class="stat-label">Fee Balance Due</span><span class="kpi-icon">${svgIcon("wallet", 14)}</span></div>
              <div class="stat-val" style="color:${dueAmt === 0 ? "var(--success)" : "var(--warning)"}">${fmtCurrency(dueAmt)}</div>
              <div class="stat-delta ${dueAmt === 0 ? "up" : "warn"}">${dueAmt === 0 ? "All invoices paid" : "Payment pending"}</div>
            </div>
          </div>

          <div class="grid-2">
            <div class="card">
              <div class="card-header">
                <div>
                  <h3 class="card-title">Subject Performance</h3>
                  <p class="muted">Annual Examination 2026 score breakdown</p>
                </div>
                <button class="btn btn-ghost btn-xs" data-nav="/dashboard/exams/report-cards">Full Transcript</button>
              </div>
              <div class="stack-sm">
                ${res.subjects
                  .map(
                    (s) => `<div>
                      <div class="between" style="margin-bottom:5px;font-size:12.5px;">
                        <strong>${esc(s.name)}</strong>
                        <span class="mono">${s.total}/${s.max} &bull; <strong>${esc(s.grade)}</strong></span>
                      </div>
                      <div class="progress-track"><div class="progress-fill ${s.total >= 80 ? "green" : ""}" style="width:${Math.round((s.total / s.max) * 100)}%"></div></div>
                    </div>`
                  )
                  .join("")}
              </div>
            </div>

            <div class="card">
              <div class="card-header">
                <div>
                  <h3 class="card-title">School Notices &amp; Leave Status</h3>
                  <p class="muted">Recent circulars for students and guardians</p>
                </div>
                <button class="btn btn-ghost btn-xs" data-nav="/dashboard/notices">All Notices</button>
              </div>
              <div>
                ${db.notices
                  .slice(0, 2)
                  .map(
                    (n) => `<div class="list-item">
                      <div style="min-width:0;">
                        <div class="row" style="gap:6px;"><strong>${esc(n.title)}</strong>${badgeHtml(n.audience)}</div>
                        <p class="muted truncate">${esc(n.body)}</p>
                      </div>
                    </div>`
                  )
                  .join("")}
                <div class="list-item">
                  <div>
                    <strong>Leave Applications</strong>
                    <div class="muted">${myLeaves.length} submitted record(s)</div>
                  </div>
                  <button class="btn btn-outline btn-xs" data-nav="/dashboard/attendance/leaves">Manage Leaves</button>
                </div>
              </div>
            </div>
          </div>`;

        main.querySelectorAll("[data-nav]").forEach((b) => {
          b.onclick = () => navigate(b.dataset.nav);
        });
        return;
      }

      const pendingLeaves = policy.canApproveLeaves ? db.leaves.filter((l) => l.status === "pending") : [];
      const pendingWaivers = policy.canApproveFees ? db.approvals.filter((a) => a.status === "pending") : [];
      const totalInvoiced = db.invoices.reduce((s, i) => s + i.netAmount, 0);
      const totalCollected = db.payments.reduce((s, p) => s + p.amount, 0);
      const submittedRegs = db.registers.filter((r) => r.status === "submitted").length;
      const canFinanceChart = canAccessRoute(currentRole.id, "/dashboard/ledger");
      const canAttendancePulse = canAccessRoute(currentRole.id, "/dashboard/attendance/registers");
      const canAudit = canAccessRoute(currentRole.id, "/dashboard/admin/audit-log");

      const quickActions = [
        { route: "/dashboard/attendance/take", icon: "attendance", label: "Take Attendance", cls: "btn-outline" },
        { route: "/dashboard/exams/marks", icon: "exams", label: "Mark Entry", cls: "btn-outline" },
        { route: "/dashboard/fees/collect", icon: "fees", label: "Collect Fees", cls: "btn-outline" },
        { route: "/dashboard/exams/report-cards", icon: "exams", label: "Marksheet Maker", cls: "btn-primary" },
      ].filter((a) => canAccessRoute(currentRole.id, a.route));

      const kpiCards = [];
      if (canAccessRoute(currentRole.id, "/dashboard/students")) {
        kpiCards.push(`<div class="kpi-card">
          <div class="kpi-top"><span class="stat-label">Active Students</span><span class="kpi-icon">${svgIcon("students", 14)}</span></div>
          <div class="stat-val">5,000</div>
          <div class="stat-delta up">${svgIcon("trendUp", 12)} +12 enrolled this month</div>
        </div>`);
      }
      if (canAccessRoute(currentRole.id, "/dashboard/staff")) {
        kpiCards.push(`<div class="kpi-card">
          <div class="kpi-top"><span class="stat-label">Faculty &amp; Staff</span><span class="kpi-icon">${svgIcon("staff", 14)}</span></div>
          <div class="stat-val">40</div>
          <div class="stat-delta">${db.departments.length} departments active</div>
        </div>`);
      }
      if (canAttendancePulse) {
        kpiCards.push(`<div class="kpi-card">
          <div class="kpi-top"><span class="stat-label">Today's Attendance</span><span class="kpi-icon">${svgIcon("attendance", 14)}</span></div>
          <div class="stat-val">94.8%</div>
          <div class="stat-delta warn">${submittedRegs}/${db.registers.length} registers submitted</div>
        </div>`);
      }
      if (canAccessRoute(currentRole.id, "/dashboard/exams/marks")) {
        kpiCards.push(`<div class="kpi-card">
          <div class="kpi-top"><span class="stat-label">Mark Sheets</span><span class="kpi-icon">${svgIcon("exams", 14)}</span></div>
          <div class="stat-val" style="text-transform:capitalize;">${esc(db.markSheetStatus)}</div>
          <div class="stat-delta up">${db.exams.length} active exams</div>
        </div>`);
      }
      if (canFinanceChart) {
        kpiCards.push(`<div class="kpi-card">
          <div class="kpi-top"><span class="stat-label">Fee Collection (Dec)</span><span class="kpi-icon">${svgIcon("wallet", 14)}</span></div>
          <div class="stat-val">৳1,963,000</div>
          <div class="stat-delta up">Sample ledger: ${fmtCurrency(totalCollected)} / ${fmtCurrency(totalInvoiced)}</div>
        </div>`);
      }
      if (canAccessRoute(currentRole.id, "/dashboard/expenses") && !canAttendancePulse) {
        const expTotal = db.expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
        kpiCards.push(`<div class="kpi-card">
          <div class="kpi-top"><span class="stat-label">Posted Expenses</span><span class="kpi-icon">${svgIcon("expenses", 14)}</span></div>
          <div class="stat-val">${fmtCurrency(expTotal)}</div>
          <div class="stat-delta">${db.expenses.length} vouchers posted</div>
        </div>`);
      }
      if (policy.canApproveFees && !canAttendancePulse) {
        kpiCards.push(`<div class="kpi-card">
          <div class="kpi-top"><span class="stat-label">Pending Fee Waivers</span><span class="kpi-icon">${svgIcon("fees", 14)}</span></div>
          <div class="stat-val">${pendingWaivers.length}</div>
          <div class="stat-delta warn">Awaiting review</div>
        </div>`);
      }

      main.innerHTML = `
        <div class="page-header between">
          <div>
            <div class="page-eyebrow">${esc(db.school.name)} &bull; ${esc(policy.scopeLabel)}</div>
            <h1>Welcome back, ${esc(currentRole.name)}</h1>
            <p class="muted">${esc(currentRole.label)} Workspace &bull; Thursday, Dec 17, 2026</p>
          </div>
          <div class="row">
            ${quickActions.slice(0, 3).map((a) => `<button class="btn ${a.cls} btn-sm" data-nav="${a.route}">${svgIcon(a.icon, 14)} ${esc(a.label)}</button>`).join("")}
          </div>
        </div>

        <div class="grid-${Math.min(Math.max(kpiCards.length, 2), 4)}" style="margin-bottom:18px;">
          ${kpiCards.slice(0, 4).join("")}
        </div>

        ${
          canFinanceChart || canAttendancePulse
            ? `<div class="${canFinanceChart && canAttendancePulse ? "grid-sidebar" : "grid-2"}" style="margin-bottom:18px;">
                ${
                  canFinanceChart
                    ? `<div class="card">
                        <div class="card-header">
                          <div>
                            <h3 class="card-title">Revenue &amp; Expense Velocity (H2 2026)</h3>
                            <p class="muted">Monthly fee receipts vs operating vouchers (in ৳ thousands)</p>
                          </div>
                          <div class="chart-legend">
                            <span><span class="legend-dot" style="background:var(--primary)"></span>Fee Income</span>
                            <span><span class="legend-dot" style="background:var(--border-strong)"></span>Expenses</span>
                          </div>
                        </div>
                        ${renderFinanceChart()}
                      </div>`
                    : ""
                }
                ${
                  canAttendancePulse
                    ? `<div class="card">
                        <div class="card-header">
                          <div>
                            <h3 class="card-title">Attendance Pulse</h3>
                            <p class="muted">Daily section breakdown</p>
                          </div>
                          <button class="btn btn-ghost btn-xs" data-nav="/dashboard/attendance/registers">Registers</button>
                        </div>
                        <div class="row" style="gap:20px;align-items:center;">
                          ${renderAttendanceDonut(92, 2.8, 5.2)}
                          <div class="stack-xs" style="flex:1;">
                            <div class="between"><span class="muted">Present</span><strong class="num">92.0%</strong></div>
                            <div class="between"><span class="muted">Late</span><strong class="num">2.8%</strong></div>
                            <div class="between"><span class="muted">Absent</span><strong class="num">5.2%</strong></div>
                            <div class="progress-track" style="margin-top:6px;"><div class="progress-fill green" style="width:67%"></div></div>
                            <span class="muted" style="font-size:11px;">${submittedRegs} of ${db.registers.length} registers submitted</span>
                          </div>
                        </div>
                      </div>`
                    : ""
                }
              </div>`
            : ""
        }

        <div class="grid-2">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Action Queue</h3>
                <p class="muted">Pending approvals scoped to ${esc(currentRole.label)}</p>
              </div>
              <span class="badge badge-amber">${pendingLeaves.length + pendingWaivers.length} pending</span>
            </div>
            <div>
              ${pendingLeaves
                .map(
                  (l) => `<div class="list-item">
                    <div>
                      <strong>Leave: ${esc(l.student)}</strong>
                      <div class="muted">${esc(l.fromDate)} to ${esc(l.toDate)} &bull; ${esc(l.reason)}</div>
                    </div>
                    <div class="row">
                      <button class="btn btn-success btn-xs" data-dash-leave-app="${esc(l.id)}">Approve</button>
                      <button class="btn btn-outline btn-xs" data-nav="/dashboard/attendance/leaves">Review</button>
                    </div>
                  </div>`
                )
                .join("")}
              ${pendingWaivers
                .map(
                  (a) => `<div class="list-item">
                    <div>
                      <strong>Fee ${esc(a.type)}: ${esc(a.student)}</strong>
                      <div class="muted">${fmtCurrency(a.amount)} &bull; ${esc(a.reason)}</div>
                    </div>
                    <div class="row">
                      <button class="btn btn-success btn-xs" data-dash-fee-app="${esc(a.id)}">Approve</button>
                      <button class="btn btn-outline btn-xs" data-nav="/dashboard/fees/approvals">Review</button>
                    </div>
                  </div>`
                )
                .join("")}
              ${
                pendingLeaves.length + pendingWaivers.length === 0
                  ? `<div class="muted" style="padding:12px 0;">All pending approvals for your role have been cleared.</div>`
                  : ""
              }
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">${canAudit ? "Announcements & Audit Feed" : "Campus Notices"}</h3>
                <p class="muted">${canAudit ? "Latest published notices & system events" : "Published circulars & updates"}</p>
              </div>
              ${canAudit ? `<button class="btn btn-ghost btn-xs" data-nav="/dashboard/admin/audit-log">Audit Log</button>` : `<button class="btn btn-ghost btn-xs" data-nav="/dashboard/notices">View All</button>`}
            </div>
            <div>
              ${db.notices
                .slice(0, 2)
                .map(
                  (n) => `<div class="list-item">
                    <div style="min-width:0;">
                      <div class="row" style="gap:6px;"><strong>${esc(n.title)}</strong>${badgeHtml(n.audience)}</div>
                      <p class="muted truncate">${esc(n.body)}</p>
                    </div>
                  </div>`
                )
                .join("")}
              ${
                canAudit
                  ? db.auditLogs
                      .slice(0, 2)
                      .map(
                        (au) => `<div class="list-item">
                          <div>
                            <span class="code-pill">${esc(au.action)}</span>
                            <span class="muted" style="margin-left:6px;">by ${esc(au.actor)}</span>
                          </div>
                          <span class="mono muted" style="font-size:11px;">${esc(au.timestamp)}</span>
                        </div>`
                      )
                      .join("")
                  : ""
              }
            </div>
          </div>
        </div>`;

      main.querySelectorAll("[data-nav]").forEach((b) => {
        b.onclick = () => navigate(b.dataset.nav);
      });
      main.querySelectorAll("[data-dash-leave-app]").forEach((b) => {
        b.onclick = () => {
          const item = db.leaves.find((l) => l.id === b.dataset.dashLeaveApp);
          if (item) {
            item.status = "approved";
            toast(`Leave approved for ${item.student}`);
            renderSidebar();
            renderPage();
          }
        };
      });
      main.querySelectorAll("[data-dash-fee-app]").forEach((b) => {
        b.onclick = () => {
          const item = db.approvals.find((a) => a.id === b.dataset.dashFeeApp);
          if (item) {
            item.status = "approved";
            toast(`Fee waiver approved for ${item.student}`);
            renderSidebar();
            renderPage();
          }
        };
      });
      return;
    }

    // ACADEMICS
    if (currentRoute === "/dashboard/academics/sessions") {
      return renderCrudTable({
        eyebrow: "Academics",
        title: "Academic Sessions",
        desc: "Manage academic years, term boundaries, and active session status.",
        rows: db.sessions,
        columns: [
          { key: "name", label: "Session", bold: true },
          { key: "code", label: "Code", type: "mono" },
          { key: "startDate", label: "Start Date" },
          { key: "endDate", label: "End Date" },
          { key: "isCurrent", label: "Current", type: "bool" },
          { key: "isActive", label: "Active", type: "bool" },
        ],
        createLabel: "New Session",
        createFields: [
          { name: "name", label: "Session Name", placeholder: "2027-2028", required: true },
          { name: "code", label: "Code", placeholder: "AY27" },
          { name: "startDate", label: "Start Date", type: "date", required: true },
          { name: "endDate", label: "End Date", type: "date", required: true },
        ],
        onCreate: (o) => db.sessions.unshift({ id: "ay-" + Date.now(), ...o, isCurrent: false, isActive: true }),
      });
    }

    if (currentRoute === "/dashboard/academics/classes") {
      const totalCapacity = db.classes.reduce((s, c) => s + Number(c.students || 0), 0);
      return renderCrudTable({
        eyebrow: "Academics",
        title: "Classes & Grade Levels",
        desc: "Configure grade levels, section counts, and student enrollment capacity.",
        kpis: [
          { label: "Total Classes", value: db.classes.length, icon: "academicSetup" },
          { label: "Total Sections", value: db.classes.reduce((s, c) => s + Number(c.sections || 0), 0), icon: "building" },
          { label: "Enrolled Capacity", value: totalCapacity.toLocaleString(), icon: "students" },
        ],
        rows: db.classes,
        columns: [
          { key: "name", label: "Class Name", bold: true },
          { key: "code", label: "Code", type: "mono" },
          { key: "level", label: "Grade Level" },
          { key: "sections", label: "Sections" },
          { key: "students", label: "Students" },
          { key: "isActive", label: "Active", type: "bool" },
        ],
        createLabel: "New Class",
        createFields: [
          { name: "name", label: "Class Name", placeholder: "Class 11", required: true },
          { name: "code", label: "Code", placeholder: "C11" },
          { name: "level", label: "Level", type: "number", placeholder: "11" },
        ],
        onCreate: (o) => db.classes.push({ id: "c-" + Date.now(), ...o, sections: 2, students: 0, isActive: true }),
      });
    }

    if (currentRoute === "/dashboard/academics/subjects") {
      return renderCrudTable({
        eyebrow: "Academics",
        title: "Subjects Catalog",
        desc: "Core, elective, and optional subjects across grade levels.",
        rows: db.subjects,
        columns: [
          { key: "name", label: "Subject", bold: true },
          { key: "code", label: "Code", type: "mono" },
          { key: "type", label: "Category", type: "badge" },
          { key: "credit", label: "Credits" },
          { key: "isActive", label: "Active", type: "bool" },
        ],
        createLabel: policy.canManageAcademics ? "New Subject" : null,
        createFields: [
          { name: "name", label: "Subject Name", placeholder: "Physics", required: true },
          { name: "code", label: "Code", placeholder: "PHY-101" },
          { name: "type", label: "Type", type: "select", options: ["core", "elective", "optional"] },
          { name: "credit", label: "Credits", type: "number", placeholder: "4" },
        ],
        onCreate: (o) => db.subjects.push({ id: "sub-" + Date.now(), ...o, isActive: true }),
      });
    }

    if (currentRoute === "/dashboard/academics/curriculum") {
      return renderCrudTable({
        eyebrow: "Academics",
        title: "Curriculum Mapping",
        desc: "Class-to-subject assignments, compulsory vs elective status, and streams.",
        rows: db.curriculum,
        columns: [
          { key: "class", label: "Class", bold: true },
          { key: "subject", label: "Subject" },
          { key: "code", label: "Code", type: "mono" },
          { key: "subjectType", label: "Type", type: "badge" },
          { key: "group", label: "Stream / Group" },
        ],
      });
    }

    if (currentRoute === "/dashboard/academics/teachers") {
      return renderCrudTable({
        eyebrow: "Academics",
        title: "Teacher Assignments",
        desc: "Primary class teachers and subject-level faculty allocations.",
        rows: db.teacherAssignments,
        columns: [
          { key: "teacher", label: "Faculty Member", type: "person", subKey: "subject" },
          { key: "class", label: "Class" },
          { key: "section", label: "Section" },
          { key: "subject", label: "Subject" },
          { key: "isPrimary", label: "Class Teacher", type: "bool" },
        ],
      });
    }

    if (currentRoute === "/dashboard/academics/shifts-rooms") {
      const totalCap = db.rooms.reduce((s, r) => s + Number(r.capacity || 0), 0);
      main.innerHTML = `
        <div class="page-header between">
          <div>
            <div class="page-eyebrow">Academics &amp; Facilities</div>
            <h1>Shifts &amp; Classrooms</h1>
            <p class="muted">${policy.canManageAcademics ? "Manage school bell shifts and physical classroom/lab allocations." : "View school bell schedule and classroom allocations."}</p>
          </div>
          <div class="row">
            ${policy.canManageAcademics ? `<button class="btn btn-primary btn-sm" id="sr-add-btn">${svgIcon("plus", 14)} ${shiftsRoomsTab === "rooms" ? "New Room" : "New Shift"}</button>` : ""}
          </div>
        </div>
        <div class="grid-3" style="margin-bottom:18px;">
          <div class="kpi-card"><div class="kpi-top"><span class="stat-label">Configured Shifts</span><span class="kpi-icon">${svgIcon("clock", 14)}</span></div><div class="stat-val">${db.shifts.length}</div><div class="stat-delta">07:45 – 17:00 window</div></div>
          <div class="kpi-card"><div class="kpi-top"><span class="stat-label">Rooms &amp; Labs</span><span class="kpi-icon">${svgIcon("building", 14)}</span></div><div class="stat-val">${db.rooms.length}</div><div class="stat-delta up">All operational</div></div>
          <div class="kpi-card"><div class="kpi-top"><span class="stat-label">Seating Capacity</span><span class="kpi-icon">${svgIcon("students", 14)}</span></div><div class="stat-val">${totalCap}</div><div class="stat-delta">Combined campus seats</div></div>
        </div>
        <div class="tabs">
          <button class="tab-btn ${shiftsRoomsTab === "rooms" ? "active" : ""}" data-sr-tab="rooms">Classrooms &amp; Facilities (${db.rooms.length})</button>
          <button class="tab-btn ${shiftsRoomsTab === "shifts" ? "active" : ""}" data-sr-tab="shifts">Bell Schedule &amp; Shifts (${db.shifts.length})</button>
        </div>
        <div class="table-shell">
          <div class="table-wrap">
            ${
              shiftsRoomsTab === "rooms"
                ? `<table>
                    <thead><tr><th>Room Name</th><th>Building</th><th>Capacity</th><th>Type</th><th>Active</th></tr></thead>
                    <tbody>
                      ${db.rooms
                        .map(
                          (r) => `<tr>
                            <td><strong>${esc(r.name)}</strong></td>
                            <td>${esc(r.building)}</td>
                            <td class="mono">${esc(r.capacity)} seats</td>
                            <td>${badgeHtml(r.type)}</td>
                            <td>${badgeHtml(r.isActive ? "Yes" : "No")}</td>
                          </tr>`
                        )
                        .join("")}
                    </tbody>
                  </table>`
                : `<table>
                    <thead><tr><th>Shift Name</th><th>Start Time</th><th>End Time</th><th>Order</th></tr></thead>
                    <tbody>
                      ${db.shifts
                        .map(
                          (s) => `<tr>
                            <td><strong>${esc(s.name)}</strong></td>
                            <td><span class="code-pill">${esc(s.startTime)}</span></td>
                            <td><span class="code-pill">${esc(s.endTime)}</span></td>
                            <td class="mono">#${esc(s.sortOrder)}</td>
                          </tr>`
                        )
                        .join("")}
                    </tbody>
                  </table>`
            }
          </div>
        </div>`;
      main.querySelectorAll("[data-sr-tab]").forEach((b) => {
        b.onclick = () => {
          shiftsRoomsTab = b.dataset.srTab;
          renderPage();
        };
      });
      if ($("sr-add-btn")) $("sr-add-btn").onclick = () => {
        if (shiftsRoomsTab === "rooms") {
          openModal(
            "New Room",
            "Add a classroom, lab, or hall.",
            `<form id="sr-form" class="stack-sm">
              <div class="field"><label>Room Name</label><input name="name" placeholder="Room 204" required /></div>
              <div class="field"><label>Building</label><input name="building" placeholder="Main Block" required /></div>
              <div class="field"><label>Capacity</label><input name="capacity" type="number" placeholder="45" required /></div>
              <div class="field"><label>Type</label><select name="type"><option value="classroom">classroom</option><option value="lab">lab</option><option value="hall">hall</option></select></div>
              <div class="row" style="justify-content:flex-end;"><button type="submit" class="btn btn-primary">Save Room</button></div>
            </form>`,
            () => {
              $("sr-form").onsubmit = (e) => {
                e.preventDefault();
                const o = Object.fromEntries(new FormData(e.target).entries());
                db.rooms.push({ id: "rm-" + Date.now(), ...o, isActive: true });
                closeModal();
                toast("Room added");
                renderPage();
              };
            }
          );
        } else {
          openModal(
            "New Shift",
            "Define a school bell shift.",
            `<form id="sr-form" class="stack-sm">
              <div class="field"><label>Shift Name</label><input name="name" placeholder="Evening Shift" required /></div>
              <div class="grid-2">
                <div class="field"><label>Start Time</label><input name="startTime" type="time" value="14:00" required /></div>
                <div class="field"><label>End Time</label><input name="endTime" type="time" value="18:00" required /></div>
              </div>
              <div class="row" style="justify-content:flex-end;"><button type="submit" class="btn btn-primary">Save Shift</button></div>
            </form>`,
            () => {
              $("sr-form").onsubmit = (e) => {
                e.preventDefault();
                const o = Object.fromEntries(new FormData(e.target).entries());
                db.shifts.push({ id: "sh-" + Date.now(), ...o, sortOrder: db.shifts.length + 1 });
                closeModal();
                toast("Shift added");
                renderPage();
              };
            }
          );
        }
      };
      return;
    }

    // ATTENDANCE
    if (currentRoute === "/dashboard/attendance/take") {
      const visibleStudents = selectedAttClass === "All Sections"
        ? db.students
        : db.students.filter((st) => `${st.class} — ${st.section}` === selectedAttClass);
      const counts = { present: 0, absent: 0, late: 0 };
      visibleStudents.forEach((st) => {
        const cur = db.attendanceRoster[st.id] || "present";
        counts[cur] = (counts[cur] || 0) + 1;
      });
      const pctRate = visibleStudents.length ? Math.round(((counts.present + counts.late) / visibleStudents.length) * 100) : 0;
      main.innerHTML = `
        <div class="page-header between">
          <div>
            <div class="page-eyebrow">Daily Register</div>
            <h1>Take Attendance</h1>
            <p class="muted">${esc(selectedAttClass)} &bull; Thursday, 2026-12-17</p>
          </div>
          <div class="row">
            <button class="btn btn-outline btn-sm" id="att-all-present">${svgIcon("check", 14)} Mark All Present</button>
            <button class="btn btn-primary btn-sm" id="save-att-btn">Submit Register</button>
          </div>
        </div>

        <div class="grid-4" style="margin-bottom:18px;">
          <div class="kpi-card"><div class="stat-label">Roster Size</div><div class="stat-val">${visibleStudents.length}</div></div>
          <div class="kpi-card"><div class="stat-label">Present</div><div class="stat-val" style="color:var(--success)">${counts.present}</div></div>
          <div class="kpi-card"><div class="stat-label">Late</div><div class="stat-val" style="color:var(--warning)">${counts.late}</div></div>
          <div class="kpi-card"><div class="stat-label">Absent</div><div class="stat-val" style="color:var(--danger)">${counts.absent}</div></div>
        </div>

        <div class="table-shell">
          <div class="table-toolbar">
            <div class="row">
              <select id="att-class-sel" class="select-sm" aria-label="Filter class and section">
                <option value="Class 10 — Section A" ${selectedAttClass === "Class 10 — Section A" ? "selected" : ""}>Class 10 — Section A</option>
                <option value="Class 9 — Section B" ${selectedAttClass === "Class 9 — Section B" ? "selected" : ""}>Class 9 — Section B</option>
                <option value="All Sections" ${selectedAttClass === "All Sections" ? "selected" : ""}>All Sections</option>
              </select>
              <input type="date" value="2026-12-17" class="select-sm" aria-label="Attendance date" />
            </div>
            <span class="muted">Presence rate: <strong>${pctRate}%</strong></span>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Roll</th><th>Admission #</th><th>Student</th><th>Guardian Contact</th><th style="text-align:right">Attendance Status</th></tr></thead>
              <tbody>
                ${visibleStudents
                  .map((st) => {
                    const cur = db.attendanceRoster[st.id] || "present";
                    return `<tr>
                      <td class="mono">#${st.roll}</td>
                      <td><span class="code-pill">${esc(st.admissionNumber)}</span></td>
                      <td>
                        <div class="person-cell">
                          <span class="avatar avatar-sm">${esc(initials(st.fullName))}</span>
                          <div>
                            <div class="person-cell-name">${esc(st.fullName)}</div>
                            <div class="person-cell-sub">${esc(st.class)} &bull; ${esc(st.section)}</div>
                          </div>
                        </div>
                      </td>
                      <td class="mono muted">${esc(st.phone || "—")}</td>
                      <td style="text-align:right;">
                        <div class="seg-group">
                          ${["present", "late", "absent"]
                            .map(
                              (opt) =>
                                `<button class="seg-btn ${cur === opt ? `active-${opt}` : ""}" data-st="${st.id}" data-val="${opt}">${opt}</button>`
                            )
                            .join("")}
                        </div>
                      </td>
                    </tr>`;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>`;

      $("att-class-sel").onchange = (e) => { selectedAttClass = e.target.value; renderPage(); };
      main.querySelectorAll("[data-st]").forEach((btn) => {
        btn.onclick = () => {
          db.attendanceRoster[btn.dataset.st] = btn.dataset.val;
          renderPage();
        };
      });
      $("att-all-present").onclick = () => {
        visibleStudents.forEach((s) => { db.attendanceRoster[s.id] = "present"; });
        toast(`All ${visibleStudents.length} students marked present`);
        renderPage();
      };
      $("save-att-btn").onclick = () => {
        const reg = db.registers[0];
        if (reg) {
          reg.present = counts.present + counts.late;
          reg.absent = counts.absent;
          reg.status = "submitted";
          reg.submittedAt = "2026-12-17 14:25";
        }
        toast(`Attendance register submitted for ${selectedAttClass}`);
      };
      return;
    }

    if (currentRoute === "/dashboard/attendance/registers") {
      return renderCrudTable({
        eyebrow: "Attendance",
        title: "Attendance Registers",
        desc: "Daily section submission overview and absentee counts.",
        kpis: [
          { label: "Total Sections", value: db.registers.length, icon: "attendance" },
          { label: "Submitted Today", value: db.registers.filter((r) => r.status === "submitted").length, icon: "check", tone: "up", delta: "On schedule" },
          { label: "Pending Submission", value: db.registers.filter((r) => r.status === "pending").length, icon: "clock", tone: "warn", delta: "Reminder queued" },
        ],
        rows: db.registers,
        columns: [
          { key: "className", label: "Class", bold: true },
          { key: "sectionName", label: "Section" },
          { key: "status", label: "Status", type: "badge" },
          { key: "present", label: "Present" },
          { key: "absent", label: "Absent" },
          { key: "submittedAt", label: "Submitted At", type: "mono" },
        ],
      });
    }

    if (currentRoute === "/dashboard/attendance/leaves") {
      const selfStu = policy.selfStudentId ? db.students.find((s) => s.id === policy.selfStudentId) : null;
      const visibleLeaves = selfStu ? db.leaves.filter((l) => l.student === selfStu.fullName) : db.leaves;
      renderCrudTable({
        eyebrow: "Attendance",
        title: "Student Leave Requests",
        desc: policy.canApproveLeaves ? "Review, approve, or reject student absence applications." : "Submit and track student leave applications.",
        rows: visibleLeaves,
        columns: [
          { key: "student", label: "Student", type: "person", subKey: "reason" },
          { key: "fromDate", label: "From", type: "mono" },
          { key: "toDate", label: "To", type: "mono" },
          { key: "reason", label: "Reason" },
          { key: "status", label: "Status", type: "badge" },
        ],
        createLabel: selfStu ? "Request Leave" : null,
        createFields: selfStu
          ? [
              { name: "fromDate", label: "From Date", type: "date", required: true },
              { name: "toDate", label: "To Date", type: "date", required: true },
              { name: "reason", label: "Reason", placeholder: "Medical / Family", required: true },
            ]
          : null,
        onCreate: selfStu
          ? (o) => db.leaves.unshift({ id: "lv-" + Date.now(), student: selfStu.fullName, ...o, status: "pending" })
          : null,
        rowActions: policy.canApproveLeaves
          ? (r, idx) =>
              r.status === "pending"
                ? `<button class="btn btn-success btn-xs" data-approve="${idx}">Approve</button> <button class="btn btn-danger btn-xs" data-reject="${idx}">Reject</button>`
                : `<span class="muted">Processed</span>`
          : null,
      });
      main.querySelectorAll("[data-approve]").forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          db.leaves[b.dataset.approve].status = "approved";
          toast("Leave approved");
          renderSidebar();
          renderPage();
        };
      });
      main.querySelectorAll("[data-reject]").forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          db.leaves[b.dataset.reject].status = "rejected";
          toast("Leave rejected", "error");
          renderSidebar();
          renderPage();
        };
      });
      return;
    }

    if (currentRoute === "/dashboard/attendance/holidays") {
      return renderCrudTable({
        eyebrow: "Attendance",
        title: "Academic Holiday Calendar",
        desc: "Configured school, public, and seasonal holidays.",
        rows: db.holidays,
        columns: [
          { key: "name", label: "Holiday", bold: true },
          { key: "type", label: "Type", type: "badge" },
          { key: "dateFrom", label: "From Date", type: "mono" },
          { key: "dateTo", label: "To Date", type: "mono" },
        ],
        createLabel: policy.canManageAcademics ? "Add Holiday" : null,
        createFields: [
          { name: "name", label: "Holiday Name", required: true },
          { name: "type", label: "Type", type: "select", options: ["school", "public", "religious"] },
          { name: "dateFrom", label: "From Date", type: "date", required: true },
          { name: "dateTo", label: "To Date", type: "date", required: true },
        ],
        onCreate: (o) => db.holidays.push({ id: "hol-" + Date.now(), ...o }),
      });
    }

    // EXAMS & MARKSHEET MAKER
    if (currentRoute === "/dashboard/exams") {
      return renderCrudTable({
        eyebrow: "Examinations",
        title: "Exam Schedules",
        desc: "Configure examinations, assessment windows, and publication states.",
        rows: db.exams,
        columns: [
          { key: "name", label: "Examination", bold: true },
          { key: "type", label: "Term Type", type: "badge" },
          { key: "startsOn", label: "Starts On", type: "mono" },
          { key: "endsOn", label: "Ends On", type: "mono" },
          { key: "status", label: "Status", type: "badge" },
        ],
        createLabel: policy.canManageAcademics ? "New Exam" : null,
        createFields: [
          { name: "name", label: "Exam Name", placeholder: "Class Test 1", required: true },
          { name: "type", label: "Type", type: "select", options: ["Final", "Mid-Term", "Quiz"] },
          { name: "startsOn", label: "Start Date", type: "date", required: true },
          { name: "endsOn", label: "End Date", type: "date", required: true },
        ],
        onCreate: (o) => db.exams.unshift({ id: "ex-" + Date.now(), ...o, status: "open" }),
      });
    }

    if (currentRoute === "/dashboard/exams/marks") {
      const totals = db.markSheetGrid.map((r) => Number(r.written) + Number(r.mcq));
      const avg = (totals.reduce((a, b) => a + b, 0) / totals.length).toFixed(1);
      const maxScore = Math.max(...totals);
      const passRate = Math.round((totals.filter((t) => t >= 33).length / totals.length) * 100);
      const stIdx = db.markSheetStatus === "draft" ? 0 : db.markSheetStatus === "submitted" ? 1 : 2;

      main.innerHTML = `
        <div class="page-header between">
          <div>
            <div class="page-eyebrow">Examinations &bull; Evaluation</div>
            <h1>Mark Entry Workspace</h1>
            <p class="muted">Inline evaluation grid with live GPA computation and approval workflow.</p>
          </div>
          <div class="row">
            <button class="btn btn-outline btn-sm" id="ms-save">Save &amp; Submit</button>
            <button class="btn btn-primary btn-sm" id="ms-approve">${svgIcon("check", 14)} Approve Sheet</button>
          </div>
        </div>

        <div class="card between" style="margin-bottom:16px;padding:12px 16px;">
          <div class="row">
            <select id="ms-exam-sel" class="select-sm">
              ${db.exams.map((ex) => `<option value="${ex.id}" ${ex.id === selectedExamMarkId ? "selected" : ""}>${esc(ex.name)}</option>`).join("")}
            </select>
            <select id="ms-sub-sel" class="select-sm">
              ${db.subjects.map((sub) => `<option value="${esc(sub.name)}" ${sub.name === selectedSubjectMark ? "selected" : ""}>${esc(sub.name)}</option>`).join("")}
            </select>
            <span class="code-pill">Class 10 &bull; Section A</span>
          </div>
          <div class="stepper">
            <span class="step-item ${stIdx >= 0 ? "done" : ""}"><span class="step-num">1</span>Draft</span>
            <span class="step-line"></span>
            <span class="step-item ${stIdx === 1 ? "current" : stIdx > 1 ? "done" : ""}"><span class="step-num">2</span>Submitted</span>
            <span class="step-line"></span>
            <span class="step-item ${stIdx >= 2 ? "done" : ""}"><span class="step-num">3</span>Approved</span>
          </div>
        </div>

        <div class="grid-4" style="margin-bottom:18px;">
          <div class="kpi-card"><div class="stat-label">Candidates</div><div class="stat-val">${db.markSheetGrid.length}</div></div>
          <div class="kpi-card"><div class="stat-label">Class Average</div><div class="stat-val" id="ms-avg">${avg}%</div></div>
          <div class="kpi-card"><div class="stat-label">Highest Score</div><div class="stat-val" id="ms-max">${maxScore}/100</div></div>
          <div class="kpi-card"><div class="stat-label">Pass Rate</div><div class="stat-val" id="ms-pass">${passRate}%</div></div>
        </div>

        <div class="table-shell">
          <div class="table-wrap">
            <table>
              <thead><tr><th>Admission #</th><th>Student</th><th>Written (Max 75)</th><th>MCQ (Max 25)</th><th>Total (100)</th><th>Performance</th><th>Grade / GPA</th></tr></thead>
              <tbody>
                ${db.markSheetGrid
                  .map((row, idx) => {
                    const tot = Number(row.written) + Number(row.mcq);
                    const g = computeGrade(tot);
                    return `<tr>
                      <td><span class="code-pill">${esc(row.adm)}</span></td>
                      <td>
                        <div class="person-cell">
                          <span class="avatar avatar-sm">${esc(initials(row.name))}</span>
                          <strong>${esc(row.name)}</strong>
                        </div>
                      </td>
                      <td><input type="number" min="0" max="75" value="${row.written}" data-idx="${idx}" data-col="written" style="width:84px" /></td>
                      <td><input type="number" min="0" max="25" value="${row.mcq}" data-idx="${idx}" data-col="mcq" style="width:84px" /></td>
                      <td class="mono" id="ms-tot-${idx}" style="font-weight:700;">${tot}</td>
                      <td style="min-width:130px;">
                        <div class="progress-track"><div id="ms-bar-${idx}" class="progress-fill ${tot >= 80 ? "green" : ""}" style="width:${Math.min(100, tot)}%"></div></div>
                      </td>
                      <td id="ms-grade-${idx}">${badgeHtml(g.grade)} <span class="mono muted">(${g.gpa})</span></td>
                    </tr>`;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>`;

      $("ms-exam-sel").onchange = (e) => { selectedExamMarkId = e.target.value; renderPage(); };
      $("ms-sub-sel").onchange = (e) => { selectedSubjectMark = e.target.value; renderPage(); };

      main.querySelectorAll("input[data-idx]").forEach((inp) => {
        inp.oninput = () => {
          const idx = Number(inp.dataset.idx);
          const col = inp.dataset.col;
          const max = col === "written" ? 75 : 25;
          const val = Math.max(0, Math.min(max, Number(inp.value) || 0));
          db.markSheetGrid[idx][col] = val;
          const row = db.markSheetGrid[idx];
          const tot = Number(row.written) + Number(row.mcq);
          const g = computeGrade(tot);
          $(`ms-tot-${idx}`).textContent = tot;
          const bar = $(`ms-bar-${idx}`);
          bar.style.width = `${Math.min(100, tot)}%`;
          bar.className = `progress-fill ${tot >= 80 ? "green" : ""}`;
          $(`ms-grade-${idx}`).innerHTML = `${badgeHtml(g.grade)} <span class="mono muted">(${g.gpa})</span>`;

          const allTot = db.markSheetGrid.map((r) => Number(r.written) + Number(r.mcq));
          $("ms-avg").textContent = `${(allTot.reduce((a, b) => a + b, 0) / allTot.length).toFixed(1)}%`;
          $("ms-max").textContent = `${Math.max(...allTot)}/100`;
          $("ms-pass").textContent = `${Math.round((allTot.filter((t) => t >= 33).length / allTot.length) * 100)}%`;
        };
      });
      $("ms-save").onclick = () => {
        db.markSheetStatus = "submitted";
        toast("Mark sheet submitted for approval");
        renderPage();
      };
      $("ms-approve").onclick = () => {
        db.markSheetStatus = "approved";
        toast("Mark sheet approved and queued for tabulation");
        renderPage();
      };
      return;
    }

    if (currentRoute === "/dashboard/exams/results") {
      const avgGpa = (db.results.reduce((s, r) => s + Number(r.gpa), 0) / db.results.length).toFixed(2);
      renderCrudTable({
        eyebrow: "Examinations",
        title: "Exam Results & Tabulation",
        desc: "Annual Examination 2026 — Class 10 Section A Merit List.",
        kpis: [
          { label: "Ranked Candidates", value: db.results.length, icon: "students" },
          { label: "Class Topper", value: db.results[0].name, delta: `GPA ${db.results[0].gpa}`, tone: "up", icon: "award" },
          { label: "Section Mean GPA", value: avgGpa, delta: "100% Pass Rate", tone: "up", icon: "trendUp" },
        ],
        rows: db.results,
        columns: [
          { key: "rank", label: "Merit Rank", type: "mono" },
          { key: "name", label: "Student", type: "person", subKey: "adm" },
          { key: "total", label: "Score", type: "progress", maxKey: "outOf" },
          { key: "gpa", label: "GPA", type: "mono" },
          { key: "grade", label: "Grade", type: "badge" },
          { key: "attendance", label: "Attendance" },
        ],
        rowActions: (r) => `<button class="btn btn-primary btn-xs" data-open-card="${r.id}">Transcript</button>`,
      });
      main.querySelectorAll("[data-open-card]").forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          selectedReportId = b.dataset.openCard;
          navigate("/dashboard/exams/report-cards");
        };
      });
      return;
    }

    if (currentRoute === "/dashboard/exams/report-cards") {
      const selfStu = policy.selfStudentId ? db.students.find((s) => s.id === policy.selfStudentId) : null;
      const scopedResults = selfStu ? db.results.filter((r) => r.adm === selfStu.admissionNumber) : db.results;
      const res = scopedResults.find((r) => r.id === selectedReportId) || scopedResults[0] || db.results[0];
      const canEditRemarks = !isSelfServiceRole();
      main.innerHTML = `
        <div class="page-header between no-print">
          <div>
            <div class="page-eyebrow">Examinations &bull; Transcripts</div>
            <h1>Marksheet &amp; Report Card Studio</h1>
            <p class="muted">${canEditRemarks ? "Configure transcript layout, customize remarks, and print A4-ready PDFs." : "View and print official academic transcript."}</p>
          </div>
          <div class="row">
            <button class="btn btn-primary btn-sm" onclick="window.print()">${svgIcon("printer", 14)} Print / Export PDF</button>
          </div>
        </div>

        <div class="grid-preview">
          <div class="card stack-md no-print">
            ${
              canEditRemarks
                ? `<div class="field">
                    <label>Select Student Transcript</label>
                    <select id="rc-student-select">
                      ${scopedResults.map((r) => `<option value="${r.id}" ${r.id === res.id ? "selected" : ""}>#${r.rank} &bull; ${esc(r.name)} (${esc(r.gpa)} GPA)</option>`).join("")}
                    </select>
                  </div>
                  <div class="field">
                    <label>Class Teacher Remarks</label>
                    <textarea id="rc-remarks-input">${esc(res.remarks)}</textarea>
                  </div>`
                : `<div class="stack-xs">
                    <div class="page-eyebrow" style="margin:0;">Student Transcript</div>
                    <strong>${esc(res.name)}</strong>
                    <span class="code-pill" style="width:fit-content;">${esc(res.adm)}</span>
                  </div>`
            }
            <div class="stack-xs">
              <label style="font-size:12px;font-weight:500;color:var(--text-secondary);">Transcript Options</label>
              <label class="row" style="font-size:12.5px;cursor:pointer;"><input type="checkbox" id="opt-rank" ${reportOpts.showRank ? "checked" : ""} /> Show Class Merit Rank</label>
              <label class="row" style="font-size:12.5px;cursor:pointer;"><input type="checkbox" id="opt-att" ${reportOpts.showAttendance ? "checked" : ""} /> Show Attendance Summary</label>
              <label class="row" style="font-size:12.5px;cursor:pointer;"><input type="checkbox" id="opt-leg" ${reportOpts.showLegend ? "checked" : ""} /> Include GPA Scale Legend</label>
            </div>
          </div>

          <div class="paper-doc">
            <div class="between" style="border-bottom:2px solid #0f172a;padding-bottom:16px;margin-bottom:20px;">
              <div class="row" style="gap:14px;">
                <div style="width:48px;height:48px;border-radius:10px;background:#0f172a;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:16px;">PS</div>
                <div>
                  <h2 style="margin:0;font-size:21px;letter-spacing:-0.02em;">${esc(db.school.name)}</h2>
                  <div style="font-size:12px;color:#475569;">${esc(db.school.address)} &bull; ${esc(db.school.phone)}</div>
                </div>
              </div>
              <div style="text-align:right;">
                <div style="font-weight:700;font-size:14px;letter-spacing:0.06em;color:#ea580c;">OFFICIAL ACADEMIC TRANSCRIPT</div>
                <div style="font-size:12px;color:#475569;">Annual Examination 2026 &bull; Session 2026-2027</div>
              </div>
            </div>

            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:20px;padding:12px 14px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;font-size:12.5px;">
              <div><span style="color:#64748b;">Student Name:</span><br/><strong>${esc(res.name)}</strong></div>
              <div><span style="color:#64748b;">Admission #:</span><br/><strong class="mono">${esc(res.adm)}</strong></div>
              <div><span style="color:#64748b;">Class &amp; Section:</span><br/><strong>${esc(res.class)}</strong></div>
              ${reportOpts.showRank ? `<div><span style="color:#64748b;">Merit Position:</span><br/><strong>#${res.rank} in Class</strong></div>` : ""}
              ${reportOpts.showAttendance ? `<div><span style="color:#64748b;">Attendance:</span><br/><strong>${esc(res.attendance)}</strong></div>` : ""}
              <div><span style="color:#64748b;">Result Status:</span><br/><strong style="color:#15803d;">PASSED (${esc(res.gpa)} / ${esc(res.grade)})</strong></div>
            </div>

            <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
              <thead>
                <tr>
                  <th style="border:1px solid #cbd5e1;padding:8px 10px;">Subject</th>
                  <th style="border:1px solid #cbd5e1;padding:8px 10px;text-align:right;">Written</th>
                  <th style="border:1px solid #cbd5e1;padding:8px 10px;text-align:right;">MCQ</th>
                  <th style="border:1px solid #cbd5e1;padding:8px 10px;text-align:right;">Obtained</th>
                  <th style="border:1px solid #cbd5e1;padding:8px 10px;text-align:right;">Max</th>
                  <th style="border:1px solid #cbd5e1;padding:8px 10px;text-align:center;">Grade</th>
                  <th style="border:1px solid #cbd5e1;padding:8px 10px;text-align:right;">GPA</th>
                </tr>
              </thead>
              <tbody>
                ${res.subjects
                  .map(
                    (s) => `<tr>
                      <td style="border:1px solid #cbd5e1;padding:8px 10px;"><strong>${esc(s.name)}</strong></td>
                      <td class="mono" style="border:1px solid #cbd5e1;padding:8px 10px;text-align:right;">${s.written}</td>
                      <td class="mono" style="border:1px solid #cbd5e1;padding:8px 10px;text-align:right;">${s.mcq}</td>
                      <td class="mono" style="border:1px solid #cbd5e1;padding:8px 10px;text-align:right;"><strong>${s.total}</strong></td>
                      <td class="mono" style="border:1px solid #cbd5e1;padding:8px 10px;text-align:right;">${s.max}</td>
                      <td style="border:1px solid #cbd5e1;padding:8px 10px;text-align:center;font-weight:600;">${esc(s.grade)}</td>
                      <td class="mono" style="border:1px solid #cbd5e1;padding:8px 10px;text-align:right;">${esc(s.gpa)}</td>
                    </tr>`
                  )
                  .join("")}
                <tr style="background:#f1f5f9;font-weight:700;">
                  <td colspan="3" style="border:1px solid #cbd5e1;padding:9px 10px;">Grand Total</td>
                  <td class="mono" style="border:1px solid #cbd5e1;padding:9px 10px;text-align:right;">${res.total}</td>
                  <td class="mono" style="border:1px solid #cbd5e1;padding:9px 10px;text-align:right;">${res.outOf}</td>
                  <td style="border:1px solid #cbd5e1;padding:9px 10px;text-align:center;">${esc(res.grade)}</td>
                  <td class="mono" style="border:1px solid #cbd5e1;padding:9px 10px;text-align:right;">${esc(res.gpa)}</td>
                </tr>
              </tbody>
            </table>

            <div style="margin-bottom:24px;padding:10px 14px;border-left:3px solid #ea580c;background:#fff7ed;font-size:13px;">
              <strong>Class Teacher Remarks:</strong> <span id="rc-live-remarks">${esc(res.remarks)}</span>
            </div>

            ${
              reportOpts.showLegend
                ? `<div style="font-size:11px;color:#475569;margin-bottom:34px;border-top:1px dashed #cbd5e1;padding-top:10px;">
                    <strong>Grading Scale (5.00):</strong> A+ (80–100 = 5.00) &bull; A (70–79 = 4.00) &bull; A- (60–69 = 3.50) &bull; B (50–59 = 3.00) &bull; C (40–49 = 2.00) &bull; D (33–39 = 1.00) &bull; F (&lt;33 = 0.00)
                  </div>`
                : `<div style="height:24px;"></div>`
            }

            <div class="between" style="padding-top:24px;font-size:12px;color:#475569;">
              <div style="border-top:1px solid #64748b;padding-top:5px;width:155px;text-align:center;">Class Teacher</div>
              <div style="border-top:1px solid #64748b;padding-top:5px;width:155px;text-align:center;">Controller of Exams</div>
              <div style="border-top:1px solid #64748b;padding-top:5px;width:155px;text-align:center;">Principal</div>
            </div>
          </div>
        </div>`;

      if ($("rc-student-select")) $("rc-student-select").onchange = (e) => { selectedReportId = e.target.value; renderPage(); };
      if ($("rc-remarks-input")) {
        $("rc-remarks-input").oninput = (e) => {
          res.remarks = e.target.value;
          $("rc-live-remarks").textContent = e.target.value;
        };
      }
      $("opt-rank").onchange = (e) => { reportOpts.showRank = e.target.checked; renderPage(); };
      $("opt-att").onchange = (e) => { reportOpts.showAttendance = e.target.checked; renderPage(); };
      $("opt-leg").onchange = (e) => { reportOpts.showLegend = e.target.checked; renderPage(); };
      return;
    }

    if (currentRoute === "/dashboard/exams/grading") {
      return renderCrudTable({
        eyebrow: "Examinations",
        title: "Grading Systems",
        desc: "Institutional GPA scales and grade boundary policies.",
        rows: db.grading,
        columns: [
          { key: "name", label: "Scale Name", bold: true },
          { key: "maxGpa", label: "Max GPA", type: "mono" },
          { key: "isDefault", label: "Default", type: "bool" },
          { key: "isActive", label: "Active", type: "bool" },
        ],
      });
    }

    // STUDENTS & PEOPLE
    if (currentRoute === "/dashboard/students") {
      return renderCrudTable({
        eyebrow: "People & Enrollment",
        title: "Student Directory",
        desc: "Active student records, class placements, and guardian links.",
        kpis: [
          { label: "Total Sample Records", value: db.students.length, icon: "students" },
          { label: "Active Students", value: db.students.filter((s) => s.status === "active").length, icon: "check", tone: "up", delta: "Campus-wide: 5,000" },
          { label: "Classes Covered", value: new Set(db.students.map((s) => s.class)).size, icon: "academicSetup" },
        ],
        rows: db.students,
        columns: [
          { key: "fullName", label: "Student", type: "person", subKey: "admissionNumber" },
          { key: "class", label: "Class" },
          { key: "section", label: "Section" },
          { key: "roll", label: "Roll", type: "mono" },
          { key: "guardian", label: "Guardian" },
          { key: "status", label: "Status", type: "badge" },
        ],
        extraActionsHtml: canAccessRoute(currentRole.id, "/dashboard/students/new")
          ? `<button class="btn btn-outline btn-sm" id="go-admit-btn">${svgIcon("plus", 14)} Admit Student</button>`
          : "",
        onMount: () => {
          if ($("go-admit-btn")) $("go-admit-btn").onclick = () => navigate("/dashboard/students/new");
        },
      });
    }

    if (currentRoute === "/dashboard/students/new") {
      const nextAdm = "ADM-2026-" + String(100 + db.students.length);
      main.innerHTML = `
        <div class="page-header">
          <div class="page-eyebrow">People &amp; Enrollment</div>
          <h1>Student Admission</h1>
          <p class="muted">Enroll a new student into the 2026–2027 academic session.</p>
        </div>

        <div class="grid-sidebar">
          <form id="admit-form" class="card stack-md">
            <div>
              <h3 class="card-title" style="margin-bottom:10px;">1. Student Profile</h3>
              <div class="grid-2">
                <div class="field"><label>Full Name *</label><input id="adm-name" name="fullName" required placeholder="e.g. Samiul Haque" /></div>
                <div class="field"><label>Gender</label><select id="adm-gender" name="gender"><option value="male">Male</option><option value="female">Female</option></select></div>
              </div>
            </div>
            <div>
              <h3 class="card-title" style="margin-bottom:10px;">2. Academic Placement</h3>
              <div class="grid-2">
                <div class="field"><label>Class</label><select id="adm-class" name="class">${db.classes.map((c) => `<option>${esc(c.name)}</option>`).join("")}</select></div>
                <div class="field"><label>Section</label><select id="adm-sec" name="section"><option>Section A</option><option>Section B</option></select></div>
              </div>
            </div>
            <div>
              <h3 class="card-title" style="margin-bottom:10px;">3. Guardian &amp; Contact</h3>
              <div class="grid-2">
                <div class="field"><label>Guardian Full Name</label><input id="adm-guard" name="guardian" placeholder="Parent / Guardian name" /></div>
                <div class="field"><label>Contact Phone</label><input id="adm-phone" name="phone" placeholder="+88017XXXXXXXX" /></div>
              </div>
            </div>
            <div class="row" style="justify-content:flex-end;border-top:1px solid var(--border);padding-top:14px;">
              <button type="button" class="btn btn-outline" id="adm-cancel">Cancel</button>
              <button type="submit" class="btn btn-primary">${svgIcon("check", 14)} Confirm Admission</button>
            </div>
          </form>

          <div class="card stack-sm">
            <div class="between">
              <span class="page-eyebrow" style="margin:0;">Live Admission Card</span>
              <span class="code-pill">${nextAdm}</span>
            </div>
            <div class="row" style="gap:12px;padding:12px 0;border-bottom:1px solid var(--border);">
              <span class="avatar avatar-lg" id="prev-init">SH</span>
              <div>
                <div style="font-size:16px;font-weight:700;" id="prev-name">New Student</div>
                <div class="muted" id="prev-class">Class 1 &bull; Section A</div>
              </div>
            </div>
            <div class="kv-grid">
              <div class="kv-row"><span class="kv-key">Session</span><span class="kv-val">2026-2027</span></div>
              <div class="kv-row"><span class="kv-key">Assigned Roll</span><span class="kv-val mono">#${db.students.length + 1}</span></div>
              <div class="kv-row"><span class="kv-key">Guardian</span><span class="kv-val" id="prev-guard">—</span></div>
              <div class="kv-row"><span class="kv-key">Status</span><span class="kv-val">${badgeHtml("active")}</span></div>
            </div>
          </div>
        </div>`;

      $("adm-cancel").onclick = () => navigate("/dashboard/students");
      $("adm-name").oninput = (e) => {
        const val = e.target.value.trim();
        $("prev-name").textContent = val || "New Student";
        $("prev-init").textContent = val ? initials(val) : "NS";
      };
      $("adm-class").onchange = $("adm-sec").onchange = () => {
        $("prev-class").textContent = `${$("adm-class").value} • ${$("adm-sec").value}`;
      };
      $("adm-guard").oninput = (e) => {
        $("prev-guard").textContent = e.target.value.trim() || "—";
      };

      $("admit-form").onsubmit = (e) => {
        e.preventDefault();
        const o = Object.fromEntries(new FormData(e.target).entries());
        db.students.unshift({
          id: "st-" + Date.now(),
          admissionNumber: nextAdm,
          fullName: o.fullName,
          class: o.class,
          section: o.section || "Section A",
          roll: db.students.length + 1,
          gender: o.gender,
          status: "active",
          guardian: o.guardian || "Guardian",
          phone: o.phone || "+8801700000000",
        });
        toast(`Student ${o.fullName} admitted (${nextAdm})`);
        navigate("/dashboard/students");
      };
      return;
    }

    if (currentRoute === "/dashboard/students/import") {
      return renderCrudTable({
        eyebrow: "People & Enrollment",
        title: "Bulk Student Imports",
        desc: "CSV & Excel batch import validation logs.",
        rows: db.imports,
        columns: [
          { key: "type", label: "Dataset", type: "badge" },
          { key: "status", label: "Batch Status", type: "badge" },
          { key: "validRows", label: "Validated Rows", type: "progress", maxKey: "totalRows" },
          { key: "createdAt", label: "Imported On", type: "mono" },
        ],
      });
    }

    if (currentRoute === "/dashboard/students/promotions") {
      renderCrudTable({
        eyebrow: "People & Enrollment",
        title: "Session Promotions",
        desc: "Review and commit end-of-year class promotion batches.",
        rows: db.promotions,
        columns: [
          { key: "fromSession", label: "From Session", type: "mono" },
          { key: "toSession", label: "To Session", type: "mono" },
          { key: "class", label: "Progression", bold: true },
          { key: "count", label: "Students" },
          { key: "status", label: "Status", type: "badge" },
        ],
        rowActions: (r, idx) =>
          r.status === "draft"
            ? `<button class="btn btn-primary btn-xs" data-commit="${idx}">Commit Batch</button>`
            : `<span class="muted">Committed</span>`,
      });
      main.querySelectorAll("[data-commit]").forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          db.promotions[b.dataset.commit].status = "committed";
          toast("Promotion batch committed");
          renderPage();
        };
      });
      return;
    }

    if (currentRoute === "/dashboard/students/id-cards") {
      const selfStu = policy.selfStudentId ? db.students.find((s) => s.id === policy.selfStudentId) : null;
      const st = selfStu || db.students.find((s) => s.id === selectedIdCardStudent) || db.students[0];
      main.innerHTML = `
        <div class="page-header between no-print">
          <div>
            <div class="page-eyebrow">People &amp; Credentials</div>
            <h1>Student ID Card Studio</h1>
            <p class="muted">Preview front and back PVC identity cards ready for badge printing.</p>
          </div>
          <div class="row">
            ${
              selfStu
                ? `<span class="code-pill">${esc(st.fullName)} (${esc(st.admissionNumber)})</span>`
                : `<select id="id-student-sel">${db.students.map((s) => `<option value="${s.id}" ${s.id === st.id ? "selected" : ""}>${esc(s.fullName)} (${esc(s.admissionNumber)})</option>`).join("")}</select>`
            }
            <button class="btn btn-primary btn-sm" onclick="window.print()">${svgIcon("printer", 14)} Print ID Card</button>
          </div>
        </div>

        <div class="row" style="gap:24px;align-items:flex-start;">
          <!-- FRONT -->
          <div class="id-card-frame">
            <div style="background:linear-gradient(135deg,#0f172a,#1e293b);color:#fff;padding:14px 16px;border-bottom:3px solid #f97316;">
              <div class="between">
                <strong style="font-size:13.5px;">${esc(db.school.name)}</strong>
                <span style="font-size:10px;background:rgba(249,115,22,0.2);color:#fb923c;padding:2px 6px;border-radius:4px;font-weight:600;">AY26</span>
              </div>
              <div style="font-size:10px;color:#94a3b8;letter-spacing:0.08em;margin-top:2px;">STUDENT IDENTITY CARD</div>
            </div>
            <div style="padding:20px 18px;text-align:center;">
              <div style="width:78px;height:78px;border-radius:999px;background:#f1f5f9;border:2px solid #cbd5e1;margin:0 auto 10px;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;color:#0f172a;">
                ${esc(initials(st.fullName))}
              </div>
              <h3 style="margin:0;font-size:17px;">${esc(st.fullName)}</h3>
              <div class="mono" style="font-size:11.5px;color:#64748b;margin-bottom:14px;">${esc(st.admissionNumber)}</div>
              <div style="font-size:12.5px;text-align:left;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px;display:grid;gap:4px;">
                <div class="between"><span style="color:#64748b;">Class</span><strong>${esc(st.class)}</strong></div>
                <div class="between"><span style="color:#64748b;">Section / Roll</span><strong>${esc(st.section)} &bull; #${esc(st.roll)}</strong></div>
                <div class="between"><span style="color:#64748b;">Guardian</span><strong>${esc(st.guardian)}</strong></div>
              </div>
              <svg viewBox="0 0 220 26" style="width:180px;height:24px;margin:14px auto 0;display:block;">
                ${Array.from({ length: 36 }, (_, i) => `<rect x="${i * 6}" y="2" width="${(i % 3) + 1.5}" height="22" fill="#0f172a"/>`).join("")}
              </svg>
            </div>
          </div>

          <!-- BACK -->
          <div class="id-card-frame">
            <div style="background:#f8fafc;padding:14px 16px;border-bottom:1px solid #e2e8f0;">
              <strong style="font-size:12px;text-transform:uppercase;letter-spacing:0.06em;color:#475569;">Terms &amp; Emergency Contact</strong>
            </div>
            <div style="padding:18px;font-size:12px;color:#334155;display:flex;flex-direction:column;justify-content:space-between;flex:1;gap:12px;">
              <div style="display:flex;flex-direction:column;gap:12px;">
                <div>
                  <div style="color:#64748b;font-size:11px;">Emergency Guardian Phone</div>
                  <strong class="mono">${esc(st.phone || db.school.phone)}</strong>
                </div>
                <div>
                  <div style="color:#64748b;font-size:11px;">Campus Address</div>
                  <div>${esc(db.school.address)}</div>
                </div>
                <div>
                  <div style="color:#64748b;font-size:11px;">Validity</div>
                  <strong>Jan 01, 2026 – Dec 31, 2026</strong>
                </div>
                <div style="font-size:11px;color:#64748b;border-top:1px dashed #cbd5e1;padding-top:10px;">
                  This card is property of ${esc(db.school.name)}. If found, please return to the campus administration office.
                </div>
              </div>
              <div style="text-align:right;margin-top:8px;">
                <div style="display:inline-block;border-top:1px solid #64748b;padding-top:4px;font-size:11px;width:120px;text-align:center;">Principal Signature</div>
              </div>
            </div>
          </div>
        </div>`;

      if ($("id-student-sel")) $("id-student-sel").onchange = (e) => { selectedIdCardStudent = e.target.value; renderPage(); };
      return;
    }

    if (currentRoute === "/dashboard/students/certificates") {
      const selfStu = policy.selfStudentId ? db.students.find((s) => s.id === policy.selfStudentId) : null;
      const scopedCerts = selfStu ? db.certificates.filter((c) => c.student === selfStu.fullName) : db.certificates;
      const cert = scopedCerts.find((c) => c.id === selectedCertId) || scopedCerts[0] || db.certificates[0];
      const canIssue = canAccessRoute(currentRole.id, "/dashboard/students/new");
      main.innerHTML = `
        <div class="page-header between no-print">
          <div>
            <div class="page-eyebrow">People &amp; Credentials</div>
            <h1>Official Certificates</h1>
            <p class="muted">${canIssue ? "Issue, verify, and print transfer and character certificates." : "View and print issued student certificates."}</p>
          </div>
          <div class="row">
            <select id="cert-sel">${scopedCerts.map((c) => `<option value="${c.id}" ${c.id === cert.id ? "selected" : ""}>${esc(c.serial)} &mdash; ${esc(c.student)}</option>`).join("")}</select>
            ${canIssue ? `<button class="btn btn-outline btn-sm" id="cert-new-btn">${svgIcon("plus", 14)} Issue Certificate</button>` : ""}
            <button class="btn btn-primary btn-sm" onclick="window.print()">${svgIcon("printer", 14)} Print</button>
          </div>
        </div>

        <div class="cert-frame" style="text-align:center;">
          <div style="width:52px;height:52px;border-radius:999px;background:#0f172a;color:#fff;margin:0 auto 12px;display:flex;align-items:center;justify-content:center;">
            ${svgIcon("award", 24)}
          </div>
          <h2 style="margin:0;font-size:24px;letter-spacing:0.02em;">${esc(db.school.name)}</h2>
          <p style="color:#475569;font-size:12.5px;margin:4px 0 0;">${esc(db.school.address)} &bull; ${esc(db.school.phone)}</p>

          <div style="margin:26px 0 14px;display:inline-block;padding:5px 18px;border-top:2px solid #ea580c;border-bottom:2px solid #ea580c;">
            <span style="text-transform:uppercase;letter-spacing:0.14em;font-weight:700;font-size:15px;">${esc(cert.type)}</span>
          </div>

          <p style="max-width:580px;margin:12px auto 32px;font-size:15.5px;line-height:1.7;color:#1e293b;">
            This is to certify that <strong>${esc(cert.student)}</strong> has been a bonafide student of this institution during the academic year <strong>2026–2027</strong>, has maintained satisfactory academic standing, and bears a good moral character.
          </p>

          <div class="between" style="max-width:600px;margin:42px auto 0;font-size:12px;color:#475569;">
            <div style="text-align:left;">
              <div><strong>Serial No:</strong> <span class="mono">${esc(cert.serial)}</span></div>
              <div><strong>Issued On:</strong> <span class="mono">${esc(cert.issuedAt)}</span></div>
            </div>
            <div style="border-top:1px solid #475569;padding-top:5px;width:160px;text-align:center;">Registrar</div>
            <div style="border-top:1px solid #475569;padding-top:5px;width:160px;text-align:center;">Principal Signature</div>
          </div>
        </div>`;

      $("cert-sel").onchange = (e) => { selectedCertId = e.target.value; renderPage(); };
      if ($("cert-new-btn")) $("cert-new-btn").onclick = () => {
        openModal(
          "Issue Certificate",
          "Generate a new serialized student certificate.",
          `<form id="cert-form" class="stack-sm">
            <div class="field"><label>Certificate Type</label><select name="type"><option>Character Certificate</option><option>Transfer Certificate</option><option>Bonafide Certificate</option></select></div>
            <div class="field"><label>Student</label><select name="student">${db.students.map((s) => `<option>${esc(s.fullName)}</option>`).join("")}</select></div>
            <div class="row" style="justify-content:flex-end;"><button type="submit" class="btn btn-primary">Issue Certificate</button></div>
          </form>`,
          () => {
            $("cert-form").onsubmit = (e) => {
              e.preventDefault();
              const o = Object.fromEntries(new FormData(e.target).entries());
              const newCert = {
                id: "cert-" + Date.now(),
                serial: "CERT-2026-0" + (12 + db.certificates.length),
                type: o.type,
                student: o.student,
                status: "issued",
                issuedAt: "2026-12-17",
              };
              db.certificates.unshift(newCert);
              selectedCertId = newCert.id;
              closeModal();
              toast("Certificate issued");
              renderPage();
            };
          }
        );
      };
      return;
    }

    if (currentRoute === "/dashboard/guardians") {
      return renderCrudTable({
        eyebrow: "People",
        title: "Guardian Directory",
        desc: "Verified parent and legal guardian contact records.",
        rows: db.guardians,
        columns: [
          { key: "fullName", label: "Guardian", type: "person", subKey: "occupation" },
          { key: "phone", label: "Phone", type: "mono" },
          { key: "email", label: "Email" },
          { key: "occupation", label: "Occupation" },
        ],
        createLabel: "New Guardian",
        createFields: [
          { name: "fullName", label: "Full Name", required: true },
          { name: "phone", label: "Phone", required: true },
          { name: "email", label: "Email", type: "email" },
          { name: "occupation", label: "Occupation" },
        ],
        onCreate: (o) => db.guardians.push({ id: "g-" + Date.now(), ...o }),
      });
    }

    if (currentRoute === "/dashboard/staff") {
      return renderCrudTable({
        eyebrow: "People & HR",
        title: "Staff Directory",
        desc: "Faculty members, department assignments, and administrative staff.",
        rows: db.staff,
        columns: [
          { key: "fullName", label: "Employee", type: "person", subKey: "email" },
          { key: "employeeNumber", label: "Emp #", type: "mono" },
          { key: "department", label: "Department" },
          { key: "designation", label: "Designation" },
          { key: "status", label: "Status", type: "badge" },
        ],
        createLabel: "New Staff",
        createFields: [
          { name: "fullName", label: "Full Name", required: true },
          { name: "email", label: "Email", type: "email" },
          { name: "department", label: "Department", placeholder: "Science" },
          { name: "designation", label: "Designation", placeholder: "Teacher" },
        ],
        onCreate: (o) => db.staff.push({ id: "emp-" + Date.now(), employeeNumber: "EMP-00" + (db.staff.length + 1), ...o, status: "active" }),
      });
    }

    if (currentRoute === "/dashboard/staff/departments") {
      return renderCrudTable({
        eyebrow: "People & HR",
        title: "Departments",
        desc: "Academic and operational departments.",
        rows: db.departments,
        columns: [
          { key: "name", label: "Department", bold: true },
          { key: "code", label: "Code", type: "mono" },
          { key: "isActive", label: "Active", type: "bool" },
        ],
        createLabel: "New Department",
        createFields: [{ name: "name", label: "Name", required: true }, { name: "code", label: "Code" }],
        onCreate: (o) => db.departments.push({ id: "dep-" + Date.now(), ...o, isActive: true }),
      });
    }

    if (currentRoute === "/dashboard/staff/designations") {
      return renderCrudTable({
        eyebrow: "People & HR",
        title: "Designations",
        desc: "Staff roles and job titles across the institution.",
        rows: db.designations,
        columns: [
          { key: "title", label: "Designation", bold: true },
          { key: "description", label: "Responsibilities" },
          { key: "isActive", label: "Active", type: "bool" },
        ],
        createLabel: "New Designation",
        createFields: [{ name: "title", label: "Title", required: true }, { name: "description", label: "Description" }],
        onCreate: (o) => db.designations.push({ id: "des-" + Date.now(), ...o, isActive: true }),
      });
    }

    // FINANCE
    if (currentRoute === "/dashboard/fees/collect") {
      const st = db.students.find((s) => s.id === selectedFeeStudentId) || db.students[1];
      const invs = db.invoices.filter((i) => i.studentId === st.id);
      const totalBilled = invs.reduce((s, i) => s + i.netAmount, 0);
      const totalPaid = invs.reduce((s, i) => s + i.paidAmount, 0);
      const balanceDue = Math.max(0, totalBilled - totalPaid);

      main.innerHTML = `
        <div class="page-header between no-print">
          <div>
            <div class="page-eyebrow">Finance &amp; Cashier Desk</div>
            <h1>Fee Collection Terminal</h1>
            <p class="muted">Accept student fee payments, settle invoices, and issue official receipts.</p>
          </div>
          <select id="fee-st-sel">${db.students.map((s) => `<option value="${s.id}" ${s.id === st.id ? "selected" : ""}>${esc(s.fullName)} (${esc(s.admissionNumber)})</option>`).join("")}</select>
        </div>

        <div class="grid-3 no-print" style="margin-bottom:18px;">
          <div class="kpi-card"><div class="stat-label">Total Billed</div><div class="stat-val">${fmtCurrency(totalBilled)}</div></div>
          <div class="kpi-card"><div class="stat-label">Settled To Date</div><div class="stat-val" style="color:var(--success)">${fmtCurrency(totalPaid)}</div></div>
          <div class="kpi-card"><div class="stat-label">Outstanding Due</div><div class="stat-val" style="color:${balanceDue > 0 ? "var(--warning)" : "var(--success)"}">${fmtCurrency(balanceDue)}</div></div>
        </div>

        <div class="grid-sidebar no-print">
          <div class="table-shell">
            <div class="table-toolbar">
              <strong>Student Invoices &mdash; ${esc(st.fullName)}</strong>
              <span class="code-pill">${esc(st.admissionNumber)}</span>
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Invoice #</th><th>Period</th><th>Settlement</th><th>Status</th></tr></thead>
                <tbody>
                  ${invs
                    .map((i) => {
                      const pct = Math.min(100, Math.round((i.paidAmount / i.netAmount) * 100));
                      return `<tr>
                        <td><span class="code-pill">${esc(i.invoiceNumber)}</span></td>
                        <td class="mono">${esc(i.period)}</td>
                        <td style="min-width:150px;">
                          <div class="between" style="font-size:11.5px;margin-bottom:4px;"><span class="mono">${fmtCurrency(i.paidAmount)} / ${fmtCurrency(i.netAmount)}</span><span class="muted">${pct}%</span></div>
                          <div class="progress-track"><div class="progress-fill ${pct >= 100 ? "green" : ""}" style="width:${pct}%"></div></div>
                        </td>
                        <td>${badgeHtml(i.status)}</td>
                      </tr>`;
                    })
                    .join("") || `<tr><td colspan="4" style="text-align:center;padding:24px;" class="muted">No invoices generated for this student.</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>

          <form id="collect-form" class="card stack-sm">
            <div class="card-header" style="margin-bottom:4px;">
              <h3 class="card-title">Record Payment</h3>
              ${balanceDue > 0 ? `<button type="button" class="btn btn-outline btn-xs" id="fill-due-btn">Fill Due (${fmtCurrency(balanceDue)})</button>` : `<span class="badge badge-green">Account Settled</span>`}
            </div>
            ${
              invs.length > 0 && balanceDue === 0
                ? `<div style="padding:10px 12px;border-radius:8px;background:var(--success-soft);border:1px solid rgba(34,197,94,0.28);font-size:12.5px;color:var(--success);">
                    All current invoices for ${esc(st.fullName)} are fully settled. You can still record an advance payment below.
                  </div>`
                : ""
            }
            <div class="field">
              <label>${balanceDue > 0 ? "Payment Amount (৳)" : "Advance Payment Amount (৳)"}</label>
              <input id="pay-amount-input" name="amount" type="number" min="1" value="${balanceDue > 0 ? balanceDue : ""}" placeholder="${balanceDue > 0 ? balanceDue : "Enter advance amount (optional)"}" required />
            </div>
            <div class="field">
              <label>Payment Channel</label>
              <input type="hidden" name="channel" id="pay-channel-input" value="cash" />
              <div class="method-grid">
                ${[
                  { id: "cash", label: "Cash Counter" },
                  { id: "card", label: "POS Card" },
                  { id: "bank_slip", label: "Bank Deposit" },
                  { id: "mobile", label: "Mobile Wallet" },
                ]
                  .map((m, idx) => `<button type="button" class="method-card ${idx === 0 ? "selected" : ""}" data-ch="${m.id}">${esc(m.label)}</button>`)
                  .join("")}
              </div>
            </div>
            <button type="submit" class="btn btn-primary btn-full">${svgIcon("check", 14)} Record &amp; Issue Receipt</button>
          </form>
        </div>

        ${
          lastReceipt
            ? `<div class="paper-doc" style="margin-top:22px;max-width:520px;">
                <div class="between" style="border-bottom:2px solid #0f172a;padding-bottom:12px;margin-bottom:14px;">
                  <div>
                    <strong style="font-size:16px;">${esc(db.school.name)}</strong>
                    <div style="font-size:11.5px;color:#475569;">OFFICIAL FEE RECEIPT</div>
                  </div>
                  <button class="btn btn-outline btn-xs no-print" onclick="window.print()">Print Receipt</button>
                </div>
                <div style="display:grid;gap:8px;font-size:13px;">
                  <div class="between"><span style="color:#64748b;">Receipt #</span><strong class="mono">${esc(lastReceipt.receiptNumber)}</strong></div>
                  <div class="between"><span style="color:#64748b;">Student</span><strong>${esc(lastReceipt.studentName)}</strong></div>
                  <div class="between"><span style="color:#64748b;">Payment Channel</span><strong style="text-transform:uppercase;">${esc(lastReceipt.channel)}</strong></div>
                  <div class="between"><span style="color:#64748b;">Paid Date</span><span class="mono">${esc(lastReceipt.paidAt)}</span></div>
                  <div class="between" style="border-top:1px solid #cbd5e1;padding-top:10px;margin-top:4px;font-size:15px;">
                    <strong>Total Paid</strong>
                    <strong class="mono" style="color:#15803d;">${fmtCurrency(lastReceipt.amount)}</strong>
                  </div>
                </div>
              </div>`
            : ""
        }`;

      $("fee-st-sel").onchange = (e) => { selectedFeeStudentId = e.target.value; lastReceipt = null; renderPage(); };
      if ($("fill-due-btn")) {
        $("fill-due-btn").onclick = () => { $("pay-amount-input").value = balanceDue; };
      }
      main.querySelectorAll("[data-ch]").forEach((btn) => {
        btn.onclick = () => {
          main.querySelectorAll("[data-ch]").forEach((b) => b.classList.remove("selected"));
          btn.classList.add("selected");
          $("pay-channel-input").value = btn.dataset.ch;
        };
      });
      $("collect-form").onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const amt = Number(fd.get("amount"));
        const ch = fd.get("channel");
        const rcpt = {
          id: "pay-" + Date.now(),
          receiptNumber: "RCPT-2026-" + Math.floor(2000 + Math.random() * 900),
          studentName: st.fullName,
          amount: amt,
          channel: ch,
          status: "completed",
          paidAt: "2026-12-17",
        };
        db.payments.unshift(rcpt);
        if (invs[0]) {
          invs[0].paidAmount += amt;
          invs[0].status = invs[0].paidAmount >= invs[0].netAmount ? "paid" : "partially_paid";
        }
        lastReceipt = rcpt;
        toast(`Payment of ${fmtCurrency(amt)} recorded`);
        renderPage();
      };
      return;
    }

    if (currentRoute === "/dashboard/fees/invoices") {
      const selfStu = policy.selfStudentId ? db.students.find((s) => s.id === policy.selfStudentId) : null;
      const scopedInvs = selfStu ? db.invoices.filter((i) => i.studentId === selfStu.id) : db.invoices;
      return renderCrudTable({
        eyebrow: "Finance",
        title: "Fee Invoices",
        desc: selfStu ? `Billing invoices for ${selfStu.fullName}.` : "Student billing invoices and settlement progress.",
        rows: scopedInvs,
        columns: [
          { key: "invoiceNumber", label: "Invoice #", type: "mono" },
          { key: "studentName", label: "Student", type: "person", subKey: "period" },
          { key: "netAmount", label: "Net Amount", type: "currency" },
          { key: "paidAmount", label: "Settlement", type: "progress", maxKey: "netAmount" },
          { key: "status", label: "Status", type: "badge" },
        ],
      });
    }

    if (currentRoute === "/dashboard/fees/payments") {
      const selfStu = policy.selfStudentId ? db.students.find((s) => s.id === policy.selfStudentId) : null;
      const scopedPays = selfStu ? db.payments.filter((p) => p.studentName === selfStu.fullName) : db.payments;
      return renderCrudTable({
        eyebrow: "Finance",
        title: "Fee Payments",
        desc: selfStu ? `Payment receipts for ${selfStu.fullName}.` : "Collected payments, channels, and issued receipt numbers.",
        rows: scopedPays,
        columns: [
          { key: "receiptNumber", label: "Receipt #", type: "mono" },
          { key: "studentName", label: "Student", type: "person" },
          { key: "amount", label: "Amount", type: "currency" },
          { key: "channel", label: "Channel", type: "badge" },
          { key: "status", label: "Status", type: "badge" },
          { key: "paidAt", label: "Paid Date", type: "mono" },
        ],
      });
    }

    if (currentRoute === "/dashboard/fees/setup") {
      return renderCrudTable({
        eyebrow: "Finance",
        title: "Fee Structure Setup",
        desc: "Configure recurring tuition, lab, and facility fee heads.",
        rows: db.feeHeads,
        columns: [
          { key: "name", label: "Fee Head", bold: true },
          { key: "frequency", label: "Billing Cycle", type: "badge" },
          { key: "amount", label: "Default Amount", type: "currency" },
          { key: "isActive", label: "Active", type: "bool" },
        ],
        createLabel: "New Fee Head",
        createFields: [
          { name: "name", label: "Name", required: true },
          { name: "frequency", label: "Frequency", type: "select", options: ["monthly", "quarterly", "yearly", "one_time"] },
          { name: "amount", label: "Amount (৳)", type: "number", required: true },
        ],
        onCreate: (o) => db.feeHeads.push({ id: "fh-" + Date.now(), ...o, amount: Number(o.amount), isActive: true }),
      });
    }

    if (currentRoute === "/dashboard/fees/approvals") {
      renderCrudTable({
        eyebrow: "Finance",
        title: "Fee Waivers & Approvals",
        desc: "Approve or reject scholarship discounts and sibling waivers.",
        rows: db.approvals,
        columns: [
          { key: "type", label: "Adjustment", type: "badge" },
          { key: "student", label: "Student", type: "person", subKey: "reason" },
          { key: "amount", label: "Amount", type: "currency" },
          { key: "reason", label: "Justification" },
          { key: "status", label: "Status", type: "badge" },
        ],
        rowActions: (r, idx) =>
          r.status === "pending"
            ? `<button class="btn btn-success btn-xs" data-fapp="${idx}">Approve</button> <button class="btn btn-danger btn-xs" data-frej="${idx}">Reject</button>`
            : `<span class="muted">Done</span>`,
      });
      main.querySelectorAll("[data-fapp]").forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          db.approvals[b.dataset.fapp].status = "approved";
          toast("Waiver approved");
          renderSidebar();
          renderPage();
        };
      });
      main.querySelectorAll("[data-frej]").forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          db.approvals[b.dataset.frej].status = "rejected";
          toast("Waiver rejected", "error");
          renderSidebar();
          renderPage();
        };
      });
      return;
    }

    if (currentRoute === "/dashboard/expenses") {
      return renderCrudTable({
        eyebrow: "Finance",
        title: "Operating Expenses",
        desc: "Campus expenditure vouchers and posted disbursements.",
        rows: db.expenses,
        columns: [
          { key: "voucher", label: "Voucher #", type: "mono" },
          { key: "category", label: "Category", bold: true },
          { key: "description", label: "Description" },
          { key: "amount", label: "Amount", type: "currency" },
          { key: "status", label: "Status", type: "badge" },
        ],
        createLabel: "Record Expense",
        createFields: [
          { name: "category", label: "Category", required: true, placeholder: "Maintenance" },
          { name: "description", label: "Description", required: true },
          { name: "amount", label: "Amount (৳)", type: "number", required: true },
        ],
        onCreate: (o) => db.expenses.unshift({ id: "exp-" + Date.now(), voucher: "VCH-2026-0" + (43 + db.expenses.length), ...o, amount: Number(o.amount), status: "posted" }),
      });
    }

    if (currentRoute === "/dashboard/ledger") {
      return renderCrudTable({
        eyebrow: "Finance",
        title: "General Ledger",
        desc: "Double-entry cash and bank book transaction stream.",
        rows: db.ledger,
        columns: [
          { key: "date", label: "Date", type: "mono" },
          { key: "account", label: "Account", type: "badge" },
          { key: "direction", label: "Flow", type: "badge" },
          { key: "description", label: "Particulars" },
          { key: "amount", label: "Amount", type: "currency" },
          { key: "balanceAfter", label: "Running Balance", type: "currency" },
        ],
      });
    }

    // COMMUNICATION
    if (currentRoute === "/dashboard/notices") {
      return renderCrudTable({
        eyebrow: "Communication",
        title: "Notices & Circulars",
        desc: "Publish campus-wide announcements to students, staff, and guardians.",
        rows: db.notices,
        columns: [
          { key: "title", label: "Announcement", bold: true },
          { key: "audience", label: "Audience", type: "badge" },
          { key: "status", label: "Status", type: "badge" },
          { key: "body", label: "Message" },
        ],
        createLabel: policy.canManageNotices ? "Publish Notice" : null,
        createFields: [
          { name: "title", label: "Title", required: true },
          { name: "audience", label: "Audience", type: "select", options: ["all", "staff", "students", "guardians"] },
          { name: "body", label: "Message", required: true },
        ],
        onCreate: (o) => db.notices.unshift({ id: "not-" + Date.now(), ...o, status: "published" }),
      });
    }

    if (currentRoute === "/dashboard/communication/log") {
      return renderCrudTable({
        eyebrow: "Communication",
        title: "Delivery Log",
        desc: "Automated email and SMS dispatch audit history.",
        rows: db.commLogs,
        columns: [
          { key: "channel", label: "Channel", type: "badge" },
          { key: "recipient", label: "Recipient", type: "mono" },
          { key: "subject", label: "Subject", bold: true },
          { key: "status", label: "Delivery", type: "badge" },
          { key: "sentAt", label: "Dispatched At", type: "mono" },
        ],
      });
    }

    if (currentRoute === "/dashboard/communication/templates") {
      return renderCrudTable({
        eyebrow: "Communication",
        title: "Notification Templates",
        desc: "Event-driven email and SMS notification templates.",
        rows: db.templates,
        columns: [
          { key: "event", label: "Trigger Event", type: "mono" },
          { key: "channel", label: "Channel", type: "badge" },
          { key: "subject", label: "Subject Line", bold: true },
          { key: "isActive", label: "Enabled", type: "bool" },
        ],
      });
    }

    // ADMIN & SETTINGS
    if (currentRoute === "/dashboard/admin/users") {
      return renderCrudTable({
        eyebrow: "Administration",
        title: "User Accounts",
        desc: "Provisioned campus user accounts and active session access.",
        rows: db.users,
        columns: [
          { key: "name", label: "User", type: "person", subKey: "email" },
          { key: "email", label: "Work Email", type: "mono" },
          { key: "role", label: "Assigned Role", type: "badge" },
          { key: "status", label: "Status", type: "badge" },
        ],
      });
    }

    if (currentRoute === "/dashboard/admin/roles") {
      const roleRows = db.roles.map((r) => {
        const p = ROLE_POLICIES[r.name];
        const count = !p ? "Custom" : p.routes === "*" ? `All (${ALL_ROUTES.length})` : `${p.routes.length} / ${ALL_ROUTES.length}`;
        return { ...r, menuAccess: count };
      });
      return renderCrudTable({
        eyebrow: "Administration",
        title: "Roles & Access Control",
        desc: "Role-based permission scopes and accessible navigation modules.",
        rows: roleRows,
        columns: [
          { key: "name", label: "Role Key", type: "mono" },
          { key: "description", label: "Scope Description", bold: true },
          { key: "menuAccess", label: "Menu Access", type: "mono" },
          { key: "isSystem", label: "System Built-in", type: "bool" },
        ],
        createLabel: "New Custom Role",
        createFields: [{ name: "name", label: "Role Key", required: true }, { name: "description", label: "Description" }],
        onCreate: (o) => db.roles.push({ id: "r-" + Date.now(), ...o, isSystem: false }),
      });
    }

    if (currentRoute === "/dashboard/admin/audit-log") {
      return renderCrudTable({
        eyebrow: "Administration & Security",
        title: "Security Audit Log",
        desc: "Immutable trace of administrative mutations and approvals.",
        rows: db.auditLogs,
        columns: [
          { key: "action", label: "Event Action", type: "mono" },
          { key: "entity", label: "Resource", type: "badge" },
          { key: "actor", label: "Actor" },
          { key: "timestamp", label: "Timestamp", type: "mono" },
        ],
      });
    }

    if (currentRoute === "/dashboard/settings") {
      main.innerHTML = `
        <div class="page-header">
          <div class="page-eyebrow">Workspace Configuration</div>
          <h1>School Settings</h1>
          <p class="muted">Manage institutional metadata, contact channels, and public branding.</p>
        </div>
        <div class="grid-sidebar">
          <form id="settings-form" class="card stack-md">
            <h3 class="card-title">Organization Profile</h3>
            <div class="grid-2">
              <div class="field"><label>School Name</label><input name="name" value="${esc(db.school.name)}" required /></div>
              <div class="field"><label>Tenant Slug</label><input value="${esc(db.school.slug)}" disabled /></div>
            </div>
            <div class="field"><label>Institutional Tagline</label><input name="tagline" value="${esc(db.school.tagline)}" /></div>
            <div class="grid-2">
              <div class="field"><label>Official Email</label><input name="email" value="${esc(db.school.email)}" /></div>
              <div class="field"><label>Phone</label><input name="phone" value="${esc(db.school.phone)}" /></div>
            </div>
            <div class="field"><label>Campus Address</label><input name="address" value="${esc(db.school.address)}" /></div>
            <div class="row" style="justify-content:flex-end;border-top:1px solid var(--border);padding-top:14px;">
              <button type="submit" class="btn btn-primary">${svgIcon("check", 14)} Save Organization Settings</button>
            </div>
          </form>

          <div class="card stack-sm">
            <div class="page-eyebrow" style="margin:0;">Tenant Identity Preview</div>
            <div class="row" style="gap:12px;">
              <div class="school-badge" style="width:44px;height:44px;font-size:15px;">${esc(initials(db.school.name))}</div>
              <div>
                <div style="font-weight:700;font-size:15px;">${esc(db.school.name)}</div>
                <div class="muted">${esc(db.school.tagline)}</div>
              </div>
            </div>
            <div class="kv-grid" style="margin-top:8px;">
              <div class="kv-row"><span class="kv-key">Primary Domain</span><span class="kv-val mono">perf-school.lvh.me</span></div>
              <div class="kv-row"><span class="kv-key">Active Session</span><span class="kv-val">2026-2027</span></div>
              <div class="kv-row"><span class="kv-key">Email</span><span class="kv-val">${esc(db.school.email)}</span></div>
            </div>
          </div>
        </div>`;
      $("settings-form").onsubmit = (e) => {
        e.preventDefault();
        Object.assign(db.school, Object.fromEntries(new FormData(e.target).entries()));
        $("sidebar-school-name").textContent = db.school.name;
        toast("School settings updated");
        renderPage();
      };
      return;
    }

    if (currentRoute === "/dashboard/settings/home-page") {
      main.innerHTML = `
        <div class="page-header between">
          <div>
            <div class="page-eyebrow">Public Portal</div>
            <h1>Public School Home Page</h1>
            <p class="muted">Live tenant portal preview served at perf-school.lvh.me</p>
          </div>
          <button class="btn btn-outline btn-sm" data-nav="/dashboard/settings">Edit School Info</button>
        </div>
        <div class="browser-frame">
          <div class="browser-bar">
            <div class="browser-dots"><span></span><span></span><span></span></div>
            <div class="browser-url">https://perf-school.lvh.me</div>
          </div>
          <div style="padding:28px 36px;background:#ffffff;color:#0f172a;">
            <div class="between" style="padding-bottom:18px;border-bottom:1px solid #e2e8f0;">
              <div class="row" style="gap:10px;">
                <div style="width:32px;height:32px;border-radius:7px;background:#ea580c;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;">PS</div>
                <strong style="font-size:15px;">${esc(db.school.name)}</strong>
              </div>
              <div class="row" style="gap:14px;font-size:12.5px;color:#475569;">
                <span>Academics</span><span>Notices</span><span>Results</span>
                <span style="background:#ea580c;color:#fff;padding:5px 12px;border-radius:6px;font-weight:600;">Admissions Open 2026</span>
              </div>
            </div>
            <div style="padding:40px 0 32px;max-width:640px;">
              <span style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#ea580c;">Academic Session 2026–2027</span>
              <h1 style="margin:8px 0 12px;font-size:32px;line-height:1.15;color:#0f172a;">${esc(db.school.tagline)}</h1>
              <p style="color:#475569;font-size:14.5px;margin:0 0 20px;">${esc(db.school.address)} &bull; ${esc(db.school.phone)} &bull; ${esc(db.school.email)}</p>
            </div>
            <div class="grid-3" style="padding-top:20px;border-top:1px solid #e2e8f0;">
              ${db.notices
                .slice(0, 2)
                .map(
                  (n) => `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px;">
                    <div style="font-size:11px;font-weight:600;color:#ea580c;text-transform:uppercase;">Notice</div>
                    <strong style="font-size:13.5px;">${esc(n.title)}</strong>
                    <p style="font-size:12px;color:#64748b;margin:4px 0 0;">${esc(n.body)}</p>
                  </div>`
                )
                .join("")}
              <div style="background:#0f172a;color:#fff;border-radius:8px;padding:14px;">
                <div style="font-size:11px;color:#94a3b8;text-transform:uppercase;">Student Portal</div>
                <strong style="font-size:14px;">Online Fee &amp; Results</strong>
                <p style="font-size:12px;color:#cbd5e1;margin:4px 0 0;">Access transcripts and digital receipts anytime.</p>
              </div>
            </div>
          </div>
        </div>`;
      main.querySelectorAll("[data-nav]").forEach((b) => { b.onclick = () => navigate(b.dataset.nav); });
      return;
    }

    if (currentRoute === "/dashboard/settings/domains") {
      return renderCrudTable({
        eyebrow: "Workspace Configuration",
        title: "Custom Domains",
        desc: "Tenant subdomains, custom CNAMEs, and SSL verification status.",
        rows: db.domains,
        columns: [
          { key: "domain", label: "Domain Host", type: "mono" },
          { key: "status", label: "DNS / SSL", type: "badge" },
          { key: "isPrimary", label: "Primary Host", type: "bool" },
        ],
        createLabel: "Add Domain",
        createFields: [{ name: "domain", label: "Domain", placeholder: "erp.myschool.edu", required: true }],
        onCreate: (o) => db.domains.push({ id: "dom-" + Date.now(), ...o, status: "pending", isPrimary: false }),
      });
    }

    if (currentRoute === "/dashboard/settings/export") {
      main.innerHTML = `
        <div class="page-header">
          <div class="page-eyebrow">Data Governance</div>
          <h1>Backup &amp; Export Center</h1>
          <p class="muted">Download full JSON snapshots or module-specific CSV archives.</p>
        </div>
        <div class="grid-3">
          <div class="card stack-sm">
            <div class="between"><strong>Full Database Snapshot</strong><span class="code-pill">JSON</span></div>
            <p class="muted">Complete export of all ${Object.keys(db).length} workspace collections and configurations.</p>
            <button class="btn btn-primary btn-sm" id="dl-export">${svgIcon("download", 14)} Download JSON Archive</button>
          </div>
          <div class="card stack-sm">
            <div class="between"><strong>Student Roster</strong><span class="code-pill">CSV</span></div>
            <p class="muted">${db.students.length} enrolled student profiles with guardian contacts.</p>
            <button class="btn btn-outline btn-sm" id="dl-stu-csv">${svgIcon("download", 14)} Export Students CSV</button>
          </div>
          <div class="card stack-sm">
            <div class="between"><strong>General Ledger &amp; Fees</strong><span class="code-pill">CSV</span></div>
            <p class="muted">${db.ledger.length} cash and bank ledger entries with running balances.</p>
            <button class="btn btn-outline btn-sm" id="dl-led-csv">${svgIcon("download", 14)} Export Ledger CSV</button>
          </div>
        </div>`;

      $("dl-export").onclick = () => {
        const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "school-erp-mock-export.json";
        a.click();
        toast("JSON snapshot downloaded");
      };
      $("dl-stu-csv").onclick = () =>
        downloadCsv("students.csv", db.students, [
          { key: "admissionNumber", label: "Adm #" },
          { key: "fullName", label: "Full Name" },
          { key: "class", label: "Class" },
          { key: "section", label: "Section" },
          { key: "guardian", label: "Guardian" },
        ]);
      $("dl-led-csv").onclick = () =>
        downloadCsv("general-ledger.csv", db.ledger, [
          { key: "date", label: "Date" },
          { key: "account", label: "Account" },
          { key: "direction", label: "Direction" },
          { key: "description", label: "Description" },
          { key: "amount", label: "Amount" },
          { key: "balanceAfter", label: "Balance" },
        ]);
      return;
    }

  }

  initLogin();
})();
