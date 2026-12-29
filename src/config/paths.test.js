import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { oldPaths, pathIn, projectPath, readPath, slugs } from './paths.js';
import { projectPages } from './seoContent.js';

const all = ['en', 'hu'].flatMap((lang) => [null, ...slugs].map((slug) => ({ lang, slug })));

test('every project page has an address in both languages, and no two are the same', () => {
  assert.deepEqual([...slugs].sort(), Object.keys(projectPages).sort());
  const paths = all.map(({ lang, slug }) => projectPath(lang, slug));
  assert.equal(new Set(paths).size, paths.length);
  for (const p of paths) assert.match(p, /^\/[a-z0-9-]+(\/[a-z0-9-]+){1,2}\/$/);
  assert.throws(() => projectPath('hu', 'nincs-ilyen'));
});

test('an address leads back to its page, with or without the last slash', () => {
  for (const page of all) {
    assert.deepEqual(readPath(projectPath(page.lang, page.slug)), page);
    assert.deepEqual(readPath(projectPath(page.lang, page.slug).slice(0, -1)), page);
  }
  for (const p of ['/', '/hu/', '/de/projects/', '/en/projektek/', '/en/projects/homokora/', '/hu/projektek/black-hole/', '/hu/projektek/homokora/x/']) assert.equal(readPath(p), null, p);
});

test('old Hungarian addresses lead to the new ones', () => {
  assert.equal(oldPaths().length, slugs.length + 1);
  for (const [from, to] of oldPaths()) {
    const { lang, slug } = readPath(from);
    assert.equal(projectPath(lang, slug), to);
    assert.notEqual(from, to);
  }
});

test('the other language of a page', () => {
  assert.equal(pathIn('hu', '/en/projects/humanity-hourglass/'), '/hu/projektek/homokora/');
  assert.equal(pathIn('en', '/hu/projektek/homokora/'), '/en/projects/humanity-hourglass/');
  assert.equal(pathIn('en', '/hu/'), '/en/');
  assert.equal(pathIn('hu', '/en'), '/hu');
});

test('the sitemap lists exactly the real addresses, each with its pair', () => {
  const xml = readFileSync(new URL('../../public/sitemap.xml', import.meta.url), 'utf8');
  const site = 'https://jmeszaros.dev';
  const blocks = xml.split('<url>').slice(1);
  const listed = blocks.map((b) => b.match(/<loc>(.*?)<\/loc>/)[1]).sort();
  assert.deepEqual(listed, [`${site}/en/`, `${site}/hu/`, ...all.map((p) => site + projectPath(p.lang, p.slug))].sort());
  for (const b of blocks) {
    const path = b.match(/<loc>https:\/\/[^/]+(.*?)<\/loc>/)[1];
    for (const [lang, code] of [['en', 'en'], ['hu', 'hu'], ['en', 'x-default']]) {
      assert.equal(b.match(new RegExp(`hreflang="${code}"\\s+href="(.*?)"`))[1], site + pathIn(lang, path), path);
    }
  }
});
