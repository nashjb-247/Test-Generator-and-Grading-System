/*=====================================
    14_export.js
    REPORT EXPORT / PRINT FUNCTIONS
=====================================*/
/*=====================================
    STUDENT REPORT PRINTING
=====================================*/
function printStudentReport() {
  debug("Printing student report.");

  /*-----------------------------------
      EXAM MUST BE SUBMITTED
  -----------------------------------*/
  if (!AppState.examSubmitted) {
    warn("Student report print blocked: exam not submitted.");
    alert("The exam must be submitted before the results can be printed.");
    return;
  }

  /*-----------------------------------
      UPDATE PRINT HEADER
  -----------------------------------*/
  updatePrintReportHeader();
  debug("Opening student print dialog.");
  window.print();
}

/*=====================================
    EXPORT STUDENT REPORT JSON
=====================================*/
function exportStudentReportJSON() {
  debug("Exporting student report JSON.");

  if (!AppState.examSubmitted) {
    alert("The exam must be submitted before the student report can be exported.");
    return;
  }

  if (typeof areStudentResultsReleased === "function" && !areStudentResultsReleased()) {
    alert("Student results have not been released by the instructor yet.");
    return;
  }

  const studentName = document.getElementById("studentName")?.value.trim() || "Unknown Student";
  const score = AppState.grading.score;

  const report = {
    reportType: "StudentTestReport",
    reportVersion: 1,

    student: {
      name: studentName
    },

    exam: {
      date: new Date().toISOString()
    },

    score: {
      earned: score.earned,
      possible: score.possible,
      percent: score.percent
    },

    questions: AppState.grading.results.map(result => {
      const questionReport = {
        questionIndex: result.questionIndex,
        section: result.section,
        type: result.type,
        question: result.question,
        studentAnswer: result.answer,
        status: result.status
      };

      const isWritten = result.type === "SA" || result.type === "LA";
      const mayShowCorrectAnswer = isWritten
        ? APP_SETTINGS.showExpectedAnswers
        : (result.type === "MC" && APP_SETTINGS.showMCCorrectAnswers) ||
          (result.type === "MS" && APP_SETTINGS.showMSCorrectAnswers);

      if (mayShowCorrectAnswer) {
        questionReport.correctAnswer = isWritten ? result.modelAnswer : result.correct;
      }
      if (APP_SETTINGS.showQuestionScores) {
        questionReport.points = result.points;
        questionReport.earned = result.earned;
      }
      if (APP_SETTINGS.releaseComments && result.comment) {
        questionReport.instructorComment = result.comment;
      }
      return questionReport;
    })
  };

  const json = JSON.stringify(report, null, 2);
  const fileName = `${sanitizeFileName(studentName)}_Student_Report.json`;

  downloadFile(json, fileName, "application/json;charset=utf-8;");

  debug("Student report JSON exported:", fileName);
}


/*=====================================
    IMPORT STUDENT REPORT JSON
=====================================*/

function importStudentReportJSON() {
  const fileInput = document.getElementById("studentReportFile");
  const statusElement = document.getElementById("reportImportStatus");
  const container = document.getElementById("importedReportContainer");

  if (!fileInput || !statusElement || !container) {
    error("Student report import elements not found.");
    return;
  }

  const file = fileInput.files[0];

  if (!file) {
    alert("Please select a saved student report JSON file.");
    return;
  }

  const reader = new FileReader();

  reader.onload = function(event) {
    let report;

    try {
      report = JSON.parse(event.target.result);
    } catch (err) {
      error("Student report JSON parsing failed:", err);

      statusElement.textContent =
        "Error: The selected file is not valid JSON.";

      alert("The selected student report is not valid JSON.");
      return;
    }

    /*-----------------------------------
        VALIDATE REPORT FORMAT
    -----------------------------------*/

    if (
      report.reportType !== "StudentTestReport" ||
      report.reportVersion !== 1 ||
      !Array.isArray(report.questions) ||
      !report.student ||
      !report.score
    ) {
      statusElement.textContent =
        "Error: This file is not a supported student report.";

      alert("The selected file is not a supported student report.");
      return;
    }

    /*-----------------------------------
        RENDER SAVED REPORT
    -----------------------------------*/

    renderImportedStudentReport(report);

    statusElement.textContent =
      `Report imported successfully: ${report.student.name || "Unknown Student"}`;

    debug("Student report imported:", report);
  };

  reader.onerror = function() {
    error("Student report file could not be read.");

    statusElement.textContent =
      "Error: Could not read the selected file.";

    alert("The selected student report could not be read.");
  };

  reader.readAsText(file);
}

