# Full-Stack Field Guide

A free guide to 16 things full-stack job ads ask for: JavaScript, React, Redux, PHP, Node.js, Express, TypeScript, MongoDB, SQL, AWS S3, Docker, CI/CD on AWS, Zoho Books, Zoho CRM, payment gateways and Redis.

**Use it here: https://yashgandhi.app/full-stack-field-guide/**

- Short lessons with working code, one "day" at a time (76 days in all)
- 211 interview questions with answers; 141 are marked ★ to learn first, based on public interview lists where we could read them and our own judgement elsewhere (see the footer)
- 22 labs that run in your browser: real React, Redux, TypeScript, PHP and SQLite, plus small simulators for Redis, S3, Docker, pipelines, payments and Zoho
- One full project that uses everything

Labs and progress stay in your browser. No account, no keys.

## Change it

The page is built from `content/`. Edit a file there, then:

```
node build.mjs
```

That writes `index.html`. There is nothing to install for the build. If you change `style.css`, `page.js` or a file in `labs/`, raise `V` in `build.mjs` so browsers fetch the new copy.

## Tests

- `node test/verify.mjs`: checks the lesson code and the puzzles
- `node test/lessons.mjs`: runs the server lessons (Express, JWT, S3 links, webhooks, Zoho calls) against fakes
- `test/browser.js`: load it on the page and call `await testLabs()`; it plays every lab and clears lab progress

The two Node tests need a folder with the npm packages they import: `TOOLS=/path/to/folder node test/verify.mjs`.

Found a mistake? Please [open an issue](https://github.com/yashgandhi876/full-stack-field-guide/issues).

The bundled libraries keep their own licences: see `labs/vendor/LICENSES.txt`.
