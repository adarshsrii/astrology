// Runs every root *.check.js in parallel, because each is a separate
// full-year computation and one after another they took ~10 minutes.
// Exits 1 if any fails, printing that check's output.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const CHECK_SUFFIX = '.check.js';
const MS_PER_S = 1000;

function runOne(file) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(process.execPath, [file], { cwd: ROOT });
    let output = '';
    child.stdout.on('data', (d) => { output += d; });
    child.stderr.on('data', (d) => { output += d; });
    child.on('close', (code) => resolve({ file, code, output, seconds: (Date.now() - started) / MS_PER_S }));
  });
}

async function runAll(files, limit) {
  const results = [];
  const queue = [...files];
  const worker = async () => {
    while (queue.length) results.push(await runOne(queue.shift()));
  };
  await Promise.all(Array.from({ length: Math.min(limit, files.length) }, worker));
  return results.sort((a, b) => a.file.localeCompare(b.file));
}

function report(results) {
  for (const r of results) {
    console.log(`${r.code === 0 ? 'PASS' : 'FAIL'}  ${r.seconds.toFixed(1).padStart(6)}s  ${r.file}`);
  }
  const failed = results.filter((r) => r.code !== 0);
  for (const r of failed) console.error(`\n--- ${r.file} ---\n${r.output}`);
  return failed.length;
}

async function main() {
  const started = Date.now();
  const files = fs.readdirSync(ROOT).filter((f) => f.endsWith(CHECK_SUFFIX)).sort();
  const failed = report(await runAll(files, os.availableParallelism()));
  console.log(`\n${files.length - failed}/${files.length} checks passed in ${((Date.now() - started) / MS_PER_S).toFixed(1)}s`);
  process.exitCode = failed ? 1 : 0;
}

main();
