
/**
 * Predictive Maintenance dashboard.
 * Loads real data from FastAPI and supports ML failure predictions.
 */

const APP_CONFIG = {
  apiBaseUrl: "http://127.0.0.1:8001",
  endpoints: {
    summary: "/api/summary",
    readings: "/api/readings",
    predict: "/api/predict"
  }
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
    subtitle: "Prediction-based recommendations from the machine learning model."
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
let selectedMachineRecord = null;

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

// Prediction card elements
const predictionStatus = document.getElementById("prediction-status");
const predictionProbability = document.getElementById("prediction-probability");
const predictionRisk = document.getElementById("prediction-risk");
const predictionFailure = document.getElementById("prediction-failure");
const predictionVersion = document.getElementById("prediction-version");
const predictionRecommendation = document.getElementById("prediction-recommendation");
const predictButton = document.getElementById("predict-button");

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
    loading: "Loading",
    loaded: "Loaded",
    error: "Error"
  };

  const badgeClass = {
    loading: "badge badge-info",
    loaded: "badge badge-success",
    error: "badge badge-critical"
  };

  datasetStatus.textContent = labels[state];
  statusBadge.textContent = labels[state];
  statusBadge.className = badgeClass[state];
  datasetLabel.textContent = "AI4I 2020 · " + labels[state];

  document.body.classList.toggle("is-loading", state === "loading");
  loadBar.hidden = state !== "loading";
  refreshButton.disabled = state === "loading";
}

async function loadSummary() {
  window.clearTimeout(refreshTimer);
  setDatasetStatus("loading");

  try {
    const response = await fetch(
      APP_CONFIG.apiBaseUrl + APP_CONFIG.endpoints.summary
    );

    if (!response.ok) {
      throw new Error("API returned " + response.status);
    }

    const data = await response.json();

    const total = Number(data.total_records);
    const failed = Number(data.failure_count);

    if (!Number.isFinite(total) || !Number.isFinite(failed)) {
      throw new Error("Unexpected summary format");
    }

    const nextRate = failurePercent(failed, total);
    const previous = displayed;

    animateValue(totalRecords, previous.total, total, function (value) {
      return numberFormat.format(Math.round(value));
    });

    animateValue(failedRecords, previous.failed, failed, function (value) {
      return numberFormat.format(Math.round(value));
    });

    animateValue(failureRate, previous.rate, nextRate, function (value) {
      return value.toFixed(2) + "%";
    });

    displayed = {
      total: total,
      failed: failed,
      rate: nextRate
    };

    renderFailureChart(total - failed, failed);
    setDatasetStatus("loaded");

  } catch (error) {
    console.error("Could not load summary:", error);

    totalRecords.textContent = "—";
    failedRecords.textContent = "—";
    failureRate.textContent = "—";

    displayed = { total: 0, failed: 0, rate: 0 };

    clearFailureChart();
    setDatasetStatus("error");
  }
}

// ============================================
// MACHINE RECORDS
// ============================================

const PAGE_SIZE = 10;
let recordsOffset = 0;

const recordsBody = document.getElementById("records-table-body");
const prevPage = document.getElementById("prev-page");
const nextPage = document.getElementById("next-page");
const pageInfo = document.getElementById("page-info");
const recordsFilter = document.getElementById("records-filter");
const filterNote = document.getElementById("filter-note");

function formatValue(value, unit, digits) {
  const number = Number(value);

  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(number)
  ) {
    return "—";
  }

  const text = digits === undefined
    ? String(number)
    : number.toFixed(digits);

  return unit ? text + " " + unit : text;
}

function makeCell(text) {
  const cell = document.createElement("td");
  cell.textContent = text;
  return cell;
}

function showRecordsMessage(message) {
  const row = document.createElement("tr");
  const cell = makeCell(message);

  cell.colSpan = 7;
  row.appendChild(cell);
  recordsBody.replaceChildren(row);
}

