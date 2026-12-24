/* Turns content/*.md into index.html. Run: node build.mjs */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const V = '3', dir = new URL('./', import.meta.url), read = p => readFileSync(new URL(p, dir), 'utf8');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = s => s.split(/(`[^`]+`)/).map(p => p[0] === '`' && p.length > 1 ? `<code>${esc(p.slice(1, -1))}</code>` : esc(p).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')).join('');
/* comments and strings get a colour; everything else stays plain */
const color = (code, lang) => { const com = { sql: '--[^\\n]*', bash: '(?<=^|\\s)#[^\\n]*', yaml: '(?<=^|\\s)#[^\\n]*', dockerfile: '(?<=^|\\n)#[^\\n]*', text: '\\/\\/[^\\n]*', json: '(?!)' }[lang] ?? '(?<![:\\w])\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/|(?<=^|\\n)\\s*#(?!\\[)[^\\n]*(?=\\n)'.replace(lang === 'php' ? /$^/ : /\|\(\?<=\^\|\\n\)\\s\*#.*$/, ''); const re = new RegExp(`(${com})|('(?:[^'\\\\\\n]|\\\\.)*'|"(?:[^"\\\\\\n]|\\\\.)*"|\`(?:[^\`\\\\]|\\\\.)*\`)`, 'g'); let out = '', at = 0; for (const m of code.matchAll(re)) { out += esc(code.slice(at, m.index)) + `<span class="${m[1] ? 'c' : 's'}">${esc(m[0])}</span>`; at = m.index + m[0].length; } return out + esc(code.slice(at)); };

export function blocks(text) { const out = [], L = text.split('\n'); let i = 0; while (i < L.length) { const l = L[i]; let m;
    if ((m = l.match(/^```(\w+) ?(.*)$/))) { const b = []; while (L[++i] !== '```') { if (i >= L.length) throw new Error('open code block: ' + l); b.push(L[i]); } i++; out.push({ k: 'code', lang: m[1], label: m[2], code: b.join('\n') }); }
    else if (l.startsWith('|')) { const r = []; while (L[i]?.startsWith('|')) r.push(L[i++].split('|').slice(1, -1).map(x => x.trim())); out.push({ k: 'table', head: r[0], rows: r.slice(2) }); }
    else if (l.startsWith('- ')) { const r = []; while (L[i]?.startsWith('- ')) r.push(L[i++].slice(2)); out.push({ k: 'ul', items: r }); }
    else if (/^\d+\. /.test(l)) { const r = []; while (/^\d+\. /.test(L[i] ?? '')) r.push(L[i++].replace(/^\d+\. /, '')); out.push({ k: 'ol', items: r }); }
    else if (l.startsWith('> ')) { out.push({ k: 'tip', text: l.slice(2) }); i++; }
    else if (l.startsWith('= ')) { out.push({ k: 'plain', text: l.slice(2) }); i++; }
    else if (l.startsWith('@')) { const [, n, rest] = l.match(/^@(\w+) ?(.*)$/); out.push({ k: '@' + n, text: rest }); i++; }
    else if ((m = l.match(/^\?(\*?) (.*)$/))) { const a = []; while (L[++i] !== undefined && L[i] && !/^[?@]/.test(L[i])) a.push(L[i]); out.push({ k: 'q', hot: !!m[1], q: m[2], a: a.join(' ') }); }
    else { if (l.trim()) out.push({ k: 'p', text: l }); i++; } } return out; }

const DIAGRAM = `<div class="flow" role="img" aria-label="The browser loads the React app from CloudFront and S3 and calls the Express API. The API uses Redis, MongoDB, MySQL and Razorpay. Paid orders go through a queue to a worker, which writes to Zoho CRM and Zoho Books."><div><b>Browser</b><span>React, Redux</span></div><i>→</i><div><b>CloudFront + S3</b><span>files, pictures</span></div><i>→</i><div><b>Express API</b><span>Docker on AWS</span></div><i>→</i><div><b>Data</b><span>Redis · MongoDB · MySQL</span></div></div><div class="flow" aria-hidden="true"><div><b>Razorpay</b><span>webhook</span></div><i>→</i><div><b>Express API</b><span>check and save</span></div><i>→</i><div><b>Queue</b><span>Redis</span></div><i>→</i><div><b>Worker</b><span>Zoho CRM · Zoho Books</span></div></div>`;
export const modules = readdirSync(new URL('content/', dir)).filter(f => /^\d.*\.md$/.test(f)).sort().map(f => ({ file: f, blocks: blocks(read('content/' + f)) }));
let nq = 0, nhot = 0, days = 0, labs = [];
const names = {};
const html = modules.map(({ file, blocks: B }) => { let id, name, sub, len, o = '', open = '', d = 0; const close = () => { o += open; open = ''; };
  for (const [i, b] of B.entries()) switch (b.k) {
    case '@module': [id, name, sub, len] = b.text.split('|').map(x => x.trim()); names[id] = name; break;
    case '@goal': o += `<p class="goal">Goal: ${inline(b.text)}</p>`; break;
    case '@plan': { o += '<h3>Day by day</h3><ul class="days">'; B[i + 1].items.forEach(t => { d++; const lab = t.match(/ \{lab:(\w+)\}$/); o += `<li><label><input type="checkbox" id="${id}-d${d}"><span><b>Day ${d}</b>${inline(t.replace(/ \{lab:\w+\}$/, ''))}</span></label>${lab ? `<a class="tolab" href="#lab-${lab[1]}">Open the lab</a>` : ''}</li>`; }); o += '</ul><h3>Learn</h3>'; B[i + 1].skip = 1; if (+len.split(' ')[0] !== d) throw new Error(`${file}: ${len} but ${d} days`); days += d; break; }
    case '@topic': close(); o += `<details class="topic"><summary>${inline(b.text)}</summary>`; open = '</details>'; break;
    case '@diagram': o += DIAGRAM; break;
    case '@lab': close(); if (B[i - 1].k !== '@lab') o += '<h3>Practise</h3>'; labs.push(b.text); o += `<section class="lab" id="lab-${b.text}" data-lab="${b.text}"></section>`; break;
    case '@qa': close(); o += '<h3>Interview questions</h3><p class="sub">Say your answer first, then open it. ★ marks the ones asked most.</p>'; break;
    case 'q': nq++; nhot += b.hot; o += `<details class="qa${b.hot ? ' hot' : ''}"><summary><span class="qt">${inline(b.q)}</span>${b.hot ? '<span class="star" title="Asked often"><span aria-hidden="true">★</span><span class="sr">Asked often</span></span>' : ''}</summary><div>${inline(b.a)}</div></details>`; break;
    case 'code': o += `<div class="code"><div class="lbl">${esc(b.label || b.lang)}</div><pre tabindex="0">${color(b.code, b.lang)}</pre></div>`; break;
    case 'table': o += `<div class="tbl"><table><tr>${b.head.map(c => `<th>${inline(c)}</th>`).join('')}</tr>${b.rows.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</table></div>`; break;
    case 'ul': case 'ol': if (!b.skip) o += `<${b.k}>${b.items.map(t => `<li>${inline(t)}</li>`).join('')}</${b.k}>`; break;
    case 'tip': o += `<div class="tip"><strong>Remember</strong>${inline(b.text)}</div>`; break;
    case 'plain': o += `<div class="plain"><strong>In plain words</strong>${inline(b.text)}</div>`; break;
    case 'p': o += `<p>${inline(b.text)}</p>`; break;
    default: throw new Error(file + ': unknown ' + b.k); }
  close(); return `<details class="week" id="${id}" data-mod="${id}" data-name="${esc(name)}"><summary><span class="wk">${esc(len)}</span><span class="wtitle"><span role="heading" aria-level="2">${esc(name)}</span><small>${esc(sub)}</small></span><span class="wcount" data-count>0/${d}<span class="chev">›</span></span></summary><div class="wbody">${o}</div></details>`; });
labs.push('mock');
const group = (title, sub, ids) => `<h2 class="section-h">${title}</h2><p class="sub">${sub}</p>` + ids.map(x => html[modules.findIndex(m => m.blocks[0].text.startsWith(x + ' '))]).join('\n');
const body = [group('Frontend', 'What the user sees.', ['js', 'ts', 'react', 'redux']), group('Backend', 'Two ways to write the server.', ['node', 'express', 'php']), group('Data', 'Where everything is kept.', ['sql', 'mongo', 'redis']), group('Cloud and delivery', 'How it gets online and stays there.', ['s3', 'docker', 'cicd']), group('Business tools', 'Payments, customers and invoices.', ['pay', 'zcrm', 'zbooks']), group('Put it together', 'One project that shows it all.', ['project'])].join('\n');
const nav = ['js', 'ts', 'react', 'redux', 'node', 'express', 'php', 'sql', 'mongo', 'redis', 's3', 'docker', 'cicd', 'pay', 'zcrm', 'zbooks', 'project'].map(i => `<a href="#${i}">${esc({ js: 'JavaScript', ts: 'TypeScript', express: 'Express', redis: 'Redis', s3: 'S3', cicd: 'CI/CD', pay: 'Payments', project: 'Project' }[i] ?? names[i])}</a>`).join('') + '<a href="#interview">Mock interview</a>';
const fill = { V, body, nav, nq, nhot, days, nlabs: labs.length, topics: 16 };
if (new Set(labs).size !== labs.length) throw new Error('lab used twice');
writeFileSync(new URL('index.html', dir), read('content/page.template').replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in fill)) throw new Error('no value for ' + k); return fill[k]; }));
console.log(fill.nq, 'questions,', fill.nhot, 'starred,', days, 'days,', labs.length, 'labs');
