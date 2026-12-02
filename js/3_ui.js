"use strict";

/*=====================================
    3_ui.js
    USER INTERFACE FUNCTIONS and DOM MANIPULATION
=====================================*/
const UI = {};
/*=====================================
    PERSISTENT APPLICATION SETTINGS
=====================================*/
const APP_SETTINGS = {
  // Defaults preserve the app's existing result-release behavior.
  releaseGrades: true,
  showMCCorrectAnswers: true,
  showMSCorrectAnswers: true,
  showExpectedAnswers: false,
  releaseComments: true,
  showQuestionScores: true,
  requireReviewBeforeFinalGrade: false,
  autoReleaseAfterReview: false,
  theme: "light"
};

const INSTRUCTOR_SETTING_KEYS = [
  "releaseGrades", "showMCCorrectAnswers", "showMSCorrectAnswers",
  "showExpectedAnswers", "releaseComments", "showQuestionScores",
  "requireReviewBeforeFinalGrade", "autoReleaseAfterReview"
];

function getWrittenReviewState() {
  const writtenResults = (AppState.grading?.results || []).filter(r => r.type === "SA" || r.type === "LA");
  const pending = writtenResults.filter(r => r.instructorGraded !== true).length;
  return { total: writtenResults.length, pending, complete: pending === 0 };
}

function areStudentResultsReleased() {
  const review = getWrittenReviewState();
  const reviewRequired = APP_SETTINGS.requireReviewBeforeFinalGrade || APP_SETTINGS.autoReleaseAfterReview;
  return APP_SETTINGS.releaseGrades && (!reviewRequired || review.complete);
}

function syncAutomaticGradeRelease() {
  const review = getWrittenReviewState();
  if (APP_SETTINGS.autoReleaseAfterReview && review.complete && !APP_SETTINGS.releaseGrades) {
    APP_SETTINGS.releaseGrades = true;
    saveAppSettings();
  }
}

function loadAppSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem("questionHostSettings") || "{}");
    INSTRUCTOR_SETTING_KEYS.forEach(key => {
      if (typeof saved[key] === "boolean") APP_SETTINGS[key] = saved[key];
    });
    APP_SETTINGS.theme = saved.theme === "dark" ? "dark" : "light";
  } catch (err) {
    warn("Could not load saved application settings; using defaults.", err);
  }
}

function saveAppSettings() {
  try {
    localStorage.setItem("questionHostSettings", JSON.stringify(APP_SETTINGS));
  } catch (err) {
    warn("Could not save application settings.", err);
  }
}

function applyAppTheme() {
  document.documentElement.setAttribute("data-theme", APP_SETTINGS.theme);
  const lightButton = document.getElementById("lightModeBtn");
  const darkButton = document.getElementById("darkModeBtn");
  if (lightButton && darkButton) {
    lightButton.classList.toggle("selected", APP_SETTINGS.theme === "light");
    darkButton.classList.toggle("selected", APP_SETTINGS.theme === "dark");
    lightButton.setAttribute("aria-pressed", String(APP_SETTINGS.theme === "light"));
    darkButton.setAttribute("aria-pressed", String(APP_SETTINGS.theme === "dark"));
  }
}

function setAppTheme(theme) {
  APP_SETTINGS.theme = theme === "dark" ? "dark" : "light";
  saveAppSettings();
  applyAppTheme();
}

function updateInstructorSetting(key, value) {
  if (!INSTRUCTOR_SETTING_KEYS.includes(key)) return;
  APP_SETTINGS[key] = Boolean(value);
  syncAutomaticGradeRelease();
  saveAppSettings();
  renderInstructorSettings();
  if (AppState.examSubmitted && typeof renderResults === "function") renderResults(false);
}

function renderInstructorSettings() {
  INSTRUCTOR_SETTING_KEYS.forEach(key => {
    const control = document.getElementById(`setting_${key}`);
    if (control) control.checked = APP_SETTINGS[key];
  });
  const review = getWrittenReviewState();
  const status = document.getElementById("settingsReleaseStatus");
  if (!status) return;
  if (!APP_SETTINGS.releaseGrades) {
    status.textContent = "Grades are currently withheld from students.";
  } else if ((APP_SETTINGS.requireReviewBeforeFinalGrade || APP_SETTINGS.autoReleaseAfterReview) && !review.complete) {
    status.textContent = `${review.pending} written response(s) still require review. Grades will remain hidden until review is complete.`;
  } else {
    status.textContent = "Grades and enabled feedback are currently released to students.";
  }
}

