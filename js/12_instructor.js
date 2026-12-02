/*=====================================
    12_instructor.js
    INSTRUCTOR VIEW FUNCTIONS
=====================================*/


/*=====================================
    OPEN INSTRUCTOR VIEW
=====================================*/

function openInstructorView() {
  debug("Opening instructor view.");
  /*-----------------------------------
      REQUIRE SUBMITTED EXAM
  -----------------------------------*/
  if (!AppState.examSubmitted) {
    alert("Please submit the test before opening Instructor View.");
    return;
  }

  /*-----------------------------------
      SWITCH TO INSTRUCTOR TAB
  -----------------------------------*/
  if (typeof activatePageTab === "function") {
    activatePageTab("instructorTab");
  } else {
    error("Instructor page tab function is unavailable.");
    return;
  }

  /*-----------------------------------
      RENDER INSTRUCTOR CONTENT
  -----------------------------------*/
  renderInstructorDashboard();
  renderInstructorSummary();
  updateWrittenGradingProgress();
  renderGradingQueue();
  renderMCMSOverrideQueue();
  renderInstructorGradingStatus();

  /*-----------------------------------
      RENDER GRADEBOOK
  -----------------------------------*/
  renderGradebook();

  debug("Instructor View opened successfully.");
}

/*=====================================
    INSTRUCTOR DASHBOARD
=====================================*/
function renderInstructorDashboard(){
  let correct = 0;
  let partial = 0;
  let incorrect = 0;
  let review = 0;

  AppState.grading.results.forEach(result=>{
    switch(result.status){
      case "correct":
        correct++;
        break;
      case "partial":
        partial++;
        break;
      case "incorrect":
        incorrect++;
        break;
      case "review":
        review++;
        break;
    }
  });

  const score = AppState.grading.score;

  UI.instructorDashboard.innerHTML = `
    <h3>Exam Summary</h3>
    <table class="dashboardTable">
      <tr>
        <td>Student</td>
        <td>${document.getElementById("studentName").value}</td>
      </tr>
      <tr>
        <td>Overall Score</td>
        <td>${score.earned}/${score.possible}
        (${score.percent.toFixed(1)}%)</td>
      </tr>
      <tr>
        <td>Total Questions</td>
        <td>${AppState.exam.questionBank.length}</td>
      </tr>
      <tr>
        <td>✔ Correct</td>
        <td>${correct}</td>
      </tr>
      <tr>
        <td>− Partial</td>
        <td>${partial}</td>
      </tr>
      <tr>
        <td>✘ Incorrect</td>
        <td>${incorrect}</td>
      </tr>
      <tr>
        <td>? Pending Review</td>
        <td>${review}</td>
      </tr>
    </table>
  `;
}

/*=====================================
    INSTRUCTOR SUMMARY
=====================================*/
function renderInstructorSummary(){
  const score = AppState.grading.score;

  UI.instructorSummary.innerHTML = `
  <h3>Student: ${document.getElementById("studentName").value}</h3>
  <p>Score:<strong>${score.earned}/${score.possible}</strong>(${score.percent.toFixed(1)}%)</p>
  `;
}

