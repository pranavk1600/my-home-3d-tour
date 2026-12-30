// Runs every test file, side by side. Usage: npm test
import fs from 'node:fs';
import { spawn } from 'node:child_process';
const run = (f) => new Promise((done) => { const t = Date.now(), p = spawn(process.execPath, [f]); let out = ''; p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d)); p.on('close', (code) => { console.log(`\n===== ${f} (${((Date.now() - t) / 1000).toFixed(0)} s) =====\n${out.trim()}`); done({ f, bad: code !== 0 || /^FAIL|\d+ FAILED/m.test(out) }); }); });
const all = await Promise.all(fs.readdirSync('.').filter((f) => /^test-.*\.mjs$/.test(f)).map(run)), bad = all.filter((r) => r.bad).map((r) => r.f);
console.log(bad.length ? `\nFAILED: ${bad.join(', ')}` : `\nAll ${all.length} test files passed`); process.exit(bad.length ? 1 : 0);
