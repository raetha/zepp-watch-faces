// The repository's own rules: safe workflows, and the names steps hand each other.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../.github/workflows');

for (const file of fs.readdirSync(DIR)) {
  const text = fs.readFileSync(path.join(DIR, file), 'utf8');
  const jobs = text.split('\njobs:\n')[1].split(/^ {2}(?=\w[\w-]*:\n)/m).slice(1);

  test(`${file}: actions are pinned to full commit SHAs`, () => {
    const uses = [...text.matchAll(/uses: (\S+)/g)].map((m) => m[1]);
    assert.ok(uses.length);
    for (const use of uses) assert.match(use, /^\.\/|@[0-9a-f]{40}([0-9a-f]{24})?$/);
  });

  test(`${file}: scripts get values through env, not expressions`, () => {
    const runs = [...`${text}\n`.matchAll(/^( *)(?:- )?run: (.*\n(?:\1 {2,}.*\n|\n)*)/gm)].map((m) => m[2]);
    assert.ok(runs.length);
    for (const run of runs) assert.ok(!run.includes('${{'), run);
  });

  test(`${file}: read-only by default, and no token left on disk`, () => {
    assert.match(text, /^permissions:\n {2}contents: read$/m);
    for (const job of jobs) {
      if (job.includes('actions/checkout@') && !job.includes('git push')) assert.match(job, /persist-credentials: false/, job.split('\n')[0]);
    }
  });

  test(`${file}: a forced push names the commit it replaces`, () => {
    for (const [line] of text.matchAll(/git push .*--force.*/g)) assert.match(line, /--force-with-lease="/);
  });

  test(`${file}: every step output it reads is one the step writes`, () => {
    for (const [, id, name] of text.matchAll(/steps\.([\w-]+)\.outputs\.([\w-]+)/g)) {
      const step = text.split(/^ {6}- /m).find((s) => new RegExp(`^ *id: ${id}$`, 'm').test(s));
      assert.ok(step, `no step ${id}`);
      const written = [...step.matchAll(/echo "([\w-]+)=.*GITHUB_OUTPUT/g)].map((m) => m[1]);
      if (/zepp-devkit release-plan .*--github/.test(step)) written.push('releases');
      if (/zepp-devkit preview .*--github/.test(step)) written.push('url', 'expires', 'failed');
      if (/uses: actions\/deploy-pages@/.test(step)) written.push('page_url');
      assert.ok(written.includes(name), `${id} doesn't write ${name}`);
    }
  });
}

// Runs build.yml's own "is there a new test build" script in a small repository, with a fake
// curl that returns what the test page's builds.json says.
test('a test build is skipped only for a push to dev that changes nothing people install', () => {
  const text = fs.readFileSync(path.join(DIR, 'build.yml'), 'utf8');
  const step = text.split(/^ {6}- /m).find((s) => /^ *id: ships$/m.test(s));
  const script = step.split(' run: |\n')[1].replace(/^ {10}/gm, '');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ships-'));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: dir }).toString().trim();
  const commit = (file) => {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.appendFileSync(path.join(dir, file), 'x\n');
    git('add', file);
    git('commit', '-qm', file);
    return git('rev-parse', 'HEAD');
  };
  try {
    fs.mkdirSync(path.join(dir, 'bin'));
    fs.writeFileSync(path.join(dir, 'bin/curl'), '#!/bin/sh\n[ -n "$PAGE" ] && printf "%s" "$PAGE" > last-builds.json\n', { mode: 0o755 });
    git('init', '-q', '-b', 'dev');
    const last = commit('faces/demo/app.json');
    const publishes = (event, ref, sha) => {
      const out = path.join(dir, 'out');
      fs.writeFileSync(out, '');
      execFileSync('bash', ['-eo', 'pipefail', '-c', script], { cwd: dir, env: { ...process.env, PATH: `${dir}/bin:${process.env.PATH}`,
        PAGE: sha ? JSON.stringify({ sha, builds: {} }) : '', GITHUB_EVENT_NAME: event, GITHUB_REF: `refs/heads/${ref}`,
        GITHUB_OUTPUT: out, GITHUB_STEP_SUMMARY: path.join(dir, 'summary') } });
      return fs.readFileSync(out, 'utf8').trim() === 'publish=true';
    };
    commit('docs/guide.md');
    assert.equal(publishes('push', 'dev', last), false);
    // nothing changed, and still a new build: the codes on the page expire
    assert.equal(publishes('schedule', 'main', last), true);
    assert.equal(publishes('workflow_dispatch', 'dev', last), true);
    assert.equal(publishes('workflow_dispatch', 'main', last), true);
    assert.equal(publishes('push', 'main', last), true);
    // no page to compare with, or one from a commit that isn't here
    assert.equal(publishes('push', 'dev', ''), true);
    assert.equal(publishes('push', 'dev', '0'.repeat(40)), true);
    commit('lib/js/sun.js');
    assert.equal(publishes('push', 'dev', last), true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('scheduled runs come often enough that one can fail before a preview expires', () => {
  const days = Number(fs.readFileSync(path.join(DIR, 'build.yml'), 'utf8').match(/cron: "\d+ \d+ \*\/(\d+) \* \*"/)[1]);
  assert.ok(days * 2 < 7);
});