/*=====================================
    INSTRUCTOR GRADING QUEUE FOR SA/LA QUESTIONS
=====================================*/
function renderGradingQueue() {
  updateWrittenGradingProgress();
  UI.gradingQueue.innerHTML = "";
  let found = false;

  AppState.grading.results.forEach((r, index) => {
    // Only show SA and LA questions
    if (r.type !== "SA" && r.type !== "LA") {
      return;
    }

    found = true;
    const isGraded = r.instructorGraded === true;
    let statusIcon = "?";
    let statusClass = "review";

    if (r.status === "correct") {
      statusIcon = "✔";
      statusClass = "correct";
    }
    else if (r.status === "partial") {
      statusIcon = "−";
      statusClass = "partial";
    }
    else if (r.status === "incorrect") {
      statusIcon = "✘";
      statusClass = "incorrect";
    }

    UI.gradingQueue.innerHTML += `
      <div class="gradeCard">
        <h3>Question ${index + 1}<span class="gradeStatus ${statusClass}">${statusIcon}</span></h3>
        <p><strong>Question:</strong>${r.question}</p>
        <p><strong>Student Answer:</strong></p>
        <div class="studentAnswer">${r.answer || "(No answer)"}</div>
        <p class="modelAnswer"><strong>Expected / Correct Answer:</strong></p>
        <div class="studentAnswer modelAnswerText">${r.modelAnswer || "(No expected answer provided in the question bank)"}</div>
        <label for="grade${index}"><strong>Points:</strong></label>
        <input
          type="number"
          id="grade${index}"
          value="${r.earned || 0}"
          min="0"
          max="${r.points}"
          step="1"
        >
        /${r.points}
        <label for="comment${index}" class="instructorCommentLabel"><strong>Instructor Comments:</strong></label>

        <textarea
          id="comment${index}"
          class="instructorComment"
          rows="4"
          placeholder="Enter comments for this question..."
        >${r.comment || ""}</textarea>

        <button type="button" onclick="saveGrade(${index})">${isGraded ? "Update Grade" : "Save Grade"}</button>
      </div>
    `;
  });

  if (!found) {
    UI.gradingQueue.innerHTML = "<p>No SA/LA questions require grading.</p>";
  }
}

/*=====================================
    MC/MS OVERRIDE QUEUE
=====================================*/
function renderMCMSOverrideQueue() {
  debug("=====================================");
  debug("Rendering MC/MS override queue.");
  debug("UI.mcMsOverrideQueue:", UI.mcMsOverrideQueue);
  debug("AppState.grading.results:", AppState.grading.results);

  if (!UI.mcMsOverrideQueue) {
    error("MC/MS override queue element was not found.");
    return;
  }

  UI.mcMsOverrideQueue.innerHTML = "";
  let found = false;

  AppState.grading.results.forEach((r, index) => {
    debug("Checking override question:", index + 1, "Type:", r.type, "Type JSON:", JSON.stringify(r.type), "Question:", r.question);

    if (r.type !== "MC" && r.type !== "MS") {
      debug("Question skipped from MC/MS override queue:", index + 1, "because type is:", JSON.stringify(r.type));
      return;
    }

    debug("MC/MS override question found:", index + 1, r.type);

    found = true;

    /* Preserve the automatically calculated score. This is only set the first time the override queue encounters this question.*/
    if (typeof r.autoEarned === "undefined") {
      r.autoEarned = Number(r.earned);
    }

    let statusIcon = "?";
    let statusClass = "review";

    if (r.status === "correct") {
      statusIcon = "✔";
      statusClass = "correct";
    }
    else if (r.status === "partial") {
      statusIcon = "−";
      statusClass = "partial";
    }
    else if (r.status === "incorrect") {
      statusIcon = "✘";
      statusClass = "incorrect";
    }

    const studentAnswer = Array.isArray(r.answer) ? r.answer.join(", ") : r.answer;
    const correctAnswer = (r.type === "SA" || r.type === "LA")
      ? (r.modelAnswer || "(No expected answer provided in the question bank)")
      : (Array.isArray(r.correct) ? r.correct.join(", ") : r.correct);

    UI.mcMsOverrideQueue.innerHTML += `
      <div class="gradeCard">
        <h3>Question ${index + 1}<span class="gradeStatus ${statusClass}">${statusIcon}</span></h3>
        <p><strong>Question:</strong>${r.question}</p>
        <p><strong>Student Answer:</strong>${studentAnswer || "(No answer)"}</p>
        <p><strong>Correct Answer:</strong>${correctAnswer}</p>
        <p><strong>Automatic Grade:</strong>${r.autoEarned}/${r.points}</p>
        <label for="overrideGrade${index}"><strong>Instructor Override:</strong></label>

        <input
          type="number"
          id="overrideGrade${index}"
          value="${r.earned}"
          min="0"
          max="${r.points}"
          step="1"
        >
        /${r.points}

        <label for="overrideComment${index}" class="instructorCommentLabel"><strong>Instructor Comments:</strong></label>

        <textarea
          id="overrideComment${index}"
          class="instructorComment"
          rows="4"
          placeholder="Enter comments explaining this override..."
        >${r.comment || ""}</textarea>

        <button type="button" onclick="saveMCMSOverride(${index})">${r.overridden ? "Update Override" : "Save Override"}</button>
      </div>
    `;
  });

  if (!found) {
    UI.mcMsOverrideQueue.innerHTML =
      "<p>No MC/MS questions available for override.</p>";
  }
}

