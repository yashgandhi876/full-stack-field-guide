/* Content for the labs. Every solution and puzzle answer is checked by test/verify.mjs */
window.LAB_DATA = (() => { const J = String.raw; return {
loop: [
 { title: 'Timer vs promise', code: J`console.log('A');
setTimeout(() => console.log('B'), 0);
Promise.resolve().then(() => console.log('C'));
console.log('D');`,
  ops: [{ l: 1, log: 'A' }, { l: 2, task: 'timer', body: [{ l: 2, log: 'B' }] }, { l: 3, micro: 'then', body: [{ l: 3, log: 'C' }] }, { l: 4, log: 'D' }] },
 { title: 'async / await', code: J`async function load() {
  console.log('A');
  await null;
  console.log('B');
}
setTimeout(() => console.log('C'), 0);
load();
console.log('D');`,
  ops: [{ l: 6, task: 'timer', body: [{ l: 6, log: 'C' }] }, { l: 2, log: 'A' }, { l: 3, micro: 'rest of load()', body: [{ l: 4, log: 'B' }] }, { l: 8, log: 'D' }] },
 { title: 'Promise inside a timer', code: J`setTimeout(() => {
  console.log('A');
  Promise.resolve().then(() => console.log('B'));
}, 0);
setTimeout(() => console.log('C'), 0);
Promise.resolve()
  .then(() => console.log('D'))
  .then(() => console.log('E'));`,
  ops: [{ l: 1, task: 'timer 1', body: [{ l: 2, log: 'A' }, { l: 3, micro: 'then', body: [{ l: 3, log: 'B' }] }] }, { l: 5, task: 'timer 2', body: [{ l: 5, log: 'C' }] }, { l: 7, micro: 'then', body: [{ l: 7, log: 'D' }, { l: 8, micro: 'next then', body: [{ l: 8, log: 'E' }] }] }] },
],
predictjs: [
 { code: J`console.log(typeof null, typeof [], typeof (() => {}));`, out: 'object object function', why: 'null is an old bug, arrays are objects, and functions get their own word. Use Array.isArray for arrays.' },
 { code: J`console.log('5' + 3, '5' - 3);`, out: '53 2', why: '+ with a string joins text. - only works on numbers, so "5" is converted.' },
 { code: J`for (var i = 0; i < 3; i++) {
  setTimeout(() => process.stdout.write(i + ' '));
}`, out: '3 3 3', why: 'var gives one shared i, and the loop has finished before any timer runs. With let the answer is 0 1 2.' },
 { code: J`const a = [1, 2, 3];
const b = a;
b.push(4);
console.log(a.length, a === b);`, out: '4 true', why: 'b is not a copy. Both names point to the same array.' },
 { code: J`console.log([10, 9, 1].sort().join());`, out: '1,10,9', why: 'sort compares as text by default. Use (a, b) => a - b for numbers.' },
 { code: J`console.log(x);
var x = 5;`, out: 'undefined', why: 'The declaration of x is hoisted, its value is not. With let you would get a ReferenceError.' },
 { code: J`const user = {
  name: 'Rhea',
  hello() { return this?.name; },
};
const { hello } = user;
console.log(user.hello(), (0, hello)());`, out: 'Rhea undefined', why: 'Taken off its object, the function loses this. Bind it or call it on the object. (In strict mode this is undefined.)' },
 { code: J`console.log([1, 2, 3].map(parseInt).join(' '));`, out: '1 NaN NaN', why: 'map passes (value, index), so it runs parseInt("2", 1) and parseInt("3", 2). Write map(Number).' },
 { code: J`async function f() { return 1; }
f().then(v => console.log(v));
console.log(2);`, out: '2 1', why: 'An async function returns a promise. Its then callback waits until the current code is done. Write the two lines as one: 2 1.' },
 { code: J`console.log(0.1 + 0.2 === 0.3, 0 || 'a', 0 ?? 'a');`, out: 'false a 0', why: 'Decimals aren’t exact in binary. || replaces any falsy value, ?? only null and undefined.' },
],
predictnode: [
 { code: J`setTimeout(() => console.log('timer'), 0);
process.nextTick(() => console.log('tick'));
console.log('now');`, out: 'now tick timer', why: 'Current code first, then nextTick callbacks, then the event loop reaches its timers.' },
 { code: J`Promise.resolve().then(() => console.log('promise'));
process.nextTick(() => console.log('tick'));`, out: 'tick promise', why: 'In a CommonJS file the nextTick queue is emptied before promise callbacks.' },
 { code: J`require('fs').readFile(__filename, () => {
  setTimeout(() => console.log('timer'), 0);
  setImmediate(() => console.log('immediate'));
});`, out: 'immediate timer', why: 'We are in the poll phase. The check phase (setImmediate) comes next; timers wait for the next round.' },
 { code: J`const { EventEmitter } = require('events');
const e = new EventEmitter();
e.on('hi', () => console.log('one'));
e.emit('hi');
console.log('two');`, out: 'one two', why: 'emit calls its listeners right away, one after the other. Emitters are not asynchronous.' },
 { code: J`setTimeout(() => console.log('timer'), 0);
const end = Date.now() + 50;
while (Date.now() < end);
console.log('loop done');`, out: 'loop done timer', why: 'The loop blocks the only thread for 50 ms, so the timer waits even though it was due at once.' },
],
js: [
 { title: 'debounce', task: 'Write debounce(fn, ms). It returns a function that calls fn with the latest arguments, but only after ms milliseconds without a new call.',
  start: J`function debounce(fn, ms) {
  // your code here
}`, sol: J`function debounce(fn, ms) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), ms);
  };
}`, tests: J`{ const got = []; const f = debounce((...a) => got.push(a.join('+')), 30); f('a'); f('b'); f('c', 'd'); check('nothing runs at once', got.length, 0); await wait(80); check('only the last call runs, with all its arguments', got, ['c+d']); f('e'); await wait(80); check('it works again later', got, ['c+d', 'e']);
 let who; const o = { n: 7, f: debounce(function () { who = this?.n; }, 5) }; o.f(); await wait(30); check('keeps this', who, 7); }` },
 { title: 'throttle', task: 'Write throttle(fn, ms). The first call runs at once. More calls within ms milliseconds are ignored. After that, the next call runs again.',
  start: J`function throttle(fn, ms) {
  // your code here
}`, sol: J`function throttle(fn, ms) {
  let last = -Infinity;
  return function (...args) {
    const now = Date.now();
    if (now - last < ms) return;
    last = now;
    fn.apply(this, args);
  };
}`, tests: J`{ const got = []; const f = throttle(x => got.push(x), 60); f(1); check('the first call runs at once', got, [1]); f(2); f(3); check('calls soon after are ignored', got, [1]); await wait(100); f(4); f(5); check('after the wait it runs again', got.filter(x => x !== 3), [1, 4]); }` },
 { title: 'flatten', task: 'Write flatten(list). It returns one flat array, however deep the arrays inside are. Don’t use the built-in flat().',
  start: J`function flatten(list) {
  // your code here
}`, sol: J`function flatten(list) {
  const out = [];
  for (const item of list) {
    if (Array.isArray(item)) out.push(...flatten(item));
    else out.push(item);
  }
  return out;
}`, tests: J`{ const real = Array.prototype.flat; let used = false; Array.prototype.flat = function (...a) { used = true; return real.apply(this, a); }; const src = [1, [2, [3, [4]]], 5]; const r = flatten(src); check('deep arrays', r, [1, 2, 3, 4, 5]); check('empty arrays disappear', flatten([[], [[]]]), []); check('text, null and objects stay whole', flatten(['ab', [null, { a: [1] }]]), ['ab', null, { a: [1] }]); check('the original is not changed', src, [1, [2, [3, [4]]], 5]); Array.prototype.flat = real; check('you wrote it without flat()', used, false); }` },
 { title: 'groupBy', task: 'Write groupBy(list, keyOf). It returns an object: each key holds the array of items for which keyOf(item) gave that key.',
  start: J`function groupBy(list, keyOf) {
  // your code here
}`, sol: J`function groupBy(list, keyOf) {
  return list.reduce((groups, item) => {
    const key = keyOf(item);
    (groups[key] ??= []).push(item);
    return groups;
  }, {});
}`, tests: J`check('groups by city', { ...groupBy([{ c: 'Pune', t: 1 }, { c: 'Goa', t: 2 }, { c: 'Pune', t: 3 }], x => x.c) }, { Pune: [{ c: 'Pune', t: 1 }, { c: 'Pune', t: 3 }], Goa: [{ c: 'Goa', t: 2 }] }); check('works with any key function', { ...groupBy([1, 2, 3], n => n % 2 ? 'odd' : 'even') }, { odd: [1, 3], even: [2] }); check('an empty list gives an empty object', { ...groupBy([], x => x) }, {});` },
 { title: 'deepClone', task: 'Write deepClone(value) for plain objects, arrays, dates and simple values. Changing the copy must not change the original. Don’t use structuredClone or JSON.',
  start: J`function deepClone(value) {
  // your code here
}`, sol: J`function deepClone(value) {
  if (value === null || typeof value !== 'object') return value;
  if (value instanceof Date) return new Date(value);
  if (Array.isArray(value)) return value.map(deepClone);
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, deepClone(v)]));
}`, tests: J`{ const a = { n: 1, list: [1, { x: 2 }], when: new Date(5), none: null, u: undefined }; const b = deepClone(a); check('same values', [b.n, b.list, b.none], [1, [1, { x: 2 }], null]); b.list[1].x = 99; check('nested objects are separate', a.list[1].x, 2); check('dates stay dates, as a copy', [b.when instanceof Date, b.when !== a.when, +b.when], [true, true, 5]); check('undefined is kept', 'u' in b, true); check('simple values', [deepClone(5), deepClone('a'), deepClone(null)], [5, 'a', null]); }` },
 { title: 'Promise.all', task: 'Write all(items), your own Promise.all. Results keep their order, it fails with the first error, and items may be plain values. Don’t use Promise.all or allSettled.',
  start: J`function all(items) {
  // your code here
}`, sol: J`function all(items) {
  return new Promise((resolve, reject) => {
    const results = [];
    let left = items.length;
    if (left === 0) resolve(results);
    items.forEach((item, i) => {
      Promise.resolve(item).then(value => {
        results[i] = value;
        if (--left === 0) resolve(results);
      }, reject);
    });
  });
}`, tests: J`{ const slow = (ms, v) => wait(ms).then(() => v); const orig = [Promise.all, Promise.allSettled]; let used = false; Promise.all = Promise.allSettled = () => { used = true; return Promise.resolve([]); }; check('order is kept', await soon(all([slow(60, 'a'), slow(10, 'b'), 'c'])), ['a', 'b', 'c']); check('an empty list finishes', await soon(all([])), []); check('the first error is passed on', await soon(all([slow(40, 1), wait(5).then(() => { throw new Error('boom'); })]).then(() => 'no error', e => e.message)), 'boom'); check('the error that happens first wins', await soon(all([wait(60).then(() => { throw new Error('late'); }), wait(5).then(() => { throw new Error('first'); })]).then(() => 'no error', e => e.message)), 'first'); [Promise.all, Promise.allSettled] = orig; check('you wrote it yourself', used, false); }` },
 { title: 'EventEmitter', task: 'Write class Emitter with on(name, fn), off(name, fn) and emit(name, ...args). on returns a function that removes the listener. emit calls listeners in the order they were added.',
  start: J`class Emitter {
  on(name, fn) {
    // your code here
  }
  off(name, fn) {
  }
  emit(name, ...args) {
  }
}`, sol: J`class Emitter {
  #events = new Map();
  on(name, fn) {
    this.#events.set(name, [...(this.#events.get(name) ?? []), fn]);
    return () => this.off(name, fn);
  }
  off(name, fn) {
    this.#events.set(name, (this.#events.get(name) ?? []).filter(f => f !== fn));
  }
  emit(name, ...args) {
    for (const fn of this.#events.get(name) ?? []) fn(...args);
  }
}`, tests: J`{ const e = new Emitter(), got = []; const a = x => got.push('a' + x), b = (x, y) => got.push('b' + x + (y ?? '')); const stop = e.on('hi', a); e.on('hi', b); e.emit('hi', 1, 2); check('listeners run in order with all arguments', got, ['a1', 'b12']); e.off('hi', b); e.emit('hi', 3); check('off removes one listener', got.slice(2), ['a3']); check('on returns a function', typeof stop, 'function'); stop?.(); e.emit('hi', 4); check('that function removes the listener', got.length, 3); let ok = true; try { e.emit('nobody', 1); e.off('nobody', a); } catch { ok = false; } check('an unknown event is fine', ok, true); const seen = []; const one = () => { seen.push(1); e.off('x', one); }; e.on('x', one); e.on('x', () => seen.push(2)); e.emit('x'); check('a listener may remove itself while running', seen, [1, 2]); }` },
 { title: 'memoize', task: 'Write memoize(fn). It remembers results, so the same arguments don’t call fn again. Arguments are numbers or strings. 1 and "1" are different.',
  start: J`function memoize(fn) {
  // your code here
}`, sol: J`function memoize(fn) {
  const cache = new Map();
  return (...args) => {
    const key = JSON.stringify(args);
    if (!cache.has(key)) cache.set(key, fn(...args));
    return cache.get(key);
  };
}`, tests: J`{ let n = 0; const add = memoize((a, b) => { n++; return a + b; }); check('right result', add(1, 2), 3); add(1, 2); check('the second call uses the memory', n, 1); check('other arguments are calculated', [add(2, 1), n], [3, 2]); check('text and numbers are different', [add('1', 2), n], ['12', 3]); let u = 0; const f = memoize(() => { u++; }); f(); f(); check('an undefined result is remembered too', u, 1); check('"a,b" and "a","b" are different', (() => { const g = memoize((...a) => a.length); return [g('a,b'), g('a', 'b')]; })(), [1, 2]); }` },
],
ts: [
 { title: 'Narrow a union', task: 'Finish area(shape). It must handle both shapes without “any” and without “as”.', names: ['area'],
  start: J`type Shape =
  | { kind: 'circle'; radius: number }
  | { kind: 'rect'; width: number; height: number };

function area(shape: Shape): number {
  // your code here
}`, sol: J`type Shape =
  | { kind: 'circle'; radius: number }
  | { kind: 'rect'; width: number; height: number };

function area(shape: Shape): number {
  switch (shape.kind) {
    case 'circle': return Math.PI * shape.radius ** 2;
    case 'rect': return shape.width * shape.height;
  }
}`, types: J`const t1: number = area({ kind: 'rect', width: 2, height: 3 });
// @ts-expect-error a triangle is not a Shape
area({ kind: 'triangle' });`, tests: J`check('rect', area({ kind: 'rect', width: 2, height: 3 }), 6); check('circle', Math.round(area({ kind: 'circle', radius: 10 })), 314);` },
 { title: 'A generic getter', task: 'Give pluck types: it takes a list of objects and one of their property names, and returns the list of those values. A wrong name must be an error, and the result must have the right type.',
  start: J`function pluck(items, key) {
  return items.map(item => item[key]);
}`, sol: J`function pluck<T, K extends keyof T>(items: T[], key: K): T[K][] {
  return items.map(item => item[key]);
}`, types: J`const people = [{ name: 'Rhea', age: 30 }];
const names: string[] = pluck(people, 'name');
const ages: number[] = pluck(people, 'age');
// @ts-expect-error 'email' is not a property
pluck(people, 'email');
// @ts-expect-error ages are numbers, not text
const wrong: string[] = pluck(people, 'age');`, tests: J`check('values', pluck([{ a: 1 }, { a: 2 }], 'a'), [1, 2]);` },
 { title: 'Utility types', task: 'Write three types from User: NewUser has everything but id. UserPatch has name and email, both optional. PublicUser has everything but password. Build them from User, don’t type the fields again.',
  start: J`interface User { id: number; name: string; email: string; password: string }

type NewUser = unknown;
type UserPatch = unknown;
type PublicUser = unknown;`, sol: J`interface User { id: number; name: string; email: string; password: string }

type NewUser = Omit<User, 'id'>;
type UserPatch = Partial<Pick<User, 'name' | 'email'>>;
type PublicUser = Omit<User, 'password'>;`, types: J`type Same<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Flat<T> = { [K in keyof T]: T[K] };
const n1: Same<Flat<NewUser>, { name: string; email: string; password: string }> = true;
const n2: Same<Flat<UserPatch>, { name?: string; email?: string }> = true;
const n3: Same<Flat<PublicUser>, { id: number; name: string; email: string }> = true;`, must: [[/type\s+NewUser\s*=[^;]*\bUser\b/, 'build NewUser from User'], [/type\s+UserPatch\s*=[^;]*\bUser\b/, 'build UserPatch from User'], [/type\s+PublicUser\s*=[^;]*\bUser\b/, 'build PublicUser from User']], tests: J`check('the types fit', true, true);` },
 { title: 'Guard API data', task: 'Write isProduct(x), a type guard for unknown data. A product has a text name and a price that is a real number, 0 or more.',
  start: J`interface Product { name: string; price: number }

function isProduct(x: unknown): boolean {
  // your code here
}`, sol: J`interface Product { name: string; price: number }

function isProduct(x: unknown): x is Product {
  return typeof x === 'object' && x !== null
    && 'name' in x && typeof x.name === 'string'
    && 'price' in x && typeof x.price === 'number' && x.price >= 0;
}`, types: J`function useIt(d: unknown): number { return isProduct(d) ? d.price : 0; }`, tests: J`check('a good product', isProduct({ name: 'Tea', price: 60 }), true); check('free is fine', isProduct({ name: 'Tea', price: 0 }), true); check('null', isProduct(null), false); check('text', isProduct('tea'), false); check('price as text', isProduct({ name: 'Tea', price: '60' }), false); check('a negative price', isProduct({ name: 'Tea', price: -1 }), false); check('NaN', isProduct({ name: 'Tea', price: NaN }), false); check('no name', isProduct({ price: 1 }), false);` },
],
react: [
 { title: 'Counter', name: 'Counter', task: 'Show the number in the <p>. “Add 1” adds one, “Add 3” adds three by calling the same add function three times, and “Reset” goes back to 0.',
  start: J`import { useState } from 'react';

export default function Counter() {
  const [count, setCount] = useState(0);
  const add = () => setCount(count + 1);   // is this right for Add 3?

  return (
    <div>
      <p>{count}</p>
      <button onClick={add}>Add 1</button>
      <button onClick={() => { add(); add(); add(); }}>Add 3</button>
      <button>Reset</button>
    </div>
  );
}`, sol: J`import { useState } from 'react';

export default function Counter() {
  const [count, setCount] = useState(0);
  const add = () => setCount(c => c + 1);

  return (
    <div>
      <p>{count}</p>
      <button onClick={add}>Add 1</button>
      <button onClick={() => { add(); add(); add(); }}>Add 3</button>
      <button onClick={() => setCount(0)}>Reset</button>
    </div>
  );
}`, tests: J`const p = () => box.querySelector('p')?.textContent; await render(h(C)); check('starts at 0', p(), '0'); await click('Add 1'); check('Add 1', p(), '1'); await click('Add 3'); check('Add 3 adds three', p(), '4'); await click('Reset'); check('Reset', p(), '0');` },
 { title: 'Search list', name: 'Search', task: 'Show the products whose name contains the typed text. Ignore upper and lower case and spaces around the text. If nothing matches, show “Nothing found”. Give each row a proper key.',
  start: J`import { useState } from 'react';

export default function Search({ products }) {
  const [text, setText] = useState('');

  return (
    <div>
      <input aria-label="Search" value={text} onChange={e => setText(e.target.value)} />
      <ul>
        {products.map(p => <li>{p.name}</li>)}
      </ul>
    </div>
  );
}`, sol: J`import { useState } from 'react';

export default function Search({ products }) {
  const [text, setText] = useState('');
  const wanted = text.trim().toLowerCase();
  const found = products.filter(p => p.name.toLowerCase().includes(wanted));

  return (
    <div>
      <input aria-label="Search" value={text} onChange={e => setText(e.target.value)} />
      <ul>
        {found.map(p => <li key={p.id}>{p.name}</li>)}
      </ul>
      {found.length === 0 && <p>Nothing found</p>}
    </div>
  );
}`, tests: J`const products = [{ id: 1, name: 'Green Tea' }, { id: 2, name: 'Coffee' }, { id: 3, name: 'Iced tea' }]; const rows = () => [...box.querySelectorAll('li')].map(x => x.textContent); await render(h(C, { products })); check('shows everything at first', rows().length, 3); await type('TEA '); check('finds both teas', rows(), ['Green Tea', 'Iced tea']); await type('juice'); check('says when nothing matches', [rows().length, /nothing found/i.test(box.textContent)], [0, true]); await type(''); check('shows everything again', [rows().length, /nothing found/i.test(box.textContent)], [3, false]); await render(h(C, { products })); const first = box.querySelector('li'); await render(h(C, { products: [{ id: 9, name: 'New' }, ...products] }), true); check('keys are ids, not indexes', [...box.querySelectorAll('li')].indexOf(first), 1);` },
 { title: 'Effect with cleanup', name: 'Clock', task: 'Count the seconds. Start a timer when the component appears, call tick with setInterval, and stop the timer when it goes away. Use the every prop as the time between ticks.',
  start: J`import { useEffect, useState } from 'react';

export default function Clock({ every = 1000 }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    // your code here
  });

  return <p>{seconds}</p>;
}`, sol: J`import { useEffect, useState } from 'react';

export default function Clock({ every = 1000 }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setSeconds(s => s + 1), every);
    return () => clearInterval(id);
  }, [every]);

  return <p>{seconds}</p>;
}`, tests: J`const on = new Set(); let made = 0; const si = window.setInterval, ci = window.clearInterval; window.setInterval = (f, ms, ...a) => { const id = si(f, ms, ...a); on.add(id); made++; return id; }; window.clearInterval = id => { on.delete(id); ci(id); }; try { await render(h(C, { every: 25 })); for (let k = 0; k < 60 && +box.textContent < 3; k++) await wait(60); check('it keeps counting', +box.textContent >= 3, true); check('one timer, not a new one each render', made, 1); await render(h(C, { every: 40 }), true); await wait(20); check('a new “every” replaces the timer', [made, on.size], [2, 1]); await unmount(); check('the timer stops when it goes away', on.size, 0); } finally { on.forEach(id => ci(id)); window.setInterval = si; window.clearInterval = ci; }` },
 { title: 'Custom hook', name: 'useDebounce', task: 'Write the hook useDebounce(value, ms). It returns the value, but only after it has stayed the same for ms milliseconds. The preview shows it at work.',
  start: J`import { useEffect, useState } from 'react';

export function useDebounce(value, ms) {
  // your code here
  return value;
}`, sol: J`import { useEffect, useState } from 'react';

export function useDebounce(value, ms) {
  const [late, setLate] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setLate(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);

  return late;
}`, tests: J`const Demo = () => { const [t, set] = X.React.useState(''); const late = C(t, 60); return h('div', null, h('input', { 'aria-label': 'Type here', value: t, onChange: e => set(e.target.value) }), h('p', null, 'Late: ', h('b', null, late))); }; const b = () => box.querySelector('b').textContent; await render(h(Demo)); await type('t'); await type('te'); await type('tea'); check('the late value waits', b(), ''); for (let n = 0; n < 40 && b() !== 'tea'; n++) await wait(50); check('then it catches up', b(), 'tea');` },
],
redux: [
 { title: 'A cart slice', name: 'cartSlice', task: 'Finish the slice. added: a new product starts with qty 1, a known one gets qty + 1. removed: takes an id. cleared: empties the cart.',
  start: J`import { createSlice } from '@reduxjs/toolkit';

export const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [] },
  reducers: {
    added(state, action) {
      // action.payload is { id, name, price }
    },
    removed(state, action) {
    },
    cleared(state) {
    },
  },
});`, sol: J`import { createSlice } from '@reduxjs/toolkit';

export const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [] },
  reducers: {
    added(state, { payload }) {
      const line = state.items.find(i => i.id === payload.id);
      if (line) line.qty += 1;
      else state.items.push({ ...payload, qty: 1 });
    },
    removed(state, { payload: id }) {
      state.items = state.items.filter(i => i.id !== id);
    },
    cleared(state) {
      state.items = [];
    },
  },
});`, tests: J`const { added, removed, cleared } = C.actions, store = X.RTK.configureStore({ reducer: C.reducer }); const tea = { id: 1, name: 'Tea', price: 60 }, cup = { id: 2, name: 'Cup', price: 90 }; const go = a => { store.dispatch(a); note(a.type, store.getState()); return store.getState(); }; const before = store.getState(); check('a new product gets qty 1', go(added(tea)).items, [{ ...tea, qty: 1 }]); check('the old state is not changed', before.items.length, 0); check('the same product adds to qty', go(added(tea)).items, [{ ...tea, qty: 2 }]); go(added(cup)); check('removed takes an id', go(removed(1)).items, [{ ...cup, qty: 1 }]); check('cleared empties it', go(cleared()).items, []);` },
 { title: 'A memoised selector', name: 'selectTotal', task: 'Write selectTotal with createSelector: the sum of price × qty in state.cart.items. It must not calculate again when another part of the state changes.',
  start: J`import { createSelector } from '@reduxjs/toolkit';

export const selectTotal = state => 0;   // use createSelector`, sol: J`import { createSelector } from '@reduxjs/toolkit';

export const selectTotal = createSelector(
  state => state.cart.items,
  items => items.reduce((sum, i) => sum + i.price * i.qty, 0),
);`, tests: J`const items = [{ price: 60, qty: 2 }, { price: 90, qty: 1 }]; check('adds it up', C({ cart: { items }, user: null }), 210); check('it is made with createSelector', typeof C.recomputations, 'function'); const n = C.recomputations(); C({ cart: { items }, user: 'Rhea' }); check('no new calculation for another change', C.recomputations(), n); check('a new list is calculated', C({ cart: { items: [...items, { price: 10, qty: 1 }] } }), 220); check('an empty cart is 0', C({ cart: { items: [] } }), 0);` },
 { title: 'Loading states', name: 'ordersSlice', task: 'loadOrders is an async thunk that is ready to use. Handle its three actions: status is “loading”, then “ready” with the list, or “failed” with the error message.',
  start: J`import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

export const loadOrders = createAsyncThunk('orders/load', async api => api());

export const ordersSlice = createSlice({
  name: 'orders',
  initialState: { status: 'idle', list: [], error: null },
  reducers: {},
  extraReducers: builder => {
    // your code here
  },
});`, sol: J`import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

export const loadOrders = createAsyncThunk('orders/load', async api => api());

export const ordersSlice = createSlice({
  name: 'orders',
  initialState: { status: 'idle', list: [], error: null },
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(loadOrders.pending, state => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loadOrders.fulfilled, (state, { payload }) => {
        state.status = 'ready';
        state.list = payload;
      })
      .addCase(loadOrders.rejected, (state, { error }) => {
        state.status = 'failed';
        state.error = error.message;
      });
  },
});`, tests: J`const { loadOrders } = exports; check('loadOrders is still exported', typeof loadOrders, 'function'); const store = X.RTK.configureStore({ reducer: C.reducer, middleware: g => g({ serializableCheck: false }) }), s = () => store.getState(); store.subscribe(() => note(s().status, s())); const bad = store.dispatch(loadOrders(async () => { throw new Error('offline'); })); check('loading first', s().status, 'loading'); await bad; check('a failure is shown', [s().status, s().error], ['failed', 'offline']); const good = store.dispatch(loadOrders(async () => [{ id: 1 }])); check('trying again clears the error', [s().status, s().error], ['loading', null]); await good; check('ready with the list', [s().status, s().list], ['ready', [{ id: 1 }]]);` },
],
node: [
 { title: 'mapLimit', task: 'Write mapLimit(items, limit, fn). It runs the async fn on every item, but never more than limit at the same time. Results keep the order of items.',
  start: J`async function mapLimit(items, limit, fn) {
  // your code here
}`, sol: J`async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}`, tests: J`{ let now = 0, most = 0; const t = Date.now(); const r = await soon(mapLimit([50, 10, 30, 10, 20], 2, async ms => { most = Math.max(most, ++now); await wait(ms); now--; return ms * 2; })); check('results in order', r, [100, 20, 60, 20, 40]); check('never more than 2 at once', most, 2); check('an empty list', await soon(mapLimit([], 3, async x => x)), []); check('an error is passed on', await soon(mapLimit([1], 1, async () => { throw new Error('bad'); }).then(() => 'none', e => e.message)), 'bad'); }` },
 { title: 'retry', task: 'Write retry(fn, times, delay). Call the async fn. If it fails, wait and try again, up to times tries in all. Double the wait each time: delay, delay × 2, delay × 4. After the last try, throw its error.',
  start: J`async function retry(fn, times, delay) {
  // your code here
}`, sol: J`async function retry(fn, times, delay) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= times) throw err;
      await new Promise(done => setTimeout(done, delay * 2 ** (attempt - 1)));
    }
  }
}`, tests: J`{ let n = 0; check('returns a good answer at once', [await soon(retry(async () => { n++; return 'ok'; }, 3, 5)), n], ['ok', 1]); n = 0; const at = []; check('tries again after a failure', await soon(retry(async () => { at.push(Date.now()); if (++n < 3) throw new Error('no'); return 'third'; }, 5, 30)), 'third'); check('waits longer each time', [at[1] - at[0] >= 28, at[2] - at[1] >= 56], [true, true]); n = 0; check('gives up with the last error', [await soon(retry(async () => { throw new Error('e' + ++n); }, 3, 2).then(() => 'none', e => e.message)), n], ['e3', 3]); }` },
 { title: 'Lines from chunks', task: 'A stream gives text in pieces that can cut a line in two. Write the async generator lines(chunks): it yields each full line without the \\n. The last line may have no \\n at the end.',
  start: J`async function* lines(chunks) {
  // chunks is an async iterable of strings
}`, sol: J`async function* lines(chunks) {
  let rest = '';
  for await (const chunk of chunks) {
    const parts = (rest + chunk).split('\n');
    rest = parts.pop();
    yield* parts;
  }
  if (rest) yield rest;
}`, tests: J`{ const go = async (...c) => { const out = []; for await (const l of lines((async function* () { yield* c; })())) out.push(l); return out; }; check('joins a line cut in two', await soon(go('id,to', 'tal\n1,2', '50\n')), ['id,total', '1,250']); check('many lines in one piece', await soon(go('a\nb\nc')), ['a', 'b', 'c']); check('empty lines are kept', await soon(go('a\n\nb\n')), ['a', '', 'b']); check('no input', await soon(go()), []); let took = 0; const it = lines((async function* () { for (const c of ['x\n', 'y\n', 'z\n']) { took++; yield c; } })()); await it.next(); await it.return?.(); check('it reads piece by piece, not all first', took, 1); }` },
],
expresscode: [
 { title: 'requireLogin', task: 'Write the middleware requireLogin. The header Authorization must be “Bearer demo”. If so, set req.user = { id: 1 } and go on. If not, answer 401 with { error: "Log in first" }.',
  start: J`function requireLogin(req, res, next) {
  // your code here
}`, sol: J`function requireLogin(req, res, next) {
  if (req.get('Authorization') !== 'Bearer demo') {
    return res.status(401).json({ error: 'Log in first' });
  }
  req.user = { id: 1 };
  next();
}`, tests: J`{ const app = express(); let ran = 0; app.get('/me', requireLogin, (req, res) => { ran++; res.json(req.user); }); let r = await request(app, 'GET', '/me'); check('no header: 401', [r.status, r.body], [401, { error: 'Log in first' }]); check('the route doesn’t run', ran, 0); r = await request(app, 'GET', '/me', null, { Authorization: 'Bearer nope' }); check('a wrong token: 401', r.status, 401); r = await request(app, 'GET', '/me', null, { Authorization: 'Bearer demo' }); check('the right token', [r.status, r.body], [200, { id: 1 }]); }` },
 { title: 'A REST route', task: 'Add POST /products to app. name must be text that isn’t empty, price a number above 0. Bad input: 400 with { error }. Good input: add it to products with the next id and answer 201 with the new product.',
  start: J`const app = express();
app.use(express.json());
const products = [{ id: 1, name: 'Tea', price: 60 }];

app.get('/products', (req, res) => res.json(products));

// your code here`, sol: J`const app = express();
app.use(express.json());
const products = [{ id: 1, name: 'Tea', price: 60 }];

app.get('/products', (req, res) => res.json(products));

app.post('/products', (req, res) => {
  const { name, price } = req.body ?? {};
  if (typeof name !== 'string' || !name.trim() || typeof price !== 'number' || !(price > 0)) {
    return res.status(400).json({ error: 'Give a name and a price above 0' });
  }
  const product = { id: products.length + 1, name: name.trim(), price };
  products.push(product);
  res.status(201).json(product);
});`, tests: J`{ const post = b => request(app, 'POST', '/products', b); let r = await post({ name: 'Cup', price: 90 }); check('created: 201', [r.status, r.body], [201, { id: 2, name: 'Cup', price: 90 }]); for (const [n, b] of [['no body', undefined], ['no name', { price: 5 }], ['an empty name', { name: '  ', price: 5 }], ['price as text', { name: 'x', price: '5' }], ['price 0', { name: 'x', price: 0 }]]) { r = await post(b); check(n + ': 400 with an error', [r.status, !!r.body?.error], [400, true]); } check('bad input is not saved', (await request(app, 'GET', '/products')).body.length, 2); }` },
 { title: 'Error handler', task: 'Add an error handler to app. If err.status is set, answer with that status and { error: err.message }. If not, answer 500 with { error: "Something went wrong" }, so the user never sees internal details.',
  start: J`const app = express();
app.get('/order/:id', async (req, res) => {
  if (req.params.id === '7') return res.json({ id: 7 });
  throw Object.assign(new Error('Order not found'), { status: 404 });
});
app.get('/crash', async () => { throw new Error('db password is wrong'); });

// your code here`, sol: J`const app = express();
app.get('/order/:id', async (req, res) => {
  if (req.params.id === '7') return res.json({ id: 7 });
  throw Object.assign(new Error('Order not found'), { status: 404 });
});
app.get('/crash', async () => { throw new Error('db password is wrong'); });

app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  res.status(status).json({ error: err.status ? err.message : 'Something went wrong' });
});`, tests: J`{ let r = await request(app, 'GET', '/order/7'); check('a good request still works', [r.status, r.body], [200, { id: 7 }]); r = await request(app, 'GET', '/order/8'); check('known error: its status and message', [r.status, r.body], [404, { error: 'Order not found' }]); r = await request(app, 'GET', '/crash'); check('unknown error: 500 and a safe message', [r.status, r.body], [500, { error: 'Something went wrong' }]); }` },
],
php: [
 { title: 'Safe HTML', task: 'Write row($order): it returns <li>NAME: ₹TOTAL</li>. The name comes from a user, so make it safe with htmlspecialchars. Show the total with 2 decimals and commas.',
  start: J`<?php
declare(strict_types=1);

function row(array $order): string {
    // $order is ['name' => 'Rhea', 'total' => 1250.5]
    return '';
}`, sol: J`<?php
declare(strict_types=1);

function row(array $order): string {
    $name = htmlspecialchars($order['name']);
    return "<li>$name: ₹" . number_format($order['total'], 2) . '</li>';
}`, tests: J`check('a normal row', row(['name' => 'Rhea', 'total' => 1250.5]), '<li>Rhea: ₹1,250.50</li>'); check('a script can’t get in', row(['name' => '<script>x</script>', 'total' => 1.0]), '<li>&lt;script&gt;x&lt;/script&gt;: ₹1.00</li>');` },
 { title: 'Totals by city', task: 'Write totalsByCity($orders): add up the paid orders for each city and return them with the highest total first.',
  start: J`<?php
declare(strict_types=1);

function totalsByCity(array $orders): array {
    // one order is ['city' => 'Pune', 'total' => 250, 'paid' => true]
    return [];
}`, sol: J`<?php
declare(strict_types=1);

function totalsByCity(array $orders): array {
    $totals = [];
    foreach ($orders as $o) {
        if (!$o['paid']) continue;
        $totals[$o['city']] = ($totals[$o['city']] ?? 0) + $o['total'];
    }
    arsort($totals);
    return $totals;
}`, tests: J`$o = fn($c, $t, $p = true) => ['city' => $c, 'total' => $t, 'paid' => $p]; check('adds up and sorts', totalsByCity([$o('Goa', 100), $o('Pune', 250), $o('Goa', 50), $o('Pune', 900, false)]), ['Pune' => 250, 'Goa' => 150]); check('no orders', totalsByCity([]), []); check('nothing paid', totalsByCity([$o('Goa', 5, false)]), []);` },
 { title: 'A Cart class', task: 'Write class Cart that implements Countable. add($name, $paise, $qty = 1) throws InvalidArgumentException if qty is below 1. total() gives the sum in paise. count($cart) gives the number of pieces.',
  start: J`<?php
declare(strict_types=1);

final class Cart implements Countable {
    // your code here
}`, sol: J`<?php
declare(strict_types=1);

final class Cart implements Countable {
    private array $lines = [];

    public function add(string $name, int $paise, int $qty = 1): void {
        if ($qty < 1) throw new InvalidArgumentException('qty must be 1 or more');
        $this->lines[] = ['name' => $name, 'paise' => $paise, 'qty' => $qty];
    }
    public function total(): int {
        return array_sum(array_map(fn(array $l): int => $l['paise'] * $l['qty'], $this->lines));
    }
    public function count(): int {
        return array_sum(array_column($this->lines, 'qty'));
    }
}`, tests: J`$c = new Cart; check('an empty cart', [$c->total(), count($c)], [0, 0]); $c->add('Tea', 6000, 2); $c->add('Cup', 9000); check('total', $c->total(), 21000); check('count', count($c), 3); $e = 'nothing thrown'; try { $c->add('Tea', 1, 0); } catch (InvalidArgumentException $x) { $e = 'thrown'; } check('qty 0 is refused', $e, 'thrown'); check('and not added', count($c), 3);` },
 { title: 'Passwords', task: 'Write register(&$users, $email, $password) and login($users, $email, $password). Save only a password_hash, with OPTIONS. Emails ignore upper and lower case. register returns false if the email is taken.',
  start: J`<?php
declare(strict_types=1);

// A low cost keeps this lab quick. On a real site, leave the options out.
const OPTIONS = ['cost' => 4];

function register(array &$users, string $email, string $password): bool {
    return false;
}
function login(array $users, string $email, string $password): bool {
    return false;
}`, sol: J`<?php
declare(strict_types=1);

// A low cost keeps this lab quick. On a real site, leave the options out.
const OPTIONS = ['cost' => 4];

function register(array &$users, string $email, string $password): bool {
    $email = strtolower(trim($email));
    if (isset($users[$email])) return false;
    $users[$email] = password_hash($password, PASSWORD_DEFAULT, OPTIONS);
    return true;
}
function login(array $users, string $email, string $password): bool {
    $hash = $users[strtolower(trim($email))] ?? null;
    return $hash !== null && password_verify($password, $hash);
}`, tests: J`$u = []; check('register works', register($u, 'Rhea@Example.com', 'secret-1'), true); check('the password is not stored', str_contains(json_encode($u), 'secret-1'), false); check('it is a real password hash', (bool) preg_match('/\$(2y|argon2)/', json_encode($u)), true); check('the right password', login($u, 'rhea@example.com', 'secret-1'), true); check('a wrong password', login($u, 'rhea@example.com', 'secret-2'), false); check('an unknown email', login($u, 'amit@example.com', 'secret-1'), false); check('the same email again', register($u, 'RHEA@example.com', 'x'), false);` },
],
sql: {
 schema: `CREATE TABLE customers (id INT PRIMARY KEY, name VARCHAR(50), city VARCHAR(50));
CREATE TABLE orders (id INT PRIMARY KEY, customer_id INT, total INT, status VARCHAR(20), placed_on DATE,
  FOREIGN KEY (customer_id) REFERENCES customers(id));
INSERT INTO customers VALUES (1,'Rhea','Pune'), (2,'Amit','Delhi'), (3,'Zoya','Pune'), (4,'Karan',NULL);
INSERT INTO orders VALUES (1,1,250,'paid','2026-11-02'), (2,1,900,'paid','2026-12-05'), (3,2,900,'paid','2026-12-07'),
  (4,2,400,'failed','2026-12-09'), (5,3,700,'paid','2026-12-11');`,
 schema2: `CREATE TABLE customers (id INT PRIMARY KEY, name VARCHAR(50), city VARCHAR(50));
CREATE TABLE orders (id INT PRIMARY KEY, customer_id INT, total INT, status VARCHAR(20), placed_on DATE);
INSERT INTO customers VALUES (1,'Rhea','Goa'), (2,'Amit',NULL), (3,'Zoya','Delhi'), (4,'Karan','Goa'), (5,'Isha','Pune'), (6,'Om','Goa');
INSERT INTO orders VALUES (1,1,100,'failed','2026-10-02'), (2,2,300,'paid','2026-12-24'), (3,2,300,'paid','2026-12-01'), (4,3,800,'paid','2026-11-30'), (5,4,800,'paid','2026-12-03'), (6,4,50,'failed','2026-12-20'), (7,4,650,'paid','2026-12-21'), (8,3,20,'paid','2026-12-31');`,
 missions: [
  { t: 'List the name of every customer whose city is not known.', sol: `SELECT name FROM customers WHERE city IS NULL;`, hint: 'NULL needs IS NULL. = NULL is never true.', cols: 1 },
  { t: 'Show the id and total of paid orders placed in December 2026, highest total first. For equal totals, lowest id first.', sol: `SELECT id, total FROM orders WHERE status = 'paid' AND placed_on >= '2026-12-01' AND placed_on < '2027-01-01' ORDER BY total DESC, id;`, hint: 'Use a date range with >= and <, then ORDER BY two columns.', cols: 2, keys: [1, 0] },
  { t: 'For every customer, show the name and the sum of their paid orders. Customers without paid orders show 0.', sol: `SELECT c.name, COALESCE(SUM(o.total), 0) AS spent FROM customers c LEFT JOIN orders o ON o.customer_id = c.id AND o.status = 'paid' GROUP BY c.id, c.name;`, hint: 'LEFT JOIN, with the status check in ON, and COALESCE for the 0.', cols: 2 },
  { t: 'List the names of customers who have never placed an order.', sol: `SELECT c.name FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.id IS NULL;`, hint: 'A left join gives NULL where nothing matches. NOT EXISTS works too.', cols: 1 },
  { t: 'Find customers with 2 or more orders of any status. Show the name and the number of orders.', sol: `SELECT c.name, COUNT(*) AS orders FROM customers c JOIN orders o ON o.customer_id = c.id GROUP BY c.id, c.name HAVING COUNT(*) >= 2;`, hint: 'Filter groups with HAVING.', cols: 2 },
  { t: 'Find the second highest different order total, as one number.', sol: `SELECT MAX(total) FROM orders WHERE total < (SELECT MAX(total) FROM orders);`, hint: 'The highest total that is lower than the highest total.', cols: 1 },
  { t: 'Show the latest order of each customer: customer_id, order id and total.', sol: `SELECT customer_id, id, total FROM (SELECT o.*, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY placed_on DESC, id DESC) AS rn FROM orders o) t WHERE rn = 1;`, hint: 'ROW_NUMBER() OVER (PARTITION BY … ORDER BY …) in a subquery, then keep row 1.', cols: 3 },
  { t: 'Show each order id with its rank by total, highest first. Equal totals share a rank and no rank is skipped.', sol: `SELECT id, DENSE_RANK() OVER (ORDER BY total DESC) AS place FROM orders;`, hint: 'RANK skips numbers after a tie, DENSE_RANK doesn’t.', cols: 2 },
 ] },
mongo: {
 data: { customers: [{ _id: 1, name: 'Rhea', city: 'Pune' }, { _id: 2, name: 'Amit', city: 'Delhi' }, { _id: 3, name: 'Zoya', city: 'Pune' }],
  orders: [{ _id: 1, customerId: 1, total: 250, paid: true, items: [{ sku: 'TEA', qty: 2 }, { sku: 'CUP', qty: 1 }] }, { _id: 2, customerId: 1, total: 900, paid: true, items: [{ sku: 'POT', qty: 1 }] }, { _id: 3, customerId: 2, total: 400, paid: false, items: [{ sku: 'TEA', qty: 5 }] }, { _id: 4, customerId: 3, total: 700, paid: true, items: [{ sku: 'CUP', qty: 4 }, { sku: 'TEA', qty: 1 }], coupon: 'NEW10' }] },
 data2: { customers: [{ _id: 1, name: 'Isha', city: 'Goa' }, { _id: 2, name: 'Om', city: 'Goa' }, { _id: 3, name: 'Dev', city: 'Delhi' }],
  orders: [{ _id: 1, customerId: 2, total: 500, paid: true, items: [{ sku: 'TEA', qty: 1 }, { sku: 'CUP', qty: 6 }] }, { _id: 2, customerId: 3, total: 200, paid: true, items: [{ sku: 'TEA', qty: 3 }] }, { _id: 3, customerId: 1, total: 501, paid: true, items: [{ sku: 'POT', qty: 2 }], coupon: 'NEW10' }, { _id: 4, customerId: 3, total: 999, paid: false, items: [{ sku: 'CUP', qty: 2 }], coupon: 'BIG' }, { _id: 5, customerId: 2, total: 120, paid: true, items: [{ sku: 'TEA', qty: 2 }] }] },
 missions: [
  { t: 'Find all paid orders with a total above 500.', sol: `db.orders.find({ paid: true, total: { $gt: 500 } })`, hint: 'Several fields in one filter mean “and”. Above is $gt.' },
  { t: 'Show only the total of each order (no _id), highest first.', sol: `db.orders.find({}, { _id: 0, total: 1 }).sort({ total: -1 })`, hint: 'The second argument of find chooses fields. -1 sorts from high to low.', order: true },
  { t: 'Find orders that contain at least 2 pieces of the item TEA.', sol: `db.orders.find({ items: { $elemMatch: { sku: 'TEA', qty: { $gte: 2 } } } })`, hint: 'Both conditions must hold for the same item: $elemMatch.' },
  { t: 'Find orders without a coupon field.', sol: `db.orders.find({ coupon: { $exists: false } })`, hint: '$exists checks whether a field is there.' },
  { t: 'For paid orders, give the sum of total for each customer: { _id: customerId, spent }.', sol: `db.orders.aggregate([\n  { $match: { paid: true } },\n  { $group: { _id: '$customerId', spent: { $sum: '$total' } } },\n])`, hint: '$match first, then $group with $sum.' },
  { t: 'Count how many pieces of each sku were ordered: { _id: sku, pieces }.', sol: `db.orders.aggregate([\n  { $unwind: '$items' },\n  { $group: { _id: '$items.sku', pieces: { $sum: '$items.qty' } } },\n])`, hint: '$unwind makes one document for each array item.' },
  { t: 'Give the sum of total for each city, all orders: { _id: city, spent }. The city is in customers.', sol: `db.orders.aggregate([\n  { $lookup: { from: 'customers', localField: 'customerId', foreignField: '_id', as: 'customer' } },\n  { $unwind: '$customer' },\n  { $group: { _id: '$customer.city', spent: { $sum: '$total' } } },\n])`, hint: '$lookup puts the matching customers into an array. Unwind it, then group.' },
 ] },
s3: [
 { title: 'Uploads only', kind: 'iam', task: 'Write the IAM policy for the role “app”. It may read and write files under uploads/ in the bucket shop-files, and nothing else.',
  start: { Version: '2012-10-17', Statement: [{ Effect: 'Allow', Action: 's3:*', Resource: '*' }] },
  sol: { Version: '2012-10-17', Statement: [{ Effect: 'Allow', Action: ['s3:GetObject', 's3:PutObject'], Resource: 'arn:aws:s3:::shop-files/uploads/*' }] },
  cases: [['app', 's3:PutObject', 'shop-files/uploads/7/a.png', true], ['app', 's3:GetObject', 'shop-files/uploads/7/a.png', true], ['app', 's3:GetObject', 'shop-files/invoices/1.pdf', false], ['app', 's3:DeleteObject', 'shop-files/uploads/7/a.png', false], ['app', 's3:DeleteBucket', 'shop-files', false], ['app', 's3:PutObject', 'shop-files/invoices/1.pdf', false], ['app', 's3:GetObject', 'other-bucket/uploads/a.png', false], ['app', 's3:PutObject', 'other-bucket/uploads/a.png', false]] },
 { title: 'Fix “Access Denied”', kind: 'iam', task: 'The role “app” can read files but gets Access Denied when it lists the bucket. Fix the policy without giving more rights than needed.',
  start: { Version: '2012-10-17', Statement: [{ Effect: 'Allow', Action: ['s3:GetObject', 's3:ListBucket'], Resource: 'arn:aws:s3:::shop-files/*' }] },
  sol: { Version: '2012-10-17', Statement: [{ Effect: 'Allow', Action: 's3:GetObject', Resource: 'arn:aws:s3:::shop-files/*' }, { Effect: 'Allow', Action: 's3:ListBucket', Resource: 'arn:aws:s3:::shop-files' }] },
  cases: [['app', 's3:ListBucket', 'shop-files', true], ['app', 's3:GetObject', 'shop-files/a.png', true], ['app', 's3:PutObject', 'shop-files/a.png', false], ['app', 's3:DeleteBucket', 'shop-files', false], ['app', 's3:ListBucket', 'other-bucket', false], ['app', 's3:GetObject', 'other-bucket/a.png', false]] },
 { title: 'HTTPS only', kind: 'bucket', task: 'Write a bucket policy that refuses every request without HTTPS. The role “app” already has rights from IAM. Requests with HTTPS must still work.',
  start: { Version: '2012-10-17', Statement: [{ Effect: 'Deny', Principal: '*', Action: 's3:*', Resource: 'arn:aws:s3:::shop-files/*' }] },
  sol: { Version: '2012-10-17', Statement: [{ Effect: 'Deny', Principal: '*', Action: 's3:*', Resource: ['arn:aws:s3:::shop-files', 'arn:aws:s3:::shop-files/*'], Condition: { Bool: { 'aws:SecureTransport': 'false' } } }] },
  iam: { Statement: [{ Effect: 'Allow', Action: 's3:*', Resource: ['arn:aws:s3:::shop-files', 'arn:aws:s3:::shop-files/*'] }] },
  cases: [['app', 's3:GetObject', 'shop-files/a.png', true], ['app', 's3:ListBucket', 'shop-files', true], ['app', 's3:GetObject', 'shop-files/a.png', false, true], ['app', 's3:ListBucket', 'shop-files', false, true], ['app', 's3:PutObject', 'shop-files/a.png', false, true], ['app', 's3:DeleteObject', 'shop-files/a.png', false, true]] },
 { title: 'Share with a partner', kind: 'bucket', task: 'The role arn:aws:iam::222222222222:role/partner is in another AWS account, which already allows it on their side. Let it read files under reports/, and nothing else.',
  start: { Version: '2012-10-17', Statement: [] },
  sol: { Version: '2012-10-17', Statement: [{ Effect: 'Allow', Principal: { AWS: 'arn:aws:iam::222222222222:role/partner' }, Action: 's3:GetObject', Resource: 'arn:aws:s3:::shop-files/reports/*' }] },
  cases: [['partner', 's3:GetObject', 'shop-files/reports/dec.csv', true], ['partner', 's3:GetObject', 'shop-files/invoices/1.pdf', false], ['partner', 's3:PutObject', 'shop-files/reports/dec.csv', false], ['partner’s intern', 's3:GetObject', 'shop-files/reports/dec.csv', false], ['anyone', 's3:GetObject', 'shop-files/reports/dec.csv', false]] },
],
pay: [
 { title: 'Amount on the server', task: 'Write orderAmount(cart, prices): the total in paise (100 paise = ₹1, so 21050 is ₹210.50). Use only the server’s prices, never a price sent in the cart. Throw an Error for an unknown product, or if qty is not a whole number from 1 to 10.',
  start: J`function orderAmount(cart, prices) {
  // cart:   [{ id: 'tea', qty: 2, price: 1 }]   sent by the browser
  // prices: { tea: 6000, cup: 9050 }            from our database, in paise
}`, sol: J`function orderAmount(cart, prices) {
  let total = 0;
  for (const { id, qty } of cart) {
    if (!Object.hasOwn(prices, id)) throw new Error('Unknown product: ' + id);
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) throw new Error('Wrong quantity');
    total += prices[id] * qty;
  }
  return total;
}`, tests: J`{ const prices = { tea: 6000, cup: 9050 }, bad = c => { try { orderAmount(c, prices); return 'accepted'; } catch { return 'refused'; } }; check('adds up', orderAmount([{ id: 'tea', qty: 2 }, { id: 'cup', qty: 1 }], prices), 21050); check('a price from the browser is ignored', orderAmount([{ id: 'tea', qty: 1, price: 1 }], prices), 6000); check('unknown product', bad([{ id: 'gold', qty: 1 }]), 'refused'); check('“constructor” is not a product', bad([{ id: 'constructor', qty: 1 }]), 'refused'); for (const q of [0, -1, 1.5, '2', 11]) check('qty ' + JSON.stringify(q), bad([{ id: 'tea', qty: q }]), 'refused'); }` },
 { title: 'Check the signature', task: 'Write isGenuine(rawBody, signature, secret). It returns true only if signature is the HMAC-SHA256 of the raw body: a code that only someone with the secret can make. Use await hmac(secret, text), which gives the hex text, and sameText(a, b) for a constant-time comparison.',
  start: J`async function isGenuine(rawBody, signature, secret) {
  // your code here
}`, sol: J`async function isGenuine(rawBody, signature, secret) {
  if (typeof signature !== 'string') return false;
  return sameText(await hmac(secret, rawBody), signature);
}`, tests: J`{ const raw = '{"event": "payment.captured",  "amount": 25000}', sig = await hmac('whsec', raw); check('a real webhook', await isGenuine(raw, sig, 'whsec'), true); check('a changed amount', await isGenuine(raw.replace('25000', '1'), sig, 'whsec'), false); check('another secret', await isGenuine(raw, sig, 'other'), false); check('no signature', await isGenuine(raw, undefined, 'whsec'), false); check('an empty signature', await isGenuine(raw, '', 'whsec'), false); check('compared with sameText', sameText.used === true, true); }` },
 { title: 'Handle a webhook once', task: 'Write handle(eventId, event, db). Only payment.captured matters. Mark the order as paid, call db.ship(orderId) once, and survive repeated events, two different events for the same order, and a wrong amount (don’t ship; set status “review”). If db.ship fails, undo your changes and throw, so the gateway sends the event again.',
  start: J`async function handle(eventId, event, db) {
  // db.seen     is a Set of event ids
  // db.orders   is a Map: orderId -> { status: 'pending', amount: 25000 }
  // event       is { type: 'payment.captured', orderId: 'o1', amount: 25000 }
}`, sol: J`async function handle(eventId, event, db) {
  if (db.seen.has(eventId)) return;
  db.seen.add(eventId);
  if (event.type !== 'payment.captured') return;

  const order = db.orders.get(event.orderId);
  if (!order || order.status === 'paid') return;
  if (event.amount !== order.amount) {
    order.status = 'review';
    return;
  }
  order.status = 'paid';
  try {
    await db.ship(event.orderId);
  } catch (err) {
    order.status = 'pending';     // undo, so that the next try can ship
    db.seen.delete(eventId);
    throw err;                    // answer 500: the gateway sends it again
  }
}`, tests: J`{ const make = () => { const d = { seen: new Set(), orders: new Map([['o1', { status: 'pending', amount: 25000 }]]), shipped: [], ship: async id => { await wait(5); d.shipped.push(id); } }; return d; }; const paid = { type: 'payment.captured', orderId: 'o1', amount: 25000 }; let d = make(); await handle('e1', paid, d); check('paid and shipped', [d.orders.get('o1').status, d.shipped], ['paid', ['o1']]); await handle('e1', paid, d); check('the same event again does nothing', d.shipped.length, 1); await handle('e2', paid, d); check('another event for a paid order ships nothing', d.shipped.length, 1); await handle('e3', { ...paid, type: 'payment.authorized' }, d); check('a late “authorized” doesn’t undo it', d.orders.get('o1').status, 'paid'); d = make(); await Promise.all([handle('e1', paid, d), handle('e1', paid, d)]); check('two copies at the same moment', d.shipped.length, 1); d = make(); await handle('e1', { ...paid, amount: 100 }, d); check('a wrong amount goes to review', [d.orders.get('o1').status, d.shipped.length], ['review', 0]); d = make(); let e = 'ok'; try { await handle('e1', { ...paid, orderId: 'nope' }, d); } catch { e = 'crashed'; } check('an unknown order doesn’t crash', e, 'ok'); d = make(); const ship = d.ship; d.ship = async () => { d.ship = ship; throw new Error('courier down'); }; e = 'ignored'; try { await handle('e1', paid, d); } catch { e = 'thrown'; } check('a failed ship() is thrown', e, 'thrown'); await handle('e1', paid, d); check('and the repeated event ships it', [d.orders.get('o1').status, d.shipped], ['paid', ['o1']]); }` },
 { title: 'Idempotency key', task: 'Write once(store, key, work). The first call runs work() and remembers its result in the Map store. Later calls with the same key get the same result, even while the first is still running. If work fails, the next call may try again.',
  start: J`async function once(store, key, work) {
  // your code here
}`, sol: J`async function once(store, key, work) {
  if (!store.has(key)) {
    const running = Promise.resolve().then(work).catch(err => {
      store.delete(key);
      throw err;
    });
    store.set(key, running);
  }
  return store.get(key);
}`, tests: J`{ const s = new Map(); let n = 0; const charge = async () => { await wait(10); return 'charge-' + ++n; }; check('two clicks, one charge', [await Promise.all([once(s, 'k1', charge), once(s, 'k1', charge)]), n], [['charge-1', 'charge-1'], 1]); check('a later retry gets the same answer', await once(s, 'k1', charge), 'charge-1'); check('another key is a new charge', await once(s, 'k2', charge), 'charge-2'); let f = 0; const shaky = async () => { if (++f === 1) throw new Error('timeout'); return 'ok'; }; check('a failure is passed on', await once(s, 'k3', shaky).then(() => 'no error', e => e.message), 'timeout'); check('and can be tried again', await once(s, 'k3', shaky), 'ok'); }` },
],
}; })();
if (typeof module !== 'undefined') module.exports = window.LAB_DATA;
