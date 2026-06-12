const STORAGE_KEY = "nova_gym_manager_v1";
const LOGIN_KEY = "nova_gym_manager_logged_in";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

const todayISO = () => new Date().toISOString().slice(0, 10);
const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value + (value.length === 10 ? "T00:00:00" : ""));
  return date.toLocaleDateString("en-LK", { year: "numeric", month: "short", day: "numeric" });
};
const formatDateTime = (value) => {
  if (!value) return "-";
  return new Date(value).toLocaleString("en-LK", { dateStyle: "medium", timeStyle: "short" });
};
const money = (amount) => {
  const currency = state.settings.currency || "LKR";
  return `${currency} ${Number(amount || 0).toLocaleString("en-LK")}`;
};
const uid = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const daysBetween = (dateA, dateB) => Math.ceil((new Date(dateB) - new Date(dateA)) / 86400000);
const addDays = (date, days) => {
  const d = new Date(date + "T00:00:00");
  d.setDate(d.getDate() + Number(days || 0));
  return d.toISOString().slice(0, 10);
};

let state = loadState();
let selectedCheckinMemberId = null;
let attendanceFilter = { from: todayISO(), to: todayISO() };
let reportFilter = { from: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10), to: todayISO() };

function defaultState() {
  const today = todayISO();
  return {
    settings: {
      gymName: "FitCore Pro Gym",
      email: "hello@fitcoregym.lk",
      phone: "+94 71 234 5678",
      address: "Colombo, Sri Lanka",
      currency: "LKR"
    },
    packages: [
      {
        id: "PKG-MONTHLY",
        name: "Monthly Fitness",
        duration: 30,
        price: 6500,
        type: "General Fitness",
        features: "Full gym access, cardio area, basic trainer support"
      },
      {
        id: "PKG-QUARTER",
        name: "Quarterly Power",
        duration: 90,
        price: 17500,
        type: "General Fitness",
        features: "3 months access, priority workout plan, cardio + strength zone"
      },
      {
        id: "PKG-PT",
        name: "Personal Training",
        duration: 30,
        price: 22000,
        type: "Personal Training",
        features: "One-to-one trainer sessions, custom plan, progress tracking"
      }
    ],
    members: [
      {
        id: "MEM-1001",
        name: "Nuwan Perera",
        phone: "0712345678",
        email: "nuwan@example.com",
        gender: "Male",
        packageId: "PKG-MONTHLY",
        joinDate: today,
        expiryDate: addDays(today, 28),
        status: "active",
        emergency: "0771112222",
        notes: "Morning member"
      },
      {
        id: "MEM-1002",
        name: "Tharushi Fernando",
        phone: "0779876543",
        email: "tharushi@example.com",
        gender: "Female",
        packageId: "PKG-QUARTER",
        joinDate: addDays(today, -25),
        expiryDate: addDays(today, 65),
        status: "active",
        emergency: "0765558888",
        notes: "Prefers evening sessions"
      },
      {
        id: "MEM-1003",
        name: "Dilshan Silva",
        phone: "0753334444",
        email: "dilshan@example.com",
        gender: "Male",
        packageId: "PKG-MONTHLY",
        joinDate: addDays(today, -45),
        expiryDate: addDays(today, -2),
        status: "expired",
        emergency: "",
        notes: "Renewal required"
      }
    ],
    payments: [
      {
        id: "PAY-10001",
        invoiceNo: "INV-10001",
        memberId: "MEM-1001",
        packageId: "PKG-MONTHLY",
        date: today,
        method: "Cash",
        amount: 6500,
        discount: 0,
        status: "paid",
        notes: "Monthly renewal"
      },
      {
        id: "PAY-10002",
        invoiceNo: "INV-10002",
        memberId: "MEM-1002",
        packageId: "PKG-QUARTER",
        date: addDays(today, -7),
        method: "Card",
        amount: 17500,
        discount: 1000,
        status: "paid",
        notes: "Quarterly package"
      },
      {
        id: "PAY-10003",
        invoiceNo: "INV-10003",
        memberId: "MEM-1003",
        packageId: "PKG-MONTHLY",
        date: addDays(today, -38),
        method: "Cash",
        amount: 6500,
        discount: 0,
        status: "paid",
        notes: "Previous payment"
      }
    ],
    attendance: [
      {
        id: "ATT-1001",
        memberId: "MEM-1001",
        datetime: new Date().toISOString(),
        status: "present"
      },
      {
        id: "ATT-1002",
        memberId: "MEM-1002",
        datetime: new Date(Date.now() - 3600000).toISOString(),
        status: "present"
      },
      {
        id: "ATT-1003",
        memberId: "MEM-1002",
        datetime: new Date(Date.now() - 86400000 * 2).toISOString(),
        status: "present"
      }
    ]
  };
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (error) {
    console.error(error);
  }
  const fresh = defaultState();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  return fresh;
}

function saveState() {
  syncMemberStatuses();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function syncMemberStatuses() {
  const today = todayISO();
  state.members.forEach(member => {
    if (member.status !== "frozen") {
      member.status = member.expiryDate < today ? "expired" : "active";
    }
  });
}

function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => el.classList.remove("show"), 2600);
}

