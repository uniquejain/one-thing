// Run: node test.js
const assert = require('assert');
const { parseTodo, writeTodo } = require('./todo-md.js');

const agentFile = `# My list
some note

- [ ] stray task above sections
## Inbox
- [ ] ★ Investor update
  - step: open last month's doc
  - area: Work
  - later: 2026-12-03T09:00
  - skipped: big 2026-11-30
  - link: https://example.com
- [x] call accountant (2026-11-29)
## Let go
- [ ] old idea
`;
const doc = parseTodo(agentFile);
assert.deepStrictEqual(doc.pre, ['# My list', 'some note']);
assert.strictEqual(doc.tasks.length, 4);
const inv = doc.tasks[1];
assert.strictEqual(inv.title, 'Investor update');
assert.ok(inv.important);
assert.strictEqual(inv.step, "open last month's doc");
assert.strictEqual(inv.later, '2026-12-03T09:00');
assert.deepStrictEqual(inv.skips, ['big 2026-11-30']);
assert.deepStrictEqual(inv.extra, ['  - link: https://example.com']);
assert.strictEqual(doc.tasks[2].status, 'done');
assert.strictEqual(doc.tasks[2].doneAt, '2026-11-29');
assert.strictEqual(doc.tasks[3].status, 'dropped');
doc.meta.starts = ['2026-11-30'];
const out = writeTodo(doc);
assert.deepStrictEqual(parseTodo(out), doc, 'round trip keeps everything');
assert.strictEqual(writeTodo(parseTodo(out)), out, 'writing is stable');
assert.ok(parseTodo('').pre[0].startsWith('# To-do'));
console.log('ok');
