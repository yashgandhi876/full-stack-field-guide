/* Checks lesson code and puzzle answers outside the browser. Run: node test/verify.mjs
   Uses packages from TOOLS (a folder with node_modules) when set. */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module';
import { modules } from '../build.mjs';
const TOOLS = process.env.TOOLS, need = createRequire(path.join(TOOLS || process.cwd(), 'x.js')); globalThis.window = {}; const D = createRequire(import.meta.url)('../labs/data.js') && window.LAB_DATA;
const tmp = mkdtempSync(path.join(tmpdir(), 'fsfg-')); if (TOOLS) symlinkSync(path.join(TOOLS, 'node_modules'), path.join(tmp, 'node_modules')); writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
let bad = 0, n = 0; const ok = (name, good, why = '') => { n++; if (!good) { bad++; console.log('✗', name, '\n   ', String(why).slice(0, 900)); } };
const run = (f, code, dir = tmp) => { const p = path.join(dir, f); mkdirSync(path.dirname(p), { recursive: true }); writeFileSync(p, code); return spawnSync('node', [p], { encoding: 'utf8', timeout: 20000, cwd: dir, env: { ...process.env, PORT: '0', JWT_SECRET: 'x' } }); };
/* puzzles */
for (const k of ['predictjs', 'predictnode']) D[k].forEach((p, i) => { const r = run(`${k}${i}.cjs`, p.code); ok(`${k} ${i + 1}`, r.stdout.trim().replace(/\s+/g, ' ') === p.out, `got ${r.stdout} ${r.stderr}, page says ${p.out}`); });
const loopOut = ops => { const out = [], micro = [], task = []; const go = l => l.forEach(o => { if (o.log) out.push(o.log); else (o.micro ? micro : task).push(o); }); go(ops); while (micro.length || task.length) go((micro.shift() || task.shift()).body); return out.join(' '); };
D.loop.forEach(l => { const r = run('loop.cjs', l.code); ok('loop ' + l.title, r.stdout.trim().split('\n').join(' ') === loopOut(l.ops), r.stdout + ' vs ' + loopOut(l.ops)); l.ops.flatMap(function f(o) { return [o, ...(o.body || []).flatMap(f)]; }).forEach(o => ok('loop line ' + o.l, l.code.split('\n')[o.l - 1]?.includes(o.log ? `'${o.log}'` : o.task ? 'setTimeout' : /then|await/.exec(l.code.split('\n')[o.l - 1])?.[0] || '?'), JSON.stringify(o))); });
/* lesson code */
const print = process.argv.includes('--print'), code = modules.flatMap(m => m.blocks.filter(b => b.k === 'code').map(b => ({ ...b, file: m.file }))), RUN = /^(01-js|05-node|04-redux)/;
for (const b of code) { const name = `${b.file}: ${b.label || b.lang}`;
  if (b.lang === 'json') { try { JSON.parse(b.code); ok(name, true); } catch (e) { ok(name, false, e.message); } }
  if (b.lang === 'js' && /mongosh/.test(b.label)) { try { new Function(b.code); ok(name, true); } catch (e) { ok(name, false, e.message); } continue; }
  if (b.lang === 'js' && !/^import (express|jwt|mongoose|\{ (GetObject|randomUUID))|setUp\(/m.test(b.code) && RUN.test(b.file)) { const r = run(/CommonJS/.test(b.label) ? 'l.cjs' : 'l.mjs', b.code + (/shutdown/.test(b.label) ? "\nsetTimeout(() => process.kill(process.pid, 'SIGTERM'), 100);" : '')); ok(name, r.status === 0, r.stderr); if (print) console.log('——', name, '\n' + r.stdout.trim()); }
  if (TOOLS && ['js', 'jsx', 'ts'].includes(b.lang)) { try { need('esbuild').transformSync(b.code, { loader: b.lang === 'js' ? 'js' : b.lang + (b.lang === 'jsx' ? '' : ''), jsx: 'automatic', format: 'esm' }); ok(name + ' (syntax)', true); } catch (e) { ok(name, false, e.message); } } }
if (TOOLS) { const ts = need('typescript'); code.filter(b => b.lang === 'ts').forEach((b, i) => { const f = path.join(tmp, `t${i}.ts`); writeFileSync(f, b.code + '\nexport {};'); const p = ts.createProgram([f], { strict: true, target: 9, module: 99, noEmit: true, types: [], lib: ['lib.es2023.d.ts', 'lib.dom.d.ts'] }), d = ts.getPreEmitDiagnostics(p); ok('types: ' + b.label, !d.length, d.map(x => ts.flattenDiagnosticMessageText(x.messageText, ' ')).join('\n')); const r = run('t.mjs', ts.transpileModule(b.code, { compilerOptions: { target: 9, module: 99 } }).outputText); ok('runs: ' + b.label, r.status === 0, r.stderr); if (print) console.log('——', b.label, '\n' + r.stdout.trim()); }); }
/* page */
const ids = new Set(modules.flatMap(m => m.blocks.filter(b => b.k === '@module').map(b => b.text.split(' ')[0]))); ok('17 modules', ids.size === 17, [...ids]); const q = modules.flatMap(m => m.blocks.filter(b => b.k === 'q')); ok('no repeated question', new Set(q.map(x => x.q)).size === q.length, q.map(x => x.q).filter((x, i, a) => a.indexOf(x) !== i)); q.forEach(x => ok('answer: ' + x.q, x.a.length > 40, x.a));
console.log(bad ? `${bad} of ${n} checks failed` : `All ${n} checks passed`); process.exit(bad ? 1 : 0);
