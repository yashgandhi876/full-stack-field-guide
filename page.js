/* Progress ticks, topic bar, copy buttons */
(() => {
  const KEY = 'fsfg-progress', $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)];
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} }, boxes = all('.days input');
  const update = () => { const n = boxes.filter(b => b.checked).length; $('bar').style.width = n / boxes.length * 100 + '%'; $('ptext').textContent = `${n} / ${boxes.length} days`; all('details.week').forEach(w => { const b = [...w.querySelectorAll('.days input')], d = b.filter(x => x.checked).length, c = w.querySelector('[data-count]'); c.firstChild.nodeValue = `${d}/${b.length}`; c.classList.toggle('done', d === b.length); }); };
  const load = () => boxes.forEach(b => { b.checked = !!saved[b.id]; }); load(); update();
  boxes.forEach(b => b.addEventListener('change', () => { saved[b.id] = b.checked; persist(); update(); }));
  addEventListener('storage', e => { if (e.key !== KEY) return; try { saved = JSON.parse(e.newValue) || {}; } catch (x) { saved = {}; } load(); update(); });

  const nav = document.querySelector('.weeknav'), links = all('.weeknav a'), spots = links.map(a => document.querySelector(a.hash)); let cur;
  const mark = () => { let k = -1; spots.forEach((s, i) => { if (s.getBoundingClientRect().top < 120) k = i; }); if (k === cur) return; cur = k; links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); if (k >= 0) nav.scrollLeft = links[k].offsetLeft - nav.offsetLeft - nav.clientWidth / 2 + links[k].offsetWidth / 2; };
  addEventListener('scroll', mark, { passive: true }); mark();
  /* tapping a topic opens it */
  const open = h => { let t; try { t = document.querySelector(h); } catch (e) {} if (t?.matches('details.week')) t.open = true; };
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) open(a.hash); });
  addEventListener('beforeprint', () => all('details').forEach(d => { d.open = true; }));

  $('expand').onclick = () => all('details.week').forEach(d => { d.open = true; }); $('collapse').onclick = () => all('main details').forEach(d => { d.open = false; });
  $('hot').onclick = () => { const on = document.documentElement.classList.toggle('hotonly'); $('hot').setAttribute('aria-pressed', on); $('hot').textContent = on ? 'Show all questions' : 'Only ★ questions'; };
  let armed; $('reset').onclick = () => { const b = $('reset'); if (!armed) { b.textContent = 'Press again to clear'; armed = setTimeout(() => { armed = 0; b.textContent = 'Clear my progress'; }, 4000); return; } clearTimeout(armed); armed = 0; saved = {}; persist(); load(); update(); dispatchEvent(new Event('fsfg:reset')); b.textContent = 'Clear my progress'; };

  all('.code').forEach(c => { const pre = c.querySelector('pre'), b = document.createElement('button'); b.type = 'button'; b.className = 'copy'; b.textContent = 'Copy'; b.setAttribute('aria-label', 'Copy: ' + c.querySelector('.lbl').textContent);
    b.onclick = async () => { try { await navigator.clipboard.writeText(pre.textContent); b.textContent = 'Copied'; } catch (e) { const r = document.createRange(); r.selectNodeContents(pre); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Selected'; } setTimeout(() => { b.textContent = 'Copy'; }, 1800); }; c.append(b); });
})();