// Clear the previous prediction when a new record is selected.
function resetPredictionDisplay() {
  predictionProbability.textContent = "—";
  predictionRisk.textContent = "—";
  predictionFailure.textContent = "—";
  predictionVersion.textContent = "—";

  predictionRecommendation.textContent =
    "Prediction recommendations will appear here.";
}

// Select a machine record from the table.
function selectMachineRecord(record, selectedRow) {
  selectedMachineRecord = record;

  recordsBody.querySelectorAll("tr[data-record]").forEach(function (row) {
    row.classList.remove("selected-record");
    row.setAttribute("aria-pressed", "false");
  });

  selectedRow.classList.add("selected-record");
  selectedRow.setAttribute("aria-pressed", "true");

  predictionStatus.textContent =
    "Selected machine record: " + record.udi +
    ". Click Generate Prediction to analyze this machine.";

  predictButton.disabled = false;

  resetPredictionDisplay();
}

// Render machine records.
function renderRecords(rows) {
  if (!rows.length) {
    showRecordsMessage("No records on this page.");
    return;
  }

  const fragment = document.createDocumentFragment();

  rows.forEach(function (record) {
    const row = document.createElement("tr");

    row.dataset.record = "true";
    row.tabIndex = 0;
    row.setAttribute("role", "button");
    row.setAttribute("aria-pressed", "false");
    row.setAttribute(
      "aria-label",
      "Select machine record " + record.udi
    );

    row.appendChild(makeCell(record.udi));
    row.appendChild(makeCell(formatValue(record.air_temperature, "K", 1)));
    row.appendChild(makeCell(formatValue(record.process_temperature, "K", 1)));
    row.appendChild(makeCell(formatValue(record.rotational_speed, "rpm")));
    row.appendChild(makeCell(formatValue(record.torque, "Nm", 1)));
    row.appendChild(makeCell(formatValue(record.tool_wear, "min")));

    const statusCell = document.createElement("td");
    const failed = Number(record.failure) === 1;

    const badge = document.createElement("span");
    badge.className = failed
      ? "badge badge-critical"
      : "badge badge-success";

    badge.textContent = failed ? "Failed" : "Normal";

    statusCell.appendChild(badge);
    row.appendChild(statusCell);

    // Clicking a row selects the machine.
    row.addEventListener("click", function () {
    console.log("MACHINE ROW CLICKED", record.udi);
      selectMachineRecord(record, row);
    });

    // Keyboard selection.
    row.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectMachineRecord(record, row);
      }
    });

    // Restore selection if the same record is displayed again.
    if (
      selectedMachineRecord &&
      String(selectedMachineRecord.udi) === String(record.udi)
    ) {
      row.classList.add("selected-record");
      row.setAttribute("aria-pressed", "true");
    }

    fragment.appendChild(row);
  });

  recordsBody.replaceChildren(fragment);
  applyRecordsFilter();
}

function applyRecordsFilter() {
  const query = recordsFilter.value.trim().toLowerCase();
  const rows = recordsBody.querySelectorAll("tr[data-record]");

  let visible = 0;

  rows.forEach(function (row) {
    const match = !query ||
      row.textContent.toLowerCase().includes(query);

    row.hidden = !match;

    if (match) visible += 1;
  });

  filterNote.textContent = query && rows.length
    ? visible + " of " + rows.length + " rows on this page match"
    : "";
}

recordsFilter.addEventListener("input", applyRecordsFilter);

async function loadRecords() {
  showRecordsMessage("Loading machine records...");

  prevPage.disabled = true;
  nextPage.disabled = true;

  try {
    const url =
      APP_CONFIG.apiBaseUrl +
      APP_CONFIG.endpoints.readings +
      "?limit=" + PAGE_SIZE +
      "&offset=" + recordsOffset;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("API returned " + response.status);
    }

    const data = await response.json();
    const rows = Array.isArray(data.readings) ? data.readings : [];

    renderRecords(rows);

    pageInfo.textContent = rows.length
      ? "Showing " + (recordsOffset + 1) +
        "–" + (recordsOffset + rows.length)
      : "No records";

    prevPage.disabled = recordsOffset === 0;
    nextPage.disabled = rows.length < PAGE_SIZE;

  } catch (error) {
    console.error("Could not load records:", error);

    showRecordsMessage(
      "Could not load machine records. Is the API running?"
    );

    pageInfo.textContent = "";
    prevPage.disabled = recordsOffset === 0;
  }
}

