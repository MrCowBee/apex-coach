#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');

const HTML = path.resolve(__dirname, '..', 'index.html');
const cmd  = process.argv[2];

if (cmd === 'workout') {
  const [,, , date, day, exercise, category, weight, s1, s2, s3, s4, rpe, notes] = process.argv;

  function esc(v) { return (v || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"); }

  const fields = [
    `date:'${esc(date)}'`,
    `day:'${esc(day)}'`,
    `ex:'${esc(exercise)}'`,
    `cat:'${esc(category)}'`,
    `w:'${esc(weight)}'`,
    `s1:'${esc(s1)}'`,
    `s2:'${esc(s2)}'`,
    `s3:'${esc(s3)}'`,
  ];
  if (s4 && s4 !== '') fields.push(`s4:'${esc(s4)}'`);
  fields.push(`rpe:'${esc(rpe)}'`);
  fields.push(`notes:'${esc(notes)}'`);

  const entry = `  {${fields.join(',')}}`;

  let html = fs.readFileSync(HTML, 'utf8');

  // Unique anchor: the closing ])); of the wLog array, followed by var jLog
  // File uses CRLF line endings
  const ANCHOR = ']));' + (html.includes('\r\n') ? '\r\n' : '\n') + 'var jLog';
  const idx = html.indexOf(ANCHOR);
  if (idx === -1) {
    console.error('ERROR: Could not locate wLog array end in index.html');
    process.exit(1);
  }

  const nl = html.includes('\r\n') ? '\r\n' : '\n';
  html = html.slice(0, idx) + ',' + nl + entry + nl + html.slice(idx);
  fs.writeFileSync(HTML, html, 'utf8');
  console.log(`✓ Logged: ${exercise} | ${date} ${day} | ${weight} | RPE ${rpe}`);

} else {
  console.error(`Unknown command: ${cmd || '(none)'}`);
  console.error('Usage: node scripts/log_data.js workout <date> <day> <exercise> <category> <weight> <s1> <s2> <s3> <s4> <rpe> <notes>');
  process.exit(1);
}
