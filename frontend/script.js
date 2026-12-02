/**
 * Predictive Maintenance dashboard.
 * This file covers layout, navigation, and labeled demo summary cards.
 * Machine records, charts, and live API calls are intentionally not wired yet.
 * The backend JSON shape must be confirmed before any field names are mapped.
 */

const APP_CONFIG = {
  apiBaseUrl: "http://127.0.0.1:8000",
  endpoints: {
    summary: "/api/summary",
    readings: "/api/readings?limit=10"
  }
};

/** Published AI4I 2020 reference totals. Shown only as demo data. */
const DEMO_SUMMARY = {
  source: "demo",
  totalRecords: 10000,
  failedRecords: 339
};

const PAGES = {
  overview: {
    title: "Predictive Maintenance Dashboard",
    subtitle: "Monitor equipment performance, analyze operating conditions, and identify potential machine failures."
  },
  records: {
    title: "Machine Records",
    subtitle: "Individual historical readings from the AI4I dataset."
  },
  analytics: {
    title: "Analytics",
    subtitle: "Failure counts and operating conditions across the historical dataset."
  },
  maintenance: {
    title: "Maintenance",
    subtitle: "Prediction-based recommendations will appear after model integration."
  },
  settings: {
    title: "Settings",
    subtitle: "Display preferences for this dashboard."
  }
};

const numberFormat = new Intl.NumberFormat("en-US");
const animationIds = new WeakMap();
let displayed = { total: 0, failed: 0, rate: 0 };
let refreshTimer = 0;

const pageTitle = document.getElementById("page-title");
const pageSubtitle = document.getElementById("page-subtitle");
const totalRecords = document.getElementById("total-records");
const failedRecords = document.getElementById("failed-records");
const failureRate = document.getElementById("failure-rate");
const datasetStatus = document.getElementById("dataset-status");
const statusBadge = document.getElementById("status-badge");
const datasetLabel = document.getElementById("dataset-label");
const loadBar = document.getElementById("load-bar");
const refreshButton = document.getElementById("refresh-button");
const themeToggle = document.getElementById("theme-toggle");
const menuToggle = document.getElementById("menu-toggle");
const collapseToggle = document.getElementById("collapse-toggle");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");

function failurePercent(failed, total) {
  if (!total) return 0;
  return (failed / total) * 100;
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function animateValue(element, from, to, format) {
  const token = (animationIds.get(element) || 0) + 1;
  animationIds.set(element, token);

  if (prefersReducedMotion()) {
    element.textContent = format(to);
    return;
  }

  const duration = 700;
  const start = performance.now();

  function frame(now) {
    if (animationIds.get(element) !== token) return;
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = format(from + (to - from) * eased);
    if (progress < 1) requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

function setDatasetStatus(state) {
  const labels = {
    demo: "Demo Data",
    loading: "Loading",
    loaded: "Loaded",
    error: "Error"
  };
  const badgeClass = {
    demo: "badge badge-warning",
    loading: "badge badge-info",
    loaded: "badge badge-success",
    error: "badge badge-critical"
  };

  datasetStatus.textContent = labels[state];
  statusBadge.textContent = labels[state];
  statusBadge.className = badgeClass[state];
  datasetLabel.textContent = state === "loading"
    ? "AI4I 2020 · Loading"
    : "AI4I 2020 · Demo Data";
  document.body.classList.toggle("is-loading", state === "loading");
  loadBar.hidden = state !== "loading";
  refreshButton.disabled = state === "loading";
}

function renderDemoSummary() {
  const nextRate = failurePercent(DEMO_SUMMARY.failedRecords, DEMO_SUMMARY.totalRecords);
  const previous = displayed;

  animateValue(totalRecords, previous.total, DEMO_SUMMARY.totalRecords, function (value) {
    return numberFormat.format(Math.round(value));
  });
  animateValue(failedRecords, previous.failed, DEMO_SUMMARY.failedRecords, function (value) {
    return numberFormat.format(Math.round(value));
  });
  animateValue(failureRate, previous.rate, nextRate, function (value) {
    return value.toFixed(2) + "%";
  });

  displayed = {
    total: DEMO_SUMMARY.totalRecords,
    failed: DEMO_SUMMARY.failedRecords,
    rate: nextRate
  };
  setDatasetStatus("demo");
}

function showPage(pageId) {
  const page = PAGES[pageId];
  if (!page) return;

  document.querySelectorAll(".nav-item").forEach(function (button) {
    const active = button.dataset.page === pageId;
    button.classList.toggle("is-active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });

  document.querySelectorAll(".panel").forEach(function (panel) {
    panel.hidden = panel.dataset.panel !== pageId;
  });

  pageTitle.textContent = page.title;
  pageSubtitle.textContent = page.subtitle;
  closeMobileNav();
}

function currentTheme() {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function setIcon(button, name) {
  const icon = button.querySelector("[data-lucide]");
  if (!icon) return;
  icon.setAttribute("data-lucide", name);
  if (window.lucide) lucide.createIcons();
}

function updateThemeButton() {
  const dark = currentTheme() === "dark";
  themeToggle.setAttribute("aria-pressed", String(dark));
  themeToggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  setIcon(themeToggle, dark ? "sun" : "moon");
}

function setTheme(theme) {
  if (theme === "dark") document.documentElement.setAttribute("data-theme", "dark");
  else document.documentElement.removeAttribute("data-theme");

  try {
    localStorage.setItem("pm-theme", theme);
  } catch (error) {
    /* Ignore storage failures and keep the in-memory theme. */
  }
  updateThemeButton();
}

function setMobileNav(open) {
  document.body.classList.toggle("nav-open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  sidebarBackdrop.hidden = !open;
}

function closeMobileNav() {
  setMobileNav(false);
}

function refreshDemoData() {
  window.clearTimeout(refreshTimer);
  setDatasetStatus("loading");
  refreshTimer = window.setTimeout(renderDemoSummary, 700);
}

document.querySelectorAll(".nav-item").forEach(function (button) {
  button.addEventListener("click", function () {
    showPage(button.dataset.page);
  });
});

menuToggle.addEventListener("click", function () {
  setMobileNav(!document.body.classList.contains("nav-open"));
});

sidebarBackdrop.addEventListener("click", closeMobileNav);

collapseToggle.addEventListener("click", function () {
  const collapsed = document.body.classList.toggle("is-collapsed");
  collapseToggle.querySelector("span").textContent = collapsed ? "Expand" : "Collapse";
  setIcon(collapseToggle, collapsed ? "panel-left-open" : "panel-left-close");
});

themeToggle.addEventListener("click", function () {
  setTheme(currentTheme() === "dark" ? "light" : "dark");
});

refreshButton.addEventListener("click", refreshDemoData);

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") closeMobileNav();
});

window.addEventListener("resize", function () {
  if (window.innerWidth > 900) {
    closeMobileNav();
    return;
  }
  document.body.classList.remove("is-collapsed");
  collapseToggle.querySelector("span").textContent = "Collapse";
  setIcon(collapseToggle, "panel-left-close");
});

updateThemeButton();
renderDemoSummary();

/* Reserved for the backend teammate. Not called until the JSON schema is confirmed. */
void APP_CONFIG;