/*=====================================
    RENDER IMPORTED STUDENT REPORT
=====================================*/
function renderImportedStudentReport(report) {
  const container = document.getElementById("importedReportContainer");
  if (!container) {
    error("Imported report container not found.");
    return;
  }
  container.innerHTML = "";

  const reportElement = document.createElement("div");
  reportElement.className = "importedReport";

  const title = document.createElement("h2");
  title.textContent = `${report.student.name || "Unknown Student"} — Saved Report`;
  reportElement.appendChild(title);

  const date = document.createElement("p");
  date.textContent = `Date: ${report.exam?.date || "Not recorded"}`;
  reportElement.appendChild(date);

  const score = document.createElement("p");
  score.textContent = `Score: ${report.score.earned}/${report.score.possible}`;
  reportElement.appendChild(score);

  const percent = document.createElement("p");
  percent.textContent = `Percentage: ${Number(report.score.percent).toFixed(1)}%`;
  reportElement.appendChild(percent);

  /*-----------------------------------
      RENDER QUESTIONS
  -----------------------------------*/
  report.questions.forEach(question => {
    const card = document.createElement("div");
    card.className = "importedReportQuestion";

    const heading = document.createElement("h3");
    heading.textContent = `Question ${Number(question.questionIndex) + 1}`;
    card.appendChild(heading);

    const prompt = document.createElement("p");
    prompt.textContent = question.question || "";
    card.appendChild(prompt);

    const studentAnswer = document.createElement("p");
    studentAnswer.textContent = `Student Answer: ${formatReportAnswer(question.studentAnswer)}`;
    card.appendChild(studentAnswer);

    const correctAnswer = document.createElement("p");
    correctAnswer.textContent = `Correct Answer: ${formatReportAnswer(question.correctAnswer)}`;
    card.appendChild(correctAnswer);

    const grade = document.createElement("p");
    grade.textContent = `Score: ${question.earned}/${question.points}`;
    card.appendChild(grade);

    const status = document.createElement("p");
    status.textContent = `Status: ${question.status || "Not recorded"}`;
    card.appendChild(status);

    reportElement.appendChild(card);
  });

  container.appendChild(reportElement);
}

/*=====================================
    FORMAT REPORT ANSWER
=====================================*/
function formatReportAnswer(answer) {
  if (Array.isArray(answer)) {
    return answer.join(", ");
  }

  if (answer === null || answer === undefined || answer === "") {
    return "(No answer)";
  }

  return String(answer);
}


