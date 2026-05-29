#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DATA_FILE = path.join(ROOT, 'data', 'workouts.json');
const HTML_FILE = path.join(ROOT, 'index.html');

const START_MARKER = "var wLog=JSON.parse(localStorage.getItem('ac_wl')||JSON.stringify([";
const END_MARKER = '\n]));';

function escSQ(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function toJsLiteral(e) {
  let out = `  {date:'${escSQ(e.date)}',day:'${escSQ(e.day)}',ex:'${escSQ(e.ex)}',cat:'${escSQ(e.cat)}',w:'${escSQ(e.w)}'`;
  if (e.s1) out += `,s1:'${escSQ(e.s1)}'`;
  if (e.s2) out += `,s2:'${escSQ(e.s2)}'`;
  if (e.s3) out += `,s3:'${escSQ(e.s3)}'`;
  if (e.s4) out += `,s4:'${escSQ(e.s4)}'`;
  if (e.rpe) out += `,rpe:'${escSQ(e.rpe)}'`;
  if (e.notes) out += `,notes:'${escSQ(e.notes)}'`;
  return out + '}';
}

function bootstrapFromHTML() {
  const html = fs.readFileSync(HTML_FILE, 'utf8');
  const startIdx = html.indexOf(START_MARKER);
  if (startIdx === -1) return [];
  const contentStart = startIdx + START_MARKER.length;
  const endIdx = html.indexOf(END_MARKER, contentStart);
  if (endIdx === -1) return [];
  let raw = html.slice(contentStart, endIdx);
  // Remove JS comment lines
  raw = raw.replace(/^\s*\/\/.*$/gm, '').trim();
  if (!raw) return [];
  try {
    // eslint-disable-next-line no-new-func
    return new Function('return [' + raw + ']')();
  } catch (err) {
    console.warn('Bootstrap warning:', err.message);
    return [];
  }
}

function loadEntries() {
  if (!fs.existsSync(DATA_FILE)) {
    const entries = bootstrapFromHTML();
    saveEntries(entries);
    return entries;
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function saveEntries(entries) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(entries, null, 2), 'utf8');
}

function updateHTML(entries) {
  let html = fs.readFileSync(HTML_FILE, 'utf8');
  const startIdx = html.indexOf(START_MARKER);
  if (startIdx === -1) throw new Error('wLog START_MARKER not found in index.html');
  const contentStart = startIdx + START_MARKER.length;
  const endIdx = html.indexOf(END_MARKER, contentStart);
  if (endIdx === -1) throw new Error('wLog END_MARKER not found in index.html');
  const js = entries.map(toJsLiteral).join(',\n');
  html = html.slice(0, contentStart) + '\n' + js + '\n' + html.slice(endIdx);
  fs.writeFileSync(HTML_FILE, html, 'utf8');
}

function insertEntry(entries, entry) {
  // Group same-date entries together (newest date at top, exercises in order within a session)
  const lastSameDate = entries.reduce((last, e, i) => (e.date === entry.date ? i : last), -1);
  if (lastSameDate !== -1) {
    entries.splice(lastSameDate + 1, 0, entry);
  } else {
    // New date: insert before any older date entries (newest first)
    const parseDate = (d) => { const [m, dy, y] = d.split('/').map(Number); return new Date(2000 + y, m - 1, dy); };
    const nd = parseDate(entry.date);
    const idx = entries.findIndex(e => parseDate(e.date) < nd);
    entries.splice(idx === -1 ? 0 : idx, 0, entry);
  }
}

const cmd = process.argv[2];

if (cmd === 'workout') {
  const [,,, date, day, ex, cat, w, s1, s2, s3, s4raw, rpe, notes] = process.argv;

  const entry = { date, day, ex, cat, w };
  if (s1 && s1.trim()) entry.s1 = s1;
  if (s2 && s2.trim()) entry.s2 = s2;
  if (s3 && s3.trim()) entry.s3 = s3;
  if (s4raw && s4raw.trim()) entry.s4 = s4raw;
  if (rpe && String(rpe).trim()) entry.rpe = String(rpe);
  if (notes && notes.trim()) entry.notes = notes;

  const entries = loadEntries();
  insertEntry(entries, entry);
  saveEntries(entries);
  updateHTML(entries);

  console.log(`✅ Logged: ${ex} | ${date} ${day} | ${w} | RPE ${rpe}`);
} else {
  console.error(`Unknown command: ${cmd}`);
  console.error('Usage: log_data.js workout <date> <day> <exercise> <cat> <weight> <s1> <s2> <s3> <s4> <rpe> <notes>');
  process.exit(1);
}
