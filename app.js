(function () {
  const DB_STORAGE_KEY = "school-erp-mock-db-v1";
  const seedDatabase = window.DB;
  let persistenceWarning = null;
  let persistenceWarningShown = false;
  try {
    const savedDatabase = window.localStorage.getItem(DB_STORAGE_KEY);
    if (savedDatabase) {
      const parsed = JSON.parse(savedDatabase);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Saved school data is not a valid database object.");
      }
      for (const [key, seedValue] of Object.entries(seedDatabase)) {
        if (Array.isArray(seedValue) && !Array.isArray(parsed[key])) {
          throw new Error(`Saved school data has an invalid ${key} collection.`);
        }
      }
      window.DB = {
        ...seedDatabase,
        ...parsed,
        school: { ...seedDatabase.school, ...parsed.school },
      };
    }
  } catch (error) {
    persistenceWarning = error;
    console.error("Could not restore the browser's saved school demo data.", error);
  }

  function persistDatabase(db) {
    if (persistenceWarning) return false;
    try {
      window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
      return true;
    } catch (error) {
      persistenceWarning = error;
      console.error("Could not save school demo data to this browser.", error);
      return false;
    }
  }

  let currentRole = window.MOCK_ROLES[0];
  let currentRoute = "/dashboard";
  let expandedGroups = new Set(["academicSetup", "attendance", "exams", "students", "fees"]);
  let selectedReportId = window.DB.results[0].id;
  let selectedIdCardStudent = window.DB.students[0].id;
  let selectedCertId = window.DB.certificates[0].id;
  let selectedFeeStudentId = "st-2";
  let selectedFeeInvoiceId = null;
  let selectedExamMarkId = window.DB.exams[0].id;
  let selectedSubjectMark = "Mathematics";
  let selectedAttClass = "Class 10 — Section A";
  let shiftsRoomsTab = "rooms";
  let reportOpts = { showRank: true, showAttendance: true, showLegend: true };
  let lastReceipt = null;
  let studentImportPreview = null;
  let notifUnread = true;
  let lastMenuQuery = "";
  let selectedAttDate = "2026-12-17";

  // Per-route table UI state (search, filter, sort)
  const tableState = {};
  const searchCollapsedGroups = new Set();
  const overlayReturnFocus = { command: null, modal: null, drawer: null };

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
  const DENY_POLICY = {
    routes: [],
    canApproveLeaves: false,
    canApproveFees: false,
    canManageAcademics: false,
    canManageNotices: false,
  };

  function getPolicy(roleId = currentRole.id) {
    return ROLE_POLICIES[roleId] || DENY_POLICY;
  }

  function canAccessRoute(roleId, route) {
    const p = getPolicy(roleId);
    if (p.routes === "*") return true;
    return p.routes.includes(route);
  }

  function canManageRoute(roleId, route) {
    const writableRoutes = {
      admin: [
        "/dashboard/academics/sessions", "/dashboard/academics/classes", "/dashboard/academics/subjects",
        "/dashboard/academics/curriculum", "/dashboard/academics/teachers", "/dashboard/academics/shifts-rooms",
        "/dashboard/attendance/holidays", "/dashboard/exams", "/dashboard/exams/grading",
        "/dashboard/students", "/dashboard/students/promotions", "/dashboard/guardians",
        "/dashboard/staff", "/dashboard/staff/departments", "/dashboard/staff/designations",
        "/dashboard/fees/setup", "/dashboard/notices", "/dashboard/communication/log", "/dashboard/communication/templates",
        "/dashboard/admin/users", "/dashboard/admin/roles", "/dashboard/settings/domains",
      ],
      principal: [
        "/dashboard/academics/sessions", "/dashboard/academics/classes", "/dashboard/academics/subjects",
        "/dashboard/academics/curriculum", "/dashboard/academics/teachers", "/dashboard/academics/shifts-rooms",
        "/dashboard/attendance/holidays", "/dashboard/exams", "/dashboard/exams/grading",
        "/dashboard/students", "/dashboard/students/promotions", "/dashboard/guardians",
        "/dashboard/staff", "/dashboard/staff/departments", "/dashboard/staff/designations",
        "/dashboard/notices", "/dashboard/communication/log", "/dashboard/communication/templates",
      ],
      accountant: ["/dashboard/fees/setup", "/dashboard/communication/log"],
      super_admin: ["/dashboard/admin/users", "/dashboard/admin/roles", "/dashboard/settings/domains"],
    };
    return (writableRoutes[roleId] || []).includes(route);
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
    el.setAttribute("role", type === "error" ? "alert" : "status");
    if (type === "error") el.setAttribute("aria-live", "assertive");
    el.innerHTML = `${svgIcon(type === "error" ? "notices" : "check", 15)}<span>${esc(msg)}</span>`;
    const dismiss = document.createElement("button");
    dismiss.className = "toast-dismiss";
    dismiss.type = "button";
    dismiss.setAttribute("aria-label", "Dismiss notification");
    dismiss.textContent = "×";
    dismiss.onclick = () => el.remove();
    el.appendChild(dismiss);
    $("toast-container").appendChild(el);
    setTimeout(() => el.remove(), 5000);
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

  function rememberOverlayFocus(type) {
    overlayReturnFocus[type] = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }

  function restoreOverlayFocus(type) {
    const target = overlayReturnFocus[type];
    overlayReturnFocus[type] = null;
    if (target?.isConnected && !target.closest(".hidden")) target.focus({ preventScroll: true });
  }

  function focusOverlay(overlay, preferredSelectors) {
    const target = overlay.querySelector("[autofocus]")
      || preferredSelectors.map((selector) => overlay.querySelector(selector)).find(Boolean)
      || overlay;
    target.focus({ preventScroll: true });
  }

  function focusMainHeading() {
    const heading = $("main-content").querySelector("h1");
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }

  function recordAuditEvent(action, entity) {
    const now = new Date();
    const pad = (part) => String(part).padStart(2, "0");
    const timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    window.DB.auditLogs.unshift({
      id: `au-${Date.now()}`,
      action,
      entity,
      actor: currentRole.email || currentRole.name,
      timestamp,
    });
  }

  function formatLocalDate(date = new Date()) {
    const pad = (part) => String(part).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function recordLedgerEntry({ account, direction, description, amount, date }) {
    const value = Number(amount);
    const accountEntries = window.DB.ledger.filter((entry) => entry.account === account);
    const firstEntry = [...accountEntries].sort((a, b) => String(a.date).localeCompare(String(b.date)))[0];
    const firstEntryDelta = (Number(firstEntry?.amount) || 0) * (firstEntry?.direction === "income" ? 1 : -1);
    const storedOpeningBalance = Number(window.DB.ledgerOpeningBalances?.[account]);
    const openingBalance = Number.isFinite(storedOpeningBalance)
      ? storedOpeningBalance
      : (Number(firstEntry?.balanceAfter) || 0) - firstEntryDelta;
    const entry = {
      id: `led-${Date.now()}`,
      date,
      direction,
      account,
      description,
      amount: value,
      balanceAfter: 0,
    };
    window.DB.ledger.unshift(entry);
    let runningBalance = openingBalance;
    window.DB.ledger
      .filter((item) => item.account === account)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)))
      .forEach((item) => {
        runningBalance += item.direction === "income" ? Number(item.amount) : -Number(item.amount);
        item.balanceAfter = runningBalance;
      });
    return entry;
  }

  function openModal(title, desc, html, onMount) {
    rememberOverlayFocus("modal");
    $("modal-title").textContent = title;
    $("modal-desc").textContent = desc || "";
    $("modal-body").innerHTML = html;
    $("modal-backdrop").classList.remove("hidden");
    if (onMount) onMount();
    focusOverlay($("modal-backdrop"), ["input:not([type='hidden'])", "select", "textarea", "button"]);
  }

  function closeModal() {
    $("modal-backdrop").classList.add("hidden");
    restoreOverlayFocus("modal");
  }

  function openDrawer(eyebrow, title, html, onMount) {
    rememberOverlayFocus("drawer");
    $("drawer-eyebrow").textContent = eyebrow || "Record Details";
    $("drawer-title").textContent = title || "Inspect";
    $("drawer-body").innerHTML = html;
    $("drawer-backdrop").classList.remove("hidden");
    if (onMount) onMount();
    focusOverlay($("drawer-backdrop"), [".drawer-header button"]);
  }

  function closeDrawer() {
    $("drawer-backdrop").classList.add("hidden");
    $("notif-btn").setAttribute("aria-expanded", "false");
    restoreOverlayFocus("drawer");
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
    rememberOverlayFocus("command");
    $("cmd-backdrop").classList.remove("hidden");
    const inp = $("cmd-input");
    inp.value = "";
    renderCmdResults("");
    inp.focus({ preventScroll: true });
  }

  function closeCmdPalette() {
    $("cmd-backdrop").classList.add("hidden");
    restoreOverlayFocus("command");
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
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !$("cmd-backdrop").classList.contains("hidden")) {
      const items = Array.from($("cmd-results").querySelectorAll(".cmd-item"));
      if (items.length) {
        e.preventDefault();
        const currentIndex = items.indexOf(document.activeElement);
        const step = e.key === "ArrowDown" ? 1 : -1;
        const nextIndex = currentIndex < 0
          ? (step > 0 ? 0 : items.length - 1)
          : (currentIndex + step + items.length) % items.length;
        items[nextIndex].focus();
      }
    }
    if (e.key === "Escape") {
      if (!$("cmd-backdrop").classList.contains("hidden")) closeCmdPalette();
      else if (!$("modal-backdrop").classList.contains("hidden")) closeModal();
      else if (!$("drawer-backdrop").classList.contains("hidden")) closeDrawer();
      return;
    }
    if (e.key === "Tab") {
      const dialog = !$("cmd-backdrop").classList.contains("hidden")
        ? $("cmd-backdrop").querySelector(".cmd-card")
        : !$("modal-backdrop").classList.contains("hidden")
        ? $("modal-backdrop").querySelector(".modal-card")
        : !$("drawer-backdrop").classList.contains("hidden")
        ? $("drawer-backdrop").querySelector(".drawer-panel")
        : null;
      if (!dialog) return;
      const focusable = Array.from(dialog.querySelectorAll(
        "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])"
      )).filter((el) => !el.closest(".hidden") && el.getAttribute("aria-hidden") !== "true");
      if (focusable.length === 0) {
        e.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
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

  function confirmRequestDecision(kind, recordId, decision = "approved") {
    const isLeave = kind === "leave";
    const isApproval = decision === "approved";
    const permitted = isLeave ? getPolicy().canApproveLeaves : getPolicy().canApproveFees;
    const record = isLeave
      ? window.DB.leaves.find((item) => item.id === recordId)
      : window.DB.approvals.find((item) => item.id === recordId);

    if (!permitted || !record || record.status !== "pending") {
      toast("This request is no longer available for a decision.", "error");
      return;
    }

    const detailRows = isLeave
      ? [
          ["Student", record.student],
          ["Leave dates", `${record.fromDate} to ${record.toDate}`],
          ["Reason", record.reason],
        ]
      : [
          ["Student", record.student],
          ["Adjustment", record.type],
          ["Amount", fmtCurrency(record.amount)],
          ["Reason", record.reason],
        ];
    const impact = isApproval
      ? isLeave
        ? "The request will be recorded as approved in the student's attendance history."
        : "The requested adjustment will be approved for this student's fee account."
      : "The request will be marked as declined. Add a reason so the family or staff member understands the decision.";

    openModal(
      `${isApproval ? "Approve" : "Decline"} ${isLeave ? "student leave" : "fee adjustment"}`,
      isLeave
        ? "Review the student's dates and reason before updating the attendance record."
        : "Review the adjustment details before changing the student's account.",
      `<form id="request-decision-form" class="approval-review">
        <div class="approval-summary">
          <strong class="approval-summary-title">Request details</strong>
          <div class="approval-fields">
            ${detailRows.map(([label, value]) => `<div><span class="muted">${esc(label)}</span><strong>${esc(value)}</strong></div>`).join("")}
          </div>
        </div>
        <div class="approval-impact">
          <strong>Decision impact</strong>
          <p class="muted">${esc(impact)}</p>
        </div>
        ${isApproval ? "" : `<div class="field">
          <label for="request-decision-note">Reason to share with the requester</label>
          <textarea id="request-decision-note" required placeholder="Explain why this request is being declined"></textarea>
        </div>`}
        <div class="row approval-actions">
          <button type="button" class="btn btn-outline" id="approval-cancel" autofocus>Keep pending</button>
          <button type="submit" class="btn ${isApproval ? "btn-primary" : "btn-danger"}" id="approval-confirm">Confirm ${isApproval ? "approval" : "decline"}</button>
        </div>
      </form>`,
      () => {
        $("approval-cancel").onclick = closeModal;
        $("request-decision-form").onsubmit = (event) => {
          event.preventDefault();
          const current = isLeave
            ? window.DB.leaves.find((item) => item.id === recordId)
            : window.DB.approvals.find((item) => item.id === recordId);
          const stillPermitted = isLeave ? getPolicy().canApproveLeaves : getPolicy().canApproveFees;
          if (!stillPermitted || !current || current.status !== "pending") {
            closeModal();
            toast("This request was already updated or your role can no longer process it.", "error");
            return;
          }
          current.status = decision;
          if (!isApproval) current.decisionNote = $("request-decision-note").value.trim();
          recordAuditEvent(
            `${isLeave ? "attendance.leave" : "fees.adjustment"}.${isApproval ? "approve" : "decline"}`,
            `${isLeave ? "StudentLeaveRequest" : "FeeAdjustment"}:${current.id}`
          );
          closeModal();
          const action = isApproval ? "approved" : "declined";
          toast(isLeave ? `Leave ${action} for ${current.student}` : `Fee adjustment ${action} for ${current.student}`);
          renderSidebar();
          renderPage();
          focusMainHeading();
        };
      }
    );
  }

  function loginAs(roleId) {
    currentRole = window.MOCK_ROLES.find((r) => r.id === roleId) || window.MOCK_ROLES[0];
    $("login-error").classList.add("hidden");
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
    ["login-email", "login-password"].forEach((id) => {
      $(id).oninput = () => {
        $("login-error").classList.add("hidden");
        $("login-email").removeAttribute("aria-invalid");
        $("login-password").removeAttribute("aria-invalid");
      };
    });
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
      const password = $("login-password").value;
      const found = window.MOCK_ROLES.find((r) => r.email.toLowerCase() === email);
      const error = $("login-error");
      error.classList.add("hidden");
      $("login-email").removeAttribute("aria-invalid");
      $("login-password").removeAttribute("aria-invalid");
      if (!found) {
        error.textContent = "No demo account matches this email. Select a role above or use an account email from the preview.";
        error.classList.remove("hidden");
        $("login-email").setAttribute("aria-invalid", "true");
        $("login-email").focus();
        return;
      }
      if (password !== "password123") {
        error.textContent = "That password does not match the demo account. Use the preview password shown above.";
        error.classList.remove("hidden");
        $("login-password").setAttribute("aria-invalid", "true");
        $("login-password").focus();
        return;
      }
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
    function closeMobileSidebar() {
      $("sidebar").classList.remove("mobile-open");
      $("sidebar-backdrop").classList.add("hidden");
      $("toggle-sidebar").setAttribute("aria-expanded", "false");
    }

    function syncSidebarExpanded() {
      if (window.innerWidth > 960) {
        $("sidebar").classList.remove("mobile-open");
        $("sidebar-backdrop").classList.add("hidden");
        $("toggle-sidebar").setAttribute("aria-expanded", String(!$("sidebar").classList.contains("collapsed")));
      } else {
        $("toggle-sidebar").setAttribute("aria-expanded", String($("sidebar").classList.contains("mobile-open")));
      }
    }

    syncSidebarExpanded();
    window.addEventListener("resize", syncSidebarExpanded);
    $("toggle-sidebar").onclick = () => {
      if (window.innerWidth <= 960) {
        const isOpen = $("sidebar").classList.toggle("mobile-open");
        $("sidebar-backdrop").classList.toggle("hidden", !isOpen);
        $("toggle-sidebar").setAttribute("aria-expanded", String(isOpen));
      } else {
        const isCollapsed = $("sidebar").classList.toggle("collapsed");
        $("toggle-sidebar").setAttribute("aria-expanded", String(!isCollapsed));
      }
    };
    $("sidebar-close").onclick = closeMobileSidebar;
    $("sidebar-backdrop").onclick = closeMobileSidebar;
    $("notif-btn").onclick = () => {
      notifUnread = false;
      $("notif-dot").classList.add("hidden");
      $("notif-btn").setAttribute("aria-expanded", "true");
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
    if (q !== lastMenuQuery) {
      searchCollapsedGroups.clear();
      lastMenuQuery = q;
    }
    const nav = $("sidebar-nav");
    let html = "";
    for (const cat of window.NAV_CONFIG) {
      let catHtml = "";
      for (const menu of cat.menus) {
        if (menu.route) {
          if (!canAccessRoute(currentRole.id, menu.route)) continue;
          if (q && !menu.label.toLowerCase().includes(q)) continue;
          const active = currentRoute === menu.route ? "active" : "";
          catHtml += `<button class="nav-link ${active}" data-route="${menu.route}" ${active ? 'aria-current="page"' : ""}>
            <span class="nav-item-label">${svgIcon(menu.id, 15)}<span>${esc(menu.label)}</span></span>
          </button>`;
        } else if (menu.items) {
          const permitted = menu.items.filter((i) => canAccessRoute(currentRole.id, i.route));
          if (permitted.length === 0) continue;
          const filtered = q
            ? permitted.filter((i) => i.label.toLowerCase().includes(q) || menu.label.toLowerCase().includes(q))
            : permitted;
          if (filtered.length === 0) continue;
          const isOpen = q ? !searchCollapsedGroups.has(menu.id) : expandedGroups.has(menu.id);
          catHtml += `
            <div>
              <button class="nav-group-btn" data-group="${menu.id}" aria-expanded="${isOpen}" aria-controls="nav-sub-${menu.id}">
                <span class="nav-item-label">${svgIcon(menu.id, 15)}<span>${esc(menu.label)}</span></span>
                <span class="muted">${svgIcon(isOpen ? "chevronDown" : "chevronRight", 13)}</span>
              </button>
              <div class="nav-sub ${isOpen ? "" : "hidden"}" id="nav-sub-${menu.id}">
                ${filtered
                  .map((it) => {
                    const cnt = getRouteBadgeCount(it.route);
                    return `<button class="nav-link ${currentRoute === it.route ? "active" : ""}" data-route="${it.route}" ${currentRoute === it.route ? 'aria-current="page"' : ""}>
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
        if (q) {
          if (searchCollapsedGroups.has(g)) searchCollapsedGroups.delete(g);
          else searchCollapsedGroups.add(g);
        } else if (expandedGroups.has(g)) expandedGroups.delete(g);
        else expandedGroups.add(g);
        renderSidebar();
      };
    });
  }

  function renderBreadcrumbs() {
    const parts = currentRoute.replace(/^\/dashboard\/?/, "").split("/").filter(Boolean);
    const items = parts.length === 0
      ? [`<strong>Dashboard</strong>`]
      : [
          `<button type="button" class="breadcrumb-link" id="bc-home">Dashboard</button>`,
          ...parts.map((p, idx) =>
            idx === parts.length - 1
              ? `<span>/</span><strong>${esc(p.replace(/-/g, " "))}</strong>`
              : `<span>/</span><span>${esc(p.replace(/-/g, " "))}</span>`
          ),
        ];
    $("breadcrumbs").innerHTML = items.join(" ");
    if ($("bc-home")) $("bc-home").onclick = () => navigate("/dashboard");
  }

  function navigate(route) {
    currentRoute = route;
    if ($("sidebar")) $("sidebar").classList.remove("mobile-open");
    if ($("sidebar-backdrop")) $("sidebar-backdrop").classList.add("hidden");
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
    const defaultScale = window.DB.grading.find((scale) => scale.isDefault && scale.isActive);
    const bands = defaultScale?.bands || [
      { grade: "A+", minScore: 80, gpa: 5 },
      { grade: "A", minScore: 70, gpa: 4 },
      { grade: "A-", minScore: 60, gpa: 3.5 },
      { grade: "B", minScore: 50, gpa: 3 },
      { grade: "C", minScore: 40, gpa: 2 },
      { grade: "D", minScore: 33, gpa: 1 },
      { grade: "F", minScore: 0, gpa: 0 },
    ];
    const band = bands.slice().sort((a, b) => Number(b.minScore) - Number(a.minScore))
      .find((item) => total >= Number(item.minScore));
    return band
      ? { grade: band.grade, gpa: Number(band.gpa).toFixed(2) }
      : { grade: "F", gpa: "0.00" };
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
    submitLabel,
    onCreate,
    canEditRows = canManageRoute(currentRole.id, currentRoute),
    editFields,
    onUpdate,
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
            <div class="search-input-wrap crud-search-wrap">
              <span class="search-icon">${svgIcon("search", 14)}</span>
              <input id="crud-search" type="text" value="${esc(state.q)}" aria-label="Search ${esc(title.toLowerCase())}" placeholder="Search ${esc(title.toLowerCase())}..." />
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
                    const sortLabel = sorted ? `${c.label}, currently sorted ${state.sortDir === "asc" ? "ascending" : "descending"}` : `Sort by ${c.label}`;
                    return `<th aria-sort="${sorted ? (state.sortDir === "asc" ? "ascending" : "descending") : "none"}" style="${align}">
                      <button type="button" class="table-sort-button" data-sort="${esc(c.key)}" aria-label="${esc(sortLabel)}">
                      <span class="row" style="gap:4px;${c.type === "currency" ? "justify-content:flex-end;" : ""}">
                        ${esc(c.label)}
                        <span style="opacity:${sorted ? "1" : "0.35"};">${svgIcon("sort", 11)}</span>
                      </span>
                      </button>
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
                        return `<tr class="clickable-row" data-row-idx="${origIdx}" tabindex="0" aria-label="Open record details for ${esc(r[columns[0].key] || title)}">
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
                              ${canEditRows ? `<button type="button" class="btn btn-outline btn-xs" data-edit-row="${origIdx}">Edit</button>` : ""}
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
          <span>Select a row or use View to review the full school record.</span>
          <span>Use column headings to sort the list.</span>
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

    $("main-content").querySelectorAll("button[data-sort]").forEach((button) => {
      button.onclick = () => {
        const k = button.dataset.sort;
        if (state.sortKey === k) state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
        else {
          state.sortKey = k;
          state.sortDir = "asc";
        }
        renderPage();
        const nextSortButton = Array.from($("main-content").querySelectorAll("button[data-sort]"))
          .find((item) => item.dataset.sort === k);
        nextSortButton?.focus({ preventScroll: true });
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

    if (canEditRows) {
      const fields = editFields || columns
        .filter((column) => column.key !== "menuAccess")
        .map((column) => {
          const key = column.key;
          if (column.type === "bool") return { name: key, label: column.label, type: "boolean", required: true };
          if (column.type === "currency" || column.type === "progress") return { name: key, label: column.label, type: "number", min: 0, step: "0.01" };
          if (column.type === "badge") {
            const values = [...new Set(rows.map((row) => row[key]).filter((value) => value != null && value !== ""))].map(String);
            const additionalOptions = {
              status: ["active", "inactive", "invited", "pending", "approved", "rejected", "draft", "published", "cancelled", "archived"],
              type: ["core", "elective", "optional", "compulsory", "waiver", "discount"],
              subjectType: ["compulsory", "elective", "optional"],
              channel: ["email", "sms", "cash", "card", "bank_slip", "mobile"],
              role: window.MOCK_ROLES.map((role) => role.id),
              audience: ["all", "staff", "students", "guardians"],
              frequency: ["monthly", "quarterly", "yearly", "one_time"],
            }[key] || [];
            return { name: key, label: column.label, type: "select", options: [...new Set([...values, ...additionalOptions])] };
          }
          if (/date|startsOn|endsOn/i.test(key)) return { name: key, label: column.label, type: "date" };
          if (["body", "description", "remarks"].includes(key)) return { name: key, label: column.label, type: "textarea" };
          return { name: key, label: column.label, type: "text" };
        });

      $("main-content").querySelectorAll("[data-edit-row]").forEach((button) => {
        button.onclick = (event) => {
          event.stopPropagation();
          const row = rows[Number(button.dataset.editRow)];
          if (!row) return;
          const formFields = fields.map((field, index) => {
            const fieldId = `edit-row-field-${index}`;
            const value = row[field.name] ?? "";
            if (field.type === "boolean") {
              return `<div class="field"><label for="${fieldId}">${esc(field.label)}</label><select id="${fieldId}" name="${esc(field.name)}" required><option value="true" ${value ? "selected" : ""}>Yes</option><option value="false" ${!value ? "selected" : ""}>No</option></select></div>`;
            }
            if (field.type === "select") {
              return `<div class="field"><label for="${fieldId}">${esc(field.label)}</label><select id="${fieldId}" name="${esc(field.name)}" ${field.required ? "required" : ""}>${(field.options || []).map((option) => `<option value="${esc(option)}" ${String(value) === String(option) ? "selected" : ""}>${esc(String(option).replace(/_/g, " "))}</option>`).join("")}</select></div>`;
            }
            if (field.type === "textarea") {
              return `<div class="field"><label for="${fieldId}">${esc(field.label)}</label><textarea id="${fieldId}" name="${esc(field.name)}" ${field.required ? "required" : ""}>${esc(value)}</textarea></div>`;
            }
            return `<div class="field"><label for="${fieldId}">${esc(field.label)}</label><input id="${fieldId}" name="${esc(field.name)}" type="${esc(field.type || "text")}" value="${esc(value)}" ${field.min != null ? `min="${esc(field.min)}"` : ""} ${field.step ? `step="${esc(field.step)}"` : ""} ${field.required ? "required" : ""} /></div>`;
          }).join("");
          openModal(
            `Edit ${title.replace(/s$/, "")}`,
            "Changes are saved to this browser's school demo data.",
            `<form id="edit-row-form" class="stack-sm">
              ${formFields}
              <p id="edit-row-error" class="field-error hidden" role="alert"></p>
              <div class="row approval-actions">
                <button type="button" class="btn btn-outline" id="edit-row-cancel">Cancel</button>
                <button type="submit" class="btn btn-primary">Save changes</button>
              </div>
            </form>`,
            () => {
              $("edit-row-cancel").onclick = closeModal;
              $("edit-row-form").onsubmit = (submitEvent) => {
                submitEvent.preventDefault();
                if (!submitEvent.currentTarget.reportValidity()) return;
                const values = Object.fromEntries(new FormData(submitEvent.currentTarget).entries());
                fields.forEach((field) => {
                  if (field.type === "boolean") values[field.name] = values[field.name] === "true";
                  else if (field.type === "number") values[field.name] = Number(values[field.name]);
                });
                const updateError = onUpdate ? onUpdate(row, values) : (Object.assign(row, values), null);
                if (updateError) {
                  const error = $("edit-row-error");
                  error.textContent = updateError;
                  error.classList.remove("hidden");
                  error.focus();
                  return;
                }
                recordAuditEvent("Record updated", `${title}: ${row[columns[0].key] || row.id}`);
                closeModal();
                toast(`${title.replace(/s$/, "")} updated`);
                renderPage();
                focusMainHeading();
              };
            }
          );
        };
      });
    }

    $("main-content").querySelectorAll("tr[data-row-idx]").forEach((tr) => {
      tr.onclick = (e) => {
        if (e.target.closest("button")) return;
        const r = rows[tr.dataset.rowIdx];
        if (r) {
          tr.focus({ preventScroll: true });
          inspectRecord(title, r[columns[0].key] || title, r);
        }
      };
      tr.onkeydown = (e) => {
        if ((e.key === "Enter" || e.key === " ") && e.target === tr) {
          e.preventDefault();
          const r = rows[tr.dataset.rowIdx];
          if (r) inspectRecord(title, r[columns[0].key] || title, r);
        }
      };
    });

    if (createLabel && createFields && onCreate) {
      $("crud-create-btn").onclick = () => {
        const formHtml = `
          <form id="modal-crud-form" class="stack-sm">
            ${createFields
              .map((f, index) => {
                const fieldId = `crud-field-${index}`;
                if (f.type === "select") {
                  return `<div class="field"><label for="${fieldId}">${esc(f.label)}</label><select id="${fieldId}" name="${esc(f.name)}" ${f.required ? "required" : ""}>${f.options
                    .map((o) => `<option value="${esc(o)}">${esc(o)}</option>`)
                    .join("")}</select></div>`;
                }
                if (f.type === "textarea") {
                  return `<div class="field"><label for="${fieldId}">${esc(f.label)}</label><textarea id="${fieldId}" name="${esc(f.name)}" placeholder="${esc(f.placeholder || "")}" ${f.required ? "required" : ""}>${esc(f.value || "")}</textarea></div>`;
                }
                return `<div class="field"><label for="${fieldId}">${esc(f.label)}</label><input id="${fieldId}" name="${esc(f.name)}" type="${f.type || "text"}" value="${esc(f.value || "")}" placeholder="${esc(f.placeholder || "")}" ${f.min != null ? `min="${esc(f.min)}"` : ""} ${f.max != null ? `max="${esc(f.max)}"` : ""} ${f.step ? `step="${esc(f.step)}"` : ""} ${f.required ? "required" : ""} /></div>`;
              })
              .join("")}
            <p id="crud-create-error" class="field-error hidden" role="alert"></p>
            <div class="row" style="justify-content:flex-end;margin-top:8px;">
              <button type="button" class="btn btn-outline" id="modal-cancel">Cancel</button>
              <button type="submit" class="btn btn-primary">${esc(submitLabel || (createLabel === "Request Leave" ? "Submit leave request" : `Create ${createLabel.replace(/^New\s+/i, "")}`))}</button>
            </div>
          </form>
        `;
        const modalDesc = createLabel === "Request Leave"
          ? "Provide the dates and reason for the school to review."
          : `Complete the required details to add this entry to ${title.toLowerCase()}.`;
        openModal(createLabel, modalDesc, formHtml, () => {
          $("modal-cancel").onclick = closeModal;
          $("modal-crud-form").onsubmit = (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const obj = Object.fromEntries(fd.entries());
            const createError = onCreate(obj);
            if (createError) {
              const error = $("crud-create-error");
              error.textContent = createError;
              error.classList.remove("hidden");
              error.focus();
              return;
            }
            closeModal();
            toast(createLabel === "Request Leave"
              ? "Leave request submitted for review"
              : `${createLabel.replace(/^New\s+/i, "")} created`);
            renderPage();
            focusMainHeading();
          };
        });
      };
    }
    if (onMount) onMount($("main-content"));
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

  function getSectionNames(classRecord) {
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    return Array.from({ length: Math.max(0, Number(classRecord.sections) || 0) }, (_, index) =>
      `Section ${letters[index] || index + 1}`
    );
  }

  function renderTeacherAssignments(db, policy) {
    const canManage = policy.canManageAcademics;
    const activeAssignments = db.teacherAssignments.filter((assignment) => assignment.status !== "ended");
    const activeTeachers = db.staff.filter((staff) =>
      staff.status === "active" && /teacher/i.test(staff.designation || "")
    );
    const currentSession = db.sessions.find((session) => session.isCurrent)?.name || "Unassigned session";
    const activeClassNames = new Set(db.classes.filter((item) => item.isActive).map((item) => item.name));
    const rows = db.teacherAssignments.map((assignment) => ({
      ...assignment,
      department: db.staff.find((staff) => staff.fullName === assignment.teacher)?.department || "Department not set",
      academicSession: assignment.academicSession || currentSession,
      status: assignment.status || "active",
    }));

    const openEditor = (assignment) => {
      if (!canManage) return;
      const editing = Boolean(assignment);
      const selectedClass = assignment?.class || db.classes.find((item) => item.isActive)?.name || "";
      const selectedSections = getSectionNames(db.classes.find((item) => item.name === selectedClass) || {});
      const curriculumSubjects = db.curriculum.filter((item) => item.class === selectedClass).map((item) => item.subject);
      const classSubjects = db.subjects.filter((subject) =>
        subject.isActive && (curriculumSubjects.length === 0 || curriculumSubjects.includes(subject.name))
      );
      const selectedSubject = classSubjects.some((subject) => subject.name === assignment?.subject)
        ? assignment.subject
        : classSubjects[0]?.name || "";
      const fields = `
        <form id="teacher-assignment-form" class="stack-sm">
          <div class="field">
            <label for="assignment-teacher">Teacher</label>
            <select id="assignment-teacher" name="teacher" required>
              <option value="">Select an active teacher</option>
              ${activeTeachers.map((teacher) => `<option value="${esc(teacher.fullName)}" ${teacher.fullName === assignment?.teacher ? "selected" : ""}>${esc(teacher.fullName)} · ${esc(teacher.department)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label for="assignment-class">Class</label>
            <select id="assignment-class" name="class" required>
              ${db.classes.filter((item) => item.isActive).map((item) => `<option value="${esc(item.name)}" ${item.name === selectedClass ? "selected" : ""}>${esc(item.name)}</option>`).join("")}
            </select>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="assignment-section">Section</label>
              <select id="assignment-section" name="section" required>
                ${selectedSections.map((section) => `<option value="${esc(section)}" ${section === assignment?.section ? "selected" : ""}>${esc(section)}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="assignment-subject">Subject</label>
              <select id="assignment-subject" name="subject" required>
                ${classSubjects.map((subject) => `<option value="${esc(subject.name)}" ${subject.name === selectedSubject ? "selected" : ""}>${esc(subject.name)}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="field">
            <label for="assignment-session">Academic session</label>
            <select id="assignment-session" name="academicSession" required>
              ${db.sessions.map((session) => `<option value="${esc(session.name)}" ${(assignment?.academicSession || currentSession) === session.name ? "selected" : ""}>${esc(session.name)}${session.isCurrent ? " · Current" : ""}</option>`).join("")}
            </select>
          </div>
          <label class="row assignment-primary-option">
            <input id="assignment-primary" name="isPrimary" type="checkbox" ${assignment?.isPrimary ? "checked" : ""} />
            <span>Set as class teacher for this section</span>
          </label>
          <p class="muted">A section can have one class teacher. Subject assignments may have multiple teachers, but the same subject cannot be assigned twice in the same section and session.</p>
          <p id="assignment-error" class="field-error hidden" role="alert"></p>
          <div class="row approval-actions">
            <button type="button" class="btn btn-outline" id="assignment-cancel">Cancel</button>
            <button type="submit" class="btn btn-primary">${editing ? "Save assignment" : "Assign teacher"}</button>
          </div>
        </form>`;

      openModal(
        editing ? "Edit teacher assignment" : "Assign teacher to a class",
        "Connect an active staff member to a class, section, subject and academic session.",
        fields,
        () => {
          const classSelect = $("assignment-class");
          classSelect.onchange = () => {
            const classRecord = db.classes.find((item) => item.name === classSelect.value);
            const sections = getSectionNames(classRecord || {});
            $("assignment-section").innerHTML = sections.map((section) => `<option value="${esc(section)}">${esc(section)}</option>`).join("");
            const allowedSubjects = db.curriculum.filter((item) => item.class === classSelect.value).map((item) => item.subject);
            const subjects = db.subjects.filter((subject) =>
              subject.isActive && (allowedSubjects.length === 0 || allowedSubjects.includes(subject.name))
            );
            $("assignment-subject").innerHTML = subjects.length
              ? subjects.map((subject) => `<option value="${esc(subject.name)}">${esc(subject.name)}</option>`).join("")
              : `<option value="">No active subjects are available</option>`;
          };
          $("assignment-cancel").onclick = closeModal;
          $("teacher-assignment-form").onsubmit = (event) => {
            event.preventDefault();
            const form = event.currentTarget;
            if (!form.reportValidity()) return;
            const values = Object.fromEntries(new FormData(form).entries());
            const isPrimary = $("assignment-primary").checked;
            const target = editing
              ? db.teacherAssignments.find((item) => item.id === assignment.id)
              : null;
            const error = $("assignment-error");
            const conflict = db.teacherAssignments.find((item) =>
              item.status !== "ended"
              && item.id !== target?.id
              && item.class === values.class
              && item.section === values.section
              && item.subject === values.subject
              && (item.academicSession || currentSession) === values.academicSession
            );
            const primaryConflict = isPrimary && db.teacherAssignments.find((item) =>
              item.status !== "ended"
              && item.id !== target?.id
              && item.class === values.class
              && item.section === values.section
              && (item.academicSession || currentSession) === values.academicSession
              && item.isPrimary
            );
            if (!activeTeachers.some((teacher) => teacher.fullName === values.teacher)) {
              error.textContent = "Choose a teacher whose staff record is active.";
            } else if (!activeClassNames.has(values.class) || !getSectionNames(db.classes.find((item) => item.name === values.class) || {}).includes(values.section)) {
              error.textContent = "Choose an active class and a section configured for it.";
            } else if (!db.subjects.some((subject) => subject.isActive && subject.name === values.subject)) {
              error.textContent = "Choose an active subject.";
            } else if (conflict) {
              error.textContent = `${values.subject} is already assigned to ${conflict.teacher} for ${values.class} ${values.section} in ${values.academicSession}.`;
            } else if (primaryConflict) {
              error.textContent = `${primaryConflict.teacher} is already the class teacher for ${values.class} ${values.section} in ${values.academicSession}.`;
            } else {
              const next = {
                teacher: values.teacher,
                class: values.class,
                section: values.section,
                subject: values.subject,
                academicSession: values.academicSession,
                isPrimary,
                status: "active",
              };
              if (target) Object.assign(target, next);
              else db.teacherAssignments.push({ id: `ta-${Date.now()}`, ...next });
              recordAuditEvent(
                target ? "academics.teacher_assignment.update" : "academics.teacher_assignment.create",
                `${values.teacher}:${values.class}:${values.section}:${values.subject}`
              );
              closeModal();
              toast(target ? "Teacher assignment updated" : "Teacher assigned to class");
              renderPage();
              focusMainHeading();
              return;
            }
            error.classList.remove("hidden");
            error.focus();
          };
        }
      );
    };

    renderCrudTable({
      eyebrow: "Academics & staffing",
      title: "Teacher & Class Assignments",
      desc: "Assign active teachers to curriculum subjects and sections for the selected academic session.",
      rows,
      columns: [
        { key: "teacher", label: "Teacher", type: "person", subKey: "department" },
        { key: "class", label: "Class" },
        { key: "section", label: "Section" },
        { key: "subject", label: "Subject" },
        { key: "academicSession", label: "Session" },
        { key: "isPrimary", label: "Class Teacher", type: "bool" },
        { key: "status", label: "Assignment", type: "badge" },
      ],
      filterKey: "status",
      canEditRows: false,
      kpis: [
        { label: "Active Assignments", value: activeAssignments.length, icon: "academicSetup" },
        { label: "Class Teachers", value: activeAssignments.filter((item) => item.isPrimary).length, icon: "students" },
        { label: "Active Teaching Staff", value: activeTeachers.length, icon: "staff" },
      ],
      extraActionsHtml: canManage
        ? `<button type="button" class="btn btn-primary btn-sm" id="add-teacher-assignment">${svgIcon("plus", 14)} Assign teacher</button>`
        : "",
      rowActions: (row) => {
        if (!canManage) return "";
        if (row.status === "ended") return `<span class="muted">Assignment ended</span>`;
        return `<button type="button" class="btn btn-outline btn-xs" data-edit-assignment="${esc(row.id)}">Edit</button>
          <button type="button" class="btn btn-danger btn-xs" data-end-assignment="${esc(row.id)}">End assignment</button>`;
      },
    });

    if (!canManage) return;
    $("add-teacher-assignment").onclick = () => openEditor(null);
    $("main-content").querySelectorAll("[data-edit-assignment]").forEach((button) => {
      button.onclick = (event) => {
        event.stopPropagation();
        const assignment = db.teacherAssignments.find((item) => item.id === button.dataset.editAssignment);
        if (assignment) openEditor(assignment);
      };
    });
    $("main-content").querySelectorAll("[data-end-assignment]").forEach((button) => {
      button.onclick = (event) => {
        event.stopPropagation();
        const assignment = db.teacherAssignments.find((item) => item.id === button.dataset.endAssignment);
        if (!assignment || assignment.status === "ended") return;
        openModal(
          "End teacher assignment",
          "This removes the assignment from the active timetable setup. The record remains available for school history.",
          `<div class="approval-review">
            <div class="approval-summary">
              <strong class="approval-summary-title">${esc(assignment.teacher)}</strong>
              <div class="approval-fields">
                <div><span class="muted">Class &amp; section</span><strong>${esc(assignment.class)} · ${esc(assignment.section)}</strong></div>
                <div><span class="muted">Subject</span><strong>${esc(assignment.subject)}</strong></div>
                <div><span class="muted">Academic session</span><strong>${esc(assignment.academicSession || currentSession)}</strong></div>
              </div>
            </div>
            <div class="approval-impact"><strong>School record</strong><p class="muted">Past assignment details remain in the assignment history; an ended record no longer blocks a replacement assignment.</p></div>
            <div class="row approval-actions">
              <button type="button" class="btn btn-outline" id="end-assignment-cancel" autofocus>Keep active</button>
              <button type="button" class="btn btn-danger" id="end-assignment-confirm">End assignment</button>
            </div>
          </div>`,
          () => {
            $("end-assignment-cancel").onclick = closeModal;
            $("end-assignment-confirm").onclick = () => {
              if (assignment.status === "ended") {
                closeModal();
                toast("This assignment has already ended.", "error");
                return;
              }
              assignment.status = "ended";
              assignment.endedAt = formatLocalDate();
              recordAuditEvent("academics.teacher_assignment.end", `${assignment.teacher}:${assignment.class}:${assignment.section}:${assignment.subject}`);
              closeModal();
              toast("Teacher assignment ended");
              renderPage();
              focusMainHeading();
            };
          }
        );
      };
    });
  }

  function renderPage() {
    const db = window.DB;
    if (!persistDatabase(db) && !persistenceWarningShown) {
      persistenceWarningShown = true;
      toast("Demo data could not be saved in this browser. Export a backup before closing this tab.", "error");
    }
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
        { route: "/dashboard/exams/report-cards", icon: "exams", label: "Report Cards", cls: "btn-primary" },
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
                            <h3 class="card-title">Fee collections &amp; campus expenses</h3>
                            <p class="muted">Monthly fee receipts and operating vouchers (৳ thousands)</p>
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
                <h3 class="card-title">Needs your review</h3>
                <p class="muted">Student leave and fee requests waiting for your decision.</p>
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
        b.onclick = () => confirmRequestDecision("leave", b.dataset.dashLeaveApp);
      });
      main.querySelectorAll("[data-dash-fee-app]").forEach((b) => {
        b.onclick = () => confirmRequestDecision("fee", b.dataset.dashFeeApp);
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
        createLabel: canManageRoute(currentRole.id, currentRoute) ? "New Session" : null,
        createFields: [
          { name: "name", label: "Session Name", placeholder: "2027-2028", required: true },
          { name: "code", label: "Code", placeholder: "AY27" },
          { name: "startDate", label: "Start Date", type: "date", required: true },
          { name: "endDate", label: "End Date", type: "date", required: true },
        ],
        onCreate: (values) => {
          if (values.name.trim() === "" || values.startDate >= values.endDate) return "Enter a session name and a valid start/end date range.";
          if (db.sessions.some((session) => session.name.toLowerCase() === values.name.trim().toLowerCase() || session.code.toLowerCase() === values.code.trim().toLowerCase())) {
            return "A session with this name or code already exists.";
          }
          db.sessions.unshift({ id: `ay-${Date.now()}`, ...values, name: values.name.trim(), code: values.code.trim(), isCurrent: false, isActive: true });
        },
        canEditRows: canManageRoute(currentRole.id, currentRoute),
        editFields: [
          { name: "name", label: "Session Name", required: true },
          { name: "code", label: "Code", required: true },
          { name: "startDate", label: "Start Date", type: "date", required: true },
          { name: "endDate", label: "End Date", type: "date", required: true },
          { name: "isCurrent", label: "Current Session", type: "boolean", required: true },
          { name: "isActive", label: "Active", type: "boolean", required: true },
        ],
        onUpdate: (record, values) => {
          if (values.startDate >= values.endDate) return "The session end date must be after its start date.";
          if (db.sessions.some((session) => session.id !== record.id && (session.name.toLowerCase() === values.name.trim().toLowerCase() || session.code.toLowerCase() === values.code.trim().toLowerCase()))) {
            return "A session with this name or code already exists.";
          }
          if (values.isCurrent && !values.isActive) return "An inactive session cannot be the current session.";
          if (record.isCurrent && !values.isCurrent) return "Make another active session current before clearing the current session.";
          if (values.isCurrent) db.sessions.forEach((session) => { session.isCurrent = false; });
          Object.assign(record, values, { name: values.name.trim(), code: values.code.trim() });
          return null;
        },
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
        createLabel: canManageRoute(currentRole.id, currentRoute) ? "New Class" : null,
        createFields: [
          { name: "name", label: "Class Name", placeholder: "Class 11", required: true },
          { name: "code", label: "Code", placeholder: "C11" },
          { name: "level", label: "Grade Level", type: "number", min: 1, step: 1, placeholder: "11", required: true },
          { name: "sections", label: "Number of Sections", type: "number", min: 1, max: 26, step: 1, placeholder: "2", required: true },
        ],
        onCreate: (values) => {
          const level = Number(values.level);
          const sections = Number(values.sections);
          if (!Number.isInteger(level) || !Number.isInteger(sections) || sections < 1 || sections > 26) return "Grade level must be a whole number and sections must be between 1 and 26.";
          if (db.classes.some((item) => item.name.toLowerCase() === values.name.trim().toLowerCase() || item.code.toLowerCase() === values.code.trim().toLowerCase())) {
            return "A class with this name or code already exists.";
          }
          db.classes.push({ id: `c-${Date.now()}`, name: values.name.trim(), code: values.code.trim(), level, sections, students: 0, isActive: true });
        },
        editFields: [
          { name: "name", label: "Class Name", required: true },
          { name: "code", label: "Code", required: true },
          { name: "level", label: "Grade Level", type: "number", min: 1, step: 1, required: true },
          { name: "sections", label: "Number of Sections", type: "number", min: 1, max: 26, step: 1, required: true },
          { name: "isActive", label: "Active", type: "boolean", required: true },
        ],
        onUpdate: (record, values) => {
          const level = Number(values.level);
          const sections = Number(values.sections);
          if (!Number.isInteger(level) || !Number.isInteger(sections) || sections < 1 || sections > 26) return "Grade level must be a whole number and sections must be between 1 and 26.";
          if (db.classes.some((item) => item.id !== record.id && (item.name.toLowerCase() === values.name.trim().toLowerCase() || item.code.toLowerCase() === values.code.trim().toLowerCase()))) return "A class with this name or code already exists.";
          Object.assign(record, values, { name: values.name.trim(), code: values.code.trim(), level, sections });
          return null;
        },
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
        onCreate: (values) => {
          if (db.subjects.some((subject) => subject.name.toLowerCase() === values.name.trim().toLowerCase() || subject.code.toLowerCase() === values.code.trim().toLowerCase())) {
            return "A subject with this name or code already exists.";
          }
          db.subjects.push({ id: `sub-${Date.now()}`, ...values, name: values.name.trim(), code: values.code.trim(), credit: Number(values.credit) || 0, isActive: true });
        },
        editFields: [
          { name: "name", label: "Subject Name", required: true },
          { name: "code", label: "Code", required: true },
          { name: "type", label: "Category", type: "select", options: ["core", "elective", "optional"], required: true },
          { name: "credit", label: "Credits", type: "number", min: 0, step: 0.5, required: true },
          { name: "isActive", label: "Active", type: "boolean", required: true },
        ],
        onUpdate: (record, values) => {
          if (db.subjects.some((subject) => subject.id !== record.id && (subject.name.toLowerCase() === values.name.trim().toLowerCase() || subject.code.toLowerCase() === values.code.trim().toLowerCase()))) return "A subject with this name or code already exists.";
          Object.assign(record, values, { name: values.name.trim(), code: values.code.trim(), credit: Number(values.credit) });
          return null;
        },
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
        createLabel: canManageRoute(currentRole.id, currentRoute) ? "Map Subject" : null,
        createFields: [
          { name: "class", label: "Class", type: "select", options: db.classes.filter((item) => item.isActive).map((item) => item.name), required: true },
          { name: "subject", label: "Subject", type: "select", options: db.subjects.filter((item) => item.isActive).map((item) => item.name), required: true },
          { name: "subjectType", label: "Requirement", type: "select", options: ["compulsory", "elective", "optional"], required: true },
          { name: "group", label: "Stream / Group", placeholder: "All" },
        ],
        onCreate: (values) => {
          const group = values.group.trim() || "All";
          if (db.curriculum.some((item) => item.class === values.class && item.subject === values.subject && item.group === group)) {
            return `${values.subject} is already mapped to ${values.class} for ${group}.`;
          }
          const subject = db.subjects.find((item) => item.name === values.subject);
          db.curriculum.push({ id: `cur-${Date.now()}`, class: values.class, subject: values.subject, code: subject?.code || "", subjectType: values.subjectType, group });
        },
        onUpdate: (record, values) => {
          const group = values.group.trim() || "All";
          if (db.curriculum.some((item) => item.id !== record.id && item.class === values.class && item.subject === values.subject && item.group === group)) {
            return `${values.subject} is already mapped to ${values.class} for ${group}.`;
          }
          const subject = db.subjects.find((item) => item.name === values.subject);
          Object.assign(record, values, { group, code: subject?.code || record.code });
          return null;
        },
      });
    }

    if (currentRoute === "/dashboard/academics/teachers") {
      return renderTeacherAssignments(db, policy);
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
      db.attendanceByDate ||= {};
      const dateRoster = db.attendanceByDate[selectedAttDate] ||= (
        selectedAttDate === "2026-12-17" ? { ...db.attendanceRoster } : {}
      );
      const visibleStudents = selectedAttClass === "All Sections"
        ? db.students.filter((st) => st.status === "active")
        : db.students.filter((st) => st.status === "active" && `${st.class} — ${st.section}` === selectedAttClass);
      const counts = { present: 0, absent: 0, late: 0 };
      visibleStudents.forEach((st) => {
        const cur = dateRoster[st.id] || "present";
        counts[cur] = (counts[cur] || 0) + 1;
      });
      const sections = [...new Set(db.students
        .filter((st) => st.status === "active")
        .map((st) => `${st.class} — ${st.section}`))].sort();
      const pctRate = visibleStudents.length ? Math.round(((counts.present + counts.late) / visibleStudents.length) * 100) : 0;
      main.innerHTML = `
        <div class="page-header between">
          <div>
            <div class="page-eyebrow">Daily Register</div>
            <h1>Take Attendance</h1>
            <p class="muted">${esc(selectedAttClass)} &bull; ${esc(selectedAttDate)}</p>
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
                ${sections.map((section) => `<option value="${esc(section)}" ${selectedAttClass === section ? "selected" : ""}>${esc(section)}</option>`).join("")}
                <option value="All Sections" ${selectedAttClass === "All Sections" ? "selected" : ""}>All Sections</option>
              </select>
              <input type="date" id="att-date-sel" value="${esc(selectedAttDate)}" class="select-sm" aria-label="Attendance date" />
            </div>
            <span class="muted">Presence rate: <strong>${pctRate}%</strong></span>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Roll</th><th>Admission #</th><th>Student</th><th>Guardian Contact</th><th style="text-align:right">Attendance Status</th></tr></thead>
              <tbody>
                ${visibleStudents
                  .map((st) => {
                    const cur = dateRoster[st.id] || "present";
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
      $("att-date-sel").onchange = (e) => {
        if (!e.target.value) {
          toast("Select an attendance date before marking the register.", "error");
          e.target.value = selectedAttDate;
          return;
        }
        selectedAttDate = e.target.value;
        renderPage();
      };
      main.querySelectorAll("[data-st]").forEach((btn) => {
        btn.onclick = () => {
          dateRoster[btn.dataset.st] = btn.dataset.val;
          renderPage();
        };
      });
      $("att-all-present").onclick = () => {
        visibleStudents.forEach((s) => { dateRoster[s.id] = "present"; });
        toast(`All ${visibleStudents.length} students marked present`);
        renderPage();
      };
      $("save-att-btn").onclick = () => {
        if (!visibleStudents.length) {
          toast("No active students are enrolled in this selection.", "error");
          return;
        }
        const sectionsToSubmit = new Map();
        visibleStudents.forEach((student) => {
          const key = `${student.class} — ${student.section}`;
          if (!sectionsToSubmit.has(key)) sectionsToSubmit.set(key, []);
          sectionsToSubmit.get(key).push(student);
        });
        sectionsToSubmit.forEach((students, sectionLabel) => {
          const [className, sectionName] = sectionLabel.split(" — ");
          let reg = db.registers.find((item) =>
            item.className === className && item.sectionName === sectionName &&
            (item.date === selectedAttDate || (!item.date && selectedAttDate === "2026-12-17"))
          );
          if (!reg) {
            reg = { className, sectionName, date: selectedAttDate, status: "pending", present: 0, absent: 0, submittedAt: null };
            db.registers.push(reg);
          }
          const sectionCounts = { present: 0, absent: 0, late: 0 };
          students.forEach((student) => {
            const status = dateRoster[student.id] || "present";
            sectionCounts[status] = (sectionCounts[status] || 0) + 1;
          });
          reg.date = selectedAttDate;
          reg.present = sectionCounts.present + sectionCounts.late;
          reg.absent = sectionCounts.absent;
          reg.status = "submitted";
          reg.submittedAt = new Date().toISOString();
        });
        recordAuditEvent("Attendance register submitted", `${selectedAttClass} · ${selectedAttDate}`);
        toast(`Attendance register submitted for ${selectedAttClass} on ${selectedAttDate}`);
        renderPage();
      };
      return;
    }

    if (currentRoute === "/dashboard/attendance/registers") {
      const sectionKeys = new Set(db.registers.map((register) => `${register.className}|${register.sectionName}`));
      const selectedDateRegisters = db.registers.filter((register) => (register.date || "2026-12-17") === selectedAttDate);
      const submittedOnDate = selectedDateRegisters.filter((register) => register.status === "submitted").length;
      return renderCrudTable({
        eyebrow: "Attendance",
        title: "Attendance Registers",
        desc: `Register history and absentee counts. Current date: ${selectedAttDate}.`,
        kpis: [
          { label: "Total Sections", value: sectionKeys.size, icon: "attendance" },
          { label: "Submitted on Selected Date", value: submittedOnDate, icon: "check", tone: "up", delta: selectedAttDate },
          { label: "Pending Submission", value: Math.max(0, sectionKeys.size - submittedOnDate), icon: "clock", tone: "warn", delta: selectedAttDate },
        ],
        rows: db.registers,
        columns: [
          { key: "className", label: "Class", bold: true },
          { key: "sectionName", label: "Section" },
          { key: "date", label: "Date", type: "mono" },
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
          ? (r) =>
              r.status === "pending"
                ? `<button type="button" class="btn btn-success btn-xs" data-request-kind="leave" data-request-id="${esc(r.id)}" data-request-decision="approved">Approve</button> <button type="button" class="btn btn-danger btn-xs" data-request-kind="leave" data-request-id="${esc(r.id)}" data-request-decision="rejected">Decline</button>`
                : `<span class="muted">Processed</span>`
          : null,
      });
      main.querySelectorAll("[data-request-kind]").forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          confirmRequestDecision(b.dataset.requestKind, b.dataset.requestId, b.dataset.requestDecision);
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
      const selectedExam = db.exams.find((exam) => exam.id === selectedExamMarkId) || db.exams[0];
      selectedExamMarkId = selectedExam.id;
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
            <p class="muted">${db.markSheetStatus === "approved" ? "This submitted mark sheet is approved and locked for tabulation." : "Enter written and MCQ marks; totals, grades and class summaries update as you work."}</p>
          </div>
          <div class="row">
            <button class="btn btn-outline btn-sm" id="ms-save" ${db.markSheetStatus === "approved" ? "disabled" : ""}>Save &amp; Submit</button>
            <button class="btn btn-primary btn-sm" id="ms-approve" ${db.markSheetStatus === "approved" ? "disabled" : ""}>${svgIcon("check", 14)} Approve Sheet</button>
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
                      <td><input type="number" min="0" max="75" value="${row.written}" data-idx="${idx}" data-col="written" aria-label="Written marks for ${esc(row.name)}" style="width:84px" ${db.markSheetStatus === "approved" ? "disabled" : ""} /></td>
                      <td><input type="number" min="0" max="25" value="${row.mcq}" data-idx="${idx}" data-col="mcq" aria-label="MCQ marks for ${esc(row.name)}" style="width:84px" ${db.markSheetStatus === "approved" ? "disabled" : ""} /></td>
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
          persistDatabase(db);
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
        if (db.markSheetStatus === "approved") {
          toast("Approved mark sheets are locked for tabulation.", "error");
          return;
        }
        db.markSheetStatus = "submitted";
        toast("Mark sheet submitted for approval");
        renderPage();
      };
      $("ms-approve").onclick = () => {
        if (db.markSheetStatus !== "submitted") {
          toast("Submit the mark sheet before requesting approval.", "error");
          return;
        }
        openModal(
          "Approve exam mark sheet",
          "Verify the exam, subject and class summary before locking marks for tabulation.",
          `<div class="approval-review">
            <div class="approval-summary">
              <strong class="approval-summary-title">Submission summary</strong>
              <div class="approval-fields">
                <div><span class="muted">Examination</span><strong>${esc(selectedExam.name)}</strong></div>
                <div><span class="muted">Subject</span><strong>${esc(selectedSubjectMark)}</strong></div>
                <div><span class="muted">Class &amp; section</span><strong>Class 10 &bull; Section A</strong></div>
                <div><span class="muted">Candidates</span><strong>${db.markSheetGrid.length}</strong></div>
                <div><span class="muted">Class average</span><strong>${avg}%</strong></div>
                <div><span class="muted">Pass rate</span><strong>${passRate}%</strong></div>
              </div>
            </div>
            <div class="approval-impact">
              <strong>After approval</strong>
              <p class="muted">Marks become read-only and the sheet is queued for result tabulation.</p>
            </div>
            <div class="row approval-actions">
              <button type="button" class="btn btn-outline" id="mark-approval-cancel" autofocus>Keep in review</button>
              <button type="button" class="btn btn-primary" id="mark-approval-confirm">Approve and lock marks</button>
            </div>
          </div>`,
          () => {
            $("mark-approval-cancel").onclick = closeModal;
            $("mark-approval-confirm").onclick = () => {
              if (db.markSheetStatus !== "submitted") {
                closeModal();
                toast("This mark sheet has already changed status.", "error");
                return;
              }
              db.markSheetStatus = "approved";
              recordAuditEvent("exams.marks.approve", `${selectedExam.name}:${selectedSubjectMark}:Class 10 Section A`);
              closeModal();
              toast("Mark sheet approved and queued for tabulation");
              renderPage();
              focusMainHeading();
            };
          }
        );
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

            <div class="transcript-meta-grid">
              <div><span style="color:#64748b;">Student Name:</span><br/><strong>${esc(res.name)}</strong></div>
              <div><span style="color:#64748b;">Admission #:</span><br/><strong class="mono">${esc(res.adm)}</strong></div>
              <div><span style="color:#64748b;">Class &amp; Section:</span><br/><strong>${esc(res.class)}</strong></div>
              ${reportOpts.showRank ? `<div><span style="color:#64748b;">Merit Position:</span><br/><strong>#${res.rank} in Class</strong></div>` : ""}
              ${reportOpts.showAttendance ? `<div><span style="color:#64748b;">Attendance:</span><br/><strong>${esc(res.attendance)}</strong></div>` : ""}
              <div><span style="color:#64748b;">Result Status:</span><br/><strong style="color:#15803d;">PASSED (${esc(res.gpa)} / ${esc(res.grade)})</strong></div>
            </div>

            <div class="table-wrap" style="margin-bottom:20px;border:1px solid #cbd5e1;border-radius:6px;">
              <table style="width:100%;border-collapse:collapse;">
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
            </div>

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

            <div class="signature-row">
              <div class="signature-line">Class Teacher</div>
              <div class="signature-line">Controller of Exams</div>
              <div class="signature-line">Principal</div>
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
      const gradingRows = db.grading.map((scale) => ({
        ...scale,
        bandSummary: (scale.bands || []).map((band) => `${band.grade} ${band.minScore}+ (${band.gpa})`).join(" · "),
      }));
      renderCrudTable({
        eyebrow: "Examinations",
        title: "Grading Systems",
        desc: "Set grade bands and choose the active institutional scale used by mark entry.",
        rows: gradingRows,
        columns: [
          { key: "name", label: "Scale Name", bold: true },
          { key: "maxGpa", label: "Max GPA", type: "mono" },
          { key: "bandSummary", label: "Grade boundaries" },
          { key: "isDefault", label: "Default", type: "bool" },
          { key: "isActive", label: "Active", type: "bool" },
        ],
        createLabel: canManageRoute(currentRole.id, currentRoute) ? "New Grading Scale" : null,
        createFields: [
          { name: "name", label: "Scale Name", required: true },
          { name: "maxGpa", label: "Maximum GPA", type: "number", min: 0.1, step: "0.1", required: true },
        ],
        onCreate: (values) => {
          const maxGpa = Number(values.maxGpa);
          if (!Number.isFinite(maxGpa) || maxGpa <= 0) return "Maximum GPA must be greater than zero.";
          if (db.grading.some((scale) => scale.name.trim().toLowerCase() === values.name.trim().toLowerCase())) {
            return "A grading scale with this name already exists.";
          }
          const sourceBands = db.grading.find((scale) => scale.isDefault)?.bands || [];
          const sourceMax = Number(db.grading.find((scale) => scale.isDefault)?.maxGpa || 5);
          db.grading.push({
            id: `gr-${Date.now()}`,
            name: values.name.trim(),
            maxGpa: maxGpa.toFixed(2),
            isDefault: false,
            isActive: true,
            bands: sourceBands.map((band) => ({ ...band, gpa: Math.min(maxGpa, Number((Number(band.gpa) / sourceMax * maxGpa).toFixed(2))) })),
          });
        },
        canEditRows: canManageRoute(currentRole.id, currentRoute),
        editFields: [
          { name: "name", label: "Scale Name", required: true },
          { name: "maxGpa", label: "Maximum GPA", type: "number", min: 0.1, step: "0.1", required: true },
          { name: "isActive", label: "Active", type: "boolean", required: true },
        ],
        onUpdate: (displayRow, values) => {
          const scale = db.grading.find((item) => item.id === displayRow.id);
          if (!scale) return "This grading scale no longer exists.";
          if (db.grading.some((item) => item.id !== scale.id && item.name.trim().toLowerCase() === values.name.trim().toLowerCase())) {
            return "A grading scale with this name already exists.";
          }
          const maxGpa = Number(values.maxGpa);
          if (!Number.isFinite(maxGpa) || maxGpa <= 0) return "Maximum GPA must be greater than zero.";
          if (scale.isDefault && !values.isActive) return "Choose another active default scale before deactivating this one.";
          if ((scale.bands || []).some((band) => Number(band.gpa) > maxGpa)) return "Maximum GPA cannot be lower than a grade band's GPA value.";
          Object.assign(scale, values, { name: values.name.trim(), maxGpa: maxGpa.toFixed(2) });
          return null;
        },
        rowActions: (scale) => `<button type="button" class="btn btn-outline btn-xs" data-edit-bands="${esc(scale.id)}">Edit boundaries</button>${scale.isDefault ? `<span class="muted">Default scale</span>` : `<button type="button" class="btn btn-outline btn-xs" data-default-scale="${esc(scale.id)}">Make default</button>`}`,
        onMount: () => {
          main.querySelectorAll("[data-edit-bands]").forEach((button) => {
            button.onclick = (event) => {
              event.stopPropagation();
              const scale = db.grading.find((item) => item.id === button.dataset.editBands);
              if (!scale) return;
              const bands = scale.bands || [];
              openModal(
                `Grade boundaries · ${scale.name}`,
                "Each score threshold must be unique; GPA values must be within this scale's maximum.",
                `<form id="grade-bands-form" class="stack-sm">
                  <div class="table-wrap"><table><thead><tr><th>Grade</th><th>Minimum score</th><th>GPA</th></tr></thead><tbody>
                    ${bands.map((band, index) => `<tr>
                      <td><input name="grade-${index}" value="${esc(band.grade)}" aria-label="Grade label ${index + 1}" required /></td>
                      <td><input name="score-${index}" type="number" min="0" max="100" step="1" value="${esc(band.minScore)}" aria-label="Minimum score for ${esc(band.grade)}" required /></td>
                      <td><input name="gpa-${index}" type="number" min="0" max="${esc(scale.maxGpa)}" step="0.01" value="${esc(band.gpa)}" aria-label="GPA for ${esc(band.grade)}" required /></td>
                    </tr>`).join("")}
                  </tbody></table></div>
                  <p id="grade-bands-error" class="field-error hidden" role="alert"></p>
                  <div class="row approval-actions">
                    <button type="button" class="btn btn-outline" id="grade-bands-cancel">Cancel</button>
                    <button type="submit" class="btn btn-primary">Save grade boundaries</button>
                  </div>
                </form>`,
                () => {
                  $("grade-bands-cancel").onclick = closeModal;
                  $("grade-bands-form").onsubmit = (event) => {
                    event.preventDefault();
                    const form = event.currentTarget;
                    if (!form.reportValidity()) return;
                    const values = new FormData(form);
                    const nextBands = bands.map((band, index) => ({
                      grade: String(values.get(`grade-${index}`)).trim(),
                      minScore: Number(values.get(`score-${index}`)),
                      gpa: Number(values.get(`gpa-${index}`)),
                    }));
                    const labels = nextBands.map((band) => band.grade.toLowerCase());
                    const scores = nextBands.map((band) => band.minScore);
                    const errorMessage = !nextBands.length
                      ? "Add at least one grade boundary."
                      : labels.some((label) => !label) || new Set(labels).size !== labels.length
                        ? "Grade labels must be filled in and unique."
                        : new Set(scores).size !== scores.length
                          ? "Each minimum score must be unique."
                          : nextBands.some((band) => band.minScore < 0 || band.minScore > 100 || band.gpa < 0 || band.gpa > Number(scale.maxGpa))
                            ? "Score and GPA values must stay within the configured ranges."
                            : !nextBands.some((band) => band.minScore === 0)
                              ? "A grade band must start at zero to cover failing marks."
                              : null;
                    if (errorMessage) {
                      const error = $("grade-bands-error");
                      error.textContent = errorMessage;
                      error.classList.remove("hidden");
                      error.focus();
                      return;
                    }
                    scale.bands = nextBands.sort((a, b) => b.minScore - a.minScore);
                    recordAuditEvent("Grading boundaries updated", scale.name);
                    closeModal();
                    toast("Grade boundaries updated");
                    renderPage();
                  };
                }
              );
            };
          });
          main.querySelectorAll("[data-default-scale]").forEach((button) => {
            button.onclick = (event) => {
              event.stopPropagation();
              const scale = db.grading.find((item) => item.id === button.dataset.defaultScale);
              if (!scale?.isActive) {
                toast("Only an active grading scale can be selected as default.", "error");
                return;
              }
              openModal(
                "Change default grading scale",
                "The default scale determines grade and GPA calculations in mark entry.",
                `<div class="stack-sm"><p>Use <strong>${esc(scale.name)}</strong> for future mark calculations?</p><div class="row approval-actions"><button type="button" class="btn btn-outline" id="default-scale-cancel">Cancel</button><button type="button" class="btn btn-primary" id="default-scale-confirm">Set as default</button></div></div>`,
                () => {
                  $("default-scale-cancel").onclick = closeModal;
                  $("default-scale-confirm").onclick = () => {
                    db.grading.forEach((item) => { item.isDefault = item.id === scale.id; });
                    recordAuditEvent("Default grading scale changed", scale.name);
                    closeModal();
                    toast(`${scale.name} is now the default scale.`);
                    renderPage();
                  };
                }
              );
            };
          });
        },
      });
      return;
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
      const currentSessionName = db.sessions.find((session) => session.isCurrent)?.name || "Unassigned session";
      const admissionYear = currentSessionName.match(/^\d{4}/)?.[0] || String(new Date().getFullYear());
      let nextAdmissionSequence = db.students.reduce((max, student) => Math.max(max, Number(student.admissionNumber.match(/(\d+)$/)?.[1] || 0)), 0) + 1;
      let nextAdm = `ADM-${admissionYear}-${String(nextAdmissionSequence).padStart(4, "0")}`;
      while (db.students.some((student) => student.admissionNumber === nextAdm)) {
        nextAdmissionSequence += 1;
        nextAdm = `ADM-${admissionYear}-${String(nextAdmissionSequence).padStart(4, "0")}`;
      }
      const activeClasses = db.classes.filter((item) => item.isActive);
      const initialClass = activeClasses[0];
      const initialSections = getSectionNames(initialClass || {});
      const initialSection = initialSections[0] || "";
      const nextRollFor = (className, sectionName) => db.students
        .filter((student) => student.status === "active" && student.class === className && student.section === sectionName)
        .reduce((max, student) => Math.max(max, Number(student.roll) || 0), 0) + 1;
      main.innerHTML = `
        <div class="page-header">
          <div class="page-eyebrow">People &amp; Enrollment</div>
          <h1>Student Admission</h1>
          <p class="muted">Enroll a student into ${esc(currentSessionName)} and assign a unique admission number and section roll.</p>
        </div>

        <div class="grid-sidebar">
          <form id="admit-form" class="card stack-md">
            <div>
              <h3 class="card-title" style="margin-bottom:10px;">1. Student Profile</h3>
              <div class="grid-2">
                <div class="field"><label for="adm-name">Full Name *</label><input id="adm-name" name="fullName" required placeholder="e.g. Samiul Haque" /></div>
                <div class="field"><label for="adm-gender">Gender</label><select id="adm-gender" name="gender"><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></div>
              </div>
            </div>
            <div>
              <h3 class="card-title" style="margin-bottom:10px;">2. Academic Placement</h3>
              <div class="grid-2">
                <div class="field"><label for="adm-class">Class</label><select id="adm-class" name="class" required>${activeClasses.map((item) => `<option value="${esc(item.name)}" ${item.id === initialClass?.id ? "selected" : ""}>${esc(item.name)}</option>`).join("")}</select></div>
                <div class="field"><label for="adm-sec">Section</label><select id="adm-sec" name="section" required>${initialSections.map((section) => `<option value="${esc(section)}">${esc(section)}</option>`).join("")}</select></div>
              </div>
            </div>
            <div>
              <h3 class="card-title" style="margin-bottom:10px;">3. Guardian &amp; Contact</h3>
              <div class="grid-2">
                <div class="field"><label for="adm-guard">Guardian Full Name *</label><input id="adm-guard" name="guardian" required placeholder="Parent / Guardian name" /></div>
                <div class="field"><label for="adm-phone">Guardian Contact Phone *</label><input id="adm-phone" name="phone" type="tel" required placeholder="+880…" /></div>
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
              <div class="kv-row"><span class="kv-key">Session</span><span class="kv-val">${esc(currentSessionName)}</span></div>
              <div class="kv-row"><span class="kv-key">Assigned Roll</span><span class="kv-val mono" id="prev-roll">#${nextRollFor(initialClass?.name || "", initialSection)}</span></div>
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
      const updateAdmissionPlacementPreview = () => {
        const classRecord = activeClasses.find((item) => item.name === $("adm-class").value);
        const sections = getSectionNames(classRecord || {});
        const priorSection = $("adm-sec").value;
        $("adm-sec").innerHTML = sections.map((section) => `<option value="${esc(section)}" ${section === priorSection ? "selected" : ""}>${esc(section)}</option>`).join("");
        const section = sections.includes($("adm-sec").value) ? $("adm-sec").value : sections[0] || "";
        $("prev-class").textContent = `${$("adm-class").value} • ${$("adm-sec").value}`;
        $("prev-roll").textContent = `#${nextRollFor($("adm-class").value, section)}`;
      };
      $("adm-class").onchange = updateAdmissionPlacementPreview;
      $("adm-sec").onchange = updateAdmissionPlacementPreview;
      $("adm-guard").oninput = (e) => {
        $("prev-guard").textContent = e.target.value.trim() || "—";
      };

      $("admit-form").onsubmit = (e) => {
        e.preventDefault();
        if (!e.currentTarget.reportValidity()) return;
        const o = Object.fromEntries(new FormData(e.target).entries());
        const classRecord = activeClasses.find((item) => item.name === o.class);
        if (!classRecord || !getSectionNames(classRecord).includes(o.section)) {
          toast("Choose an active class and a configured section.", "error");
          return;
        }
        if (db.students.some((student) => student.admissionNumber === nextAdm)) {
          toast("The generated admission number is no longer available. Reload the admission form.", "error");
          return;
        }
        const guardian = db.guardians.find((item) => item.phone.trim() === o.phone.trim())
          || { id: `g-${Date.now()}`, fullName: o.guardian.trim(), phone: o.phone.trim(), email: "", occupation: "" };
        if (!db.guardians.some((item) => item.id === guardian.id)) db.guardians.push(guardian);
        const student = {
          id: `st-${Date.now()}`,
          admissionNumber: nextAdm,
          fullName: o.fullName.trim(),
          class: o.class,
          section: o.section,
          roll: nextRollFor(o.class, o.section),
          gender: o.gender,
          status: "active",
          guardian: guardian.fullName,
          guardianId: guardian.id,
          phone: o.phone.trim(),
          academicSession: currentSessionName,
        };
        db.students.unshift(student);
        db.attendanceRoster[student.id] = "present";
        recordAuditEvent("Student admitted", `${student.fullName} · ${student.admissionNumber}`);
        toast(`Student ${student.fullName} admitted (${nextAdm}); roll ${student.roll}.`);
        navigate("/dashboard/students");
      };
      return;
    }

    if (currentRoute === "/dashboard/students/import") {
      const importColumns = [
        { key: "fullName", label: "Full name" },
        { key: "admissionNumber", label: "Admission number" },
        { key: "class", label: "Class" },
        { key: "section", label: "Section" },
        { key: "roll", label: "Roll" },
        { key: "gender", label: "Gender (optional)" },
        { key: "guardian", label: "Guardian (optional)" },
        { key: "phone", label: "Phone (optional)" },
      ];
      main.innerHTML = `
        <div class="page-header between">
          <div>
            <div class="page-eyebrow">People &amp; Enrollment</div>
            <h1>Bulk Student Imports</h1>
            <p class="muted">Preview and validate student CSV rows before adding them to the demo roster.</p>
          </div>
          <button class="btn btn-outline btn-sm" id="download-student-template">${svgIcon("download", 14)} Download CSV template</button>
        </div>
        <div class="card stack-sm" style="margin-bottom:18px;">
          <h2 class="card-title">Upload student roster</h2>
          <p class="muted">CSV only in this demo. Required columns: fullName, admissionNumber, class, section, roll. Excel and server-side validation are not available.</p>
          <label for="student-import-file">Student CSV file</label>
          <input id="student-import-file" type="file" accept=".csv,text/csv" />
          <span class="muted">Maximum file size: 2 MB. No records change until you commit the validated rows.</span>
        </div>
        ${studentImportPreview ? `
          <div class="card stack-sm" style="margin-bottom:18px;">
            <div class="between">
              <div><h2 class="card-title">Import preview</h2><p class="muted">${esc(studentImportPreview.fileName)} · ${studentImportPreview.rows.length} data row(s)</p></div>
              <div class="row"><span class="badge badge-green">${studentImportPreview.validRows.length} valid</span><span class="badge ${studentImportPreview.errors.length ? "badge-amber" : "badge-green"}">${studentImportPreview.errors.length} issue(s)</span></div>
            </div>
            ${studentImportPreview.errors.length ? `<div style="padding:12px;border:1px solid var(--warning);border-radius:8px;"><strong>Rows with issues will be skipped.</strong><ul>${studentImportPreview.errors.slice(0, 20).map((error) => `<li>${esc(error)}</li>`).join("")}</ul>${studentImportPreview.errors.length > 20 ? `<p>Showing the first 20 issues.</p>` : ""}</div>` : `<p class="muted">All rows passed validation.</p>`}
            <div class="table-wrap"><table><thead><tr>${importColumns.slice(0, 5).map((col) => `<th>${esc(col.label)}</th>`).join("")}</tr></thead><tbody>
              ${studentImportPreview.validRows.slice(0, 10).map((row) => `<tr><td>${esc(row.fullName)}</td><td class="mono">${esc(row.admissionNumber)}</td><td>${esc(row.class)}</td><td>${esc(row.section)}</td><td>${esc(row.roll)}</td></tr>`).join("") || `<tr><td colspan="5" class="muted">No valid rows to import.</td></tr>`}
            </tbody></table></div>
            <button type="button" class="btn btn-primary" id="commit-student-import" ${studentImportPreview.validRows.length ? "" : "disabled"}>Import ${studentImportPreview.validRows.length} valid student(s)</button>
          </div>` : ""}
        <div class="table-shell">
          <div class="table-toolbar"><strong>Import history</strong><span class="muted">${db.imports.length} batch(es)</span></div>
          <div class="table-wrap"><table><thead><tr><th>Dataset</th><th>File / Batch</th><th>Status</th><th>Rows</th><th>Imported on</th></tr></thead><tbody>
            ${db.imports.map((batch) => `<tr><td>${esc(batch.type || "students")}</td><td>${esc(batch.fileName || batch.id)}</td><td>${badgeHtml(batch.status)}</td><td>${Number(batch.validRows ?? batch.imported ?? 0)} / ${Number(batch.totalRows ?? batch.imported ?? 0)}</td><td class="mono">${esc(batch.createdAt || "—")}</td></tr>`).join("") || `<tr><td colspan="5" class="muted">No imports recorded.</td></tr>`}
          </tbody></table></div>
        </div>`;
      $("download-student-template").onclick = () => downloadCsv("student-import-template.csv", [], importColumns);
      $("student-import-file").onchange = async (event) => {
        const file = event.target.files?.[0];
        studentImportPreview = null;
        if (!file) { renderPage(); return; }
        if (!file.name.toLowerCase().endsWith(".csv") || file.size > 2 * 1024 * 1024) {
          toast(file.size > 2 * 1024 * 1024 ? "CSV file exceeds the 2 MB demo limit." : "Choose a .csv file.", "error");
          renderPage();
          return;
        }
        try {
          const text = await file.text();
          const records = [];
          let record = [];
          let field = "";
          let quoted = false;
          for (let i = 0; i < text.length; i += 1) {
            const char = text[i];
            if (quoted) {
              if (char === '"' && text[i + 1] === '"') { field += '"'; i += 1; }
              else if (char === '"') quoted = false;
              else field += char;
            } else if (char === '"' && field === "") quoted = true;
            else if (char === ",") { record.push(field); field = ""; }
            else if (char === "\n" || char === "\r") {
              if (char === "\r" && text[i + 1] === "\n") i += 1;
              record.push(field);
              if (record.some((value) => value.trim())) records.push(record);
              record = [];
              field = "";
            } else field += char;
          }
          if (quoted) throw new Error("The CSV has an unclosed quoted field.");
          if (field || record.length) {
            record.push(field);
            if (record.some((value) => value.trim())) records.push(record);
          }
          const headers = records.shift()?.map((header) => header.replace(/^\uFEFF/, "").trim().toLowerCase().replace(/[^a-z0-9]/g, "")) || [];
          const aliases = {
            fullName: ["fullname", "studentname", "name"],
            admissionNumber: ["admissionnumber", "admissionno", "admissionid"],
            class: ["class", "classname"],
            section: ["section", "sectionname"],
            roll: ["roll", "rollnumber", "rollno"],
            gender: ["gender"],
            guardian: ["guardian", "guardianname"],
            phone: ["phone", "guardianphone", "contact"],
          };
          const indexes = Object.fromEntries(Object.entries(aliases).map(([fieldName, names]) => [
            fieldName, headers.findIndex((header) => names.includes(header)),
          ]));
          const missing = ["fullName", "admissionNumber", "class", "section", "roll"].filter((key) => indexes[key] < 0);
          if (missing.length) throw new Error(`Missing required column(s): ${missing.join(", ")}.`);
          const seenAdmissions = new Set(db.students.map((student) => student.admissionNumber.trim().toLowerCase()));
          const seenRolls = new Set(db.students
            .filter((student) => student.status === "active")
            .map((student) => `${student.class.toLowerCase()}|${student.section.toLowerCase()}|${Number(student.roll)}`));
          const validRows = [];
          const errors = [];
          const read = (cells, key) => (indexes[key] < 0 ? "" : String(cells[indexes[key]] || "").trim());
          records.forEach((cells, index) => {
            const rowNumber = index + 2;
            const row = {
              fullName: read(cells, "fullName"),
              admissionNumber: read(cells, "admissionNumber"),
              class: read(cells, "class"),
              section: read(cells, "section"),
              roll: Number(read(cells, "roll")),
              gender: read(cells, "gender").toLowerCase(),
              guardian: read(cells, "guardian"),
              phone: read(cells, "phone"),
            };
            const rowErrors = [];
            if (!row.fullName) rowErrors.push("full name is required");
            if (!row.admissionNumber) rowErrors.push("admission number is required");
            const admissionKey = row.admissionNumber.toLowerCase();
            if (admissionKey && seenAdmissions.has(admissionKey)) rowErrors.push("admission number already exists");
            if (admissionKey) seenAdmissions.add(admissionKey);
            const classRecord = db.classes.find((item) => item.isActive && item.name.toLowerCase() === row.class.toLowerCase());
            if (!classRecord) rowErrors.push("class is not an active configured class");
            const sectionMatch = row.section.match(/^(?:section\s*)?([a-j])$/i);
            if (!sectionMatch || (classRecord && sectionMatch[1].toUpperCase().charCodeAt(0) - 64 > classRecord.sections)) rowErrors.push("section is not configured for this class");
            if (!Number.isInteger(row.roll) || row.roll < 1) rowErrors.push("roll must be a positive whole number");
            else {
              const normalizedSection = sectionMatch ? `Section ${sectionMatch[1].toUpperCase()}` : row.section;
              const rollKey = `${row.class.toLowerCase()}|${normalizedSection.toLowerCase()}|${row.roll}`;
              if (seenRolls.has(rollKey)) rowErrors.push("roll is duplicated in this class and section");
              seenRolls.add(rollKey);
            }
            if (row.gender && !["male", "female", "other"].includes(row.gender)) rowErrors.push("gender must be male, female, or other");
            if (rowErrors.length) errors.push(`Row ${rowNumber}: ${rowErrors.join("; ")}.`);
            else {
              row.section = `Section ${sectionMatch[1].toUpperCase()}`;
              validRows.push(row);
            }
          });
          studentImportPreview = { fileName: file.name, rows: records, validRows, errors };
        } catch (error) {
          studentImportPreview = { fileName: file.name, rows: [], validRows: [], errors: [error.message || "Could not read the CSV file."] };
        }
        renderPage();
      };
      if ($("commit-student-import")) {
        $("commit-student-import").onclick = () => {
          if (!studentImportPreview?.validRows.length) return;
          const imported = studentImportPreview.validRows.map((row, index) => ({
            id: `st-import-${Date.now()}-${index}`,
            ...row,
            status: "active",
          }));
          imported.forEach((student) => { db.attendanceRoster[student.id] = "present"; });
          db.students.push(...imported);
          const totalRows = studentImportPreview.rows.length;
          const now = new Date();
          db.imports.unshift({
            id: `imp-${Date.now()}`,
            type: "students",
            fileName: studentImportPreview.fileName,
            status: studentImportPreview.errors.length ? "completed_with_errors" : "committed",
            totalRows,
            validRows: imported.length,
            rejectedRows: studentImportPreview.errors.length,
            createdAt: formatLocalDate(now),
          });
          recordAuditEvent("Student CSV import committed", `${imported.length} student(s) from ${studentImportPreview.fileName}`);
          studentImportPreview = null;
          toast(`${imported.length} student record(s) added to the roster.`);
          renderPage();
        };
      }
      return;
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
        canEditRows: false,
        rowActions: (r, idx) =>
          r.status === "draft"
            ? `<button class="btn btn-primary btn-xs" data-commit="${idx}">Commit Batch</button>`
            : `<span class="muted">Committed</span>`,
      });
      main.querySelectorAll("[data-commit]").forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          const promotion = db.promotions[Number(b.dataset.commit)];
          const [fromClass, toClass] = promotion.class.split(" → ").map((value) => value.trim());
          const eligibleStudents = db.students.filter((student) => student.status === "active" && student.class === fromClass);
          if (!eligibleStudents.length) {
            toast(`No active students are currently enrolled in ${fromClass}.`, "error");
            return;
          }
          openModal(
            "Commit student promotion",
            "Review the impact before updating active student records.",
            `<div class="stack-sm">
              <p><strong>${eligibleStudents.length}</strong> matching active student record(s) in this demo will move from <strong>${esc(fromClass)}</strong> to <strong>${esc(toClass)}</strong>.</p>
              <p class="muted">The batch lists ${Number(promotion.count) || 0} school records; only the records represented in this demo can be updated here.</p>
              <button type="button" class="btn btn-primary btn-full" id="confirm-promotion-commit">Update student records</button>
            </div>`,
            () => {
              $("confirm-promotion-commit").onclick = () => {
                eligibleStudents.forEach((student) => { student.class = toClass; });
                promotion.status = "committed";
                promotion.mockStudentCount = eligibleStudents.length;
                recordAuditEvent("Student promotion batch committed", `${fromClass} → ${toClass}`);
                closeModal();
                toast(`${eligibleStudents.length} student record(s) promoted to ${toClass}.`);
                renderPage();
              };
            }
          );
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
      const scopedCerts = selfStu
        ? db.certificates.filter((item) => item.studentId === selfStu.id || item.student === selfStu.fullName)
        : db.certificates;
      const cert = scopedCerts.find((item) => item.id === selectedCertId) || scopedCerts[0] || null;
      const canIssue = canAccessRoute(currentRole.id, "/dashboard/students/new");
      const certStudent = cert && (db.students.find((item) => item.id === cert.studentId) || db.students.find((item) => item.fullName === cert.student));
      main.innerHTML = `
        <div class="page-header between no-print">
          <div>
            <div class="page-eyebrow">People &amp; Credentials</div>
            <h1>Official Certificates</h1>
            <p class="muted">${canIssue ? "Issue, verify, and print student credentials. Voided certificates remain in the register for audit." : "View and print your issued student credentials."}</p>
          </div>
          <div class="row">
            ${scopedCerts.length ? `<div class="field"><label for="cert-sel">Certificate</label><select id="cert-sel">${scopedCerts.map((item) => `<option value="${esc(item.id)}" ${item.id === cert.id ? "selected" : ""}>${esc(item.serial)} — ${esc(item.student)} (${esc(item.status)})</option>`).join("")}</select></div>` : ""}
            ${canIssue ? `<button class="btn btn-outline btn-sm" id="cert-new-btn">${svgIcon("plus", 14)} Issue Certificate</button>` : ""}
            ${cert?.status === "issued" ? `<button class="btn btn-primary btn-sm" id="cert-print-btn">${svgIcon("printer", 14)} Print</button>` : ""}
            ${canIssue && cert?.status === "issued" ? `<button class="btn btn-danger btn-sm" id="cert-void-btn">Void certificate</button>` : ""}
          </div>
        </div>

        ${cert ? `<div class="cert-frame" style="text-align:center;">
          <div style="width:52px;height:52px;border-radius:999px;background:#0f172a;color:#fff;margin:0 auto 12px;display:flex;align-items:center;justify-content:center;">
            ${svgIcon("award", 24)}
          </div>
          <h2 style="margin:0;font-size:24px;letter-spacing:0.02em;">${esc(db.school.name)}</h2>
          <p style="color:#475569;font-size:12.5px;margin:4px 0 0;">${esc(db.school.address)} &bull; ${esc(db.school.phone)}</p>

          <div style="margin:26px 0 14px;display:inline-block;padding:5px 18px;border-top:2px solid #ea580c;border-bottom:2px solid #ea580c;">
            <span style="text-transform:uppercase;letter-spacing:0.14em;font-weight:700;font-size:15px;">${esc(cert.type)}</span>
          </div>
          ${cert.status === "void" ? `<p class="badge badge-red" role="status">VOID — NOT VALID</p>` : ""}

          <p style="max-width:580px;margin:12px auto 32px;font-size:15.5px;line-height:1.7;color:#1e293b;">
            This is to certify that <strong>${esc(cert.student)}</strong>${certStudent ? `, ${esc(certStudent.class)} ${esc(certStudent.section)},` : ""} has been a student of this institution during the academic year <strong>${esc(cert.academicYear || db.sessions.find((session) => session.isCurrent)?.name || "the current academic year")}</strong>${cert.remarks ? `; ${esc(cert.remarks)}` : "."}
          </p>

          <div class="signature-row" style="max-width:600px;margin:28px auto 0;">
            <div style="text-align:left;">
              <div><strong>Serial No:</strong> <span class="mono">${esc(cert.serial)}</span></div>
              <div><strong>Issued On:</strong> <span class="mono">${esc(cert.issuedAt)}</span></div>
              ${cert.voidReason ? `<div><strong>Void reason:</strong> ${esc(cert.voidReason)}</div>` : ""}
            </div>
            <div class="signature-line">Registrar</div>
            <div class="signature-line">Principal Signature</div>
          </div>
        </div>` : `<div class="card"><h2>No certificate on file</h2><p class="muted">${selfStu ? "The school has not issued a certificate for your record yet." : "Issue a certificate from an active student record to create a traceable school credential."}</p></div>`}`;

      if ($("cert-sel"))       if ($("cert-sel")) $("cert-sel").onchange = (e) => { selectedCertId = e.target.value; renderPage(); };
      if ($("cert-print-btn")) $("cert-print-btn").onclick = () => window.print();
      if ($("cert-print-btn")) $("cert-print-btn").onclick = () => window.print();
      if ($("cert-new-btn")) $("cert-new-btn").onclick = () => {
        openModal(
          "Issue Certificate",
          "Issue a serial-numbered certificate against a student and academic session.",
          `<form id="cert-form" class="stack-sm">
            <div class="field"><label for="cert-type">Certificate type</label><select id="cert-type" name="type" required><option>Character Certificate</option><option>Transfer Certificate</option><option>Bonafide Certificate</option></select></div>
            <div class="field"><label for="cert-student">Student</label><select id="cert-student" name="studentId" required><option value="" selected disabled>Select a student</option>${db.students.filter((student) => student.status === "active").map((student) => `<option value="${esc(student.id)}">${esc(student.admissionNumber)} — ${esc(student.fullName)} (${esc(student.class)} ${esc(student.section)})</option>`).join("")}</select></div>
            <div class="field"><label for="cert-remarks">Certificate statement (optional)</label><textarea id="cert-remarks" name="remarks" maxlength="300" placeholder="Add a verified detail for this certificate"></textarea></div>
            <div class="row" style="justify-content:flex-end;"><button type="submit" class="btn btn-primary">Issue Certificate</button></div>
          </form>`,
          () => {
            $("cert-form").onsubmit = (e) => {
              e.preventDefault();
              if (!e.currentTarget.reportValidity()) return;
              const o = Object.fromEntries(new FormData(e.target).entries());
              const student = db.students.find((item) => item.id === o.studentId && item.status === "active");
              if (!student) {
                toast("Choose an active student record before issuing a certificate.", "error");
                return;
              }
              const issueYear = new Date().getFullYear();
              const nextSerial = Math.max(0, ...db.certificates.map((item) => {
                const match = String(item.serial).match(/-(\d+)$/);
                return match ? Number(match[1]) : 0;
              })) + 1;
              const serialPrefix = o.type === "Transfer Certificate" ? "TC" : "CERT";
              const newCert = {
                id: `cert-${Date.now()}`,
                serial: `${serialPrefix}-${issueYear}-${String(nextSerial).padStart(3, "0")}`,
                type: o.type,
                studentId: student.id,
                student: student.fullName,
                academicYear: db.sessions.find((session) => session.isCurrent)?.name || "",
                remarks: o.remarks.trim(),
                status: "issued",
                issuedAt: formatLocalDate(),
                issuedBy: currentRole.email || currentRole.name,
              };
              db.certificates.unshift(newCert);
              selectedCertId = newCert.id;
              recordAuditEvent("student_certificate_issued", `${newCert.serial} · ${student.fullName} · ${newCert.type}`);
              closeModal();
              toast(`Certificate ${newCert.serial} issued.`);
              renderPage();
            };
          }
        );
      };
      if ($("cert-void-btn")) $("cert-void-btn").onclick = () => {
        openModal(
          "Void certificate",
          "The serial stays in the register and the printed document will be marked invalid.",
          `<form id="cert-void-form" class="stack-sm"><div class="field"><label for="cert-void-reason">Reason for voiding</label><textarea id="cert-void-reason" name="reason" required maxlength="300" placeholder="Explain why this certificate must be voided"></textarea></div><p id="cert-void-error" class="field-error hidden" role="alert"></p><div class="row approval-actions"><button type="button" class="btn btn-outline" id="cert-void-cancel">Cancel</button><button type="submit" class="btn btn-danger">Void certificate</button></div></form>`,
          () => {
            $("cert-void-cancel").onclick = closeModal;
            $("cert-void-form").onsubmit = (event) => {
              event.preventDefault();
              const reason = $("cert-void-reason").value.trim();
              if (!canIssue || cert.status !== "issued") {
                closeModal();
                toast("This certificate was already updated or your role can no longer void it.", "error");
                return;
              }
              if (!reason) {
                $("cert-void-error").textContent = "Enter a reason for the audit record.";
                $("cert-void-error").classList.remove("hidden");
                $("cert-void-reason").focus();
                return;
              }
              cert.status = "void";
              cert.voidReason = reason;
              cert.voidedAt = formatLocalDate();
              cert.voidedBy = currentRole.email || currentRole.name;
              recordAuditEvent("student_certificate_voided", `${cert.serial} · ${reason}`);
              closeModal();
              toast(`${cert.serial} has been voided.`);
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
      const openInvoices = invs.filter((invoice) => invoice.netAmount > invoice.paidAmount);
      if (!openInvoices.some((invoice) => invoice.id === selectedFeeInvoiceId)) {
        selectedFeeInvoiceId = openInvoices[0]?.id || null;
      }
      const selectedInvoice = openInvoices.find((invoice) => invoice.id === selectedFeeInvoiceId) || null;
      const selectedInvoiceDue = selectedInvoice ? selectedInvoice.netAmount - selectedInvoice.paidAmount : 0;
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
              ${openInvoices.length ? `<label for="pay-invoice-input">Invoice to settle</label>
              <select id="pay-invoice-input" name="invoiceId" required>
                ${openInvoices.map((invoice) => `<option value="${esc(invoice.id)}" ${invoice.id === selectedFeeInvoiceId ? "selected" : ""}>${esc(invoice.invoiceNumber)} · ${esc(invoice.period)} · Due ${fmtCurrency(invoice.netAmount - invoice.paidAmount)}</option>`).join("")}
              </select>` : ""}
              <label for="pay-amount-input">${selectedInvoice ? "Payment Amount (৳)" : "Unallocated Advance Amount (৳)"}</label>
              <input id="pay-amount-input" name="amount" type="number" min="1" step="0.01" ${selectedInvoice ? `max="${selectedInvoiceDue}"` : ""} value="${selectedInvoice ? selectedInvoiceDue : ""}" placeholder="${selectedInvoice ? selectedInvoiceDue : "Enter advance amount"}" required />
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

      $("fee-st-sel").onchange = (e) => { selectedFeeStudentId = e.target.value; selectedFeeInvoiceId = null; lastReceipt = null; renderPage(); };
      if ($("pay-invoice-input")) {
        $("pay-invoice-input").onchange = (e) => { selectedFeeInvoiceId = e.target.value; renderPage(); };
      }
      if ($("fill-due-btn")) {
        $("fill-due-btn").onclick = () => { $("pay-amount-input").value = selectedInvoiceDue; };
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
        if (!Number.isFinite(amt) || amt <= 0 || (selectedInvoice && amt > selectedInvoiceDue)) {
          toast(selectedInvoice ? `Enter an amount from ৳1 to ${fmtCurrency(selectedInvoiceDue)} for this invoice.` : "Enter a valid payment amount.", "error");
          return;
        }
        const now = new Date();
        const paidAt = formatLocalDate(now);
        const rcpt = {
          id: "pay-" + Date.now(),
          receiptNumber: `RCPT-${now.getFullYear()}-${String(Date.now()).slice(-8)}`,
          studentName: st.fullName,
          ...(selectedInvoice ? { invoiceId: selectedInvoice.id, invoiceNumber: selectedInvoice.invoiceNumber } : { allocation: "unallocated_advance" }),
          amount: amt,
          channel: ch,
          status: "completed",
          paidAt,
        };
        db.payments.unshift(rcpt);
        if (selectedInvoice) {
          selectedInvoice.paidAmount += amt;
          selectedInvoice.status = selectedInvoice.paidAmount >= selectedInvoice.netAmount ? "paid" : "partially_paid";
        }
        const account = ({ cash: "cash", card: "bank", bank_slip: "bank", mobile: "mobile_wallet" })[ch] || "cash";
        recordLedgerEntry({
          date: paidAt,
          direction: "income",
          account,
          description: `Fee Receipt ${rcpt.receiptNumber}`,
          amount: amt,
        });
        recordAuditEvent("Fee payment recorded", `${rcpt.receiptNumber} · ${st.fullName}`);
        lastReceipt = rcpt;
        toast(`Payment of ${fmtCurrency(amt)} recorded`);
        renderPage();
      };
      return;
    }

    if (currentRoute === "/dashboard/fees/invoices") {
      const selfStu = policy.selfStudentId ? db.students.find((s) => s.id === policy.selfStudentId) : null;
      const scopedInvs = selfStu ? db.invoices.filter((i) => i.studentId === selfStu.id) : db.invoices;
      const canGenerate = ["admin", "accountant"].includes(currentUser.roleId);
      return renderCrudTable({
        eyebrow: "Finance",
        title: "Fee Invoices",
        desc: selfStu ? `Billing invoices for ${selfStu.fullName}.` : "Student billing invoices and settlement progress.",
        rows: scopedInvs,
        extraActionsHtml: canGenerate
          ? `<button type="button" class="btn btn-primary btn-sm" id="generate-invoices-btn">${svgIcon("plus", 14)} Generate class invoices</button>`
          : "",
        columns: [
          { key: "invoiceNumber", label: "Invoice #", type: "mono" },
          { key: "studentName", label: "Student", type: "person", subKey: "period" },
          { key: "netAmount", label: "Net Amount", type: "currency" },
          { key: "paidAmount", label: "Settlement", type: "progress", maxKey: "netAmount" },
          { key: "status", label: "Status", type: "badge" },
        ],
        onMount: () => {
          if (!$("generate-invoices-btn")) return;
          $("generate-invoices-btn").onclick = () => {
            const activeFeeHeads = db.feeHeads.filter((item) => item.isActive && Number(item.amount) > 0);
            if (!activeFeeHeads.length) {
              toast("Add at least one active fee head before generating invoices.", "error");
              return;
            }
            const classesWithStudents = [...new Set(db.students.filter((student) => student.status === "active").map((student) => student.class))];
            if (!classesWithStudents.length) {
              toast("No active students are available for billing.", "error");
              return;
            }
            const currentSession = db.sessions.find((session) => session.isCurrent) || db.sessions[0];
            const today = formatLocalDate();
            const currentPeriod = today.slice(0, 7);
            openModal(
              "Generate class invoices",
              "Create one invoice per active student, using a snapshot of the selected fee heads. Existing invoices for the same student and period are skipped.",
              `<form id="invoice-generation-form" class="stack-sm">
                <div id="invoice-generation-fields">
                  <div class="field"><label for="invoice-class">Class</label><select id="invoice-class" name="className" required>${classesWithStudents.map((className) => `<option value="${esc(className)}">${esc(className)}</option>`).join("")}</select></div>
                  <div class="field"><label for="invoice-session">Academic session</label><select id="invoice-session" name="sessionName" required>${db.sessions.filter((session) => session.isActive).map((session) => `<option value="${esc(session.name)}" ${session.name === currentSession?.name ? "selected" : ""}>${esc(session.name)}${session.isCurrent ? " (Current)" : ""}</option>`).join("")}</select></div>
                  <div class="field"><label for="invoice-period">Billing period</label><input id="invoice-period" name="period" type="month" value="${esc(currentPeriod)}" required /></div>
                  <fieldset class="field"><legend>Fee heads included</legend>${activeFeeHeads.map((feeHead, index) => `<label class="row" for="invoice-fee-${index}" style="justify-content:space-between;"><span><input id="invoice-fee-${index}" type="checkbox" name="feeHeadIds" value="${esc(feeHead.id)}" checked /> ${esc(feeHead.name)}</span><strong>${fmtCurrency(feeHead.amount)}</strong></label>`).join("")}</fieldset>
                </div>
                <div id="invoice-generation-preview" class="card hidden" aria-live="polite"></div>
                <p id="invoice-generation-error" class="field-error hidden" role="alert"></p>
                <div class="row approval-actions"><button type="button" class="btn btn-outline" id="invoice-generation-cancel">Cancel</button><button type="button" class="btn btn-outline hidden" id="invoice-generation-back">Edit batch</button><button type="submit" class="btn btn-primary" id="invoice-generation-submit">Review invoice batch</button></div>
              </form>`,
              () => {
                $("invoice-generation-cancel").onclick = closeModal;
                let batchPreview = null;
                $("invoice-generation-back").onclick = () => {
                  batchPreview = null;
                  $("invoice-generation-fields").classList.remove("hidden");
                  $("invoice-generation-preview").classList.add("hidden");
                  $("invoice-generation-back").classList.add("hidden");
                  $("invoice-generation-submit").textContent = "Review invoice batch";
                  $("invoice-generation-error").classList.add("hidden");
                };
                $("invoice-generation-form").onsubmit = (event) => {
                  event.preventDefault();
                  const form = event.currentTarget;
                  if (!batchPreview && !form.reportValidity()) return;
                  if (!canGenerate || !["admin", "accountant"].includes(currentUser.roleId)) {
                    toast("Your role can no longer generate invoices.", "error");
                    closeModal();
                    return;
                  }
                  if (batchPreview) {
                    const billableStudents = db.students.filter((student) =>
                      batchPreview.studentIds.includes(student.id)
                      && student.status === "active"
                      && student.class === batchPreview.className
                      && !db.invoices.some((invoice) => invoice.studentId === student.id && invoice.period === batchPreview.period)
                    );
                    if (billableStudents.length !== batchPreview.studentIds.length) {
                      $("invoice-generation-fields").classList.remove("hidden");
                      $("invoice-generation-preview").classList.add("hidden");
                      $("invoice-generation-back").classList.add("hidden");
                      $("invoice-generation-submit").textContent = "Review invoice batch";
                      batchPreview = null;
                      $("invoice-generation-error").textContent = "The student roster or duplicate invoices changed. Review the batch again before generating.";
                      $("invoice-generation-error").classList.remove("hidden");
                      return;
                    }
                    let sequence = db.invoices.filter((invoice) => invoice.period === batchPreview.period).length + 1;
                    billableStudents.forEach((student) => {
                      const invoiceNumber = `INV-${batchPreview.period.replace("-", "")}-${String(sequence).padStart(3, "0")}`;
                      db.invoices.unshift({
                        id: `inv-${Date.now()}-${sequence}`,
                        invoiceNumber,
                        studentId: student.id,
                        studentName: student.fullName,
                        period: batchPreview.period,
                        sessionName: batchPreview.sessionName,
                        lineItems: batchPreview.feeHeads.map((feeHead) => ({ feeHeadId: feeHead.id, name: feeHead.name, amount: Number(feeHead.amount) })),
                        netAmount: batchPreview.amount,
                        paidAmount: 0,
                        status: "open",
                        issuedAt: today,
                      });
                      sequence += 1;
                    });
                    recordAuditEvent("fee_invoices_generated", `${billableStudents.length} invoices · ${batchPreview.className} · ${batchPreview.period} · ${money(batchPreview.amount)} each`);
                    closeModal();
                    toast(`${billableStudents.length} invoice(s) generated; ${batchPreview.skippedCount} duplicate(s) skipped.`);
                    renderPage();
                    return;
                  }
                  const values = Object.fromEntries(new FormData(form).entries());
                  const feeHeadIds = [...form.querySelectorAll("input[name='feeHeadIds']:checked")].map((input) => input.value);
                  const feeHeads = activeFeeHeads.filter((feeHead) => feeHeadIds.includes(feeHead.id));
                  const error = $("invoice-generation-error");
                  if (!feeHeads.length) {
                    error.textContent = "Select at least one fee head.";
                    error.classList.remove("hidden");
                    return;
                  }
                  const amount = feeHeads.reduce((sum, feeHead) => sum + Number(feeHead.amount), 0);
                  const studentsToBill = db.students.filter((student) => student.status === "active" && student.class === values.className);
                  const billableStudents = studentsToBill.filter((student) =>
                    !db.invoices.some((invoice) => invoice.studentId === student.id && invoice.period === values.period)
                  );
                  if (!billableStudents.length) {
                    error.textContent = studentsToBill.length
                      ? "Every active student in this class already has an invoice for the selected period."
                      : "No active students were found for the selected class.";
                    error.classList.remove("hidden");
                    return;
                  }
                  batchPreview = {
                    className: values.className,
                    sessionName: values.sessionName,
                    period: values.period,
                    studentIds: billableStudents.map((student) => student.id),
                    skippedCount: studentsToBill.length - billableStudents.length,
                    feeHeads: feeHeads.map((feeHead) => ({ id: feeHead.id, name: feeHead.name, amount: Number(feeHead.amount) })),
                    amount,
                  };
                  $("invoice-generation-fields").classList.add("hidden");
                  $("invoice-generation-preview").innerHTML = `<h3>Batch summary</h3><p>${billableStudents.length} active student(s) · ${esc(values.className)} · ${esc(values.sessionName)} · ${esc(values.period)}</p><ul>${batchPreview.feeHeads.map((feeHead) => `<li>${esc(feeHead.name)} — ${money(feeHead.amount)}</li>`).join("")}</ul><p><strong>${money(amount)} per student</strong> · ${money(amount * billableStudents.length)} total${batchPreview.skippedCount ? ` · ${batchPreview.skippedCount} duplicate(s) skipped` : ""}</p>`;
                  $("invoice-generation-preview").classList.remove("hidden");
                  $("invoice-generation-back").classList.remove("hidden");
                  $("invoice-generation-submit").textContent = `Generate ${billableStudents.length} invoice(s)`;
                  error.classList.add("hidden");
                };
              }
            );
          };
        },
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
        rowActions: (r) =>
          r.status === "pending"
            ? `<button type="button" class="btn btn-success btn-xs" data-request-kind="fee" data-request-id="${esc(r.id)}" data-request-decision="approved">Approve</button> <button type="button" class="btn btn-danger btn-xs" data-request-kind="fee" data-request-id="${esc(r.id)}" data-request-decision="rejected">Decline</button>`
            : `<span class="muted">Done</span>`,
      });
      main.querySelectorAll("[data-request-kind]").forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          confirmRequestDecision(b.dataset.requestKind, b.dataset.requestId, b.dataset.requestDecision);
        };
      });
      return;
    }

    if (currentRoute === "/dashboard/expenses") {
      const canRecord = ["admin", "accountant"].includes(currentUser.roleId);
      const canApprove = ["admin", "principal"].includes(currentUser.roleId);
      return renderCrudTable({
        eyebrow: "Finance",
        title: "Operating Expenses",
        desc: "Record campus spending, route vouchers for approval, and post approved disbursements to the ledger.",
        rows: db.expenses,
        columns: [
          { key: "voucher", label: "Voucher #", type: "mono" },
          { key: "date", label: "Date", type: "mono" },
          { key: "category", label: "Category", bold: true },
          { key: "description", label: "Description" },
          { key: "account", label: "Paid from", type: "badge" },
          { key: "amount", label: "Amount", type: "currency" },
          { key: "status", label: "Status", type: "badge" },
        ],
        createLabel: canRecord ? "New Expense Voucher" : null,
        submitLabel: "Submit for approval",
        createFields: [
          { name: "date", label: "Expense date", type: "date", required: true, value: formatLocalDate() },
          { name: "category", label: "Category", required: true, placeholder: "Maintenance" },
          { name: "description", label: "Purpose / payee", required: true },
          { name: "account", label: "Payment account", type: "select", required: true, options: ["cash", "bank"] },
          { name: "amount", label: "Amount (৳)", type: "number", required: true, min: 0.01, step: 0.01 },
        ],
        onCreate: (values) => {
          const amount = Number(values.amount);
          if (!Number.isFinite(amount) || amount <= 0) return "Enter an expense amount greater than zero.";
          if (!values.date || !values.account) return "Choose an expense date and payment account.";
          const sequence = db.expenses.length + 1;
          db.expenses.unshift({
            id: `exp-${Date.now()}`,
            voucher: `VCH-${values.date.replaceAll("-", "")}-${String(sequence).padStart(3, "0")}`,
            date: values.date,
            account: values.account,
            category: values.category.trim(),
            description: values.description.trim(),
            amount,
            status: "pending",
            submittedBy: currentRole.email || currentRole.name,
          });
          recordAuditEvent("expense_voucher_submitted", `Expense voucher VCH-${values.date.replaceAll("-", "")}-${String(sequence).padStart(3, "0")} submitted for approval`);
        },
        rowActions: (expense) => expense.status === "pending"
          ? canApprove && expense.submittedBy !== (currentRole.email || currentRole.name)
            ? `<button class="btn btn-primary btn-sm" data-expense-action="approve" data-id="${esc(expense.id)}">Approve &amp; post</button><button class="btn btn-secondary btn-sm" data-expense-action="reject" data-id="${esc(expense.id)}">Reject</button>`
            : `<span class="badge badge-amber">${canApprove ? "Awaiting independent approval" : "Awaiting approval"}</span>`
          : `<span class="muted">${expense.status === "posted" ? "Posted to ledger" : esc(expense.status)}</span>`,
        onMount: (root) => {
          root.querySelectorAll("[data-expense-action='approve']").forEach((button) => {
            button.addEventListener("click", () => {
              const expense = db.expenses.find((item) => item.id === button.dataset.id);
              if (!expense || expense.status !== "pending") return;
              openModal(
                "Approve expense voucher?",
                `Post ${expense.voucher} for ${money(expense.amount)} to the ${expense.account} ledger? This will record a disbursement and cannot be edited here.`,
                `<div class="row approval-actions"><button type="button" class="btn btn-outline" id="expense-approve-cancel">Keep pending</button><button type="button" class="btn btn-primary" id="expense-approve-confirm">Approve &amp; post</button></div>`,
                () => {
                  $("expense-approve-cancel").onclick = closeModal;
                  $("expense-approve-confirm").onclick = () => {
                    if (!canApprove || expense.status !== "pending" || expense.submittedBy === (currentRole.email || currentRole.name)) {
                      closeModal();
                      toast("This voucher was already updated or requires approval by another authorized user.", "error");
                      return;
                    }
                    expense.status = "posted";
                    expense.approvedBy = currentRole.email || currentRole.name;
                    recordLedgerEntry({
                      account: expense.account,
                      direction: "expense",
                      description: `Expense ${expense.voucher}: ${expense.description}`,
                      amount: expense.amount,
                      date: expense.date,
                    });
                    recordAuditEvent("expense_voucher_posted", `${expense.voucher} approved and posted to ${expense.account}`);
                    closeModal();
                    toast("Expense approved and posted to the ledger.");
                    renderPage();
                  };
                }
              );
            });
          });
          root.querySelectorAll("[data-expense-action='reject']").forEach((button) => {
            button.addEventListener("click", () => {
              const expense = db.expenses.find((item) => item.id === button.dataset.id);
              if (!expense || expense.status !== "pending") return;
              openModal(
                "Reject expense voucher?",
                `Return ${expense.voucher} to the submitter with a correction reason.`,
                `<form id="expense-rejection-form" class="stack-sm"><div class="field"><label for="expense-rejection-reason">Reason for rejection</label><textarea id="expense-rejection-reason" required placeholder="Explain what needs correction"></textarea></div><p id="expense-rejection-error" class="field-error hidden" role="alert"></p><div class="row approval-actions"><button type="button" class="btn btn-outline" id="expense-reject-cancel">Keep pending</button><button type="submit" class="btn btn-danger">Reject voucher</button></div></form>`,
                () => {
                  $("expense-reject-cancel").onclick = closeModal;
                  $("expense-rejection-form").onsubmit = (event) => {
                    event.preventDefault();
                    const reason = $("expense-rejection-reason").value.trim();
                    if (!canApprove || expense.status !== "pending" || expense.submittedBy === (currentRole.email || currentRole.name)) {
                      closeModal();
                      toast("This voucher was already updated or requires review by another authorized user.", "error");
                      return;
                    }
                    if (!reason) {
                      $("expense-rejection-error").textContent = "Enter a reason so the submitter knows what to correct.";
                      $("expense-rejection-error").classList.remove("hidden");
                      $("expense-rejection-reason").focus();
                      return;
                    }
                    expense.status = "rejected";
                    expense.rejectionReason = reason;
                    expense.rejectedBy = currentRole.email || currentRole.name;
                    recordAuditEvent("expense_voucher_rejected", `${expense.voucher} rejected: ${reason}`);
                    closeModal();
                    toast("Expense voucher rejected with a correction reason.");
                    renderPage();
                  };
                }
              );
            });
          });
        },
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
      renderCrudTable({
        eyebrow: "Communication",
        title: "Notices & Circulars",
        desc: "Draft, publish, and withdraw school portal notices. External email and SMS delivery is not connected.",
        rows: db.notices,
        columns: [
          { key: "title", label: "Announcement", bold: true },
          { key: "audience", label: "Audience", type: "badge" },
          { key: "status", label: "Status", type: "badge" },
          { key: "body", label: "Message" },
        ],
        createLabel: policy.canManageNotices ? "Draft Notice" : null,
        createFields: [
          { name: "title", label: "Title", required: true },
          { name: "audience", label: "Audience", type: "select", options: ["all", "staff", "students", "guardians"] },
          { name: "body", label: "Message", type: "textarea", required: true },
        ],
        onCreate: (values) => {
          if (db.notices.some((notice) => notice.title.trim().toLowerCase() === values.title.trim().toLowerCase() && notice.status === "draft")) {
            return "A draft notice with this title already exists.";
          }
          db.notices.unshift({ id: `not-${Date.now()}`, ...values, title: values.title.trim(), status: "draft" });
        },
        editFields: [
          { name: "title", label: "Title", required: true },
          { name: "audience", label: "Audience", type: "select", options: ["all", "staff", "students", "guardians"], required: true },
          { name: "body", label: "Message", type: "textarea", required: true },
        ],
        onUpdate: (notice, values) => {
          Object.assign(notice, values, { title: values.title.trim() });
          return null;
        },
        rowActions: (notice) => notice.status === "draft"
          ? `<button type="button" class="btn btn-primary btn-xs" data-publish-notice="${esc(notice.id)}">Publish</button>`
          : `<button type="button" class="btn btn-outline btn-xs" data-unpublish-notice="${esc(notice.id)}">Withdraw</button>`,
        onMount: () => {
          main.querySelectorAll("[data-publish-notice]").forEach((button) => {
            button.onclick = (event) => {
              event.stopPropagation();
              const notice = db.notices.find((item) => item.id === button.dataset.publishNotice);
              if (!notice || notice.status !== "draft") return;
              const recipientCount = notice.audience === "all"
                ? db.students.filter((student) => student.status === "active").length + db.staff.filter((staff) => staff.status === "active").length + db.guardians.length
                : notice.audience === "students"
                  ? db.students.filter((student) => student.status === "active").length
                  : notice.audience === "staff"
                    ? db.staff.filter((staff) => staff.status === "active").length
                    : db.guardians.length;
              openModal(
                "Publish school notice",
                "Review the portal audience before publishing.",
                `<div class="stack-sm"><p><strong>${esc(notice.title)}</strong></p><p>${esc(notice.body)}</p><p class="muted">Audience: ${esc(notice.audience)} · ${recipientCount} demo records. This publishes in the portal only; no email or SMS will be sent.</p><div class="row approval-actions"><button type="button" class="btn btn-outline" id="notice-publish-cancel">Keep draft</button><button type="button" class="btn btn-primary" id="notice-publish-confirm">Publish notice</button></div></div>`,
                () => {
                  $("notice-publish-cancel").onclick = closeModal;
                  $("notice-publish-confirm").onclick = () => {
                    notice.status = "published";
                    notice.publishedAt = formatLocalDate();
                    db.commLogs.unshift({
                      id: `cl-${Date.now()}`,
                      channel: "in_app",
                      recipient: `${notice.audience} audience (${recipientCount} demo records)`,
                      subject: notice.title,
                      status: "published",
                      sentAt: new Date().toLocaleString(),
                    });
                    recordAuditEvent("School notice published", `${notice.title} · ${notice.audience}`);
                    closeModal();
                    toast("Notice published to the school portal.");
                    renderPage();
                  };
                }
              );
            };
          });
          main.querySelectorAll("[data-unpublish-notice]").forEach((button) => {
            button.onclick = (event) => {
              event.stopPropagation();
              const notice = db.notices.find((item) => item.id === button.dataset.unpublishNotice);
              if (!notice || notice.status !== "published") return;
              openModal(
                "Withdraw published notice",
                "The notice will no longer appear on the public school home page.",
                `<div class="stack-sm"><p>Withdraw <strong>${esc(notice.title)}</strong>?</p><div class="row approval-actions"><button type="button" class="btn btn-outline" id="notice-withdraw-cancel">Keep published</button><button type="button" class="btn btn-danger" id="notice-withdraw-confirm">Withdraw notice</button></div></div>`,
                () => {
                  $("notice-withdraw-cancel").onclick = closeModal;
                  $("notice-withdraw-confirm").onclick = () => {
                    notice.status = "draft";
                    delete notice.publishedAt;
                    recordAuditEvent("School notice withdrawn", notice.title);
                    closeModal();
                    toast("Notice withdrawn and returned to drafts.");
                    renderPage();
                  };
                }
              );
            };
          });
        },
      });
      return;
    }

    if (currentRoute === "/dashboard/communication/log") {
      renderCrudTable({
        eyebrow: "Communication",
        title: "Delivery Log",
        desc: "Review delivery history and simulate a message to demo recipients. External email and SMS delivery is not connected.",
        rows: db.commLogs,
        columns: [
          { key: "channel", label: "Channel", type: "badge" },
          { key: "recipient", label: "Recipient", type: "mono" },
          { key: "subject", label: "Subject", bold: true },
          { key: "status", label: "Delivery", type: "badge" },
          { key: "sentAt", label: "Dispatched At", type: "mono" },
        ],
        extraActionsHtml: canManageRoute(currentRole.id, currentRoute)
          ? `<button type="button" class="btn btn-primary btn-sm" id="compose-demo-message">${svgIcon("plus", 14)} Compose demo message</button>`
          : "",
        onMount: () => {
          if (!$("compose-demo-message")) return;
          $("compose-demo-message").onclick = () => openModal(
            "Compose demo message",
            "Preview only: this records simulated deliveries and never contacts real recipients.",
            `<form id="compose-demo-form" class="stack-sm">
              <div class="field"><label for="demo-channel">Channel</label><select id="demo-channel" name="channel" required><option value="email">Email</option><option value="sms">SMS</option></select></div>
              <div class="field"><label for="demo-recipient">Recipient(s), comma-separated</label><input id="demo-recipient" name="recipients" placeholder="guardian@example.com" required /></div>
              <div class="field"><label for="demo-subject">Subject / title</label><input id="demo-subject" name="subject" required /></div>
              <div class="field"><label for="demo-body">Message</label><textarea id="demo-body" name="body" required></textarea></div>
              <p id="demo-message-error" class="field-error hidden" role="alert"></p>
              <div class="row approval-actions"><button type="button" class="btn btn-outline" id="demo-message-cancel">Cancel</button><button type="submit" class="btn btn-primary">Simulate delivery</button></div>
            </form>`,
            () => {
              $("demo-message-cancel").onclick = closeModal;
              $("compose-demo-form").onsubmit = (event) => {
                event.preventDefault();
                const form = event.currentTarget;
                if (!form.reportValidity()) return;
                const values = Object.fromEntries(new FormData(form).entries());
                const recipients = values.recipients.split(",").map((recipient) => recipient.trim()).filter(Boolean);
                const validRecipient = values.channel === "email"
                  ? (recipient) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)
                  : (recipient) => /^\+?[0-9 ()-]{7,20}$/.test(recipient) && recipient.replace(/\D/g, "").length >= 7;
                const errorMessage = !recipients.length
                  ? "Enter at least one recipient."
                  : recipients.some((recipient) => !validRecipient(recipient))
                    ? `Check the ${values.channel === "email" ? "email" : "mobile number"} format for each recipient.`
                    : null;
                if (errorMessage) {
                  const error = $("demo-message-error");
                  error.textContent = errorMessage;
                  error.classList.remove("hidden");
                  error.focus();
                  return;
                }
                const timestamp = new Date().toLocaleString();
                recipients.forEach((recipient) => {
                  db.commLogs.unshift({
                    id: `cl-${Date.now()}-${db.commLogs.length}`,
                    channel: values.channel,
                    recipient,
                    subject: values.subject.trim(),
                    body: values.body.trim(),
                    status: "simulated",
                    sentAt: timestamp,
                  });
                });
                recordAuditEvent("Demo message delivery simulated", `${values.channel} · ${recipients.length} recipient(s)`);
                closeModal();
                toast(`${recipients.length} simulated delivery record(s) added; no message was sent.`);
                renderPage();
              };
            }
          );
        },
      });
      return;
    }

    if (currentRoute === "/dashboard/communication/templates") {
      renderCrudTable({
        eyebrow: "Communication",
        title: "Notification Templates",
        desc: "Manage reusable messages and preview simulated delivery. No email or SMS is sent from this demo.",
        rows: db.templates,
        columns: [
          { key: "event", label: "Trigger Event", type: "mono" },
          { key: "channel", label: "Channel", type: "badge" },
          { key: "subject", label: "Subject Line", bold: true },
          { key: "isActive", label: "Enabled", type: "bool" },
        ],
        createLabel: canManageRoute(currentRole.id, currentRoute) ? "New Template" : null,
        createFields: [
          { name: "event", label: "Trigger event", type: "select", options: ["invoice.issued", "results.published", "attendance.absent", "notice.published"], required: true },
          { name: "channel", label: "Delivery channel", type: "select", options: ["email", "sms"], required: true },
          { name: "subject", label: "Subject / message title", required: true },
          { name: "body", label: "Message body", type: "textarea", required: true },
        ],
        onCreate: (values) => {
          if (db.templates.some((template) => template.event === values.event && template.channel === values.channel)) {
            return `A ${values.channel} template already exists for ${values.event}. Edit the existing template instead.`;
          }
          db.templates.push({ id: `tpl-${Date.now()}`, ...values, isActive: true });
        },
        editFields: [
          { name: "event", label: "Trigger event", type: "select", options: ["invoice.issued", "results.published", "attendance.absent", "notice.published"], required: true },
          { name: "channel", label: "Delivery channel", type: "select", options: ["email", "sms"], required: true },
          { name: "subject", label: "Subject / message title", required: true },
          { name: "body", label: "Message body", type: "textarea", required: true },
          { name: "isActive", label: "Enabled", type: "boolean", required: true },
        ],
        onUpdate: (template, values) => {
          if (db.templates.some((item) => item.id !== template.id && item.event === values.event && item.channel === values.channel)) {
            return `A ${values.channel} template already exists for ${values.event}.`;
          }
          Object.assign(template, values);
          return null;
        },
        rowActions: (template) => `<button type="button" class="btn btn-outline btn-xs" data-preview-template="${esc(template.id)}">Preview</button><button type="button" class="btn btn-outline btn-xs" data-test-template="${esc(template.id)}" ${template.isActive ? "" : "disabled"}>Simulate test</button>`,
        onMount: () => {
          const sampleValues = {
            guardian_name: "Tariq Rahman",
            student_name: "Ayaan Rahman",
            invoice_number: "INV-DEMO-001",
            amount_due: "৳5,500",
          };
          const renderTemplateBody = (template) => template.body.replace(/\{\{([a-z_]+)\}\}/g, (match, key) => sampleValues[key] || match);
          main.querySelectorAll("[data-preview-template]").forEach((button) => {
            button.onclick = (event) => {
              event.stopPropagation();
              const template = db.templates.find((item) => item.id === button.dataset.previewTemplate);
              if (!template) return;
              openModal(
                `Preview · ${template.subject}`,
                `${template.event} · ${template.channel} · sample values`,
                `<div class="card stack-sm"><strong>${esc(template.subject)}</strong><p>${esc(renderTemplateBody(template))}</p><p class="muted">Preview uses sample data. No message is sent.</p></div>`,
                () => $("modal-close").focus()
              );
            };
          });
          main.querySelectorAll("[data-test-template]").forEach((button) => {
            button.onclick = (event) => {
              event.stopPropagation();
              const template = db.templates.find((item) => item.id === button.dataset.testTemplate);
              if (!template?.isActive) return;
              db.commLogs.unshift({
                id: `cl-${Date.now()}`,
                channel: template.channel,
                recipient: "demo-recipient@example.com",
                subject: template.subject,
                status: "simulated",
                sentAt: new Date().toLocaleString(),
              });
              recordAuditEvent("Notification test delivery simulated", `${template.event} · ${template.channel}`);
              toast("Test delivery added to the log; no message was sent.");
              renderPage();
            };
          });
        },
      });
      return;
    }

    // ADMIN & SETTINGS
    if (currentRoute === "/dashboard/admin/users") {
      renderCrudTable({
        eyebrow: "Administration",
        title: "User Accounts",
        desc: "Preview school roles and demo invitations. Real identity provisioning is not connected.",
        rows: db.users,
        columns: [
          { key: "name", label: "User", type: "person", subKey: "email" },
          { key: "email", label: "Work Email", type: "mono" },
          { key: "role", label: "Assigned Role", type: "badge" },
          { key: "status", label: "Status", type: "badge" },
        ],
        createLabel: canManageRoute(currentRole.id, currentRoute) ? "Invite User" : null,
        createFields: [
          { name: "name", label: "Full name", required: true },
          { name: "email", label: "School email", type: "email", required: true },
          { name: "role", label: "Role", type: "select", options: window.MOCK_ROLES.filter((role) => role.id !== "super_admin").map((role) => role.id), required: true },
        ],
        onCreate: (values) => {
          const email = values.email.trim().toLowerCase();
          if (db.users.some((user) => user.email.trim().toLowerCase() === email)) return "A school user already uses this email address.";
          if (!window.MOCK_ROLES.some((role) => role.id === values.role)) return "Choose an available school role.";
          db.users.push({
            id: `u-${Date.now()}`,
            name: values.name.trim(),
            email,
            role: values.role,
            status: "invited",
            invitationStatus: "not_sent",
          });
        },
        editFields: [
          { name: "name", label: "Full name", required: true },
          { name: "email", label: "School email", type: "email", required: true },
          { name: "role", label: "Role", type: "select", options: window.MOCK_ROLES.filter((role) => role.id !== "super_admin").map((role) => role.id), required: true },
        ],
        onUpdate: (displayUser, values) => {
          const user = db.users.find((item) => item.id === displayUser.id);
          if (!user) return "This user record no longer exists.";
          const email = values.email.trim().toLowerCase();
          if (db.users.some((item) => item.id !== user.id && item.email.trim().toLowerCase() === email)) return "A school user already uses this email address.";
          if (!window.MOCK_ROLES.some((role) => role.id === values.role)) return "Choose an available school role.";
          Object.assign(user, values, { name: values.name.trim(), email });
          return null;
        },
        rowActions: (user) => user.status === "invited"
          ? `<button type="button" class="btn btn-outline btn-xs" data-send-user-invite="${esc(user.id)}">Simulate invite</button>`
          : user.status === "active"
            ? `<button type="button" class="btn btn-danger btn-xs" data-disable-user="${esc(user.id)}">Deactivate</button>`
            : `<span class="muted">Access inactive</span>`,
        onMount: () => {
          main.querySelectorAll("[data-send-user-invite]").forEach((button) => {
            button.onclick = (event) => {
              event.stopPropagation();
              const user = db.users.find((item) => item.id === button.dataset.sendUserInvite);
              if (!user || user.status !== "invited") return;
              user.invitationStatus = "simulated";
              user.invitationSentAt = formatLocalDate();
              db.commLogs.unshift({
                id: `cl-${Date.now()}`,
                channel: "email",
                recipient: user.email,
                subject: "School account invitation (demo)",
                status: "simulated",
                sentAt: new Date().toLocaleString(),
              });
              recordAuditEvent("Demo user invitation simulated", `${user.email} · ${user.role}`);
              toast(`Demo invitation recorded for ${user.email}; no email was sent.`);
              renderPage();
            };
          });
          main.querySelectorAll("[data-disable-user]").forEach((button) => {
            button.onclick = (event) => {
              event.stopPropagation();
              const user = db.users.find((item) => item.id === button.dataset.disableUser);
              if (!user || user.status !== "active") return;
              openModal(
                "Deactivate demo user",
                "This removes the account from the active user list in this browser preview.",
                `<div class="stack-sm"><p>Deactivate <strong>${esc(user.name)}</strong> (${esc(user.email)})?</p><div class="row approval-actions"><button type="button" class="btn btn-outline" id="user-disable-cancel">Cancel</button><button type="button" class="btn btn-danger" id="user-disable-confirm">Deactivate demo access</button></div></div>`,
                () => {
                  $("user-disable-cancel").onclick = closeModal;
                  $("user-disable-confirm").onclick = () => {
                    user.status = "inactive";
                    recordAuditEvent("Demo user deactivated", user.email);
                    closeModal();
                    toast(`Demo access deactivated for ${user.email}.`);
                    renderPage();
                  };
                }
              );
            };
          });
        },
      });
      return;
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
        canEditRows: false,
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
          <div class="portal-preview-body">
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
            <div style="padding:32px 0 26px;max-width:640px;">
              <span style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#ea580c;">Academic Session 2026–2027</span>
              <h1 style="margin:8px 0 12px;font-size:clamp(22px,4vw,32px);line-height:1.15;color:#0f172a;">${esc(db.school.tagline)}</h1>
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
      const canManageDomains = canManageRoute(currentRole.id, currentRoute);
      return renderCrudTable({
        eyebrow: "Workspace Configuration",
        title: "Custom Domains",
        desc: "Manage school hostnames. DNS and SSL actions below are simulated in this browser demo; they do not contact a DNS provider or issue certificates.",
        rows: db.domains,
        columns: [
          { key: "domain", label: "Domain Host", type: "mono" },
          { key: "status", label: "Demo verification", type: "badge" },
          { key: "isPrimary", label: "Primary Host", type: "bool" },
        ],
        canEditRows: false,
        createLabel: canManageDomains ? "Add Domain" : null,
        createFields: [{ name: "domain", label: "Domain", placeholder: "erp.myschool.edu", required: true }],
        onCreate: (values) => {
          const domain = values.domain.trim().toLowerCase();
          if (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) {
            return "Enter a hostname only, such as erp.myschool.edu. Do not include a scheme, port, path, or wildcard.";
          }
          if (db.domains.some((item) => item.domain.toLowerCase() === domain)) return "That hostname is already in this school workspace.";
          db.domains.push({
            id: `dom-${Date.now()}`,
            domain,
            status: "pending",
            isPrimary: false,
            verificationToken: `school-verify-${Date.now().toString(36)}`,
            cnameTarget: `${db.school.slug}.school-erp.example`,
          });
          recordAuditEvent("custom_domain_added", domain);
        },
        rowActions: (domain) => {
          if (!canManageDomains) return "";
          if (domain.status === "pending") return `<button type="button" class="btn btn-outline btn-xs" data-domain-action="verify" data-id="${esc(domain.id)}">Review setup</button>`;
          if (domain.status === "verified" && !domain.isPrimary) return `<button type="button" class="btn btn-outline btn-xs" data-domain-action="primary" data-id="${esc(domain.id)}">Set primary</button>`;
          return domain.isPrimary ? `<span class="badge badge-green">Primary</span>` : `<span class="muted">Verified</span>`;
        },
        onMount: (root) => {
          root.querySelectorAll("[data-domain-action='verify']").forEach((button) => {
            button.onclick = () => {
              const domain = db.domains.find((item) => item.id === button.dataset.id);
              if (!canManageDomains || !domain || domain.status !== "pending") return;
              domain.verificationToken ||= `school-verify-${Date.now().toString(36)}`;
              domain.cnameTarget ||= `${db.school.slug}.school-erp.example`;
              openModal(
                "Review domain setup",
                "The following DNS values are demo placeholders. This button will simulate verification only; connect a DNS provider before using a real school domain.",
                `<div class="stack-sm"><p><strong>Hostname</strong><br><span class="code-pill">${esc(domain.domain)}</span></p><p><strong>Demo CNAME target</strong><br><span class="code-pill">${esc(domain.cnameTarget)}</span></p><p><strong>Demo TXT token</strong><br><span class="code-pill">${esc(domain.verificationToken)}</span></p><div class="row approval-actions"><button type="button" class="btn btn-outline" id="domain-verify-cancel">Cancel</button><button type="button" class="btn btn-primary" id="domain-verify-confirm">Simulate successful check</button></div></div>`,
                () => {
                  $("domain-verify-cancel").onclick = closeModal;
                  $("domain-verify-confirm").onclick = () => {
                    if (!canManageDomains || domain.status !== "pending") {
                      closeModal();
                      toast("This domain was already updated or your role can no longer manage it.", "error");
                      return;
                    }
                    domain.status = "verified";
                    domain.sslStatus = "demo_issued";
                    domain.verifiedAt = formatLocalDate();
                    recordAuditEvent("custom_domain_demo_verified", domain.domain);
                    closeModal();
                    toast("Demo domain marked verified. No external DNS or SSL check was performed.");
                    renderPage();
                  };
                }
              );
            };
          });
          root.querySelectorAll("[data-domain-action='primary']").forEach((button) => {
            button.onclick = () => {
              const domain = db.domains.find((item) => item.id === button.dataset.id);
              if (!canManageDomains || !domain || domain.status !== "verified") return;
              openModal(
                "Set primary school domain?",
                `Make ${domain.domain} the primary hostname in this local demo?`,
                `<div class="row approval-actions"><button type="button" class="btn btn-outline" id="domain-primary-cancel">Cancel</button><button type="button" class="btn btn-primary" id="domain-primary-confirm">Set as primary</button></div>`,
                () => {
                  $("domain-primary-cancel").onclick = closeModal;
                  $("domain-primary-confirm").onclick = () => {
                    if (!canManageDomains || domain.status !== "verified") {
                      closeModal();
                      toast("Only a verified demo domain can be made primary.", "error");
                      return;
                    }
                    db.domains.forEach((item) => { item.isPrimary = item.id === domain.id; });
                    recordAuditEvent("custom_domain_demo_primary_changed", domain.domain);
                    closeModal();
                    toast("Primary domain updated in the local demo.");
                    renderPage();
                  };
                }
              );
            };
          });
        },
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
      if (currentRole.id === "admin" || currentRole.id === "super_admin") {
        main.insertAdjacentHTML("beforeend", `
          <div class="card stack-sm" style="margin-top:18px;">
            <strong>Reset pitch demo</strong>
            <p class="muted">Restore the seeded school data in this browser. Export a backup first if you need to keep your demo changes.</p>
            <button class="btn btn-danger btn-sm" id="reset-demo-data">Reset browser demo data</button>
          </div>`);
        $("reset-demo-data").onclick = () => openModal(
          "Reset browser demo data",
          "This removes saved changes from this browser and restores the original sample school records.",
          `<div class="stack-sm">
            <p>This action cannot be undone. Download a JSON backup first if you need to keep your current demo changes.</p>
            <div class="row approval-actions">
              <button type="button" class="btn btn-outline" id="reset-demo-cancel">Cancel</button>
              <button type="button" class="btn btn-danger" id="reset-demo-confirm">Reset and reload</button>
            </div>
          </div>`,
          () => {
            $("reset-demo-cancel").onclick = closeModal;
            $("reset-demo-confirm").onclick = () => {
              try {
                window.localStorage.removeItem(DB_STORAGE_KEY);
                window.location.reload();
              } catch (error) {
                console.error("Could not reset the browser's saved school demo data.", error);
                toast("The saved demo data could not be reset in this browser.", "error");
                closeModal();
              }
            };
          }
        );
      }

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
