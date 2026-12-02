/*=====================================
    5_loader.js
    QUESTION BANK LOADER
=====================================*/

/*=====================================================
    LOAD QUESTION BANK
=====================================================*/
function loadQuestionBank() {
  if (!UI.fileInput || UI.fileInput.files.length === 0) {
    alert("Please select a CSV or JSON question bank.");
    return;
  }

  const file = UI.fileInput.files[0];
  const extension = file.name.split(".").pop().toLowerCase();
  setStatus("Loading question bank...", "blue");
  const reader = new FileReader();

  debug("Loading question bank.");
  debug("Selected file:", file.name);
  debug("Detected extension:", extension);

  reader.onload = function(e){
    try {
      if(extension === "csv"){
        AppState.exam.questionBank = parseCSVQuestionBank(e.target.result);
      }
      else if(extension === "json"){
        AppState.exam.questionBank = parseJSONQuestionBank(e.target.result);
      }
      else{
        throw new Error("Unsupported file type");
      }
      if(!AppState.exam.questionBank){
          return;
      }

      debug("Question count:", AppState.exam.questionBank.length);
      debug("Starting randomization");
      randomizeExam();
      debug("Randomization complete");
      updateExamInformation();
      debug("Exam information updated");
      renderExam();
      debug("Exam rendered");

      AppState.examLoaded = true;
      UI.examInfo.hidden = false;
      UI.examSection.hidden = false;
      UI.submitButton.disabled = false;
      UI.resetButton.disabled = false;

      debug("Exam loaded.");
      setStatus(`Loaded ${AppState.exam.questionBank.length} questions successfully.`, "green");
    }

    catch(err){
      error("Question bank import failed.", err);
      setStatus("Import failed.", "red");
      alert("Unable to import the selected question bank. It is recommended to run DEBUG mode in 4_utils.js if behavior persists.");
    }
  };

  reader.readAsText(file);
  debug("Question bank imported.");
}
