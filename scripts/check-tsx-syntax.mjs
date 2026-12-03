// Syntax-only verification: a full type check still requires npm dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ts = require('typescript');
const root = path.resolve(import.meta.dirname, '..');
const errors = [];
let count = 0;
function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    if (['node_modules', '.next', '.git'].includes(name)) continue;
    const absolute = path.join(dir, name);
    if (fs.statSync(absolute).isDirectory()) walk(absolute);
    else if (/\.tsx?$/.test(name)) {
      const source = ts.createSourceFile(
        absolute, fs.readFileSync(absolute, 'utf8'), ts.ScriptTarget.ES2022, true,
        name.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
      );
      for (const diag of source.parseDiagnostics) {
        const line = source.getLineAndCharacterOfPosition(diag.start ?? 0);
        errors.push(`${path.relative(root, absolute)}:${line.line + 1}: ${ts.flattenDiagnosticMessageText(diag.messageText, ' ')}`);
      }
      count++;
    }
  }
}
walk(root);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`PASS: parsed ${count} TypeScript/TSX files without syntax errors (not a full typecheck)`);
}
