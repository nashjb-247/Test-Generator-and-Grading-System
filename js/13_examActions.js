/*=====================================
    13_examActions.js
    EXAM ACTION FUNCTIONS
=====================================*/

/*=====================================
    SUBMIT EXAM
=====================================*/
function submitExam() {
  debug("Submit button clicked.");
  //Always hide results until a valid submission is completed.
  hideResults();
  UI.results.innerHTML = "";

  if (!AppState.examLoaded){
    warn("Submit attempted before exam loaded.");
    alert("Please load a question bank first.");
    return;
  }

  const studentInput = document.getElementById("studentName");
  studentInput.classList.remove("missingField");
  if (studentInput.value.trim() === "") {
    hideResults();
    studentInput.classList.add("missingField");
    alert("Please enter your name before submitting the test.");
    studentInput.focus();
    return;
  }

  debug("Exam loaded. Beginning validation.");

  const unanswered = validateExam();
  debug("Validation complete.", unanswered.length, "unanswered questions.");
  if (unanswered.length > 0) {
    hideResults();
    warn("Submission blocked. Unanswered questions:", unanswered);
    alert(`You have ${unanswered.length} unanswered question(s).\n\n` + "They have been highlighted in orange.");
    return;
  }

  const confirmed = confirm("Are you sure you want to submit your test?\n\n" + "Once submitted your answers cannot be changed.");
  if (!confirmed) {
    hideResults();
    debug("Submission cancelled.");
    return;
  }

  debug("Collecting student answers.");
  collectStudentAnswers();

  AppState.examSubmitted = true;
  debug("Exam submitted. Starting grading.");
  gradeExam();

  UI.printButton.disabled = false;
  debug("Print button enabled.");

  debug("Attempt saved to gradebook.");
  saveGradebookEntry();
  renderGradebook();
  
  debug("Results generated.");
  UI.instructorButton.hidden=false;
  renderResults();
  UI.printButton.disabled = false;
  
}

/*=====================================
    COLLECT STUDENT ANSWERS
=====================================*/
function collectStudentAnswers() {
  debug("Collecting student answers...");

  AppState.exam.studentAnswers = {};
  AppState.exam.questionBank.forEach((question, index) => {
    debug("Collecting answer for question", index+1, question.Type);

    switch (question.Type) {
      case "MC": {
        const selected = document.querySelector(`input[name="q${index}"]:checked`);
        AppState.exam.studentAnswers[question.QuestionID] = selected ? selected.value : "";
        break;
      }

      case "MS": {
        const selected = [...document.querySelectorAll(`input[name="q${index}"]:checked`)];
        AppState.exam.studentAnswers[question.QuestionID] = selected.map(input => input.value);
        break;
      }

      case "SA":
      case "LA": {
        const textbox = document.getElementById(`q${index}`);
        AppState.exam.studentAnswers[question.QuestionID] = textbox ? textbox.value.trim() : "";
        break;
      }

      default:
        warn("Unknown question type:", question.Type);  
    }
  });

  debug("Student answers collected:", AppState.exam.studentAnswers);
}

/*=====================================
    EXAM RESET
=====================================*/
function resetExam(){
  debug("Reset requested.");

  if(AppState.exam.questionBank.length===0){
    return;
  }
  if(!confirm("Retake this exam?\n\nYour current answers will be erased.")){
    return;
  }

  AppState.examSubmitted = false;
  AppState.exam.studentAnswers = {};
  AppState.grading.results = [];
  AppState.grading.score = null;

  UI.results.innerHTML = "";

  hideResults();

  /*-----------------------------------
      CLOSE INSTRUCTOR VIEW
  -----------------------------------*/
  AppState.activeGradebookIndex = null;

  if(UI.instructorSection){
    UI.instructorSection.hidden = true;
  }

  if(UI.examSection){
    UI.examSection.hidden = false;
    UI.examSection.scrollIntoView({behavior: "instant", block: "start"});
  }

  debug("Instructor view closed after exam reset.");

  UI.printButton.disabled = true;
  renderExam();
  setStatus("Exam reset.", "black");

  debug("Exam reset complete.");
}

/*=====================================
    EXAM VALIDATION
=====================================*/
function validateExam() {
  debug("Validating exam.");

  let unanswered = [];
  document.querySelectorAll(".question").forEach(q => q.classList.remove("missing"));

  AppState.exam.questionBank.forEach((question, index) => {
    let answered = false;
    switch (question.Type) {
      case "MC":
      case "MS":
        answered = document.querySelectorAll(`input[name="q${index}"]:checked`).length > 0;
        break;

      case "SA":
        answered = document.getElementById(`q${index}`).value.trim() !== "";
        break;

      case "LA":
        answered = document.getElementById(`q${index}`).value.trim() !== "";
        break;

      default:
        error("validateExam() encountered unknown type:", question.Type);
    }

    if (!answered) {
      unanswered.push(index);
      document.getElementById(`question${index}`).classList.add("missing");
    }
  });

  if (unanswered.length > 0) {
    document.getElementById(`question${unanswered[0]}`).scrollIntoView({behavior: "smooth", block: "center"});
  }

  debug("Validation complete.", unanswered.length, "unanswered.");
  return unanswered;
}

/*=====================================
    PRINT RESULTS
=====================================*/
function printResults() {
  debug("Print results requested.");

  if (!AppState.examSubmitted) {
    alert("The exam must be submitted before results can be printed.");
    return;
  }

  if (!AppState.grading.results || AppState.grading.results.length === 0) {
    alert("There are no results available to print.");
    return;
  }

  debug("Opening print dialog.");
  window.print();
}
