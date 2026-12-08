#!/usr/bin/env node
// Deploy: fast-forwards the `deploy` branch (what GitHub Pages publishes) to a checked `main`, where all work happens.
// Usage: npm run deploy            (or: node scripts/deploy.js [--dry-run])
// Checks: on main, clean tree, main == origin/main, nothing on deploy that main lacks, npm test passes.
const { execFileSync, spawnSync } = require('child_process');

const DRY = process.argv.includes('--dry-run');
const URL = 'https://matanshuk.github.io/tavi-game/';
const REPO = 'matanshuk/tavi-game';

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}
function fail(msg) {
  console.error('\nDEPLOY REFUSED: ' + msg + '\n');
  process.exit(1);
}
// Which branch GitHub Pages publishes (needs the gh CLI; read access is enough). null if unknown.
function pagesBranch() {
  const r = spawnSync('gh', ['api', `repos/${REPO}/pages`, '--jq', '.source.branch'], { encoding: 'utf8', shell: true });
  return r.status === 0 ? r.stdout.trim() : null;
}

try {
  const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
  if (branch !== 'main') fail(`you are on "${branch}". Deploy must be run from "main".`);

  const dirty = git('status', '--porcelain').split('\n').filter((l) => l.trim());
  if (dirty.length) fail('the working tree is not clean. Commit or stash first:\n' + dirty.join('\n'));

  console.log('Fetching origin...');
  git('fetch', 'origin');
  const local = git('rev-parse', 'main');
  const remote = git('rev-parse', 'origin/main');
  if (local !== remote) fail(`main (${local.slice(0, 7)}) differs from origin/main (${remote.slice(0, 7)}). Pull or push so they match.`);

  // Never overwrite something pushed straight to deploy.
  const hasDeploy = spawnSync('git', ['rev-parse', '--verify', '--quiet', 'origin/deploy']).status === 0;
  if (hasDeploy && spawnSync('git', ['merge-base', '--is-ancestor', 'origin/deploy', 'main']).status !== 0) {
    fail('deploy has commits that main does not:\n' + git('log', '--oneline', 'main..origin/deploy') +
      '\nMerge them into main first, then deploy again.');
  }

  console.log('Running npm test...');
  const t = spawnSync('npm', ['test'], { stdio: 'inherit', shell: true });
  if (t.status !== 0) fail('npm test failed. Nothing was deployed.');

  const what = git('log', '-1', '--format=%h %s', 'main');
  const pages = pagesBranch();
  if (DRY) {
    console.log(`\n[dry run] All checks passed. Would deploy: ${what}\n[dry run] Nothing was pushed.`);
  } else {
    console.log('Pushing main to deploy (fast-forward only)...');
    execFileSync('git', ['push', 'origin', 'main:deploy'], { stdio: 'inherit' });
    console.log(`\nDeployed: ${what}`);
    console.log(`Live in about a minute at: ${URL}`);
  }
  if (pages && pages !== 'deploy') {
    console.log(`\nNOTE: GitHub Pages still publishes "${pages}", not "deploy", so every push to ${pages} is live.\n` +
      'Matan (repo admin) needs to switch Settings -> Pages -> Branch to "deploy" / root. See "Needs Matan" in CLAUDE.md.');
  }
} catch (e) {
  fail('git command failed: ' + (e.stderr ? e.stderr.toString() : e.message));
}