/*=====================================
    SAVE MC/MS OVERRIDE
=====================================*/
function saveMCMSOverride(index) {
  debug("Saving/updating MC/MS override:", index);

  /*-----------------------------------
      REMEMBER INSTRUCTOR POSITION
  -----------------------------------*/
  const instructorSection = document.getElementById("instructorSection");
  const instructorScrollPosition = instructorSection ? instructorSection.getBoundingClientRect().top + window.scrollY : window.scrollY;

  debug("Instructor section position saved:", instructorScrollPosition);

  /*-----------------------------------
      GET RESULT
  -----------------------------------*/
  const result = AppState.grading.results[index];

  if (!result) {
    error("Cannot find grading result for override:", index);
    return;
  }

  /*-----------------------------------
      GET INPUTS
  -----------------------------------*/
  const input = document.getElementById(`overrideGrade${index}`);
  const commentInput = document.getElementById(`overrideComment${index}`);

  if (!input) {
    error("Override grade input not found:", index);
    return;
  }

  /*-----------------------------------
      VALIDATE POINT VALUE
  -----------------------------------*/
  let points = Number(input.value);

  if (!Number.isFinite(points)) {
    alert("Please enter a valid point value.");
    input.focus();
    return;
  }

  /*-----------------------------------
      VALIDATE GRADE RANGE
  -----------------------------------*/
  if (points < 0) {
    points = 0;
  }

  if (points > Number(result.points)) {
    points = Number(result.points);
  }

  input.value = points;

  /*-----------------------------------
      PRESERVE AUTOMATIC GRADE
  -----------------------------------*/
  if (typeof result.autoEarned === "undefined") {
    result.autoEarned = Number(result.earned);
  }

  /*-----------------------------------
      SAVE INSTRUCTOR OVERRIDE
  -----------------------------------*/
  result.earned = points;
  result.overridden = true;

  /*-----------------------------------
      SAVE INSTRUCTOR COMMENT
  -----------------------------------*/
  result.comment = commentInput ? commentInput.value.trim() : "";

  /*-----------------------------------
      DETERMINE FINAL STATUS
  -----------------------------------*/
  result.status = getGradeStatus(result.earned, result.points);

  debug("MC/MS override saved:", result.question, "Automatic:", result.autoEarned, "Override:", result.earned, "Status:", result.status, "Comment:", result.comment);

  /*-----------------------------------
      RECALCULATE OVERALL SCORE
  -----------------------------------*/
  recalculateScore();
  if (typeof syncAutomaticGradeRelease === "function") syncAutomaticGradeRelease();

  /*-----------------------------------
      UPDATE ACTIVE GRADEBOOK ATTEMPT
  -----------------------------------*/
  if (typeof AppState.activeGradebookIndex === "number" && typeof updateCurrentGradebookAttempt === "function") {
    debug("Updating active gradebook attempt after MC/MS override.");
    updateCurrentGradebookAttempt();
  }
  else {
    debug("No active gradebook attempt available for MC/MS override.");
  }

  /*-----------------------------------
      UPDATE STUDENT RESULTS
  -----------------------------------*/
  renderResults();

  /*-----------------------------------
      UPDATE INSTRUCTOR SUMMARY
  -----------------------------------*/
  renderInstructorSummary();

  /*-----------------------------------
      UPDATE INSTRUCTOR DASHBOARD
  -----------------------------------*/
  renderInstructorDashboard();

  /*-----------------------------------
      UPDATE MC/MS OVERRIDE QUEUE
  -----------------------------------*/
  renderMCMSOverrideQueue();

  /*-----------------------------------
      UPDATE WRITTEN GRADING STATUS
  -----------------------------------*/
  renderInstructorGradingStatus();
  if (typeof renderInstructorSettings === "function") renderInstructorSettings();

  /*-----------------------------------
      RETURN TO INSTRUCTOR VIEW
  -----------------------------------*/
  setTimeout(() => {
    const updatedInstructorSection = document.getElementById("instructorSection");
    if (updatedInstructorSection) {
      updatedInstructorSection.hidden = false;
      updatedInstructorSection.scrollIntoView({behavior: "instant", block: "start"});

      debug("Returned to instructor section after MC/MS override.");
    }
    else {
      window.scrollTo({top: instructorScrollPosition, behavior: "instant"});
      debug("Instructor section not found; restored previous scroll position:", instructorScrollPosition);
    }
  }, 50);

  debug("MC/MS override update complete:", result.question);
  alert("MC/MS override saved.");
}

