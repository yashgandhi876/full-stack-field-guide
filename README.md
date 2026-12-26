# Full-Stack Field Guide

**Retired on 26 December 2026.** Its topics now have a guide each on [yashgandhi.app/guides](https://yashgandhi.app/guides/). `index.html` only opens the matching new guide for each old link; the table of old and new places is at its top.

To bring the old page back: `node build.mjs` writes the full page over `index.html`. So don’t run it by accident. What follows describes the old page.

A free guide to 14 things full-stack job ads ask for: JavaScript, React, Redux, PHP, Node.js, Express, TypeScript, MongoDB, SQL, AWS S3, Docker, CI/CD on AWS, payment gateways and Redis.

**Use it here: https://yashgandhi.app/full-stack-field-guide/**

- Short lessons with working code, one "day" at a time (69 days in all)
- 188 interview questions with answers; 127 are marked ★ to learn first, based on public interview lists where we could read them and our own judgement elsewhere (see the footer)
- 20 labs that run in your browser: real React, Redux, TypeScript, PHP and SQLite, plus small simulators for Redis, S3, Docker, pipelines and payments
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
- `node test/lessons.mjs`: runs the server lessons (Express, JWT, S3 links, webhooks) against fakes
- `test/browser.js`: load it on the page and call `await testLabs()`; it plays every lab and clears lab progress

The two Node tests need a folder with the npm packages they import: `TOOLS=/path/to/folder node test/verify.mjs`.

Found a mistake? Please [open an issue](https://github.com/yashgandhi876/full-stack-field-guide/issues).

The bundled libraries keep their own licences: see `labs/vendor/LICENSES.txt`.
