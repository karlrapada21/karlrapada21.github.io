/** Dev-only: report imported names that are never referenced again. node tools/lint.mjs */
import fs from 'node:fs';
import path from 'node:path';

const dir = 'js';
let issues = 0;
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js'))) {
  const s = fs.readFileSync(path.join(dir, f), 'utf8');
  const re = /import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g;
  let m;
  while ((m = re.exec(s))) {
    const names = m[1]
      .split(',')
      .map((x) => x.trim().split(/\s+as\s+/).pop())
      .filter(Boolean);
    const rest = s.slice(0, m.index) + s.slice(m.index + m[0].length);
    const unused = names.filter((n) => !new RegExp('\\b' + n + '\\b').test(rest));
    if (unused.length) {
      issues++;
      console.log(`${f} <- ${m[2]} unused: ${unused.join(', ')}`);
    }
  }
}
/* naive duplicate top-level declarations within each file are left to the browser */
console.log(issues ? `lint: ${issues} import issue(s)` : 'lint: clean');
