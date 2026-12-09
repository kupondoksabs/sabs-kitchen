// Menggabungkan index.html + css/*.css + js/*.js menjadi SATU file Index.html untuk versi Google Apps Script (HtmlService).
// Pakai:  node tools/build-apps-script.js   ->  dist/Index.html  (tempel ke proyek Apps Script)
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
let h = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
h = h.replace(/<link rel="stylesheet" href="(css\/[^"?]+)[^"]*">\n?/g, (_, f) => '<style>\n' + fs.readFileSync(path.join(root, f), 'utf8') + '</style>\n');
h = h.replace(/<script src="(js\/[^"?]+)[^"]*"><\/script>\n?/g, (_, f) => '<script>\n' + fs.readFileSync(path.join(root, f), 'utf8') + '</script>\n');
h = h.replace(/<script src="(config|pwa-shim)\.js"><\/script>\n?/g, '')           // tidak dipakai di Apps Script
     .replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?/g, '')
     .replace(/<button id="btnInstall"[\s\S]*?<\/button>\n?/, '');
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'Index.html'), h);
console.log('dist/Index.html', h.length, 'bytes');
