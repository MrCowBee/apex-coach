#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const HTML_FILE = path.resolve(__dirname, '../index.html');

function escape(str) {
  return String(str).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function entryToJsLiteral(entry) {
  const parts = Object.entries(entry).map(([k, v]) => `${k}:'${escape(v)}'`);
  return `{${parts.join(',')}}`;
}

function logWorkout(argv) {
  const [date, day, ex, cat, w, s1, s2, s3, s4, rpe, notes] = argv;

  const entry = { date, day, ex, cat, w };
  if (s1) entry.s1 = s1;
  if (s2) entry.s2 = s2;
  if (s3) entry.s3 = s3;
  if (s4) entry.s4 = s4;
  entry.rpe = rpe;
  entry.notes = notes;

  const literal = entryToJsLiteral(entry);
  const html = fs.readFileSync(HTML_FILE, 'utf8');

  const marker = "'ac_wl')||JSON.stringify([";
  const idx = html.indexOf(marker);
  if (idx === -1) throw new Error('Could not locate wLog array in index.html');

  const insertAt = idx + marker.length;
  const updated = html.slice(0, insertAt) + '\n  ' + literal + ',' + html.slice(insertAt);

  fs.writeFileSync(HTML_FILE, updated, 'utf8');
  console.log(`Logged workout: ${ex} on ${date} (${day})`);
}

const [,, type, ...rest] = process.argv;

switch (type) {
  case 'workout':
    logWorkout(rest);
    break;
  default:
    console.error(`Unknown log type: ${type}`);
    process.exit(1);
}
