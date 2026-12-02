"use strict";

/*=====================================
    6_parserCSV.js
    CSV PARSER FUNCTIONS
=====================================*/

/*=====================================
    CSV PARSER
=====================================*/
function parseCSV(text){
  const rows=[];
  let row=[];
  let value="";
  let inQuotes=false;

  for(let i=0;i<text.length;i++){
    const char=text[i];
    const next=text[i+1];
    if(char === '"'){
      if(inQuotes && next === '"'){
        value+='"';
        i++;
      } else {
        inQuotes=!inQuotes;
      }
    } else if(char==="," && !inQuotes){
      row.push(value);
      value="";
    } else if((char==="\n" || char==="\r")&& !inQuotes){
      if(char==="\r" && next==="\n"){
          i++;
      }
      row.push(value);
      rows.push(row);
      row=[];
      value="";
    } else {
      value+=char;
    }
  }

  if(value.length || row.length){
    row.push(value);
    rows.push(row);
  }

  return rows;
}

/*=====================================================
    CSV QUESTION BANK IMPORT
=====================================================*/
function parseCSVQuestionBank(csvText) {
  const rows = parseCSV(csvText);
  debug("CSV rows parsed:", rows.length);
  if (rows.length < 2) {
    alert("ERROR: IMPORT FAILED.\n\n" + "CSV files must contain a header row and at least one question.");
    return null;
  }

  const headers = rows[0].map(h => h.replace(/^\uFEFF/, "").trim());
  debug("Headers:", headers);

  const required = ["QuestionID", "Type", "Question", "CorrectAnswer", "Points"];
  for (const field of required) {
    if (!headers.includes(field)) {
      alert(`ERROR:\nMissing required column:\n${field}`);
      return null;
    }
  }

  // Section is optional; no change to required columns.
  const hasSectionColumn = headers.includes("Section");
  if (hasSectionColumn) {
    debug("Optional Section column detected.");
  } else {
    debug("No Section column detected; questions will be randomized together.");
  }

  const questions = [];
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].every(c => c.trim() === "")) {
      continue;
    }

    const obj = {};
    headers.forEach((header, index) => {
      obj[header] = rows[i][index] || "";
    });

    // Normalize Section so the renderer/randomizer can use it safely.
    obj.Section = hasSectionColumn ? String(obj.Section || "").trim() : "";
    obj.optionColumns = headers.filter(header => /^Option/i.test(header));

    questions.push(obj);
    if (!obj.Question) {
      error("Question text missing.", obj);
    }
  }

  if (questions.length === 0) {
    alert("ERROR:\nNo questions were found.");
    return null;
  }

  debug("CSV questions imported:", questions.length);
  return questions;
}
