@module express | Express.js | The small web framework most Node APIs are built on. | 4 days
@goal Build a REST API with validation, login, an error handler and clean status codes.
@plan
- Routes, params, query, body, status codes, `Router` {lab:expresscode}
- Middleware and its order; error handler {lab:express}
- Login: bcrypt, JWT, protected routes, roles
- CORS, helmet, rate limits, file upload, tests
@topic Middleware is everything
= A request walks past a row of desks. Each desk can read it, add something, answer it, or pass it on with `next()`. If a desk does neither, the request is stuck and the browser keeps waiting.
A middleware is a function `(req, res, next)`. Express runs them **in the order you add them**. Each one answers, or calls `next()`. An error handler has **four** arguments and goes last.
```js app.js
import express from 'express';

export const app = express();
app.use(express.json({ limit: '100kb' }));        // fills req.body

app.use((req, res, next) => {                     // a logger
  const start = Date.now();
  res.on('finish', () => console.log(req.method, req.originalUrl, res.statusCode, Date.now() - start + 'ms'));
  next();
});

const orders = new Map([[1, { id: 1, total: 250 }]]);
const router = express.Router();

router.get('/:id', async (req, res) => {
  const order = orders.get(Number(req.params.id));
  if (!order) throw Object.assign(new Error('Order not found'), { status: 404 });
  res.json(order);
});
router.post('/', (req, res) => {
  const total = req.body?.total;
  if (!Number.isInteger(total) || total <= 0) return res.status(400).json({ error: 'total must be a positive whole number' });
  const order = { id: orders.size + 1, total };
  orders.set(order.id, order);
  res.status(201).location('/api/orders/' + order.id).json(order);
});
app.use('/api/orders', router);

app.use((req, res) => res.status(404).json({ error: 'No such page' }));
app.use((err, req, res, next) => {                // four arguments = error handler
  const status = err.status ?? 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Something went wrong' : err.message });
});
```
> In Express 5, an error thrown in an `async` handler reaches the error handler by itself. In Express 4 you had to catch it and call `next(err)`. Interviewers like this one.
@topic What changed in Express 5
| Express 4 | Express 5 |
|---|---|
| async errors need `next(err)` | rejected promises are passed on for you |
| `app.get('*')` | `app.get('/*splat')`, or `'/{*splat}'` to include `/` |
| with `express.json()` but no body sent, `req.body` is `{}` | it is `undefined` |
| `res.send(404)` | `res.sendStatus(404)` |
| `req.query` can be changed | read-only, with a simpler parser |
@topic Login with JWT
= Login gives the user a signed pass, and every later request shows it. `requireLogin` asks “is this pass real?” and answers 401 if not. `requireRole` asks “may this person do this?” and answers 403 if not.
```js Check the token, then the role
import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET;            // long and random, never in the code

export const makeToken = user => jwt.sign({ sub: user.id, role: user.role }, SECRET, { expiresIn: '15m' });

export function requireLogin(req, res, next) {
  const [scheme, token] = (req.get('Authorization') ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ error: 'Log in first' });
  try {
    req.user = jwt.verify(token, SECRET, { algorithms: ['HS256'] });
    next();
  } catch {
    res.status(401).json({ error: 'Token is invalid or has expired' });
  }
}
export const requireRole = role => (req, res, next) =>
  req.user.role === role ? next() : res.status(403).json({ error: 'Not allowed' });
```
Never store the password itself. Store a **hash**: a fingerprint that can't be turned back into the password. Use **bcrypt** or **argon2**, which are slow on purpose, so guessing millions of passwords takes far too long. A JWT is signed, not encrypted: anyone can read it, so keep private data out. Use short-lived access tokens and a refresh token in an `HttpOnly` cookie.
@topic Status codes and REST
= The first digit tells the story. 2: it worked. 3: look somewhere else. 4: the caller made a mistake. 5: the server made a mistake.
| Code | Meaning | Example |
|---|---|---|
| 200 / 201 / 204 | fine / created / fine, no body | GET / POST / DELETE |
| 400 / 422 | the input is wrong | missing field |
| 401 / 403 | not logged in / not allowed | no token / not an admin |
| 404 / 409 | not there / conflict | unknown id / email already used |
| 429 / 500 | too many requests / our bug | rate limit / exception |
@lab express
@lab expresscode
@qa
?* What is middleware?
A function with `req`, `res` and `next` that runs between the request and the answer. It can read or change the request, end it, or pass it on. Examples: body parsing, login check, logging, errors.
?* Why does middleware order matter?
Express runs it top to bottom. `express.json()` must come before routes that read `req.body`, login before protected routes, and the 404 and error handlers last.
?* How do you handle errors in Express?
One error middleware with four arguments `(err, req, res, next)` after all routes. Express 5 passes on errors from async handlers; in Express 4 call `next(err)`. Send the user a safe message and log the details.
?* app.use vs app.get?
`app.use` matches every method and any path that starts with the given one. `app.get` matches only GET (and HEAD) and the full path.
?* Route params vs query string vs body?
Params name a thing: `/orders/7`. The query filters or sorts: `?city=Pune`. The body carries data for POST, PUT and PATCH.
?* How do you protect routes?
A middleware checks the session or token and sets `req.user`, or answers 401. A second one checks the role and answers 403. Also check ownership: does this order belong to this user?
?* What is CORS?
A browser rule: a page on one origin can't read answers from another origin unless that server allows it with `Access-Control-Allow-Origin`. The `cors` package sets these headers. It protects users in browsers; it doesn't replace login checks.
? JWT vs sessions?
A session keeps data on the server and sends an id in a cookie, so logout is instant. A JWT carries its data and needs no lookup, but is hard to cancel before it expires. With several servers, keep sessions in Redis.
? How do you organise a big Express app?
By feature, in layers: routes read the request, services hold the rules, repositories talk to the database. This keeps rules testable without HTTP.
? How do you test an Express API?
Export `app` without calling `listen`, then send requests with Supertest and check status and body. Use a test database.
? PUT vs PATCH? What is idempotent?
PUT replaces the whole thing, PATCH changes part of it. Idempotent means doing it twice has the same effect as once: GET, PUT and DELETE are, POST is not.
? How do you accept file uploads?
Small files: `multer`, with size and type limits. Large files: give the browser a presigned S3 URL so the file skips your server.
