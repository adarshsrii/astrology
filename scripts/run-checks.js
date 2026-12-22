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
// Checks against 2.3.13's recorded answers need their fixture, which is not in
// git (scripts/record-baseline.js writes it on 2.3.13).
const BASELINE = path.join(ROOT, 'fixtures', 'v2-baseline.json');
const source = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const needsBaseline = (file) => source(file).includes('fixtures/v2-baseline.json');
// A check that times itself says so; it runs alone after the parallel batch,
// because a CPU shared with twenty other checks makes any timing meaningless.
const SERIAL_MARK = 'run-checks: serial';
const isSerial = (file) => source(file).includes(SERIAL_MARK);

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
  const all = fs.readdirSync(ROOT).filter((f) => f.endsWith(CHECK_SUFFIX)).sort();
  const files = fs.existsSync(BASELINE) ? all : all.filter((f) => !needsBaseline(f));
  for (const f of all.filter((f) => !files.includes(f))) console.log(`SKIP ${f} (no fixtures/v2-baseline.json)`);
  const parallel = await runAll(files.filter((f) => !isSerial(f)), os.availableParallelism());
  const serial = await runAll(files.filter(isSerial), 1);
  const failed = report([...parallel, ...serial]);
  console.log(`\n${files.length - failed}/${files.length} checks passed in ${((Date.now() - started) / MS_PER_S).toFixed(1)}s`);
  process.exitCode = failed ? 1 : 0;
}

main();