function cacheDOM(){
  UI.fileInput = document.getElementById("questionFiles");
  UI.loadButton = document.getElementById("loadBtn");
  UI.submitButton = document.getElementById("submitBtn");
  UI.resetButton = document.getElementById("resetBtn");
  UI.printButton = document.getElementById("printBtn");
  UI.instructorPrintButton = document.getElementById("instructorPrintBtn");
  UI.instructorExportButton = document.getElementById("instructorExportBtn");
  UI.examContainer = document.getElementById("examContainer");
  UI.results = document.getElementById("results");
  UI.status = document.getElementById("statusMessage");
  UI.examSection = document.getElementById("examSection");
  UI.resultsSection = document.getElementById("resultsSection");
  UI.examInfo = document.getElementById("examInfo");
  UI.questionCount = document.getElementById("questionCount");
  UI.pointCount = document.getElementById("pointCount");
  UI.studentName = document.getElementById("studentName");
  UI.instructorSection = document.getElementById("instructorSection");
  UI.instructorSummary = document.getElementById("instructorSummary");
  UI.gradingQueue = document.getElementById("gradingQueue");
  UI.mcMsOverrideSection =document.getElementById("mcMsOverrideSection");
  UI.mcMsOverrideQueue =document.getElementById("mcMsOverrideQueue");
  UI.instructorButton = document.getElementById("instructorButton");
  UI.instructorDashboard = document.getElementById("instructorDashboard");
  UI.gradebook = document.getElementById("gradebook");

  UI.studentName.addEventListener("input", () => {UI.studentName.classList.remove("missingField");});

  if(!UI.fileInput){
    error("Missing #questionFiles element.");
  }
  if(!UI.examContainer){
    error("Missing #examContainer element.");
  }
  if(!UI.results){
    error("Missing #results element.");
  }
}

function setStatus(message,color="black"){
  debug("SET STATUS CALLED:", message);

  if(!UI.status){
    error("UI.status does not exist.");
    return;
  }
  UI.status.textContent = message;
  UI.status.style.color = color;

  debug("STATUS UPDATED");
}

/*=====================================
    RESULTS WINDOW VISIBILITY TOGGLE
=====================================*/
function showResults() {
  debug("Attempting to show results.");

  // Safety check: results should only be shown after final submission
  if (!AppState.examSubmitted) {
    warn("Results blocked: exam has not been submitted.");
    UI.resultsSection.hidden = true;
    return;
  }
  if (!UI.resultsSection) {
    error("Results section could not be found in the DOM.");
    return;
  }

  UI.resultsSection.hidden = false;
  debug("Results section displayed.");
}

function hideResults() {
  UI.resultsSection.hidden = true;
  UI.results.innerHTML = "";
  const resultsSummary = document.getElementById("resultsSummary");
  if (resultsSummary) resultsSummary.hidden = false;
}