function getPackage(id) {
  return state.packages.find(pkg => pkg.id === id);
}

function getMember(id) {
  return state.members.find(member => member.id === id);
}

function nextMemberId() {
  const nums = state.members.map(m => Number(String(m.id).replace(/\D/g, ""))).filter(Boolean);
  return `MEM-${Math.max(1000, ...nums) + 1}`;
}

function nextInvoiceNo() {
  const nums = state.payments.map(p => Number(String(p.invoiceNo || "").replace(/\D/g, ""))).filter(Boolean);
  return `INV-${Math.max(10000, ...nums) + 1}`;
}

function init() {
  $("#todayText").textContent = new Date().toLocaleDateString("en-LK", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  $("#loginForm").addEventListener("submit", handleLogin);
  $("#logoutBtn").addEventListener("click", logout);
  $("#menuBtn").addEventListener("click", () => $(".sidebar").classList.toggle("open"));

  $$("#sideNav .nav-item").forEach(btn => {
    btn.addEventListener("click", () => openPage(btn.dataset.page));
  });

  $("#quickMemberBtn").addEventListener("click", () => openMemberModal());
  $("#quickCheckInBtn").addEventListener("click", () => openPage("attendance"));
  $("#addMemberBtn").addEventListener("click", () => openMemberModal());
  $("#addPackageBtn").addEventListener("click", () => openPackageModal());
  $("#addPaymentBtn").addEventListener("click", () => openPaymentModal());

  $("#memberForm").addEventListener("submit", saveMember);
  $("#packageForm").addEventListener("submit", savePackage);
  $("#paymentForm").addEventListener("submit", savePayment);
  $("#settingsForm").addEventListener("submit", saveSettings);

  $$(".close-modal").forEach(btn => btn.addEventListener("click", () => closeModal(btn.dataset.close)));

  $("#memberSearch").addEventListener("input", renderMembers);
  $("#memberStatusFilter").addEventListener("change", renderMembers);
  $("#paymentSearch").addEventListener("input", renderPayments);
  $("#checkinSearch").addEventListener("input", renderCheckinResults);
  $("#markAttendanceBtn").addEventListener("click", markAttendance);
  $("#filterAttendanceBtn").addEventListener("click", () => {
    attendanceFilter = {
      from: $("#attendanceFrom").value || todayISO(),
      to: $("#attendanceTo").value || todayISO()
    };
    renderAttendance();
  });

  $("#generateReportBtn").addEventListener("click", () => {
    reportFilter = {
      from: $("#reportFrom").value || reportFilter.from,
      to: $("#reportTo").value || reportFilter.to
    };
    renderReports();
  });

  $("#exportMembersBtn").addEventListener("click", exportMembers);
  $("#exportPaymentsBtn").addEventListener("click", exportPayments);
  $("#exportAttendanceBtn").addEventListener("click", exportAttendance);
  $("#exportReportBtn").addEventListener("click", exportReportSummary);
  $("#backupBtn").addEventListener("click", downloadBackup);
  $("#restoreInput").addEventListener("change", restoreBackup);
  $("#resetDemoBtn").addEventListener("click", resetDemo);
  $("#refreshDashboardBtn").addEventListener("click", renderDashboard);
  $("#printInvoiceBtn").addEventListener("click", () => window.print());

  $("#paymentPackage").addEventListener("change", () => {
    const pkg = getPackage($("#paymentPackage").value);
    if (pkg) $("#paymentAmount").value = pkg.price;
  });

  $("#memberPackage").addEventListener("change", () => {
    const pkg = getPackage($("#memberPackage").value);
    if (pkg && $("#memberJoinDate").value) {
      $("#memberExpiryDate").value = addDays($("#memberJoinDate").value, pkg.duration);
    }
  });

  $("#memberJoinDate").addEventListener("change", () => {
    const pkg = getPackage($("#memberPackage").value);
    if (pkg && $("#memberJoinDate").value) {
      $("#memberExpiryDate").value = addDays($("#memberJoinDate").value, pkg.duration);
    }
  });

  $("#attendanceFrom").value = todayISO();
  $("#attendanceTo").value = todayISO();
  $("#reportFrom").value = reportFilter.from;
  $("#reportTo").value = reportFilter.to;

  if (localStorage.getItem(LOGIN_KEY) === "true") showApp();
  else showLogin();
}

function handleLogin(event) {
  event.preventDefault();
  const username = $("#loginUsername").value.trim();
  const password = $("#loginPassword").value.trim();
  if (username === "admin" && password === "admin123") {
    localStorage.setItem(LOGIN_KEY, "true");
    showApp();
    toast("Login successful");
  } else {
    toast("Invalid username or password");
  }
}

function logout() {
  localStorage.removeItem(LOGIN_KEY);
  showLogin();
}

function showLogin() {
  $("#loginScreen").classList.remove("hidden");
  $("#mainApp").classList.add("hidden");
}

function showApp() {
  $("#loginScreen").classList.add("hidden");
  $("#mainApp").classList.remove("hidden");
  renderAll();
}

function openPage(page) {
  $$(".nav-item").forEach(btn => btn.classList.toggle("active", btn.dataset.page === page));
  $$(".page").forEach(section => section.classList.remove("active"));
  $(`#${page}Page`).classList.add("active");
  $("#pageTitle").textContent = page[0].toUpperCase() + page.slice(1);
  $(".sidebar").classList.remove("open");
  if (page === "dashboard") renderDashboard();
  if (page === "members") renderMembers();
  if (page === "packages") renderPackages();
  if (page === "attendance") renderAttendance();
  if (page === "payments") renderPayments();
  if (page === "reports") renderReports();
  if (page === "settings") renderSettings();
}

function renderAll() {
  syncMemberStatuses();
  renderHeader();
  populateSelects();
  renderDashboard();
  renderMembers();
  renderPackages();
  renderAttendance();
  renderPayments();
  renderReports();
  renderSettings();
}

function renderHeader() {
  $("#sidebarBusinessName").textContent = state.settings.gymName || "Nova Gym Manager";
}

function populateSelects() {
  const packageOptions = state.packages.map(pkg => `<option value="${pkg.id}">${escapeHtml(pkg.name)} - ${money(pkg.price)}</option>`).join("");
  $("#memberPackage").innerHTML = packageOptions;
  $("#paymentPackage").innerHTML = packageOptions;

  const memberOptions = state.members.map(member => `<option value="${member.id}">${escapeHtml(member.name)} (${member.id})</option>`).join("");
  $("#paymentMember").innerHTML = memberOptions;
}

function renderDashboard() {
  syncMemberStatuses();
  const today = todayISO();
  const thisMonth = new Date().toISOString().slice(0, 7);
  const monthlyRevenue = state.payments
    .filter(p => p.status === "paid" && p.date.startsWith(thisMonth))
    .reduce((sum, p) => sum + Number(p.amount || 0) - Number(p.discount || 0), 0);
  const todayAtt = state.attendance.filter(a => a.datetime.slice(0, 10) === today);

  $("#statTotalMembers").textContent = state.members.length;
  $("#statActiveMembers").textContent = state.members.filter(m => m.status === "active").length;
  $("#statTodayAttendance").textContent = todayAtt.length;
  $("#statMonthlyRevenue").textContent = money(monthlyRevenue);

  renderRenewalAlerts();
  renderRecentPayments();
  renderTodayAttendance();
  drawRevenueChart();
  saveState();
}

function renderRenewalAlerts() {
  const today = todayISO();
  const upcoming = state.members
    .map(member => ({ ...member, days: daysBetween(today, member.expiryDate) }))
    .filter(member => member.status !== "frozen" && member.days <= 7)
    .sort((a, b) => a.days - b.days)
    .slice(0, 8);

  $("#renewalAlerts").innerHTML = upcoming.length ? upcoming.map(member => `
    <div class="alert-item">
      <div>
        <strong>${escapeHtml(member.name)}</strong>
        <span>${member.days < 0 ? `${Math.abs(member.days)} days expired` : `${member.days} days remaining`}</span>
      </div>
      <span class="status ${member.status}">${member.status}</span>
    </div>
  `).join("") : `<div class="empty-state">No renewal alerts.</div>`;
}

function renderRecentPayments() {
  const rows = [...state.payments]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 6);

  $("#recentPayments").innerHTML = rows.length ? rows.map(payment => {
    const member = getMember(payment.memberId);
    return `
      <div class="compact-item">
        <div>
          <strong>${escapeHtml(member?.name || "Unknown Member")}</strong>
          <span>${payment.invoiceNo} • ${formatDate(payment.date)}</span>
        </div>
        <strong>${money(Number(payment.amount) - Number(payment.discount || 0))}</strong>
      </div>
    `;
  }).join("") : `<div class="empty-state">No payments yet.</div>`;
}