/*=====================================
    SAVE SA/LA GRADE
=====================================*/
function saveGrade(index) {
  debug("Saving/updating written-response grade:", index);

  /*-----------------------------------
      REMEMBER INSTRUCTOR POSITION
  -----------------------------------*/
  const instructorSection = document.getElementById("instructorSection");
  const instructorScrollPosition = instructorSection ? instructorSection.getBoundingClientRect().top + window.scrollY : window.scrollY;
  debug("Instructor section position saved:", instructorScrollPosition);

  const input = document.getElementById(`grade${index}`);
  const commentInput = document.getElementById(`comment${index}`);
  if (!input) {
    error("Grade input not found:", `grade${index}`);
    return;
  }

  const result = AppState.grading.results[index];
  if (!result) {
    error("Grading result not found:", index);
    return;
  }

  const points = Number(input.value);
  const possiblePoints = Number(result.points);

  /*-----------------------------------
      VALIDATE NUMERIC VALUE
  -----------------------------------*/
  if (!Number.isFinite(points)) {
    warn("Invalid written-response grade:", input.value);
    alert("Please enter a valid numeric grade.");
    input.focus();
    return;
  }

  /*-----------------------------------
      VALIDATE GRADE RANGE
  -----------------------------------*/
  if (points < 0 || points > possiblePoints) {
    warn("Written-response grade outside valid range:", points, "of", possiblePoints);
    alert(`The grade must be between 0 and ${possiblePoints} points.`);
    input.focus();
    return;
  }

  /*-----------------------------------
      SAVE GRADE
  -----------------------------------*/
  result.earned = points;

  /*-----------------------------------
      MARK AS INSTRUCTOR GRADED
  -----------------------------------*/
  result.instructorGraded = true;

  /*-----------------------------------
      DETERMINE STATUS
  -----------------------------------*/
  result.status = getGradeStatus(result.earned, result.points);

  /*-----------------------------------
      SAVE INSTRUCTOR COMMENT
  -----------------------------------*/
  result.comment = commentInput ? commentInput.value.trim() : "";
  debug("Written-response grade saved:", result.question, `${points}/${possiblePoints}`, result.status, "Comment:", result.comment);

  /*-----------------------------------
      RECALCULATE OVERALL SCORE
  -----------------------------------*/
  recalculateScore();
  if (typeof syncAutomaticGradeRelease === "function") syncAutomaticGradeRelease();

  /*-----------------------------------
      UPDATE ACTIVE GRADEBOOK ATTEMPT
  -----------------------------------*/
  if (typeof AppState.activeGradebookIndex === "number" && typeof updateCurrentGradebookAttempt === "function") {
    debug("Updating active gradebook attempt after written-response grade.");
    updateCurrentGradebookAttempt();
  }
  else {
    debug("No active gradebook attempt available after written-response grade.");
  }

  /*-----------------------------------
      UPDATE GRADING PROGRESS
  -----------------------------------*/
  updateWrittenGradingProgress();

  /*-----------------------------------
      REFRESH VISIBLE REPORTS
  -----------------------------------*/
  renderResults();
  renderInstructorSummary();
  renderInstructorDashboard();
  renderInstructorGradingStatus();
  if (typeof renderInstructorSettings === "function") renderInstructorSettings();

  /*-----------------------------------
      REFRESH GRADING QUEUE
  -----------------------------------*/
  renderGradingQueue();

  /*-----------------------------------
      RETURN TO INSTRUCTOR VIEW
  -----------------------------------*/
  setTimeout(() => {
    const updatedInstructorSection = document.getElementById("instructorSection");
    if (updatedInstructorSection) {
      updatedInstructorSection.hidden = false;
      updatedInstructorSection.scrollIntoView({behavior: "instant", block: "start"});
      debug("Returned to instructor section after grade save.");
    }
    else {
      window.scrollTo({top: instructorScrollPosition, behavior: "instant"});
      debug("Instructor section not found; restored previous scroll position:", instructorScrollPosition);
    }
  }, 50);

  debug("Written-response grade/comment update complete:", result.question);
  alert("Grade and comments saved successfully.");
}

