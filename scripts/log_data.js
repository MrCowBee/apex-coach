#!/usr/bin/env node

const WEBHOOKS = {
  macro:   "https://script.google.com/macros/s/AKfycbwRGagmVw7sFrcSHoOEPV03ls6SvTm2fmt_Flfm0btIIa2yRpIIi_7OqTO3hYIrIPeF/exec",
  workout: "https://script.google.com/macros/s/AKfycbyJ_OYezynaj7q_Qb6OhmTRYrfH2eBI7k40tFjekFwKzwyUSQlymHhywAEZYUH-R4FQ/exec",
};

const USAGE = `
Usage:
  node log_data.js macro   <date> <day> <rest_day> <calories> <protein> <carbs> <fat> <sleep_quality> <sleep_hours> <water_oz> <stress_level> <notes>
  node log_data.js workout <date> <day> <exercise> <muscle_group> <weight> <set1> <set2> <set3> <set4> <rpe> <notes>

Examples:
  node log_data.js macro "5/28/26" "WED" "N" 1800 175 140 62 "B+" 2.5 6 3 "Active recovery day"
  node log_data.js workout "5/28/26" "WED" "BB Squat" "Lower" "115" 5 5 5 "" 7 "Debut session"
`.trim();

function buildMacroPayload(args) {
  const [date, day, rest_day, calories, protein, carbs, fat, sleep_quality, sleep_hours, water_oz, stress_level, notes] = args;
  if (args.length < 12) {
    console.error("Error: macro requires 12 arguments after the type.\n\n" + USAGE);
    process.exit(1);
  }
  return {
    date,
    day,
    rest_day,
    calories:     Number(calories),
    protein:      Number(protein),
    carbs:        Number(carbs),
    fat:          Number(fat),
    sleep_quality,
    sleep_hours:  Number(sleep_hours),
    water_oz:     Number(water_oz),
    stress_level: Number(stress_level),
    notes:        notes ?? "",
  };
}

function buildWorkoutPayload(args) {
  const [date, day, exercise, muscle_group, weight, set1, set2, set3, set4, rpe, notes] = args;
  if (args.length < 11) {
    console.error("Error: workout requires 11 arguments after the type.\n\n" + USAGE);
    process.exit(1);
  }
  return {
    date,
    day,
    exercise,
    muscle_group,
    weight,
    set1:  set1 !== "" ? Number(set1) : "",
    set2:  set2 !== "" ? Number(set2) : "",
    set3:  set3 !== "" ? Number(set3) : "",
    set4:  set4 !== "" ? Number(set4) : "",
    rpe:   rpe !== "" ? Number(rpe) : "",
    notes: notes ?? "",
  };
}

async function post(url, payload) {
  const res = await fetch(url, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify(payload),
  });

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  return text;
}

async function main() {
  const [, , type, ...rest] = process.argv;

  if (!type || !["macro", "workout"].includes(type)) {
    console.error("Error: first argument must be 'macro' or 'workout'.\n\n" + USAGE);
    process.exit(1);
  }

  const payload = type === "macro" ? buildMacroPayload(rest) : buildWorkoutPayload(rest);

  console.log(`Posting ${type} data...`);
  console.log(JSON.stringify(payload, null, 2));

  try {
    const response = await post(WEBHOOKS[type], payload);
    console.log("Success:", response);
  } catch (err) {
    console.error("Failed:", err.message);
    process.exit(1);
  }
}

main();