function renderTodayAttendance() {
  const today = todayISO();
  const rows = state.attendance
    .filter(a => a.datetime.slice(0, 10) === today)
    .sort((a, b) => new Date(b.datetime) - new Date(a.datetime))
    .slice(0, 6);

  $("#todayAttendanceList").innerHTML = rows.length ? rows.map(att => {
    const member = getMember(att.memberId);
    return `
      <div class="compact-item">
        <div>
          <strong>${escapeHtml(member?.name || "Unknown Member")}</strong>
          <span>${formatDateTime(att.datetime)}</span>
        </div>
        <span class="status present">Present</span>
      </div>
    `;
  }).join("") : `<div class="empty-state">No check-ins today.</div>`;
}

function drawRevenueChart() {
  const canvas = $("#revenueChart");
  const ctx = canvas.getContext("2d");
  setupCanvas(canvas, ctx);

  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      key: d.toISOString().slice(0, 7),
      label: d.toLocaleDateString("en-LK", { month: "short" }),
      value: 0
    });
  }

  state.payments.forEach(payment => {
    if (payment.status !== "paid") return;
    const month = months.find(m => payment.date.startsWith(m.key));
    if (month) month.value += Number(payment.amount || 0) - Number(payment.discount || 0);
  });

  drawBarChart(ctx, canvas.width, canvas.height, months, "#31d0ff");
}

