@module node | Node.js | JavaScript on the server, built for many connections at once. | 4 days
@goal Explain how one thread serves thousands of requests, and use streams for a big file.
@plan
- Run scripts, npm, `package.json`, ES modules, environment variables
- Event loop in Node: timers, I/O, `setImmediate`, `process.nextTick` {lab:predictnode}
- Files, streams, buffers, `EventEmitter`
- Errors, graceful shutdown, worker threads, cluster, debugging {lab:node}
@topic One thread, many requests
= Picture one waiter with many tables. The waiter takes an order, gives it to the kitchen and goes to the next table instead of standing there. That works well until somebody asks the waiter to cook (a long calculation). Then every table waits.
Your JavaScript runs on one thread. Network work is handed to the operating system, and file, DNS and crypto work goes to a small thread pool (libuv, 4 threads by default). When a result is ready, its callback joins the queue. So Node is great at waiting for many things, and bad at long calculations.
```js Order inside Node (CommonJS file)
const fs = require('node:fs');

fs.readFile(__filename, () => {
  setTimeout(() => console.log('4 timer'), 0);
  setImmediate(() => console.log('3 immediate'));     // after I/O, immediate comes first
  Promise.resolve().then(() => console.log('2 promise'));
  process.nextTick(() => console.log('1 nextTick'));
});
```
> `nextTick` callbacks run before promise callbacks in CommonJS, and both run before the loop moves on.
@topic Streams
= Move water with a pipe, not with a bucket. The file flows through in small pieces and is never in memory as a whole. If the far end can't keep up, the tap is turned down.
A stream handles data piece by piece, so a 5 GB file needs only a little memory. `pipeline` connects streams, slows the source when the target is busy (**backpressure**), and closes everything on error.
```js Compress a file of any size
import { createReadStream, createWriteStream, writeFileSync } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { createGzip } from 'node:zlib';

writeFileSync('orders.csv', 'id,total\n' + '1,250\n'.repeat(1000));
await pipeline(
  createReadStream('orders.csv'),
  createGzip(),
  createWriteStream('orders.csv.gz'),
);
console.log('done');
```
Four kinds: readable (file read, request), writable (file write, response), duplex (socket) and transform (gzip).
@topic Heavy work and more CPU cores
= First ask: is the code waiting or calculating? Waiting for a database, a file or the network needs nothing special; `await` is enough. Calculating, such as resizing a picture, blocks the thread, so move it out.
| Need | Use |
|---|---|
| a long calculation | `worker_threads`: threads that can share memory |
| use all CPU cores for a web server | several processes: `cluster`, PM2, or more containers |
| run another program | `child_process.spawn` (streams) or `execFile` |
| work that can wait | a job queue such as BullMQ with Redis |
```js Keep the loop free with a worker
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';

if (isMainThread) {
  const worker = new Worker(fileURLToPath(import.meta.url), { workerData: 50_000 });
  worker.once('message', count => console.log('primes:', count));
} else {
  let count = 0;
  for (let n = 2; n < workerData; n++) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
    if (prime) count++;
  }
  parentPort.postMessage(count);
}
```
@topic Errors and shutdown
= A graceful shutdown is how a shop closes: lock the door to new customers, serve the people already inside, then go home.
Handle expected errors where they happen. For the unexpected, log, stop taking new requests, and exit; a process manager or container starts a fresh one.
```js Graceful shutdown
import http from 'node:http';

const server = http.createServer((req, res) => res.end('ok'));
server.listen(process.env.PORT ?? 0);

function stop(reason) {
  console.log('stopping:', reason);
  server.close(() => process.exit(reason === 'SIGTERM' ? 0 : 1));   // finish open requests first
  setTimeout(() => process.exit(1), 10_000).unref();                // but don't wait forever
}
process.on('SIGTERM', () => stop('SIGTERM'));                       // Docker and AWS send this
process.on('uncaughtException', err => { console.error(err); stop('crash'); });
```
@lab predictnode
@lab node
@qa
?* Node is single-threaded. How does it handle many requests?
Your code runs on one thread, but waiting is done elsewhere: the OS handles sockets and libuv's thread pool handles files and crypto. Callbacks run when results are ready, so the thread is never idle waiting.
?* What are the phases of the Node event loop?
Timers, pending callbacks, poll (I/O), check (`setImmediate`), close callbacks. Between callbacks, Node empties the `nextTick` queue and then the promise microtasks.
?* setImmediate vs process.nextTick vs setTimeout 0?
`nextTick` runs right after the current operation, before promises. `setImmediate` runs in the check phase, after I/O. `setTimeout(fn, 0)` runs in the timers phase. Inside an I/O callback, `setImmediate` always comes before the timer.
?* What are streams, and what is backpressure?
Streams process data in chunks instead of loading it all. Backpressure is the signal that the writer is full, so the reader must pause. `pipeline` handles it for you.
?* What happens if you run a heavy calculation in a request?
It blocks the thread, so every other request waits. Move it to a worker thread, another service or a queue.
?* cluster vs worker_threads?
Cluster runs several Node processes with separate memory that share a port, to serve more requests. Worker threads run inside one process and can share memory, for CPU-heavy work.
?* How do you find a memory leak in Node?
Watch memory over time, take two heap snapshots with `node --inspect` and compare what grew. Usual causes: global arrays or maps, listeners added per request, timers, and caches without a limit.
?* How do you handle errors in Node?
`try/catch` with `await`, an `error` listener on streams and emitters, and one central handler in Express. After an `uncaughtException` the process may be in a bad state, so log and restart.
? spawn vs exec vs fork?
`spawn` streams output, good for a lot of data. `exec` runs a shell and buffers output; never put user input in it. `fork` starts another Node process with a message channel.
? What is package-lock.json for?
It records the exact version of every package. Commit it, and use `npm ci` in CI to install exactly that.
? How do you keep secrets out of code?
Read them from environment variables or a secrets manager, keep `.env` out of Git, and rotate anything that leaks.
? How do you secure a Node app?
Validate input, use parameterised queries, keep dependencies updated (`npm audit`), set security headers, limit request rate and size, and run as a non-root user.