/*=====================================
    UPDATE CURRENT GRADEBOOK ATTEMPT
=====================================*/
function updateCurrentGradebookAttempt() {
  debug("Updating current gradebook attempt.");
  if (typeof AppState.activeGradebookIndex !== "number" || !AppState.gradebook || !AppState.gradebook[AppState.activeGradebookIndex]) {
    warn("No active gradebook attempt available to update.");
    return;
  }

  const attempt = AppState.gradebook[AppState.activeGradebookIndex];

  attempt.student = document.getElementById("studentName")?.value.trim() || attempt.student || "Unknown Student";
  attempt.score = AppState.grading.score.earned;
  attempt.possible = AppState.grading.score.possible;
  attempt.percent = AppState.grading.score.percent;
  /*Replace the stored results with a completely independent copy of the current grading results.*/
  attempt.results = structuredClone(AppState.grading.results);

  debug("Current gradebook attempt updated:", AppState.activeGradebookIndex, `${attempt.score}/${attempt.possible}`, `${attempt.percent.toFixed(1)}%`);
  renderGradebook();
}

/*=====================================
    SCORE RECALCULATION
=====================================*/
function recalculateScore(){
  debug("Recalculating overall exam score.");
  let earned = 0;
  let possible = 0;

  AppState.grading.results.forEach(r => {
    earned += Number(r.earned) || 0;
    possible += Number(r.points) || 0;
  });

  const percent = possible > 0 ? (earned / possible) * 100 : 0;
  AppState.grading.score = {earned, possible, percent};
  debug("Overall exam score recalculated:", `${earned}/${possible}`, `${percent.toFixed(1)}%`);
}

/*=====================================
    RECALCULATE INSTRUCTOR SCORE
=====================================*/
function recalculateInstructorScore() {
  let earned = 0;
  let possible = 0;
  AppState.grading.results.forEach(result => {
    const points = Number(result.points) || 0;
    const resultEarned = Number(result.earned) || 0;
    possible += points;
    earned += resultEarned;
  });

  const percent = possible > 0? (earned / possible) * 100 : 0;
  AppState.grading.score = {earned, possible, percent};

  debug("Instructor score recalculated:", `${earned}/${possible}`, `${percent.toFixed(1)}%`);
  updatePrintReportHeader();
}

/*=====================================
    UPDATE WRITTEN QUESTION GRADE
=====================================*/
function updateWrittenGrade(questionID, earnedPoints){
  const question = AppState.exam.questionBank.find(q => q.QuestionID === questionID);
  if(!question){
    error("Cannot find question:", questionID);
    return;
  }

  const result = AppState.grading.results.find(r => r.questionIndex === AppState.exam.questionBank.indexOf(question));
  if(!result){
    error("Cannot find grading result:", questionID);
    return;
  }

  result.earned = Number(earnedPoints);
  result.instructorGraded = true;

  const percent = result.earned / Number(question.Points);
  if(percent === 1){
    result.status = "correct";
  }
  else if(percent > 0){
    result.status = "partial";
  }
  else{
    result.status = "incorrect";
  }

  debug("Written grade updated:", question.Question, result.earned, "/", question.Points, result.status);

  renderResults();
}

/*=====================================
    RECALCULATE GRADEBOOK
=====================================*/
function recalculateGradebook(){
  let earned = 0;
  let possible = 0;

  AppState.grading.results.forEach(result=>{
    earned += Number(result.earned);
    possible += Number(result.points);
  });

  AppState.grading.score = {
    earned,
    possible,
    percent:(earned / possible) * 100
  };

  debug("Grade recalculated:", AppState.grading.score);
  renderResults();
}

