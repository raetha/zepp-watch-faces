// The repository's own rules: safe workflows, and the names steps hand each other.
import assert from 'node:assert/strict';
import fs from 'node:fs';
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
