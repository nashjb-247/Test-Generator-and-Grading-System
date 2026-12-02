"use strict";

/*=====================================
    1_app.js
    APPLICATION ENTRY POINT
=====================================*/
document.addEventListener("DOMContentLoaded", initializeApp);
function initializeApp() {
    debug("Initializing application...");
    cacheDOM();
    initializePageTabs();

    UI.loadButton.addEventListener("click", loadQuestionBank);
    UI.submitButton.addEventListener("click", submitExam);
    UI.resetButton.addEventListener("click", resetExam);
    UI.printButton.addEventListener("click", printResults);
    UI.instructorButton.addEventListener("click", openInstructorView);
    UI.instructorPrintButton.addEventListener("click", printInstructorReport);
    UI.instructorExportButton.addEventListener("click", exportInstructorReport);

    /*-----------------------------------
        STUDENT REPORT JSON EXPORT
    -----------------------------------*/
    const exportStudentReportButton = document.getElementById("exportStudentReportBtn");
    if (exportStudentReportButton) {
        exportStudentReportButton.addEventListener("click", exportStudentReportJSON);
    }

    /*-----------------------------------
        STUDENT REPORT JSON IMPORT
    -----------------------------------*/
    const importStudentReportButton = document.getElementById("importStudentReportBtn");
    if (importStudentReportButton) {
        importStudentReportButton.addEventListener("click", importStudentReportJSON);
    }

    setStatus("No question bank loaded.", "black");
    debug("Application initialized.");
}
