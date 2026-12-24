// Builds the web part of the app into www/.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { compile } from './compile-template.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), at = (...p) => path.join(root, ...p);
const tmp = at('.build'), out = at('www');
fs.rmSync(tmp, { recursive: true, force: true }); fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(tmp); fs.mkdirSync(out);

// Arabic is the source. English is made from it by tools/build_en.py, which stops if any text is left untranslated.
const src = { ar: { html: fs.readFileSync(at('src/app.html'), 'utf8'), js: fs.readFileSync(at('src/app.js'), 'utf8') } };
execFileSync('python3', [at('tools/build_en.py'), at('src/app.html'), at('src/app.js'), tmp], { stdio: 'inherit' });
src.en = { html: fs.readFileSync(path.join(tmp, 'app.en.html'), 'utf8'), js: fs.readFileSync(path.join(tmp, 'app.en.js'), 'utf8') };

for (const lang of ['ar', 'en']) {
  fs.writeFileSync(path.join(tmp, `view.${lang}.js`), compile(src[lang].html).code);
  fs.writeFileSync(path.join(tmp, `app.${lang}.js`), `import { render as view } from './view.${lang}.js';\n` + src[lang].js.replace(/from '\.\//g, "from '../src/") + '\nComponent.prototype.render = function () { return view(this.renderVals()); };\n');
}
await build({
  entryPoints: { main: at('src/main.js') }, outdir: out, bundle: true, splitting: true, format: 'esm', target: 'chrome90', minify: true, legalComments: 'none',
  loader: { '.woff2': 'file' }, assetNames: 'fonts/[name]', chunkNames: '[name]-[hash]',
});
fs.copyFileSync(at('src/index.html'), path.join(out, 'index.html'));
console.log('www/ is ready');
