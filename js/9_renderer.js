"use strict";

/*=====================================
    9_renderer.js
    EXAM RENDERING FUNCTIONS
=====================================*/

/*=====================================================
    RENDER EXAM
=====================================================*/
function renderExam() {
  debug("Rendering exam.", AppState.exam.questionBank.length, "questions.");

  UI.examContainer.innerHTML = "";

  let previousSection = null;

  AppState.exam.questionBank.forEach((question, index) => {
    const section = String(question.Section || "").trim();

    // Add a heading when entering a named section.
    if (AppState.exam.hasSections && section !== "" && section !== previousSection) {
      const heading = document.createElement("h2");
      heading.className = "exam-section-heading";
      heading.textContent = section;
      UI.examContainer.appendChild(heading);
    }

    UI.examContainer.appendChild(renderQuestion(question, index));

    previousSection = section;
  });
}

/*=====================================================
    RENDER SINGLE QUESTION
=====================================================*/
function renderQuestion(question, index) {
  debug("Rendering question", index + 1, question.Type);
  if(question.Type !== "MC" && question.Type !== "MS" && question.Type !== "SA" && question.Type !== "LA") {
    warn("Unsupported question type:", question.Type);
  }

  const card = document.createElement("div");
  card.className = "question";
  card.id = `question${index}`;

  const title = document.createElement("h3");
  title.textContent = `Question ${index + 1}`;
  card.appendChild(title);

  const prompt = document.createElement("p");
  prompt.textContent = question.Question;
  card.appendChild(prompt);

  const renderers = {
    MC: renderChoiceQuestion,
    MS: renderChoiceQuestion,
    SA: renderShortAnswer,
    LA: renderLongAnswer
  };

  const renderer = renderers[question.Type];
  if(renderer){
    renderer(card,question,index);
  } else {
      const error = document.createElement("p");
      error.style.color = "red";
      error.textContent = "Unsupported question type.";
      card.appendChild(error);

      error("Unknown question type:", question.Type, question);
  }

  return card;
}

/*=====================================================
    RENDER CHOICE QUESTIONS (MC & MS)
=====================================================*/
function renderChoiceQuestion(container, question, index){
  if(!Array.isArray(question.answers)){
    error("Answers not initialized.", question);
    return;
  }
  const inputType =
    {
      MC: "radio",
      MS: "checkbox"
    }[question.Type];

  question.answers.forEach((answer, answerIndex)=>{
    const label = document.createElement("label");
    const input = document.createElement("input");

    input.type = inputType;
    input.name = `q${index}`;
    input.value = answerIndex;

    if(AppState.examSubmitted){
        input.disabled = true;
    }

    label.appendChild(input);
    label.append(document.createTextNode(answer.text));

    container.appendChild(label);
    container.appendChild(document.createElement("br"));
  });

  if(!Array.isArray(question.answers)){
    error("Answers not initialized.", question);
    return;
  }
}

/*=====================================================
    RENDER SHORT ANSWER (SA) QUESTIONS
=====================================================*/
function renderShortAnswer(
  container,
  question,
  index
){
  const input = document.createElement("input");

  input.type = "text";
  input.id = `q${index}`;
  input.className = "writtenAnswer";
  input.placeholder = "Enter your answer...";
  if(AppState.examSubmitted){
    input.readOnly = true;
  }
  
  container.appendChild(input);
}

/*=====================================================
    RENDER LONG ANSWER (LA) QUESTIONS
=====================================================*/
function renderLongAnswer(
  container,
  question,
  index
){
  const textarea = document.createElement("textarea");

  textarea.id = `q${index}`;
  textarea.className = "writtenAnswer";
  textarea.rows = 8;
  textarea.placeholder = "Enter your answer...";

  if(AppState.examSubmitted){
    textarea.readOnly = true;
  }

  container.appendChild(textarea);
}

/*=====================================================
    UPDATE EXAM INFORMATION
=====================================================*/
function updateExamInformation(){
  debug("Question count element:", UI.questionCount);
  debug("Before update:", UI.questionCount.textContent);

  UI.questionCount.textContent = AppState.exam.questionBank.length;
  UI.pointCount.textContent = totalPoints();

  debug("After update:", UI.questionCount.textContent);
}