/*=====================================
    APPLICATION PAGE TABS
=====================================*/
function initializePageTabs() {
  const wrapper = document.querySelector(".wrapper");
  const instructorSection = document.getElementById("instructorSection");

  if (!wrapper || !instructorSection) {
    error("Page tab initialization failed.");
    return;
  }

  /*-----------------------------------
      CREATE TAB NAVIGATION
  -----------------------------------*/
  const tabNavigation = document.createElement("nav");
  tabNavigation.className = "pageTabs noPrint";
  tabNavigation.setAttribute("aria-label", "Application pages");

  /*-----------------------------------
      CREATE STUDENT PAGE
  -----------------------------------*/
  const studentPage = document.createElement("div");
  studentPage.id = "studentPage";
  studentPage.className = "appPage";

  /*-----------------------------------
      CREATE MAIN APPLICATION HEADER
  -----------------------------------*/
  const appHeader = document.createElement("header");
  appHeader.id = "appHeader";
  appHeader.className = "appHeader noPrint";

  const appTitle = document.createElement("h1");
  appTitle.id = "appTitle";
  appTitle.textContent = "Test Generation and Recording System";

  const appSubtitle = document.createElement("p");
  appSubtitle.className = "appSubtitle";
  appSubtitle.textContent = "Student Assessment and Instructor Reporting";

  appHeader.appendChild(appTitle);
  appHeader.appendChild(appSubtitle);

  // Persistent appearance and instructor-controlled result visibility settings.
  const headerSettings = document.createElement("div");
  headerSettings.className = "headerSettings noPrint";
  headerSettings.innerHTML = `
    <div class="themeSetting" role="group" aria-label="Color theme">
      <span class="settingLabel">Appearance</span>
      <button type="button" id="lightModeBtn" class="themeButton">☀ Light</button>
      <button type="button" id="darkModeBtn" class="themeButton">☾ Dark</button>
    </div>
  `;
  appHeader.appendChild(headerSettings);
  appHeader.appendChild(tabNavigation);

  /*-----------------------------------
      CREATE SAVED REPORT PAGE
  -----------------------------------*/
  const reportsPage = document.createElement("section");
  reportsPage.id = "reportsPage";
  reportsPage.className = "appPage";
  reportsPage.hidden = true;

  reportsPage.innerHTML = `
    <h1>Saved Student Reports</h1>

    <div class="reportImportPanel">
      <h2>Import Student Report</h2>
      <p>Select a previously exported student report JSON file.</p>
      <label for="studentReportFile">Import Saved Report:</label>
      <input type="file" id="studentReportFile" accept=".json,application/json">
      <button type="button" id="importStudentReportBtn">Import Report</button>
      <p id="reportImportStatus"></p>
    </div>

    <div id="importedReportContainer"></div>
  `;

  /*-----------------------------------
      CREATE TAB BUTTONS
  -----------------------------------*/
  const tabDefinitions = [
    {
      id: "studentTab",
      label: "Student Test",
      page: studentPage
    },
    {
      id: "reportsTab",
      label: "Saved Reports",
      page: reportsPage
    },
    {
      id: "instructorTab",
      label: "Instructor View",
      page: instructorSection
    }
  ];

  tabDefinitions.forEach(tab => {
    const button = document.createElement("button");
    button.type = "button";
    button.id = tab.id;
    button.className = "pageTab";
    button.textContent = tab.label;

    button.addEventListener("click", () => {
      activatePageTab(tab.id);
    });

    tabNavigation.appendChild(button);
  });

  /*-----------------------------------
      MOVE EXISTING STUDENT CONTENT
      INTO THE STUDENT PAGE
  -----------------------------------*/
  const existingChildren = [...wrapper.children];
  existingChildren.forEach(child => {
    if (child === instructorSection || child === tabNavigation) {
      return;
    }

    studentPage.appendChild(child);
  });

  
/*-----------------------------------
    ADD PAGE CONTAINERS
-----------------------------------*/
  // Place the main title and tabs at the top of the application.
  wrapper.insertBefore(appHeader, wrapper.firstChild);

  // Add the individual pages after the header.
  wrapper.appendChild(studentPage);
  wrapper.appendChild(reportsPage);

  // Instructor section remains its own page.
  instructorSection.classList.add("appPage");
  instructorSection.hidden = true;

  /*-----------------------------------
      INITIALIZE PERSISTENT SETTINGS
  -----------------------------------*/
  loadAppSettings();
  INSTRUCTOR_SETTING_KEYS.forEach(key => {
    const control = document.getElementById(`setting_${key}`);
    if (control) control.addEventListener("change", () => updateInstructorSetting(key, control.checked));
  });
  renderInstructorSettings();

  document.getElementById("lightModeBtn")?.addEventListener("click", () => setAppTheme("light"));
  document.getElementById("darkModeBtn")?.addEventListener("click", () => setAppTheme("dark"));
  applyAppTheme();

  /*-----------------------------------
      INITIAL PAGE
  -----------------------------------*/
  activatePageTab("studentTab");

  debug("Application page tabs initialized.");
}

/*=====================================
    ACTIVATE PAGE TAB
=====================================*/
function activatePageTab(tabId) {
  if (tabId === "instructorTab" && !AppState.examSubmitted) {
    alert("Please submit the exam before opening Instructor View.");
    tabId = "studentTab";
  }

  const studentPage = document.getElementById("studentPage");
  const reportsPage = document.getElementById("reportsPage");
  const instructorPage = document.getElementById("instructorSection");

  const pages = {studentTab: studentPage, reportsTab: reportsPage, instructorTab: instructorPage};

  Object.entries(pages).forEach(([id, page]) => {
    if (page) {
      page.hidden = id !== tabId;
    }

    const button = document.getElementById(id);
    if (button) {
      button.classList.toggle("active", id === tabId);
      button.setAttribute("aria-selected", id === tabId ? "true" : "false");
    }
  });

  debug("Active page tab:", tabId);
}