/*=====================================
    SAVE GRADEBOOK ENTRY
=====================================*/
function saveGradebookEntry(){
  const studentName = document.getElementById("studentName")?.value.trim() || "Unknown Student";
  const attempt = {
    student: studentName,
    score: AppState.grading.score.earned,
    possible: AppState.grading.score.possible,
    percent: AppState.grading.score.percent,
    submitted: new Date().toLocaleString(),
    /*Keep an independent copy of the grading results. This preserves grades, statuses, comments, automatic grades, and overrides for this attempt.*/
    results: structuredClone(AppState.grading.results)
  };

  AppState.gradebook.push(attempt);
  AppState.activeGradebookIndex = AppState.gradebook.length - 1;
  debug("Gradebook entry saved:", AppState.activeGradebookIndex);
  debug("Gradebook entries:", AppState.gradebook.length);
  debug("Active gradebook attempt set:", AppState.activeGradebookIndex);
}

/*=====================================
    UPDATE CURRENT GRADEBOOK ENTRY
=====================================*/
function updateCurrentGradebookEntry() {
  debug("Updating current gradebook entry.");

  /*-----------------------------------
      VERIFY ACTIVE ATTEMPT
  -----------------------------------*/
  if (
    typeof AppState.activeGradebookIndex !== "number" ||
    !AppState.gradebook ||
    !AppState.gradebook[AppState.activeGradebookIndex]
  ) {
    warn("No active gradebook attempt available to update.");
    return;
  }

  const attemptIndex = AppState.activeGradebookIndex;
  const attempt = AppState.gradebook[attemptIndex];

  /*-----------------------------------
      UPDATE ATTEMPT
  -----------------------------------*/
  attempt.student = document.getElementById("studentName")?.value.trim() || attempt.student || "Unknown Student";
  attempt.score = AppState.grading.score.earned;
  attempt.possible = AppState.grading.score.possible;
  attempt.percent = AppState.grading.score.percent;
  attempt.results = structuredClone(AppState.grading.results);

  debug("Current gradebook entry updated:", attemptIndex, `${attempt.score}/${attempt.possible}`, `${attempt.percent.toFixed(1)}%`);

  renderGradebook();
}

/*=====================================
    RENDER GRADEBOOK
=====================================*/
function renderGradebook(){
  debug("Rendering gradebook.");
  if (!UI.gradebook) {
    error("Gradebook element not found.");
    return;
  }

  UI.gradebook.innerHTML = "";
  if (!AppState.gradebook || AppState.gradebook.length === 0) {
    UI.gradebook.innerHTML = `
      <tr>
        <td colspan="6" class="gradebookEmpty">No exam attempts have been recorded.</td>
      </tr>
    `;
    debug("Gradebook is empty.");
    return;
  }

  AppState.gradebook.forEach((attempt, index) => {
    const student = attempt.student || "Unknown Student";
    const score = `${Number(attempt.score) || 0}/${Number(attempt.possible) || 0}`;
    const percent = `${(Number(attempt.percent) || 0).toFixed(1)}%`;
    const submitted = attempt.submitted || "Unknown";
    UI.gradebook.innerHTML += `
      <tr>
        <td>${student}</td>
        <td class="gradebookScore">${score}</td>
        <td class="gradebookPercent">${percent}</td>
        <td class="gradebookStatus">✔ Complete</td>
        <td>${submitted}</td>
        <td class="gradebookActions">
          <button type="button" onclick="viewAttempt(${index})">View</button>
        </td>
      </tr>
    `;
  });

  debug("Gradebook rendered:", AppState.gradebook.length, "attempt(s).");
}