/*=====================================
    PRINT INSTRUCTOR REPORT
=====================================*/
function printInstructorReport() {
  debug("Instructor print requested.");

  /*-----------------------------------
      EXAM MUST BE SUBMITTED
  -----------------------------------*/
  if (!AppState.examSubmitted) {
    warn("Instructor report print blocked: exam not submitted.");
    alert("The exam must be submitted before the instructor report can be printed.");
    return;
  }

  /*-----------------------------------
      ALL WRITTEN QUESTIONS MUST BE GRADED
  -----------------------------------*/
  if (!verifyInstructorGradingComplete()) {
    debug("Instructor print cancelled.");
    return;
  }

  /*-----------------------------------
      RECALCULATE FINAL SCORE
  -----------------------------------*/
  recalculateScore();

  /*-----------------------------------
      BUILD THE CURRENT REPORT
  -----------------------------------*/
  buildInstructorPrintReport();
  debug("Instructor print report built.");

  /*-----------------------------------
      FIND THE ORIGINAL REPORT
  -----------------------------------*/
  const originalReport = document.getElementById("instructorPrintReport");
  if (!originalReport) {
    error("Instructor print report element not found.");
    alert("The instructor report could not be prepared for printing.");
    return;
  }

  /*-----------------------------------
      CREATE A STANDALONE PRINT COPY
  -----------------------------------*/
  const printReport = originalReport.cloneNode(true);
 
  // Keep the report's existing ID so the print CSS applies.
  printReport.id = "instructorPrintReport";
  // Remove any class that might hide the report on screen.
  printReport.classList.remove("printOnly");
  // Mark this as the temporary print copy.
  printReport.classList.add("instructorPrintReportPrintRoot");
  // Ensure the copy is not hidden.
  printReport.hidden = false;

  printReport.removeAttribute("aria-hidden");

  /*-----------------------------------
      ADD COPY DIRECTLY TO BODY
  -----------------------------------*/
  document.body.appendChild(printReport);

  /*-----------------------------------
      ACTIVATE PRINT MODE
  -----------------------------------*/
  document.body.classList.add("printingInstructorReport");
  debug("Standalone instructor print report created.");

  /*-----------------------------------
      PRINT AND CLEAN UP
  -----------------------------------*/
  try {
    window.print();
  } catch (err) {
    error("Instructor report printing failed:", err);
    alert("The instructor report could not be printed.");
  } finally {
    // Remove the temporary report after printing.
    printReport.remove();
    // Restore the normal application view.
    document.body.classList.remove("printingInstructorReport");

    debug("Instructor print mode cleared.");
  }
}

/*=====================================
    UPDATE INSTRUCTOR PRINT REPORT
=====================================*/
function updateInstructorPrintReport() {
  debug("Updating instructor print report.");

  /*-----------------------------------
      STUDENT INFORMATION
  -----------------------------------*/
  const studentName = document.getElementById("studentName")?.value.trim() || "Unknown Student";

  /*-----------------------------------
      CURRENT SCORE
  -----------------------------------*/
  const score = AppState.grading.score;

  /*-----------------------------------
      PRINT REPORT ELEMENTS
  -----------------------------------*/
  const studentElement = document.getElementById("instructorPrintStudentName");
  const dateElement = document.getElementById("instructorPrintDate");
  const scoreElement = document.getElementById("instructorPrintScore");
  const percentElement = document.getElementById("instructorPrintPercent");

  /*-----------------------------------
      UPDATE STUDENT NAME
  -----------------------------------*/
  if (studentElement) {
    studentElement.textContent = studentName;
  }

  /*-----------------------------------
      UPDATE DATE
  -----------------------------------*/
  if (dateElement) {
    dateElement.textContent = new Date().toLocaleString();
  }

  /*-----------------------------------
      UPDATE SCORE
  -----------------------------------*/
  if (scoreElement) {
    scoreElement.textContent = `${score.earned}/${score.possible}`;
  }

  /*-----------------------------------
      UPDATE PERCENTAGE
  -----------------------------------*/
  if (percentElement) {
    percentElement.textContent = `${score.percent.toFixed(1)}%`;
  }

  /*-----------------------------------
      UPDATE QUESTION RESULTS
  -----------------------------------*/
  renderInstructorPrintResults();
  debug("Instructor print report updated.");
}