prevPage.addEventListener("click", function () {
  recordsOffset = Math.max(0, recordsOffset - PAGE_SIZE);
  loadRecords();
});

nextPage.addEventListener("click", function () {
  recordsOffset += PAGE_SIZE;
  loadRecords();
});

// ============================================
// MACHINE FAILURE PREDICTION
// ============================================

function getRecommendation(riskLevel) {
  const risk = String(riskLevel).toLowerCase();

  if (risk === "high") {
    return "High predicted failure risk. Review the machine's condition and arrange an inspection according to your maintenance procedures.";
  }

  if (risk === "medium") {
    return "Moderate predicted failure risk. Monitor operating conditions and consider a scheduled inspection.";
  }

  if (risk === "low") {
    return "Low predicted failure risk. Continue routine monitoring and scheduled maintenance.";
  }

  return "Review the prediction results and follow your organization's maintenance procedures.";
}

async function predictSelectedMachine() {
  if (!selectedMachineRecord) {
    predictionStatus.textContent =
      "Please select a machine record from the table first.";
    return;
  }

  const record = selectedMachineRecord;

  // The model requires machine type and five numeric measurements.
  const machineType = record.machine_type;

  if (!machineType) {
    predictionStatus.textContent =
      "This record does not include machine_type. Please ask the backend teammate to include machine_type in the /api/readings response.";

    return;
  }

  const predictionInput = {
    machine_type: machineType,
    air_temperature: Number(record.air_temperature),
    process_temperature: Number(record.process_temperature),
    rotational_speed: Number(record.rotational_speed),
    torque: Number(record.torque),
    tool_wear: Number(record.tool_wear)
  };

  const numericFields = [
    "air_temperature",
    "process_temperature",
    "rotational_speed",
    "torque",
    "tool_wear"
  ];

  const invalidField = numericFields.find(function (field) {
    return !Number.isFinite(predictionInput[field]);
  });

  if (invalidField) {
    predictionStatus.textContent =
      "The selected record is missing a valid value for " + invalidField + ".";
    return;
  }

  predictButton.disabled = true;
  predictButton.textContent = "Generating Prediction...";

  predictionStatus.textContent =
    "Sending machine record " + record.udi + " to the ML model...";

  resetPredictionDisplay();

  try {
    const response = await fetch(
      APP_CONFIG.apiBaseUrl + APP_CONFIG.endpoints.predict,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(predictionInput)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      const message = data.detail || data.message ||
        "API returned " + response.status;

      throw new Error(message);
    }

    if (
      !Number.isFinite(Number(data.failure_probability)) ||
      !data.risk_level ||
      typeof data.predicted_failure !== "boolean"
    ) {
      throw new Error("The prediction API returned an unexpected response.");
    }

    const probability = Number(data.failure_probability);

    predictionProbability.textContent =
      (probability * 100).toFixed(1) + "%";

    predictionRisk.textContent = data.risk_level;

    predictionFailure.textContent =
      data.predicted_failure ? "Yes" : "No";

    predictionVersion.textContent =
      data.model_version || "Not provided";

    predictionRecommendation.textContent =
      getRecommendation(data.risk_level);

    if (data.is_mock === true) {
      predictionStatus.textContent =
        "Prediction returned for record " + record.udi +
        ", but this is a mock response rather than a live model prediction.";
    } else {
      predictionStatus.textContent =
        "ML prediction successfully generated for machine record " +
        record.udi + ".";
    }

  } catch (error) {
    console.error("Prediction failed:", error);

    predictionStatus.textContent =
      "Could not generate prediction: " + error.message +
      ". Check that the backend is running and the /api/predict endpoint is available.";

  } finally {
    predictButton.disabled = !selectedMachineRecord;
    predictButton.textContent = "Generate Prediction";
  }
}

