#!/usr/bin/env node
// Deploy: fast-forwards the `deploy` branch (what the site publishes) to a checked `main`, where all work happens.
// Usage: npm run deploy            (or: node scripts/deploy.js [--dry-run])
// Checks: on main, clean tree, main == origin/main, nothing on deploy that main lacks, and the full CI run (check.yml: npm test
// with Chromium and WebKit) passed on GitHub on the same files. It does not run the tests again here, so it also works where WebKit is missing (B-1158).
const { execFileSync, spawnSync } = require('child_process');

const DRY = process.argv.includes('--dry-run');
const URL = 'https://tavichords.com/';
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

// The commit whose full CI run passed on exactly the files of main, or null. Only .md files and docs/ may differ: check.yml skips them too.
// A pull request's run counts: after a squash merge its head has the same files as main.
function testedCommit() {
  const r = spawnSync('gh', ['api', `repos/${REPO}/actions/workflows/check.yml/runs?per_page=50`, '--jq', '.workflow_runs[] | [.head_sha, .status, .conclusion // "-", .html_url] | join(" ")'], { encoding: 'utf8' });
  if (r.status !== 0) fail('cannot read the CI runs from GitHub (needs the gh CLI, signed in): ' + (r.stderr || r.error || ''));
  let waiting = null;
  for (const [sha, status, conclusion, url] of r.stdout.trim().split('\n').map((l) => l.split(' '))) {
    if (['cancelled', 'skipped', 'stale'].includes(conclusion)) continue;
    if (spawnSync('git', ['cat-file', '-e', sha + '^{commit}']).status !== 0 && spawnSync('git', ['fetch', '-q', 'origin', sha]).status !== 0) continue;
    if (spawnSync('git', ['diff', '--quiet', sha, 'main', '--', '.', ':(exclude)*.md', ':(exclude)docs']).status !== 0) continue;
    if (conclusion === 'success') return { sha, url };
    if (status === 'completed') fail('the latest CI run on these files did not pass: ' + url);
    waiting = waiting || url;
  }
  if (waiting) fail('the CI run on these files has not finished yet. Try again when it is green: ' + waiting);
  return null;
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

  console.log('Looking for a green CI run on the files of main...');
  const ci = testedCommit();
  if (!ci) fail('no CI run passed on GitHub on the files of main. Push main (or open a PR), wait until "check" is green, then deploy again.');
  console.log(`CI passed on ${ci.sha.slice(0, 7)}, same files as main: ${ci.url}`);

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
