/*=====================================
    10_grader.js
    EXAM GRADING FUNCTIONS
=====================================*/

/*=====================================
    EXAM GRADING
=====================================*/
function gradeExam(){
  debug("Starting grading...");
  let totalPoints = 0;
  let earnedPoints = 0;

  AppState.grading.results=[];
  AppState.exam.questionBank.forEach((q,index)=>{
    let result = {
      questionIndex: index,
      section: String(q.Section || "").trim(),
      type: q.Type,
      question: q.Question,
      points: Number(q.Points),
      // Automatic grade
      autoEarned: 0,
      autoStatus: "",

      // Current instructor-adjusted grade
      earned: 0,

      status: "",
      answer: "",
      correct: "",
      // Instructor-only expected/model answer for SA/LA questions.
      modelAnswer: "",
      comment: "",
      
      // Whether instructor has overridden the automatic grade
      overridden: false,

      graded: false,
      instructorGraded: false
    };

    switch(q.Type){
      case "MC":
        gradeMC(q,result);
        break;

      case "MS":
        gradeMS(q,result);
        break;

      case "SA":
      case "LA":
        gradeWritten(q,result);
        break;
    }

    totalPoints += result.points;
    earnedPoints += result.earned;
    AppState.grading.results.push(result);
  });

  AppState.grading.score = {
    earned: earnedPoints,
    possible: totalPoints,
    percent: (earnedPoints / totalPoints) * 100
  };

  debug("Final score:", AppState.grading.score);
  renderResults();
}

/*=====================================
    MC GRADING
=====================================*/
function gradeMC(q, result) {
  const studentIndex = Number(AppState.exam.studentAnswers[q.QuestionID]);
  const correctIndex = q.correctIndexes[0];

  /*-----------------------------------
      STORE INDEX VALUES FOR REFERENCE
  -----------------------------------*/
  result.answerIndexes = studentIndex;
  result.correctIndexes = correctIndex;

  /*-----------------------------------
      CONVERT INDEX VALUES TO ANSWER TEXT
  -----------------------------------*/
  result.answer = q.answers[studentIndex]?.text ?? "(No answer)";
  result.correct = q.answers[correctIndex]?.text ?? "(Answer unavailable)";

  /*-----------------------------------
      AUTOMATIC GRADING
  -----------------------------------*/
  if (studentIndex === correctIndex) {
    result.autoEarned = Number(q.Points);
    result.autoStatus = "correct";
  } else {
    result.autoEarned = 0;
    result.autoStatus = "incorrect";
  }

  /*-----------------------------------
      INITIAL INSTRUCTOR GRADE
  -----------------------------------*/
  result.earned = result.autoEarned;
  result.status = result.autoStatus;
}

/*=====================================
    MS GRADING
=====================================*/
function gradeMS(q, result) {
  const studentIndexes = (AppState.exam.studentAnswers[q.QuestionID] || []).map(Number);
  const correctIndexes = q.correctIndexes;

  /*-----------------------------------
      STORE INDEX VALUES FOR REFERENCE
  -----------------------------------*/
  result.answerIndexes = studentIndexes;
  result.correctIndexes = correctIndexes;

  /*-----------------------------------
      CONVERT INDEX VALUES TO ANSWER TEXT
  -----------------------------------*/
  result.answer = studentIndexes.map(index => q.answers[index]?.text ?? "(Answer unavailable)");
  result.correct = correctIndexes.map(index => q.answers[index]?.text ?? "(Answer unavailable)");

  /*-----------------------------------
      AUTOMATIC GRADING
  -----------------------------------*/
  let correctSelections = 0;
  let incorrectSelections = 0;

  studentIndexes.forEach(index => {
    if (correctIndexes.includes(index)) {
      correctSelections++;
    } else {
      incorrectSelections++;
    }
  });

  const score = Math.max(0, correctSelections - incorrectSelections) / correctIndexes.length;
  result.autoEarned = Math.round(Number(q.Points) * score);

  if (score === 1) {
    result.autoStatus = "correct";
  } else if (score > 0) {
    result.autoStatus = "partial";
  } else {
    result.autoStatus = "incorrect";
  }

  /*-----------------------------------
      INITIAL INSTRUCTOR GRADE
  -----------------------------------*/
  result.earned = result.autoEarned;
  result.status = result.autoStatus;
}

/*=====================================
    SA/LA GRADING
=====================================*/
function gradeWritten(q, result) {
  // Written responses require instructor grading.
  result.status = "review";
  result.earned = 0;

  // Explicitly mark the response as NOT yet graded by the instructor.
  result.instructorGraded = false;

  result.answer = AppState.exam.studentAnswers[q.QuestionID] || "";

  // Read the expected answer from the CSV/JSON CorrectAnswer field.
  // Keep it separate from result.correct so it is not automatically
  // exposed in the student's results view.
  result.modelAnswer = String(q.CorrectAnswer || "").trim();
  result.correct = "Requires instructor review.";
}
