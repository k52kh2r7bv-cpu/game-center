// Bundle the site into few requests: inline CSS, concat classic scripts into one <script>.
// usage: node tools/bundle.js <srcDir> <outDir>
const fs = require('fs');
const path = require('path');

const srcDir = process.argv[2];
const outDir = process.argv[3];
if (!srcDir || !outDir) {
  console.error('usage: node tools/bundle.js <srcDir> <outDir>');
  process.exit(1);
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

copyDir(srcDir, outDir);

const indexPath = path.join(srcDir, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');

const cssPath = path.join(srcDir, 'css', 'style.css');
if (fs.existsSync(cssPath)) {
  const css = fs.readFileSync(cssPath, 'utf8');
  html = html.replace(/<link[^>]*href="css\/style\.css"[^>]*>/i, '<style>\n' + css + '\n</style>');
}

const inline = [];
const marker = '@@BUNDLE_MARKER@@';
html = html.replace(/<script\s+src="(js\/[^"]+)"\s*><\/script>/g, (m, rel) => {
  const file = path.join(srcDir, rel.split('/').join(path.sep));
  if (!fs.existsSync(file)) {
    console.warn('missing script: ' + rel);
    return m;
  }
  inline.push('/* ==== ' + rel + ' ==== */\n' + fs.readFileSync(file, 'utf8'));
  return marker;
});

const first = html.indexOf(marker);
if (first >= 0) {
  const bundle = '<script>\n' + inline.join('\n;\n') + '\n</script>';
  html = html.slice(0, first) + bundle + html.slice(first + marker.length);
  html = html.split(marker).join('');
}

fs.writeFileSync(path.join(outDir, 'index.html'), html);
console.log('bundled ' + inline.length + ' scripts, html ' + (html.length / 1024).toFixed(1) + 'KB');