predictButton.addEventListener("click", predictSelectedMachine);

// ============================================
// FAILURE CHART
// ============================================

function refreshAll() {
  loadSummary();
  loadRecords();
}

let failureChart = null;

function clearFailureChart() {
  if (failureChart) {
    failureChart.destroy();
    failureChart = null;
  }
}

function renderFailureChart(normal, failed) {
  const canvas = document.getElementById("failure-chart");

  if (!canvas || typeof Chart === "undefined") return;

  clearFailureChart();

  canvas.setAttribute(
    "aria-label",
    "Doughnut chart: " +
      numberFormat.format(normal) +
      " normal records and " +
      numberFormat.format(failed) +
      " failed records"
  );

  failureChart = new Chart(canvas, {
    type: "doughnut",

    data: {
      labels: ["Normal", "Failed"],

      datasets: [{
        data: [normal, failed],
        backgroundColor: ["#2563eb", "#dc2626"],
        borderWidth: 0
      }]
    },

    options: {
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: 2,
      cutout: "62%",

      plugins: {
        legend: {
          position: "bottom"
        },

        tooltip: {
          callbacks: {
            label: function (context) {
              const total = normal + failed;

              const percent = total
                ? (context.parsed / total) * 100
                : 0;

              return context.label + ": " +
                numberFormat.format(context.parsed) +
                " (" + percent.toFixed(2) + "%)";
            }
          }
        }
      }
    }
  });
}

// ============================================
// NAVIGATION
// ============================================

function showPage(pageId) {
  const page = PAGES[pageId];

  if (!page) return;

  document.querySelectorAll(".nav-item").forEach(function (button) {
    const active = button.dataset.page === pageId;

    button.classList.toggle("is-active", active);

    if (active) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
  });

  document.querySelectorAll(".panel").forEach(function (panel) {
    panel.hidden = panel.dataset.panel !== pageId;
  });

  pageTitle.textContent = page.title;
  pageSubtitle.textContent = page.subtitle;

  closeMobileNav();
}

function currentTheme() {
  return document.documentElement.getAttribute("data-theme") === "dark"
    ? "dark"
    : "light";
}

function setIcon(button, name) {
  const icon = button.querySelector("[data-lucide]");

  if (!icon) return;

  icon.setAttribute("data-lucide", name);

  if (window.lucide) {
    lucide.createIcons();
  }
}

function updateThemeButton() {
  const dark = currentTheme() === "dark";

  themeToggle.setAttribute("aria-pressed", String(dark));

  themeToggle.setAttribute(
    "aria-label",
    dark ? "Switch to light theme" : "Switch to dark theme"
  );

  setIcon(themeToggle, dark ? "sun" : "moon");
}

function setTheme(theme) {
  if (theme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }

  try {
    localStorage.setItem("pm-theme", theme);
  } catch (error) {
    // Ignore storage failures.
  }

  updateThemeButton();
}

function setMobileNav(open) {
  document.body.classList.toggle("nav-open", open);

  menuToggle.setAttribute("aria-expanded", String(open));

  menuToggle.setAttribute(
    "aria-label",
    open ? "Close navigation" : "Open navigation"
  );

  sidebarBackdrop.hidden = !open;
}

function closeMobileNav() {
  setMobileNav(false);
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

  collapseToggle.querySelector("span").textContent =
    collapsed ? "Expand" : "Collapse";

  setIcon(
    collapseToggle,
    collapsed ? "panel-left-open" : "panel-left-close"
  );
});

themeToggle.addEventListener("click", function () {
  setTheme(currentTheme() === "dark" ? "light" : "dark");
});

refreshButton.addEventListener("click", refreshAll);

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    closeMobileNav();
  }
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

// ============================================
// START DASHBOARD
// ============================================

updateThemeButton();
refreshAll();
