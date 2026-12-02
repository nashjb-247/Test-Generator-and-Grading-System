/*=====================================
    11_results.js
    RESULTS RENDERING FUNCTIONS
=====================================*/

/* Escape question-bank and response text before inserting it into result HTML. */
function escapeResultHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/*=====================================
    RENDER RESULTS
=====================================*/
function renderResults(shouldScroll = true){
  debug("Rendering results.", AppState.grading.results.length, "questions.");
  if (!AppState.examSubmitted) {
    warn("renderResults() blocked because the exam has not been submitted.");
    return;
  }
  UI.results.innerHTML = "";
  updatePrintReportHeader();

  const score = AppState.grading.score;
  const resultsSummary = document.getElementById("resultsSummary");
  const resultsScore = document.getElementById("resultsScore");
  const resultsPercent = document.getElementById("resultsPercent");

  if (typeof syncAutomaticGradeRelease === "function") syncAutomaticGradeRelease();
  const reviewState = typeof getWrittenReviewState === "function"
    ? getWrittenReviewState()
    : { total: 0, pending: 0, complete: true };
  const resultsReleased = typeof areStudentResultsReleased === "function"
    ? areStudentResultsReleased()
    : true;

  if (!resultsReleased) {
    if (resultsSummary) resultsSummary.hidden = true;
    UI.results.innerHTML = `
      <div class="resultsPendingRelease">
        <h2>Exam Submitted</h2>
        <p>Your exam has been submitted successfully. Your results are not yet available.</p>
        ${(APP_SETTINGS.requireReviewBeforeFinalGrade || APP_SETTINGS.autoReleaseAfterReview) && reviewState.pending > 0
          ? `<p>Instructor review is still in progress. ${reviewState.pending} written response(s) remain to be graded.</p>`
          : `<p>Your instructor has not released the grades yet.</p>`}
      </div>
    `;
    showResults();
    if (shouldScroll) UI.resultsSection.scrollIntoView({behavior:"smooth", block:"start"});
    if (typeof renderInstructorSettings === "function") renderInstructorSettings();
    return;
  }

  if (resultsSummary) resultsSummary.hidden = false;

  /*=====================================
      UPDATE RESULTS SUMMARY
  =====================================*/

  if (resultsScore) {
    resultsScore.textContent = `${score.earned}/${score.possible}`;
  }
  if (resultsPercent) {
    resultsPercent.textContent = `${score.percent.toFixed(1)}%`;
  }
  debug("Results summary updated:", score);

  /*=====================================
      RENDER RESULT CARDS
  =====================================*/
  let previousSection = null;

  AppState.grading.results.forEach(r => {
    const section = String(r.section || "").trim();

    // Add a divider when entering a named section.
    if (AppState.exam.hasSections && section !== "" && section !== previousSection) {
      UI.results.innerHTML += `<h2 class="exam-section-heading result-section-heading">${escapeResultHTML(section)}</h2>`;
    }

    let icon = "";
    let iconClass = "";

    switch (r.status) {
      case "correct":
        icon = "✔";
        iconClass = "correctIcon";
        break;
      case "incorrect":
        icon = "✘";
        iconClass = "incorrectIcon";
        break;
      case "partial":
        icon = "−";
        iconClass = "partialIcon";
        break;
      case "review":
        icon = "?";
        iconClass = "reviewIcon";
        break;
      default:
        icon = "";
        break;
    }

    const studentAnswer = escapeResultHTML(formatReportAnswer(r.answer));
    const safeQuestion = escapeResultHTML(r.question);
    const isWrittenQuestion = r.type === "SA" || r.type === "LA";
    const showExpectedAnswer = isWrittenQuestion && APP_SETTINGS.showExpectedAnswers;
    const showObjectiveCorrectAnswer = (r.type === "MC" && APP_SETTINGS.showMCCorrectAnswers) ||
      (r.type === "MS" && APP_SETTINGS.showMSCorrectAnswers);
    const displayedCorrectAnswer = escapeResultHTML(isWrittenQuestion
      ? formatReportAnswer(r.modelAnswer || "(No expected answer provided in the question bank)")
      : formatReportAnswer(r.correct));
    const correctAnswerLabel = isWrittenQuestion ? "Expected Answer:" : "Correct Answer:";
    const answerReferenceHTML = (showObjectiveCorrectAnswer || showExpectedAnswer)
      ? `<p class="expectedAnswerResult"><strong>${correctAnswerLabel}</strong> ${displayedCorrectAnswer}</p>`
      : "";
    const questionScoreHTML = APP_SETTINGS.showQuestionScores
      ? `<p><strong>Score:</strong> ${r.earned}/${r.points}</p>`
      : "";
    const commentHTML = APP_SETTINGS.releaseComments && r.comment
      ? `<p><strong>Instructor Comments:</strong> ${escapeResultHTML(r.comment)}</p>`
      : "";

    UI.results.innerHTML += `
      <div class="question resultCard scrollCard small">
        <h3><span class="statusIcon ${iconClass}">${icon}</span>Question ${r.questionIndex + 1}: ${safeQuestion}</h3>
        <p><strong>Your Answer:</strong> ${studentAnswer}</p>
        ${answerReferenceHTML}
        ${questionScoreHTML}
        ${commentHTML}
      </div>
    `;

    debug("Rendering result:", r.question, r.status, `${r.earned}/${r.points}`);
    previousSection = section;
  });

  showResults();
  if (typeof renderInstructorSettings === "function") renderInstructorSettings();
  if (shouldScroll) {
    UI.resultsSection.scrollIntoView({behavior:"smooth", block:"start"});
  }
}

/*=====================================
    UPDATE PRINT REPORT HEADER
=====================================*/
function updatePrintReportHeader() {
  const studentName = document.getElementById("studentName")?.value.trim() || "Unknown Student";
  const score = AppState.grading.score;
  const printStudentName = document.getElementById("printStudentName");
  const printDate = document.getElementById("printDate");
  const printScore = document.getElementById("printScore");
  const printPercent = document.getElementById("printPercent");

  if (printStudentName) {
    printStudentName.textContent = studentName;
  }
  if (printDate) {
    printDate.textContent = new Date().toLocaleString();
  }
  if (printScore) {
    printScore.textContent = `${score.earned}/${score.possible}`;
  }
  if (printPercent) {
    printPercent.textContent = `${score.percent.toFixed(1)}%`;
  }

  debug("Print report header updated.");
}
