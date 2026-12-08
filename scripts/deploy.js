#!/usr/bin/env node
// Deploy: fast-forwards `main` (what GitHub Pages serves) to a checked `dev`, where all work happens.
// Usage: npm run deploy            (or: node scripts/deploy.js [--dry-run])
// Checks: on dev, clean tree, dev == origin/dev, nothing on main that dev lacks, npm test passes.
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
  if (branch !== 'dev') fail(`you are on "${branch}". Deploy must be run from "dev" (work happens on dev; main is the live site).`);

  const dirty = git('status', '--porcelain')
    .split('\n')
    .filter((l) => l.trim() && l.trim() !== '?? package-lock.json');
  if (dirty.length) fail('the working tree is not clean. Commit or stash first:\n' + dirty.join('\n'));

  console.log('Fetching origin...');
  git('fetch', 'origin');
  const local = git('rev-parse', 'dev');
  const remote = git('rev-parse', 'origin/dev');
  if (local !== remote) fail(`dev (${local.slice(0, 7)}) differs from origin/dev (${remote.slice(0, 7)}). Pull or push so they match.`);

  // Someone may have pushed straight to main (it's the live branch). Never overwrite that.
  const behind = spawnSync('git', ['merge-base', '--is-ancestor', 'origin/main', 'dev']);
  if (behind.status !== 0) {
    const extra = git('log', '--oneline', 'dev..origin/main');
    fail('main has commits that dev does not (someone pushed to main directly):\n' + extra +
      '\nMerge them into dev first: git merge origin/main, then push dev and deploy again.');
  }

  console.log('Running npm test...');
  const t = spawnSync('npm', ['test'], { stdio: 'inherit', shell: true });
  if (t.status !== 0) fail('npm test failed. Nothing was deployed.');

  const what = git('log', '-1', '--format=%h %s', 'dev');
  if (DRY) {
    console.log(`\n[dry run] All checks passed. Would deploy: ${what}\n[dry run] Nothing was pushed.`);
    process.exit(0);
  }

  console.log('Pushing dev to main (fast-forward only)...');
  execFileSync('git', ['push', 'origin', 'dev:main'], { stdio: 'inherit' });
  console.log(`\nDeployed: ${what}`);
  console.log(`Live in about a minute at: ${URL}`);
} catch (e) {
  fail('git command failed: ' + (e.stderr ? e.stderr.toString() : e.message));
}