function renderMembers() {
  syncMemberStatuses();
  const query = $("#memberSearch")?.value?.toLowerCase() || "";
  const filter = $("#memberStatusFilter")?.value || "all";
  const members = state.members.filter(member => {
    const matchesQuery = [member.id, member.name, member.phone, member.email].join(" ").toLowerCase().includes(query);
    const matchesStatus = filter === "all" || member.status === filter;
    return matchesQuery && matchesStatus;
  });

  $("#membersTable").innerHTML = members.length ? members.map(member => {
    const pkg = getPackage(member.packageId);
    return `
      <tr>
        <td>
          <strong>${escapeHtml(member.name)}</strong>
          <small>${member.id} • ${escapeHtml(member.gender || "-")}</small>
        </td>
        <td>${escapeHtml(member.phone)}<small>${escapeHtml(member.email || "-")}</small></td>
        <td>${escapeHtml(pkg?.name || "-")}</td>
        <td>${formatDate(member.expiryDate)}<small>Joined ${formatDate(member.joinDate)}</small></td>
        <td><span class="status ${member.status}">${member.status}</span></td>
        <td>
          <div class="action-row">
            <button class="icon-btn" title="Edit" onclick="openMemberModal('${member.id}')">✎</button>
            <button class="icon-btn" title="Payment" onclick="openPaymentModal(null, '${member.id}')">₨</button>
            <button class="icon-btn" title="Delete" onclick="deleteMember('${member.id}')">🗑</button>
          </div>
        </td>
      </tr>
    `;
  }).join("") : `<tr><td colspan="6"><div class="empty-state">No members found.</div></td></tr>`;
}

function openMemberModal(id = null) {
  populateSelects();
  $("#memberForm").reset();
  $("#memberId").value = id || "";
  $("#memberModalTitle").textContent = id ? "Edit Member" : "Add Member";

  if (id) {
    const member = getMember(id);
    if (!member) return;
    $("#memberName").value = member.name;
    $("#memberPhone").value = member.phone;
    $("#memberEmail").value = member.email || "";
    $("#memberGender").value = member.gender || "Male";
    $("#memberPackage").value = member.packageId;
    $("#memberJoinDate").value = member.joinDate;
    $("#memberExpiryDate").value = member.expiryDate;
    $("#memberStatus").value = member.status;
    $("#memberEmergency").value = member.emergency || "";
    $("#memberNotes").value = member.notes || "";
  } else {
    $("#memberJoinDate").value = todayISO();
    const pkg = state.packages[0];
    if (pkg) {
      $("#memberPackage").value = pkg.id;
      $("#memberExpiryDate").value = addDays(todayISO(), pkg.duration);
    } else {
      $("#memberExpiryDate").value = addDays(todayISO(), 30);
    }
    $("#memberStatus").value = "active";
  }

  showModal("memberModal");
}

function saveMember(event) {
  event.preventDefault();
  const id = $("#memberId").value || nextMemberId();
  const payload = {
    id,
    name: $("#memberName").value.trim(),
    phone: $("#memberPhone").value.trim(),
    email: $("#memberEmail").value.trim(),
    gender: $("#memberGender").value,
    packageId: $("#memberPackage").value,
    joinDate: $("#memberJoinDate").value,
    expiryDate: $("#memberExpiryDate").value,
    status: $("#memberStatus").value,
    emergency: $("#memberEmergency").value.trim(),
    notes: $("#memberNotes").value.trim()
  };

  if (!payload.name || !payload.phone) {
    toast("Member name and phone are required.");
    return;
  }

  const index = state.members.findIndex(member => member.id === id);
  if (index >= 0) state.members[index] = payload;
  else state.members.push(payload);

  saveState();
  closeModal("memberModal");
  populateSelects();
  renderAll();
  toast("Member saved successfully");
}

function deleteMember(id) {
  const member = getMember(id);
  if (!member) return;
  if (!confirm(`Delete member ${member.name}? Related attendance and payments will remain for history.`)) return;
  state.members = state.members.filter(m => m.id !== id);
  saveState();
  renderAll();
  toast("Member deleted");
}

function renderPackages() {
  $("#packagesGrid").innerHTML = state.packages.length ? state.packages.map(pkg => `
    <article class="package-card">
      <p>${escapeHtml(pkg.type || "Package")}</p>
      <h3>${escapeHtml(pkg.name)}</h3>
      <div class="package-price">${money(pkg.price)}</div>
      <small>${pkg.duration} days membership</small>
      <div class="package-features">${escapeHtml(pkg.features || "No features added.")}</div>
      <div class="action-row">
        <button class="btn secondary" onclick="openPackageModal('${pkg.id}')">Edit</button>
        <button class="btn ghost danger" onclick="deletePackage('${pkg.id}')">Delete</button>
      </div>
    </article>
  `).join("") : `<div class="empty-state">No packages available.</div>`;
}

