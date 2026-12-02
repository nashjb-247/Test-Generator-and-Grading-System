"use strict";

/*=====================================
    4_utils.js
    UTILITY FUNCTIONS
=====================================*/

/*=====================================
    DEBUGGING (Off if DEBUG = false, On if DEBUG = true)
=====================================*/
const DEBUG = true;
function debug(...args){
  if(!DEBUG) return;

  console.log(`[${new Date().toLocaleTimeString()}]`, ...args);
}

function warn(...args){
  console.warn(`[${new Date().toLocaleTimeString()}]`, ...args);
}

function error(...args){
  console.error(`[${new Date().toLocaleTimeString()}]`, ...args);
}

/*=====================================
    GENERIC HELPER FUNCTIONS
=====================================*/
//EVENT LISTENERS
function attachEventListeners(){
    UI.loadButton.addEventListener("click", loadQuestionBank);
    UI.submitButton.addEventListener("click", submitExam);
    UI.resetButton.addEventListener("click", resetExam);
    UI.printButton.addEventListener("click", printReport);
}

//SHUFFLE ARRAY (Fisher-Yates)
function shuffleArray(array){
  for(let i=array.length-1;
    i>0;
    i--
  ){
    const j=Math.floor(Math.random()*(i+1));
    [array[i], array[j]] = [array[j], array[i]];
  }

  debug("Array shuffle function loaded.");
  return array;
}
