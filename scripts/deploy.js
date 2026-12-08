#!/usr/bin/env node
// Deploy: pushes main to the `deploy` branch, which is what GitHub Pages serves.
// Usage: npm run deploy            (or: node scripts/deploy.js [--dry-run])
// Checks: on main, clean tree, main == origin/main after fetch, npm test passes.
const { execFileSync, spawnSync } = require('child_process');

const DRY = process.argv.includes('--dry-run');
const URL = 'https://matanshuk.github.io/tavi-game/';

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}
function fail(msg) {
  console.error('\nDEPLOY REFUSED: ' + msg + '\n');
  process.exit(1);
}

try {
  const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
  if (branch !== 'main') fail(`you are on "${branch}". Deploy must be run from "main".`);

  const dirty = git('status', '--porcelain')
    .split('\n')
    .filter((l) => l.trim() && l.trim() !== '?? package-lock.json');
  if (dirty.length) fail('the working tree is not clean. Commit or stash first:\n' + dirty.join('\n'));

  console.log('Fetching origin...');
  git('fetch', 'origin');
  const local = git('rev-parse', 'main');
  const remote = git('rev-parse', 'origin/main');
  if (local !== remote) {
    fail(`main (${local.slice(0, 7)}) differs from origin/main (${remote.slice(0, 7)}). Pull or push so they match.`);
  }

  console.log('Running npm test...');
  const t = spawnSync('npm', ['test'], { stdio: 'inherit', shell: true });
  if (t.status !== 0) fail('npm test failed. Nothing was deployed.');

  const what = git('log', '-1', '--format=%h %s', 'main');
  if (DRY) {
    console.log(`\n[dry run] All checks passed. Would deploy: ${what}\n[dry run] Nothing was pushed.`);
    process.exit(0);
  }

  console.log('Pushing main to deploy...');
  execFileSync('git', ['push', 'origin', 'main:deploy'], { stdio: 'inherit' });
  console.log(`\nDeployed: ${what}`);
  console.log(`Live at:  ${URL}`);
  console.log(
    '\nReminder: the site only follows the "deploy" branch once Matan switches\n' +
      'Settings -> Pages -> Branch to "deploy" (Bar has push access only).'
  );
} catch (e) {
  fail('git command failed: ' + (e.stderr ? e.stderr.toString() : e.message));
}