/*=====================================
    VIEW GRADEBOOK ATTEMPT (Reloads student's graded results into the instructor interface and makes this attempt the active gradebook record.
=====================================*/
function viewAttempt(index) {
  debug("Viewing gradebook attempt:", index);
  if (!AppState.gradebook || !AppState.gradebook[index]) {
    error("Cannot find gradebook attempt:", index);
    alert("The selected gradebook attempt could not be found.");
    return;
  }

  const attempt = AppState.gradebook[index];
      //SET ACTIVE ATTEMPT
  const studentNameInput = document.getElementById("studentName");
  if (studentNameInput) {
    studentNameInput.value = attempt.student || "";
    debug( "Student name restored for gradebook attempt:", studentNameInput.value);
  }
  AppState.activeGradebookIndex = index;
  debug("Active gradebook attempt set:", AppState.activeGradebookIndex, attempt.student);
      //RESTORE GRADING RESULTS
  AppState.grading.results = structuredClone(attempt.results || []);
      //RESTORE SCORE
  AppState.grading.score = { earned: Number(attempt.score) || 0, possible: Number(attempt.possible) || 0, percent: Number(attempt.percent) || 0};

  debug("Gradebook attempt loaded:", attempt.student, `${AppState.grading.score.earned}/${AppState.grading.score.possible}`, `${AppState.grading.score.percent.toFixed(1)}%`);

      //REFRESH INSTRUCTOR INTERFACE
  renderResults();
  renderInstructorDashboard();
  renderInstructorSummary();
  updateWrittenGradingProgress();
  renderGradingQueue();
  renderMCMSOverrideQueue();
  renderInstructorGradingStatus();

  debug("Gradebook attempt loaded into instructor interface.");
}

/*=====================================
    WRITTEN GRADING PROGRESS
======================================*/
function updateWrittenGradingProgress() {
  debug("Updating written grading progress.");
  const progressElement = document.getElementById("writtenGradingProgress");
  if (!progressElement) {
    warn("Written grading progress element not found.");
    return;
  }

  const writtenQuestions = AppState.grading.results.filter(result => result.type === "SA" || result.type === "LA");
  const total = writtenQuestions.length;
  const graded = writtenQuestions.filter(result => result.instructorGraded === true).length;

  if (total === 0) {
    progressElement.className = "gradingProgress complete";
    progressElement.innerHTML = `<strong>Written responses:</strong> None`;
    debug("Written grading progress: 0/0");
    return;
  }

  const remaining = total - graded;

  if (remaining === 0) {
    progressElement.className = "gradingProgress complete";
    progressElement.innerHTML = `
      <strong>✓ Written Response Grading Complete</strong>
      <p>${graded} of ${total} written responses graded.</p>
    `;
  }
  else {
    progressElement.className = "gradingProgress pending";
    progressElement.innerHTML = `
      <strong>Written Response Grading Progress</strong>
      <p>${graded} of ${total} written responses graded.</p>
      <p>${remaining} remaining.</p>
    `;
  }

  debug("Written grading progress:", `${graded}/${total}`);
}

/*=====================================
    GET GENERAL GRADE STATUS
=====================================*/
function getGradeStatus(earned, points) {
  const earnedPoints = Number(earned);
  const availablePoints = Number(points);

  if (earned === "" || earned === null || typeof earned === "undefined" || !Number.isFinite(earnedPoints) || !Number.isFinite(availablePoints) || availablePoints <= 0) {
    return "review";
  }
  if (earnedPoints <= 0) {
    return "incorrect";
  }
  if (earnedPoints >= availablePoints) {
    return "correct";
  }

  return "partial";
}

/*=====================================
    GET WRITTEN RESPONSE STATUS
=====================================*/
function getWrittenGradeStatus(earned, points) {
  return getGradeStatus(earned, points);
}

/*=====================================
    GET WRITTEN GRADING STATUS
=====================================*/
function getWrittenGradingStatus() {
  debug("Checking written-response grading status.");
  let totalWritten = 0;
  let gradedWritten = 0;
  const pendingWritten = [];

  AppState.grading.results.forEach((result, index) => {
    // Only SA/LA questions count as written responses.
    if (result.type !== "SA" && result.type !== "LA") {
      return;
    }

    totalWritten++;

    /*A written response is considered graded ONLY when the instructor has explicitly saved a grade.*/
    /*Do NOT use result.status here because a grade of 0 points produces an "incorrect" status even when the question has never been graded.*/
    const graded = result.instructorGraded === true;
    if (graded) {
      gradedWritten++;
    }
    else {
      pendingWritten.push({index: index, question: result.question});
    }
  });

  const status = {total: totalWritten, graded: gradedWritten, remaining: totalWritten - gradedWritten, pending: pendingWritten, complete: totalWritten === gradedWritten};
  debug("Written grading status:", `${status.graded}/${status.total}`, "complete:", status.complete);

  return status;
}

