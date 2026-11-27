const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
fs.mkdirSync(dist, { recursive:true });
for (const name of ['index.html','style.css','engine.js','renderer.js','audio.js','main.js','.nojekyll']) fs.copyFileSync(path.join(root,name), path.join(dist,name));
fs.cpSync(path.join(root,'assets'),path.join(dist,'assets'),{recursive:true});
console.log('Готово: dist/ — автономные файлы для GitHub Pages.');