function openPackageModal(id = null) {
  $("#packageForm").reset();
  $("#packageId").value = id || "";
  $("#packageModalTitle").textContent = id ? "Edit Package" : "Add Package";
  if (id) {
    const pkg = getPackage(id);
    if (!pkg) return;
    $("#packageName").value = pkg.name;
    $("#packageDuration").value = pkg.duration;
    $("#packagePrice").value = pkg.price;
    $("#packageType").value = pkg.type || "General Fitness";
    $("#packageFeatures").value = pkg.features || "";
  } else {
    $("#packageDuration").value = 30;
    $("#packagePrice").value = 6500;
  }
  showModal("packageModal");
}

function savePackage(event) {
  event.preventDefault();
  const id = $("#packageId").value || uid("PKG");
  const payload = {
    id,
    name: $("#packageName").value.trim(),
    duration: Number($("#packageDuration").value),
    price: Number($("#packagePrice").value),
    type: $("#packageType").value,
    features: $("#packageFeatures").value.trim()
  };
  const index = state.packages.findIndex(pkg => pkg.id === id);
  if (index >= 0) state.packages[index] = payload;
  else state.packages.push(payload);
  saveState();
  closeModal("packageModal");
  populateSelects();
  renderAll();
  toast("Package saved successfully");
}

function deletePackage(id) {
  if (state.members.some(member => member.packageId === id)) {
    toast("Package is assigned to members. Change their package first.");
    return;
  }
  if (!confirm("Delete this package?")) return;
  state.packages = state.packages.filter(pkg => pkg.id !== id);
  saveState();
  populateSelects();
  renderAll();
  toast("Package deleted");
}

function renderCheckinResults() {
  const query = $("#checkinSearch").value.toLowerCase().trim();
  selectedCheckinMemberId = null;
  if (!query) {
    $("#checkinResults").innerHTML = "";
    return;
  }

  const matches = state.members.filter(member => [member.id, member.name, member.phone].join(" ").toLowerCase().includes(query)).slice(0, 6);
  $("#checkinResults").innerHTML = matches.length ? matches.map(member => `
    <div class="checkin-item" onclick="selectCheckinMember('${member.id}')">
      <div>
        <strong>${escapeHtml(member.name)}</strong>
        <span>${member.id} • ${escapeHtml(member.phone)} • Expiry ${formatDate(member.expiryDate)}</span>
      </div>
      <span class="status ${member.status}">${member.status}</span>
    </div>
  `).join("") : `<div class="empty-state">No matching member.</div>`;
}

function selectCheckinMember(id) {
  selectedCheckinMemberId = id;
  const member = getMember(id);
  $("#checkinSearch").value = `${member.name} (${member.id})`;
  $("#checkinResults").innerHTML = `
    <div class="checkin-item">
      <div>
        <strong>${escapeHtml(member.name)}</strong>
        <span>${member.id} • ${escapeHtml(member.phone)}</span>
      </div>
      <span class="status ${member.status}">${member.status}</span>
    </div>
  `;
}

function markAttendance() {
  const id = selectedCheckinMemberId || findMemberFromCheckinInput();
  const member = getMember(id);
  if (!member) {
    toast("Select a valid member first.");
    return;
  }

  const today = todayISO();
  const already = state.attendance.some(att => att.memberId === id && att.datetime.slice(0, 10) === today);
  if (already && !confirm(`${member.name} already checked in today. Add another check-in?`)) {
    return;
  }

  state.attendance.push({
    id: uid("ATT"),
    memberId: id,
    datetime: new Date().toISOString(),
    status: "present"
  });

  $("#checkinSearch").value = "";
  $("#checkinResults").innerHTML = "";
  selectedCheckinMemberId = null;
  saveState();
  renderAttendance();
  renderDashboard();
  renderReports();
  toast(`${member.name} checked in successfully`);
}

function findMemberFromCheckinInput() {
  const query = $("#checkinSearch").value.toLowerCase();
  const match = state.members.find(member => [member.id, member.name, member.phone].join(" ").toLowerCase().includes(query));
  return match?.id;
}

function renderAttendance() {
  const from = attendanceFilter.from || todayISO();
  const to = attendanceFilter.to || todayISO();
  $("#attendanceFrom").value = from;
  $("#attendanceTo").value = to;

  const rows = state.attendance
    .filter(att => att.datetime.slice(0, 10) >= from && att.datetime.slice(0, 10) <= to)
    .sort((a, b) => new Date(b.datetime) - new Date(a.datetime));

  $("#attendanceTable").innerHTML = rows.length ? rows.map(att => {
    const member = getMember(att.memberId);
    return `
      <tr>
        <td>${formatDateTime(att.datetime)}</td>
        <td><strong>${escapeHtml(member?.name || "Deleted Member")}</strong><small>${att.memberId}</small></td>
        <td>${escapeHtml(member?.phone || "-")}</td>
        <td><span class="status present">Present</span></td>
        <td><button class="icon-btn" onclick="deleteAttendance('${att.id}')">🗑</button></td>
      </tr>
    `;
  }).join("") : `<tr><td colspan="5"><div class="empty-state">No attendance records found.</div></td></tr>`;
}

function deleteAttendance(id) {
  if (!confirm("Delete this attendance record?")) return;
  state.attendance = state.attendance.filter(att => att.id !== id);
  saveState();
  renderAttendance();
  renderDashboard();
  renderReports();
  toast("Attendance deleted");
}

