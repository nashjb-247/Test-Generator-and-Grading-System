/*=====================================
    7_parserJSON.js
    JSON PARSER FUNCTIONS
=====================================*/
/*=====================================================
    JSON QUESTION BANK IMPORT
=====================================================*/
function parseJSONQuestionBank(text) {
  let data;

  try {
    data = JSON.parse(text);
  } catch (err) {
    error("Invalid JSON.", err);
    alert("The JSON question bank is invalid.");
    return null;
  }

  if (!Array.isArray(data)) {
    alert("JSON must contain an array of questions.");
    return null;
  }

  if (data.length === 0) {
    alert("JSON file contains no questions.");
    return null;
  }

  data.forEach(question => {
    // Normalize the optional Section property.
    question.Section = String(question.Section || "").trim();
    question.optionColumns = Object.keys(question).filter(key => /^Option/i.test(key)).sort();
  });

  debug("JSON questions parsed:", data.length);
  debug("JSON questions imported:", data.length);

  return data;
}