/*=====================================
    RENDER INSTRUCTOR PRINT RESULTS
=====================================*/
function renderInstructorPrintResults() {
  const container = document.getElementById("instructorPrintResults");
  if (!container) {
    error("Instructor print results container not found.");
    return;
  }

  /*-----------------------------------
      CLEAR PREVIOUS REPORT
  -----------------------------------*/
  container.innerHTML = "";

  /*-----------------------------------
      RENDER EACH QUESTION
  -----------------------------------*/
    // RESULTS
  resultsElement.innerHTML = "";
  let previousSection = null;

  AppState.grading.results.forEach((r, index) => {
    const section = String(r.section || "").trim();

    if (AppState.exam.hasSections && section !== "" && section !== previousSection) {
      resultsElement.innerHTML += `<h2 class="exam-section-heading result-section-heading">${section}</h2>`;
    }

    let icon = "?";
    let iconClass = "review";

    switch (r.status) {
      case "correct":
        icon = "✔";
        iconClass = "correct";
        break;
      case "partial":
        icon = "−";
        iconClass = "partial";
        break;
      case "incorrect":
        icon = "✘";
        iconClass = "incorrect";
        break;
      case "review":
        icon = "?";
        iconClass = "review";
        break;
    }

    const studentAnswer = formatReportAnswer(r.answer);
    const correctAnswer = (r.type === "SA" || r.type === "LA")
      ? (r.modelAnswer || "(No expected answer provided in the question bank)")
      : formatReportAnswer(r.correct);
    const automaticGrade = typeof r.autoEarned !== "undefined" ? r.autoEarned : null;

    let gradeAdjustmentText = "";

    if (r.type === "MC" || r.type === "MS") {
      if (r.overridden) {
        gradeAdjustmentText = `<p><strong>Instructor Override:</strong> ${r.earned}/${r.points}</p>`;
      }
    } else if (r.type === "SA" || r.type === "LA") {
      gradeAdjustmentText = `<p><strong>Instructor Grade:</strong> ${r.earned}/${r.points}</p>`;
    }

    const commentText = r.comment ? `<p><strong>Instructor Comments:</strong> ${r.comment}</p>` : "";

    resultsElement.innerHTML += `
      <div class="instructorPrintQuestion">
        <h3><span class="statusIcon ${iconClass}">${icon}</span>Question ${index + 1}</h3>
        <p><strong>Type:</strong> ${r.type}</p>
        <p><strong>Question:</strong> ${r.question}</p>
        <p><strong>Student Answer:</strong> ${studentAnswer || "(No answer)"}</p>
        <p><strong>Correct Answer:</strong> ${correctAnswer || "(Not applicable)"}</p>
        ${automaticGrade !== null ? `<p><strong>Automatic Grade:</strong> ${automaticGrade}/${r.points}</p>` : ""}
        ${gradeAdjustmentText}
        <p><strong>Final Grade:</strong> ${r.earned}/${r.points}</p>
        <p><strong>Status:</strong><span class="statusIcon ${iconClass}">${icon}</span></p>
        ${commentText}
      </div>
    `;

    previousSection = section;
  });

  debug("Instructor print results rendered:", `${AppState.grading.results.length} questions.`);
}

