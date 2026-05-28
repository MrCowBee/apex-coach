const https = require('https');

const WEBHOOKS = {
  macro: 'https://script.google.com/macros/s/AKfycbwRGagmVw7sFrcSHoOEPV03ls6SvTm2fmt_Flfm0btIIa2yRpIIi_7OqTO3hYIrIPeF/exec',
  workout: 'https://script.google.com/macros/s/AKfycbyJ_OYezynaj7q_Qb6OhmTRYrfH2eBI7k40tFjekFwKzwyUSQlymHhywAEZYUH-R4FQ/exec',
};

function postJson(url, payload) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload);
    const urlObj = new URL(url);
    const options = {
      hostname: urlObj.hostname,
      path: urlObj.pathname + urlObj.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function parseMacro(args) {
  // args: date day training calories protein carbs fat grade water sleepHrs sleepQ notes
  if (args.length < 12) {
    console.error('Error: macro requires 12 arguments after type: date day training calories protein carbs fat grade water sleepHrs sleepQ notes');
    process.exit(1);
  }
  const [date, day, training, calories, protein, carbs, fat, grade, water, sleepHrs, sleepQ, ...notesParts] = args;
  return {
    date,
    day,
    training,
    calories: Number(calories),
    protein: Number(protein),
    carbs: Number(carbs),
    fat: Number(fat),
    grade,
    water: Number(water),
    sleepHrs: Number(sleepHrs),
    sleepQ,
    notes: notesParts.join(' '),
  };
}

function parseWorkout(args) {
  // args: date day exercise category weight set1 set2 set3 set4 rpe notes
  if (args.length < 10) {
    console.error('Error: workout requires at least 10 arguments after type: date day exercise category weight set1 set2 set3 set4 rpe notes');
    process.exit(1);
  }
  const [date, day, exercise, category, weight, set1, set2, set3, set4, rpe, ...notesParts] = args;
  return {
    date,
    day,
    exercise,
    category,
    weight,
    set1: set1 !== '' ? Number(set1) : null,
    set2: set2 !== '' ? Number(set2) : null,
    set3: set3 !== '' ? Number(set3) : null,
    set4: set4 !== '' ? Number(set4) : null,
    rpe: Number(rpe),
    notes: notesParts.join(' '),
  };
}

async function main() {
  const [,, type, ...rest] = process.argv;

  if (!type) {
    console.error('Usage:');
    console.error('  node scripts/log_data.js macro <date> <day> <training> <calories> <protein> <carbs> <fat> <grade> <water> <sleepHrs> <sleepQ> <notes>');
    console.error('  node scripts/log_data.js workout <date> <day> <exercise> <category> <weight> <set1> <set2> <set3> <set4> <rpe> <notes>');
    process.exit(1);
  }

  const webhookUrl = WEBHOOKS[type];
  if (!webhookUrl) {
    console.error(`Error: unknown type "${type}". Must be "macro" or "workout".`);
    process.exit(1);
  }

  let payload;
  if (type === 'macro') {
    payload = parseMacro(rest);
  } else {
    payload = parseWorkout(rest);
  }

  payload.type = type;

  try {
    const { status, body } = await postJson(webhookUrl, payload);
    if (status >= 200 && status < 300) {
      console.log(`Success (${status}): ${body}`);
    } else {
      console.error(`Error (${status}): ${body}`);
      process.exit(1);
    }
  } catch (err) {
    console.error(`Request failed: ${err.message}`);
    process.exit(1);
  }
}

main();
