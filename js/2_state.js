"use strict";

/*=====================================
    2_state.js
    APPLICATION STATE (MOST GLOBAL VARIABLES)
=====================================*/
const AppState = {
  exam: {
    questionBank: [],
    studentAnswers: {},
    submitted: false
  },

  student: {
    name: ""
  },

  currentAttempt: {
    score: 0,
    maxScore: 0,
    report: []
  },

  instructor: {
    comments: {},
    overrides: {},
    attempts: []
  },

  grading:{
    results:[],
    overrides:{},
    comments:{},
    score: null
  },

  gradebook: [],
  activeGradebookIndex: null,
  examLoaded:false,
  examSubmitted:false
};