/*=====================================
    EXPORT INSTRUCTOR REPORT
=====================================*/
function exportInstructorReport() {
  debug("Exporting instructor report.");

  /*-----------------------------------
      EXAM MUST BE SUBMITTED
  -----------------------------------*/
  if (!AppState.examSubmitted) {
    warn("Instructor report export blocked: exam not submitted.");
    alert("The exam must be submitted before the instructor report can be exported.");
    return;
  }

  /*-----------------------------------
      ALL WRITTEN QUESTIONS MUST BE GRADED
  -----------------------------------*/
  if (!verifyInstructorGradingComplete()) {
    debug("Instructor export cancelled: grading incomplete.");
    return;
  }

  /*-----------------------------------
      CONFIRM EXPORT
  -----------------------------------*/
  const exportConfirmed = confirm("Are you sure you want to export the instructor report?");
  if (!exportConfirmed) {
    debug("Instructor report export cancelled by user.");
    return;
  }

  /*-----------------------------------
      RECALCULATE FINAL SCORE

      This guarantees the CSV contains the latest instructor grades and MC/MS overrides.
  -----------------------------------*/
  recalculateScore();

  /*-----------------------------------
      STUDENT INFORMATION
  -----------------------------------*/
  const studentName = document.getElementById("studentName")?.value.trim() || "Unknown Student";
  const score = AppState.grading.score;

  /*-----------------------------------
      BUILD CSV
  -----------------------------------*/
  const rows = [];

  /*-----------------------------------
      REPORT HEADER
  -----------------------------------*/
  rows.push(["Instructor Grading Report"]);
  rows.push(["Student", studentName]);
  rows.push(["Score", `${score.earned}/${score.possible}`]);
  rows.push(["Percentage", `${score.percent.toFixed(1)}%`]);
  rows.push(["Date", new Date().toLocaleString()]);
  rows.push([]);

  /*-----------------------------------
      COLUMN HEADERS
  -----------------------------------*/
  rows.push(["Section", "Question", "Type", "Question Text", "Student Answer", "Correct Answer", "Points", "Automatic Earned", "Automatic Status", "Final Earned", "Final Status", "Overridden", "Instructor Comments"]);

    /*-----------------------------------
      QUESTION DATA
  -----------------------------------*/
  let previousSection = null;
  
  AppState.grading.results.forEach((result, index) => {
    const section = String(result.section || "").trim();

    if (AppState.exam.hasSections && section !== "" && section !== previousSection) {
      // Add a section divider row to the CSV.
      rows.push([`SECTION: ${section}`]);
    }

    const studentAnswer = Array.isArray(result.answer) ? result.answer.join(", ") : result.answer || "";

    let correctAnswer;
    if (result.type === "SA" || result.type === "LA") {
      correctAnswer = result.modelAnswer || "";
    } else {
      correctAnswer = formatReportAnswer(result.correct);
    }

    rows.push([section, index + 1, result.type, result.question, studentAnswer, correctAnswer, result.points, result.autoEarned ?? "", result.autoStatus || "", result.earned, result.status, result.overridden === true ? "Yes" : "No", result.comment || ""]);

    previousSection = section;
  });

  /*-----------------------------------
      CONVERT ROWS TO CSV
  -----------------------------------*/
  const csv = rows.map(row => row.map(escapeCSV).join(",")) .join("\n") + "\n";

  /*-----------------------------------
      FILE NAME
  -----------------------------------*/
  const fileName = `${sanitizeFileName(studentName)}_Instructor_Report.csv`;

  /*-----------------------------------
      DOWNLOAD
  -----------------------------------*/
  downloadFile(csv, fileName, "text/csv;charset=utf-8;");
  debug("Instructor report export completed:", fileName);
}

/*=====================================
    CSV ESCAPING
=====================================*/
function escapeCSV(value) {
  if (
    value === null || value === undefined
  ) {
    return '""';
  }

  const text = String(value);

  return `"${text.replace(/"/g, '""')}"`;
}

/*=====================================
    FILE DOWNLOAD
=====================================*/
function downloadFile(content, fileName, mimeType) {
  const blob = new Blob([content], {type: mimeType});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
  debug( "File downloaded:", fileName);
}

/*=====================================
    FILE NAME SANITIZATION
=====================================*/
function sanitizeFileName(name) {
  return String(name || "Student")
    .replace(/[<>:"/\\|?*]/g, "_")
    .replace(/\s+/g, "_")
    .trim();
}

/*=====================================
    EXPORT EVENT LISTENERS
=====================================*/
document.addEventListener(
  "DOMContentLoaded",
  () => {
    /*=================================
        STUDENT PRINT BUTTON
    =================================*/
    const studentPrintButton = document.getElementById("printBtn");

    if (studentPrintButton) {
      studentPrintButton.addEventListener("click", printStudentReport);
      debug("Student print button connected.");
    }
    else {
      warn("Student print button not found.");
    }

    /*=================================
        INSTRUCTOR PRINT BUTTON
    =================================*/
    const instructorPrintButton = document.getElementById("instructorPrintBtn");
    if (instructorPrintButton) {
      instructorPrintButton.addEventListener("click", printInstructorReport);
      debug("Instructor print button connected.");
    }
    else {
      warn("Instructor print button not found.");
    }

    /*=================================
        INSTRUCTOR EXPORT BUTTON
    =================================*/
    const instructorExportButton = document.getElementById("instructorExportBtn");

    if (instructorExportButton) {
      instructorExportButton.addEventListener("click", exportInstructorReport);
      debug("Instructor export button connected.");
    }
    else {
      warn("Instructor export button not found.");
    }
  }
);
