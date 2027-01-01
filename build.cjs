// Bundle the desktop clock into a single file that runs directly from disk.
const fs = require('node:fs');
const path = require('node:path');
const file = (...parts) => path.join(__dirname, ...parts);
const read = name => fs.readFileSync(file('src', name), 'utf8');
const embed = name => 'data:image/webp;base64,' +
  fs.readFileSync(file('art', name + '.webp')).toString('base64');

const html = read('page.html')
  .replace('/*CSS*/', () => read('gallery.css'))
  .replace('/*SOLVER*/', () => read('well.js'))
  .replace('/*CURRENT*/', () => read('current.js'))
  .replace('/*VIEWS*/', () => read('views.js'))
  .replace('/*NIGHTS*/', () => read('nights.js'))
  .replace('/*GALLERY*/', () => read('chapters.js'))
  .replace('/*MAT*/', () => read('mat.js'))
  .replace('/*APP*/', () => read('clock.js'))
  .replace(/@(wall|portrait|frame)@/g, (_, name) => embed(name));

if (/\/\*(CSS|SOLVER|CURRENT|VIEWS|NIGHTS|MAT|GALLERY|APP)\*\/|@(wall|portrait|frame)@/.test(html) ||
    (html.match(/data:image\/webp;base64,/g) || []).length !== 3) {
  throw Error('Check the template and embedded artwork before rebuilding.');
}
const output = file('index.html');
if (process.argv.includes('--check')) {
  if (fs.readFileSync(output, 'utf8') !== html) {
    throw Error('index.html is out of date. Run node build.cjs.');
  }
  console.log('index.html matches the sources and embedded artwork.');
} else {
  fs.writeFileSync(output, html, 'utf8');
  console.log('Built index.html');
}