function renderPayments() {
  const query = $("#paymentSearch")?.value?.toLowerCase() || "";
  const rows = state.payments
    .filter(payment => {
      const member = getMember(payment.memberId);
      const pkg = getPackage(payment.packageId);
      return [payment.invoiceNo, member?.name, member?.phone, pkg?.name, payment.method, payment.status].join(" ").toLowerCase().includes(query);
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  $("#paymentsTable").innerHTML = rows.length ? rows.map(payment => {
    const member = getMember(payment.memberId);
    const pkg = getPackage(payment.packageId);
    return `
      <tr>
        <td><strong>${escapeHtml(payment.invoiceNo)}</strong><small>${escapeHtml(payment.method)}</small></td>
        <td>${escapeHtml(member?.name || "Deleted Member")}<small>${payment.memberId}</small></td>
        <td>${formatDate(payment.date)}</td>
        <td>${escapeHtml(pkg?.name || "-")}</td>
        <td>${money(Number(payment.amount) - Number(payment.discount || 0))}<small>Discount: ${money(payment.discount || 0)}</small></td>
        <td><span class="status ${payment.status}">${payment.status}</span></td>
        <td>
          <div class="action-row">
            <button class="icon-btn" onclick="openInvoice('${payment.id}')" title="Receipt">🧾</button>
            <button class="icon-btn" onclick="openPaymentModal('${payment.id}')" title="Edit">✎</button>
            <button class="icon-btn" onclick="deletePayment('${payment.id}')" title="Delete">🗑</button>
          </div>
        </td>
      </tr>
    `;
  }).join("") : `<tr><td colspan="7"><div class="empty-state">No payments found.</div></td></tr>`;
}

function openPaymentModal(id = null, memberId = null) {
  populateSelects();
  $("#paymentForm").reset();
  $("#paymentId").value = id || "";
  $("#paymentModalTitle").textContent = id ? "Edit Payment" : "Add Payment";
  $("#paymentDate").value = todayISO();
  $("#paymentDiscount").value = 0;
  $("#paymentStatus").value = "paid";

  if (id) {
    const payment = state.payments.find(p => p.id === id);
    if (!payment) return;
    $("#paymentMember").value = payment.memberId;
    $("#paymentPackage").value = payment.packageId;
    $("#paymentDate").value = payment.date;
    $("#paymentMethod").value = payment.method;
    $("#paymentAmount").value = payment.amount;
    $("#paymentDiscount").value = payment.discount || 0;
    $("#paymentStatus").value = payment.status;
    $("#paymentNotes").value = payment.notes || "";
  } else {
    if (memberId) $("#paymentMember").value = memberId;
    const member = getMember($("#paymentMember").value);
    if (member?.packageId) $("#paymentPackage").value = member.packageId;
    const pkg = getPackage($("#paymentPackage").value);
    if (pkg) $("#paymentAmount").value = pkg.price;
  }

  showModal("paymentModal");
}

function savePayment(event) {
  event.preventDefault();
  const id = $("#paymentId").value || uid("PAY");
  const paymentDate = $("#paymentDate").value;
  const packageId = $("#paymentPackage").value;
  const pkg = getPackage(packageId);
  const payload = {
    id,
    invoiceNo: state.payments.find(p => p.id === id)?.invoiceNo || nextInvoiceNo(),
    memberId: $("#paymentMember").value,
    packageId,
    date: paymentDate,
    method: $("#paymentMethod").value,
    amount: Number($("#paymentAmount").value),
    discount: Number($("#paymentDiscount").value || 0),
    status: $("#paymentStatus").value,
    notes: $("#paymentNotes").value.trim()
  };

  const index = state.payments.findIndex(p => p.id === id);
  if (index >= 0) state.payments[index] = payload;
  else state.payments.push(payload);

  if (payload.status === "paid" && pkg) {
    const member = getMember(payload.memberId);
    if (member) {
      member.packageId = packageId;
      member.expiryDate = addDays(paymentDate, pkg.duration);
      member.status = "active";
    }
  }

  saveState();
  closeModal("paymentModal");
  renderAll();
  toast("Payment saved successfully");
}

function deletePayment(id) {
  if (!confirm("Delete this payment record?")) return;
  state.payments = state.payments.filter(payment => payment.id !== id);
  saveState();
  renderPayments();
  renderDashboard();
  renderReports();
  toast("Payment deleted");
}

function openInvoice(paymentId) {
  const payment = state.payments.find(p => p.id === paymentId);
  if (!payment) return;
  const member = getMember(payment.memberId);
  const pkg = getPackage(payment.packageId);
  const subtotal = Number(payment.amount || 0);
  const discount = Number(payment.discount || 0);
  const total = subtotal - discount;

  $("#invoiceContent").innerHTML = `
    <div class="invoice-head">
      <div>
        <h2>${escapeHtml(state.settings.gymName)}</h2>
        <p>${escapeHtml(state.settings.address || "")}<br>${escapeHtml(state.settings.phone || "")} • ${escapeHtml(state.settings.email || "")}</p>
      </div>
      <div>
        <h3>Receipt</h3>
        <p><strong>${escapeHtml(payment.invoiceNo)}</strong><br>${formatDate(payment.date)}</p>
      </div>
    </div>

    <p><strong>Member:</strong> ${escapeHtml(member?.name || "Deleted Member")}<br>
    <strong>Phone:</strong> ${escapeHtml(member?.phone || "-")}<br>
    <strong>Member ID:</strong> ${escapeHtml(payment.memberId)}</p>

    <table>
      <thead>
        <tr><th>Description</th><th>Method</th><th>Amount</th></tr>
      </thead>
      <tbody>
        <tr>
          <td>${escapeHtml(pkg?.name || "Membership Package")}</td>
          <td>${escapeHtml(payment.method)}</td>
          <td>${money(subtotal)}</td>
        </tr>
        <tr>
          <td colspan="2">Discount</td>
          <td>${money(discount)}</td>
        </tr>
        <tr>
          <td colspan="2"><strong>Total Paid</strong></td>
          <td><strong>${money(total)}</strong></td>
        </tr>
      </tbody>
    </table>

    <p><strong>Status:</strong> ${payment.status.toUpperCase()}</p>
    <p>Thank you for choosing ${escapeHtml(state.settings.gymName)}.</p>
  `;
  showModal("invoiceModal");
}

function renderReports() {
  const from = reportFilter.from;
  const to = reportFilter.to;
  $("#reportFrom").value = from;
  $("#reportTo").value = to;

  const paidPayments = state.payments.filter(p => p.status === "paid" && p.date >= from && p.date <= to);
  const totalRevenue = paidPayments.reduce((sum, p) => sum + Number(p.amount || 0) - Number(p.discount || 0), 0);
  const attendance = state.attendance.filter(a => a.datetime.slice(0, 10) >= from && a.datetime.slice(0, 10) <= to);
  const newMembers = state.members.filter(m => m.joinDate >= from && m.joinDate <= to);

  $("#reportRevenue").textContent = money(totalRevenue);
  $("#reportPaidInvoices").textContent = paidPayments.length;
  $("#reportAttendance").textContent = attendance.length;
  $("#reportNewMembers").textContent = newMembers.length;

  drawPackageChart(paidPayments);
  renderTopMembers(attendance);
}

function drawPackageChart(payments) {
  const canvas = $("#packageChart");
  const ctx = canvas.getContext("2d");
  setupCanvas(canvas, ctx);

  const grouped = {};
  payments.forEach(payment => {
    const pkg = getPackage(payment.packageId);
    const name = pkg?.name || "Other";
    grouped[name] = (grouped[name] || 0) + Number(payment.amount || 0) - Number(payment.discount || 0);
  });

  const data = Object.entries(grouped).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 6);
  drawBarChart(ctx, canvas.width, canvas.height, data.length ? data : [{ label: "No data", value: 0 }], "#83ff5e");
}

function renderTopMembers(attendance) {
  const counts = {};
  attendance.forEach(att => counts[att.memberId] = (counts[att.memberId] || 0) + 1);
  const rows = Object.entries(counts)
    .map(([memberId, count]) => ({ member: getMember(memberId), memberId, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  $("#topMembersList").innerHTML = rows.length ? rows.map(row => `
    <div class="compact-item">
      <div>
        <strong>${escapeHtml(row.member?.name || "Deleted Member")}</strong>
        <span>${row.memberId}</span>
      </div>
      <strong>${row.count}</strong>
    </div>
  `).join("") : `<div class="empty-state">No attendance in selected period.</div>`;
}

function setupCanvas(canvas, ctx) {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(600, rect.width * dpr);
  canvas.height = Number(canvas.getAttribute("height")) * dpr;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function drawBarChart(ctx, widthPx, heightPx, data, color) {
  const dpr = window.devicePixelRatio || 1;
  const width = widthPx / dpr;
  const height = heightPx / dpr;
  ctx.clearRect(0, 0, width, height);

  const padding = { top: 20, right: 18, bottom: 42, left: 54 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;
  const max = Math.max(1, ...data.map(d => Number(d.value || 0)));
  const gap = 16;
  const barW = Math.max(24, (chartW - gap * (data.length - 1)) / data.length);

  ctx.strokeStyle = "rgba(151, 169, 192, 0.18)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padding.top + (chartH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(width - padding.right, y);
    ctx.stroke();
  }

  data.forEach((item, index) => {
    const value = Number(item.value || 0);
    const h = max ? (value / max) * chartH : 0;
    const x = padding.left + index * (barW + gap);
    const y = padding.top + chartH - h;

    const gradient = ctx.createLinearGradient(0, y, 0, padding.top + chartH);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "rgba(31, 124, 255, 0.25)");
    ctx.fillStyle = gradient;
    roundRect(ctx, x, y, barW, h || 3, 10);
    ctx.fill();

    ctx.fillStyle = "#d9e8fb";
    ctx.font = "700 12px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(shorten(item.label, 10), x + barW / 2, height - 16);
  });

  ctx.fillStyle = "rgba(213, 229, 249, 0.72)";
  ctx.font = "700 12px Inter, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(money(max), 8, padding.top + 4);
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function renderSettings() {
  $("#settingGymName").value = state.settings.gymName || "";
  $("#settingEmail").value = state.settings.email || "";
  $("#settingPhone").value = state.settings.phone || "";
  $("#settingAddress").value = state.settings.address || "";
  $("#settingCurrency").value = state.settings.currency || "LKR";
}

function saveSettings(event) {
  event.preventDefault();
  state.settings = {
    gymName: $("#settingGymName").value.trim(),
    email: $("#settingEmail").value.trim(),
    phone: $("#settingPhone").value.trim(),
    address: $("#settingAddress").value.trim(),
    currency: $("#settingCurrency").value.trim() || "LKR"
  };
  saveState();
  renderHeader();
  renderAll();
  toast("Settings saved");
}

function exportMembers() {
  downloadCSV("gym_members.csv", [
    ["Member ID", "Name", "Phone", "Email", "Gender", "Package", "Join Date", "Expiry Date", "Status"],
    ...state.members.map(m => [m.id, m.name, m.phone, m.email, m.gender, getPackage(m.packageId)?.name || "", m.joinDate, m.expiryDate, m.status])
  ]);
}

function exportPayments() {
  downloadCSV("gym_payments.csv", [
    ["Invoice", "Member", "Package", "Date", "Method", "Amount", "Discount", "Status", "Notes"],
    ...state.payments.map(p => [p.invoiceNo, getMember(p.memberId)?.name || p.memberId, getPackage(p.packageId)?.name || "", p.date, p.method, p.amount, p.discount, p.status, p.notes])
  ]);
}

function exportAttendance() {
  const from = attendanceFilter.from || todayISO();
  const to = attendanceFilter.to || todayISO();
  const rows = state.attendance.filter(a => a.datetime.slice(0, 10) >= from && a.datetime.slice(0, 10) <= to);
  downloadCSV("gym_attendance.csv", [
    ["Date Time", "Member ID", "Member Name", "Phone", "Status"],
    ...rows.map(a => [formatDateTime(a.datetime), a.memberId, getMember(a.memberId)?.name || "", getMember(a.memberId)?.phone || "", a.status])
  ]);
}

function exportReportSummary() {
  const paid = state.payments.filter(p => p.status === "paid" && p.date >= reportFilter.from && p.date <= reportFilter.to);
  const revenue = paid.reduce((sum, p) => sum + Number(p.amount || 0) - Number(p.discount || 0), 0);
  const attendance = state.attendance.filter(a => a.datetime.slice(0, 10) >= reportFilter.from && a.datetime.slice(0, 10) <= reportFilter.to);
  const newMembers = state.members.filter(m => m.joinDate >= reportFilter.from && m.joinDate <= reportFilter.to);
  downloadCSV("gym_report_summary.csv", [
    ["Report From", reportFilter.from],
    ["Report To", reportFilter.to],
    ["Total Revenue", revenue],
    ["Paid Invoices", paid.length],
    ["Attendance Count", attendance.length],
    ["New Members", newMembers.length]
  ]);
}

function downloadCSV(filename, rows) {
  const csv = rows.map(row => row.map(cell => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  downloadBlob(filename, csv, "text/csv");
}

function downloadBackup() {
  downloadBlob(`nova_gym_backup_${todayISO()}.json`, JSON.stringify(state, null, 2), "application/json");
}

function restoreBackup(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!parsed.members || !parsed.packages || !parsed.payments || !parsed.attendance) {
        throw new Error("Invalid backup file");
      }
      state = parsed;
      saveState();
      renderAll();
      toast("Backup restored successfully");
    } catch (error) {
      toast("Invalid backup JSON file");
    }
  };
  reader.readAsText(file);
  event.target.value = "";
}

function resetDemo() {
  if (!confirm("Reset all data and load demo records? This cannot be undone unless you have a backup.")) return;
  state = defaultState();
  saveState();
  renderAll();
  toast("Demo data reset");
}

function downloadBlob(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function showModal(id) {
  const modal = $(`#${id}`);
  if (modal.showModal) modal.showModal();
  else modal.setAttribute("open", "");
}

function closeModal(id) {
  const modal = $(`#${id}`);
  if (modal.close) modal.close();
  else modal.removeAttribute("open");
}

function shorten(text, max) {
  text = String(text || "");
  return text.length > max ? text.slice(0, max - 1) + "…" : text;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

window.openMemberModal = openMemberModal;
window.deleteMember = deleteMember;
window.openPackageModal = openPackageModal;
window.deletePackage = deletePackage;
window.selectCheckinMember = selectCheckinMember;
window.deleteAttendance = deleteAttendance;
window.openPaymentModal = openPaymentModal;
window.deletePayment = deletePayment;
window.openInvoice = openInvoice;

window.addEventListener("resize", () => {
  if ($("#dashboardPage").classList.contains("active")) drawRevenueChart();
  if ($("#reportsPage").classList.contains("active")) renderReports();
});

document.addEventListener("DOMContentLoaded", init);