/*=====================================
    VERIFY INSTRUCTOR GRADING COMPLETE
=====================================*/
function verifyInstructorGradingComplete() {
  const status = getWrittenGradingStatus();
  debug("Instructor grading check:", status.graded, "/", status.total, "graded.");

  // No SA/LA questions
  if (status.total === 0) {
    return true;
  }
  // Everything is graded
  if (status.complete) {
    return true;
  }

  const remaining = status.remaining;
  const proceed = confirm(`${remaining} written-response question(s) still require instructor review.\n\n` + `If you continue, the report will be exporteded with those questions still marked "? Requires Instructor Review".\n\n` + `Continue anyway?`);

  if (!proceed) {
    debug("Instructor export/print cancelled because grading is incomplete.");
    return false;
  }
  debug("Instructor chose to continue with incomplete grading.");
  return true;
}

/*=====================================
    RENDER INSTRUCTOR GRADING STATUS
=====================================*/
function renderInstructorGradingStatus() {
  const container = document.getElementById("instructorGradingStatus");
  if (!container) {
    error("Instructor grading status element not found.");
    return;
  }

  const status = getWrittenGradingStatus();
  if (status.total === 0) {
    container.innerHTML = `
      <div class="gradingProgress complete">
        ✓ No written-response questions require grading.
      </div>
    `;
    return;
  }

  if (status.complete) {
    container.innerHTML = `
      <div class="gradingProgress complete">
        ✓ Instructor grading complete —
        ${status.graded}/${status.total}
        written-response questions graded.
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="gradingProgress pending">
      ⚠ Instructor grading incomplete —
      ${status.remaining}
      written-response question(s) still require review.
    </div>
  `;

  debug("Instructor grading incomplete:", status.remaining, "questions remaining.");
}

/*=====================================
    //BUILD INSTRUCTOR PRINT REPORT
=====================================*/
function buildInstructorPrintReport() {
  const studentName = document.getElementById("studentName")?.value.trim() || "Unknown Student";
  const score = AppState.grading.score;
  const studentNameElement = document.getElementById("instructorPrintStudentName");
  const dateElement = document.getElementById("instructorPrintDate");
  const scoreElement = document.getElementById("instructorPrintScore");
  const percentElement = document.getElementById("instructorPrintPercent");
  const statusElement = document.getElementById("instructorPrintGradingStatus");
  const resultsElement = document.getElementById("instructorPrintResults");

  if (!studentNameElement ||
      !dateElement ||
      !scoreElement ||
      !percentElement ||
      !statusElement ||
      !resultsElement) {
    error("Instructor print report elements are missing.");
    return;
  }

  studentNameElement.textContent = studentName;
  dateElement.textContent = new Date().toLocaleString();
  scoreElement.textContent = `${score.earned}/${score.possible}`;
  percentElement.textContent = `${score.percent.toFixed(1)}%`;

      //GRADING STATUS
  const gradingStatus = getWrittenGradingStatus();
  if (gradingStatus.complete) {
    statusElement.innerHTML = `
      <div class="printGradingComplete">
        <strong>✓ Instructor grading complete</strong>
        (${gradingStatus.graded}/${gradingStatus.total}
        written-response questions graded)
      </div>
    `;
  } else {
    statusElement.innerHTML = `
      <div class="printGradingIncomplete">
        <strong>⚠ Instructor grading incomplete</strong>
        (${gradingStatus.remaining}
        written-response question(s) still require review)
      </div>
    `;
  }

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

    const studentAnswer = Array.isArray(r.answer) ? r.answer.join(", ") : r.answer;
    const correctAnswer = (r.type === "SA" || r.type === "LA")
      ? (r.modelAnswer || "(No expected answer provided in the question bank)")
      : (Array.isArray(r.correct) ? r.correct.join(", ") : r.correct);
    const automaticGrade = typeof r.autoEarned !== "undefined" ? r.autoEarned : null;

    let gradeAdjustmentText = "";

    if (r.type === "MC" || r.type === "MS") {
      if (r.overridden) {
        gradeAdjustmentText = `<p><strong>Instructor Override:</strong> ${r.earned}/${r.points}</p>`;
      }
    } else if (r.type === "SA" || r.type === "LA") {
      gradeAdjustmentText =
        `<p><strong>Instructor Grade:</strong> ${r.earned}/${r.points}</p>`;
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

  debug("Instructor print report built.");
}
