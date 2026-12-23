import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bindTemplate, parseTemplateDocument } from '@cueframe/kernel/component-runtime/template';
import { parseHTML } from 'linkedom';

const doc = parseTemplateDocument(JSON.parse(await readFile(new URL('../yosemite-warp-text/template.cueframe', import.meta.url), 'utf8')));
const media = { source: { mediaId: 'own-clip', kind: 'video', durationSec: 16 } };
const card = (values, preset) => {
  const bound = bindTemplate(doc, values, media, preset ? { preset } : {});
  return parseHTML(bound.tracks[0].contents[0].source.html).document;
};

test('personal footage defaults to no labels and no built-in logo', () => {
  const html = card({ text: 'My film' });
  for (const selector of ['.tl', '.l1', '.l2', '.n']) assert.equal(html.querySelector(selector).textContent, '');
  assert.equal(html.querySelector('.logo').getAttribute('data-show'), 'false');
  assert.equal(html.querySelector('.t').textContent, 'My film');
});

test('sample looks retain the published labels and logo; explicit empty values override them', () => {
  for (const preset of Object.keys(doc.presets)) {
    const sample = card({}, preset);
    assert.equal(sample.querySelector('.tl').textContent, 'YOSEMITE // UPPER FALLS');
    assert.equal(sample.querySelector('.l1').textContent, 'ONE CANVAS · HUMAN + AGENT');
    assert.equal(sample.querySelector('.l2').textContent, 'BUILT IN CUEFRAME');
    assert.equal(sample.querySelector('.n').textContent, '01 / 06');
    assert.equal(sample.querySelector('.logo').getAttribute('data-show'), 'true');
    const own = card({place:'', strapline:'', credit:'', counter:'', showLogo:false}, preset);
    for (const selector of ['.tl', '.l1', '.l2', '.n']) assert.equal(own.querySelector(selector).textContent, '');
    assert.equal(own.querySelector('.logo').getAttribute('data-show'), 'false');
  }
});

test('custom labels are bound as text, including markup-looking content', () => {
  const html = card({ place: '<img src=x>', strapline: 'R&D', credit: 'My studio', counter: '3/4' });
  assert.equal(html.querySelector('.tl').textContent, '<img src=x>');
  assert.equal(html.querySelector('.tl img'), null);
  assert.equal(html.querySelector('.l1').textContent, 'R&D');
});
