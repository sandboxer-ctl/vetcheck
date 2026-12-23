'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const postcss = require('postcss');

const htmlPath = path.resolve(__dirname, '../public/index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

test('project metadata and runtime remain correctly scoped', () => {
  const packageJson = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../package.json'), 'utf8'));
  const server = fs.readFileSync(path.resolve(__dirname, '../server.js'), 'utf8');
  assert.equal(packageJson.name, 'fetchvet');
  assert.match(server, /app\.get\(["']\/health["']/);
  assert.doesNotMatch(html, /supabase-js|createClient\s*\(/i);
});

test('the application document has a single root form and core admission sections', () => {
  assert.match(html, /<!doctype html>/i);
  assert.match(html, /<html\b[^>]*lang=["']en["']/i);
  assert.equal((html.match(/<form\b[^>]*id=["']patientSetupForm["']/gi) || []).length, 1);
  const formMatch = html.match(/<form\b[^>]*id=["']patientSetupForm["'][^>]*>([\s\S]*?)<\/form>/i);
  assert.ok(formMatch, 'The patient admission form must remain available');
  assert.match(formMatch[1], /<input\b[^>]*name=["']record["'][^>]*>/i, 'Patient ID must remain');
  assert.equal((formMatch[1].match(/<(?:input|select|textarea|button)\b/gi) || []).length, 1,
    'Patient ID must be the only control remaining in the admission form');
  assert.match(formMatch[1], /Patient Information/i, 'Patient Information must remain');
  assert.match(formMatch[1], /class=["'][^"']*signalment-id/i, 'Patient ID field must remain');
  assert.equal((formMatch[1].match(/<(?:input|select|textarea|button)\\b/gi) || []).length, 1,
    'Patient ID must be the only remaining form control');
  assert.doesNotMatch(formMatch[1], /signalment-age|signalment-weight|signalment-sex|signalment-species|signalment-breed|Patient Status|Care Team|Patient Care|setup-team|setup-treatments/i,
    'Only Patient Information and Patient ID may remain in the admission form');
  assert.equal(html.includes('setup-treatments-card'), false, 'The removed Patient Care card must stay absent');
});

test('the HTML document has no content after its closing element', () => {
  const closing = html.toLowerCase().lastIndexOf('</html>');
  assert.notEqual(closing, -1, 'Missing closing HTML element');
  assert.equal(html.slice(closing + '</html>'.length).trim(), '');
});

test('HTML element IDs are unique', () => {
  const markup = html.replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<style\b[\s\S]*?<\/style>/gi, '');
  const tags = markup.match(/<[a-z][^>]*>/gi) || [];
  const ids = tags.flatMap((tag) => [...tag.matchAll(/\s+id\s*=\s*(["'])(.*?)\1/gi)].map((match) => match[2]));
  const duplicates = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
  assert.deepEqual(duplicates, []);
});

test('the removed admission controls are absent while Patient ID remains', () => {
  const formMatch = html.match(/<form\b[^>]*id=["']patientSetupForm["'][^>]*>([\s\S]*?)<\/form>/i);
  assert.ok(formMatch, 'The patient admission form must remain available');
  assert.match(formMatch[1], /name=["']record["']/);
  assert.doesNotMatch(formMatch[1], /signalment-sex|name=["']sex["']|spayed|neutered/i);
});

test('the removed Patient Care setup card and its actions have not returned', () => {
  for (const obsolete of [
    'setup-treatments-card', 'treatment-subsection', 'treatment-vitals-section',
    'treatment-subhead', 'treatment-work-inner', 'treatment-work-section',
    'fluid-order-block', 'fluid-order-list', 'fluid-kind-section', 'fluid-add-order',
    'diagnostic-group-accordion', 'diagnostic-vitals-accordion', 'bp-settings-accordion',
    'treatment-other-section', 'treatment-other-inner', 'fetchvet-other-accordion-mark-sync',
    'setupTreatments', 'PATIENT CARE PLAN'
  ]) {
    assert.equal(html.toLowerCase().includes(obsolete.toLowerCase()), false,
      'Removed Patient Care setup code remains: ' + obsolete);
  }
});

test('every inline CSS block parses without syntax errors', () => {
  const blocks = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)];
  assert.ok(blocks.length > 0, 'No inline style blocks found');
  blocks.forEach((match, index) => {
    assert.doesNotThrow(
      () => postcss.parse(match[1], { from: `public/index.html<style-block-${index + 1}>` }),
      `Invalid CSS in style block ${index + 1}`
    );
  });
});

test('every inline JavaScript block parses successfully', () => {
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length > 0, 'No inline application scripts were found');
  scripts.forEach((match, index) => {
    const id = match[1].match(/\bid=["']([^"']+)["']/i)?.[1] || `inline-script-${index + 1}`;
    assert.doesNotThrow(
      () => new vm.Script(match[2], { filename: id }),
      `JavaScript syntax error in ${id}`
    );
  });
});
