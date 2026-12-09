// Menggabungkan backend/01..06-*.gs menjadi SATU file untuk ditempel di Apps Script (di bawah Code.gs).
//   node tools/build-backend.js  ->  dist/Fitur.gs
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'backend');
const out = fs.readdirSync(dir).filter(f => /^\d\d-.*\.gs$/.test(f)).sort().map(f => '/* ######## ' + f + ' ######## */\n' + fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
fs.mkdirSync(path.join(__dirname, '..', 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '..', 'dist', 'Fitur.gs'), out);
console.log('dist/Fitur.gs', out.length, 'byte');
