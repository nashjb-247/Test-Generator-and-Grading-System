/*=====================================
    8_randomizer.js
    QUESTION RANDOMIZATION FUNCTIONS
=====================================*/

/*=====================================================
    RANDOMIZE QUESTION ORDER
=====================================================*/
function randomizeQuestions() {
  const questions = AppState.exam.questionBank;

  // Detect whether at least one question has a nonblank Section value.
  const hasSections = questions.some(question => String(question.Section || "").trim() !== "");
  AppState.exam.hasSections = hasSections;

  // No sections supplied: preserve the existing behavior.
  if (!hasSections) {
    shuffleArray(questions);
    debug("Questions randomized together; no sections found.");
    return;
  }

  // Build groups in the order each section first appears.
  // Blank-section questions form an unheaded group.
  const sectionGroups = new Map();

  questions.forEach(question => {
    const section = String(question.Section || "").trim();
    if (!sectionGroups.has(section)) {
      sectionGroups.set(section, []);
    }
    sectionGroups.get(section).push(question);
  });

  // Shuffle questions within each group, then rebuild the flat array.
  const randomizedQuestions = [];
  sectionGroups.forEach(sectionQuestions => {
    shuffleArray(sectionQuestions);
    randomizedQuestions.push(...sectionQuestions);
  });

  AppState.exam.questionBank = randomizedQuestions;

  debug("Questions randomized within sections.", "Sections/groups:", sectionGroups.size);
}

/*=====================================================
    RANDOMIZE MULTI-CHOICE (MC) AND MULTI-SELECTION (MS) ANSWERS
=====================================================*/
function randomizeAnswers(question){
  debug("Randomizing answers.", question.QuestionID, question.Question);

  if(question.Type !== "MC" && question.Type !== "MS"){
    return;
  }

  const correctLetters = question.CorrectAnswer.split(",").map(letter => letter.trim());
  const answers = [];

  question.optionColumns.forEach(column => {
    const text = (question[column] || "").trim();
    if (text === "") {
      return;
    }
    const letter = column.replace("Option", "");
    answers.push({
      text: text,
      correct: correctLetters.includes(letter)
    });
  });

  shuffleArray(answers);
  question.answers = answers;
  if(question.answers.length===0){
    error("Question has no answer choices.", question.QuestionID);
  }

  question.correctIndexes = answers.map((answer, index) => answer.correct ? index : -1).filter(index => index >= 0);

  if(question.correctIndexes.length === 0){
    error("Question has no correct answers.", question.QuestionID, question.Question);
  } else {
    debug("Correct answer indexes:", question.correctIndexes);
  }

  debug("Answers randomized for question:", question.Question);
}

/*=====================================================
    RANDOMIZE ENTIRE EXAM
=====================================================*/
function randomizeExam() {
  randomizeQuestions();

  AppState.exam.questionBank.forEach(question => {
    randomizeAnswers(question);
  });

  debug("Entire exam randomized.");
}

/*=====================================================
    CALCULATE TOTAL POINTS
=====================================================*/
function totalPoints(){
  let total = 0;
  AppState.exam.questionBank.forEach(question => {
    total += Number(question.Points || 0);
  });

  debug("Total points calculated:", total);
  return total;
}
