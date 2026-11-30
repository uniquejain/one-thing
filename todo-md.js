// Parse and write todo.md. Shared by the app (browser) and the self-check (node).
const HEADER = `# To-do

This file is the whole list. People and AI agents both edit it.
Agents: add a task as a line \`- [ ] Title\` under "## Open". Optional indented lines below it:
\`  - step: a 2-minute first step\`, \`  - area: Work\` or \`Personal\`, \`  - later: 2026-12-03T09:00\` (hidden until then). Start the title with ★ if it matters most.`;

function parseTodo(md) {
  const doc = { pre: [], tasks: [], meta: { starts: [] } };
  let section = null, cur = null;
  for (const line of String(md || '').split(/\r?\n/)) {
    let m;
    if ((m = line.match(/^<!-- one-thing: (.*) -->$/))) { try { doc.meta = { starts: [], ...JSON.parse(m[1]) }; } catch {} continue; }
    if ((m = line.match(/^##\s+(.*)/))) { section = /done/i.test(m[1]) ? 'done' : /let go|dropped/i.test(m[1]) ? 'dropped' : 'open'; cur = null; continue; }
    if ((m = line.match(/^[-*] \[( |x|X)\]\s+(.*)$/))) {
      let title = m[2].trim(), important = false, doneAt = '';
      if (/^(★|!)\s*/.test(title)) { important = true; title = title.replace(/^(★|!)\s*/, ''); }
      const d = title.match(/\s*\((\d{4}-\d{2}-\d{2})\)$/);
      if (d && (m[1] !== ' ' || section === 'done')) { doneAt = d[1]; title = title.slice(0, d.index); }
      const status = m[1] !== ' ' || section === 'done' ? 'done' : section === 'dropped' ? 'dropped' : 'open';
      cur = { title, important, step: '', area: '', later: '', skips: [], extra: [], status, doneAt };
      doc.tasks.push(cur); continue;
    }
    if (cur && (m = line.match(/^\s+[-*]\s+(step|area|skipped|later):\s*(.*)$/i))) {
      const k = m[1].toLowerCase();
      if (k === 'skipped') cur.skips = m[2].split(/;\s*/).filter(Boolean); else cur[k] = m[2].trim();
      continue;
    }
    if (!line.trim()) continue;
    if (cur && /^\s/.test(line)) { cur.extra.push(line); continue; }
    if (section === null || !cur) doc.pre.push(line); else cur.extra.push('  ' + line.trim());
  }
  if (!doc.pre.length) doc.pre = HEADER.split('\n');
  return doc;
}

function taskLines(t) {
  const out = [`- [${t.status === 'done' ? 'x' : ' '}] ${t.important ? '★ ' : ''}${t.title}${t.status === 'done' && t.doneAt ? ` (${t.doneAt})` : ''}`];
  if (t.step) out.push(`  - step: ${t.step}`);
  if (t.area) out.push(`  - area: ${t.area}`);
  if (t.later) out.push(`  - later: ${t.later}`);
  if (t.skips && t.skips.length) out.push(`  - skipped: ${t.skips.join('; ')}`);
  return out.concat(t.extra || []);
}

function writeTodo(doc) {
  const of = s => doc.tasks.filter(t => t.status === s).flatMap(taskLines);
  return [
    doc.pre.join('\n').replace(/\s+$/, ''), '',
    '## Open', ...of('open'), '',
    '## Done', ...of('done'), '',
    '## Let go', ...of('dropped'), '',
    `<!-- one-thing: ${JSON.stringify(doc.meta)} -->`, ''
  ].join('\n');
}

const sameTask = (a, b) => a.title.trim().toLowerCase() === b.title.trim().toLowerCase();

if (typeof module !== 'undefined') module.exports = { parseTodo, writeTodo, sameTask };
