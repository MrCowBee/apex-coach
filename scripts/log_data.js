#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');

const HTML = path.resolve(__dirname, '..', 'index.html');
const MARKER = "var wLog=JSON.parse(localStorage.getItem('ac_wl')||JSON.stringify([";

const args = process.argv.slice(2);
if (args[0] !== 'workout' || args.length < 11) {
  console.error('Usage: node log_data.js workout <date> <day> <exercise> <category> <weight> <s1> <s2> <s3> <s4> <rpe> [notes]');
  process.exit(1);
}

const [, date, day, ex, cat, w, s1, s2, s3, s4, rpe, notes] = args;

function esc(v) {
  return String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

const fields = [
  ['date', date], ['day', day], ['ex', ex], ['cat', cat], ['w', w],
  ['s1', s1], ['s2', s2], ['s3', s3], ['s4', s4], ['rpe', rpe], ['notes', notes]
].filter(([, v]) => v !== undefined && v !== null && v !== '')
 .map(([k, v]) => `${k}:'${esc(v)}'`);

const newLine = '  {' + fields.join(',') + '},';

let html = fs.readFileSync(HTML, 'utf8');
const mIdx = html.indexOf(MARKER);
if (mIdx === -1) { console.error('ERROR: wLog marker not found in index.html'); process.exit(1); }

const arrayStart = mIdx + MARKER.length;

// Search for the last entry with same date+day — insert after it (preserves within-session order)
// If none found, insert at position 0 (new date goes before older dates = newest-first ordering)
const sessionKey = `date:'${esc(date)}',day:'${esc(day)}'`;
const searchArea = html.slice(arrayStart);
let lastMatch = -1, pos = 0;
while (true) {
  const i = searchArea.indexOf(sessionKey, pos);
  if (i === -1) break;
  lastMatch = i;
  pos = i + 1;
}

if (lastMatch !== -1) {
  const absPos = arrayStart + lastMatch;
  const lineEnd = html.indexOf('\n', absPos);
  const insertAt = lineEnd !== -1 ? lineEnd + 1 : html.length;
  html = html.slice(0, insertAt) + newLine + '\n' + html.slice(insertAt);
} else {
  html = html.slice(0, arrayStart) + '\n' + newLine + html.slice(arrayStart);
}

fs.writeFileSync(HTML, html);
console.log(`✓ ${date} ${day} — ${ex} @ ${w}`);
