#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const file = path.resolve(__dirname, '../public/index.html');
const html = fs.readFileSync(file, 'utf8');
const lower = html.toLowerCase();
const markup = html.replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<style\b[\s\S]*?<\/style>/gi, '');
const tags = markup.match(/<[a-z][^>]*>/gi) || [];
const ids = tags.flatMap((tag) => [...tag.matchAll(/\s+id\s*=\s*(["'])(.*?)\1/gi)].map((match) => match[2]));
const duplicateIds = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
const closingHtml = lower.lastIndexOf('</html>');
const trailing = closingHtml >= 0 ? html.slice(closingHtml + '</html>'.length) : html;
const styleBlocks = [...html.matchAll(/<style\b/gi)].length;
const scriptBlocks = [...html.matchAll(/<script\b/gi)].length;
const importantDeclarations = [...html.matchAll(/!important\b/gi)].length;
const trailingStyleBlocks = [...trailing.matchAll(/<style\b/gi)].length;
const trailingScriptBlocks = [...trailing.matchAll(/<script\b/gi)].length;
const removedCareReferences = [...html.matchAll(/setup-treatments-card|treatment-(?:subsection|subhead|vitals|work|other)|fluid-(?:order|kind)|diagnostic-(?:group|vitals)|bp-settings-accordion|setupTreatments|PATIENT CARE PLAN/gi)].length;

const report = {
  file: 'public/index.html',
  bytes: Buffer.byteLength(html),
  lines: html.split('\n').length,
  ids: ids.length,
  duplicateIds,
  styleBlocks,
  scriptBlocks,
  importantDeclarations,
  trailingStyleBlocks,
  trailingScriptBlocks,
  removedPatientCareSetupMarkupPresent: /class=["'][^"']*setup-treatments-card/i.test(html),
  stalePatientCareSetupReferences: removedCareReferences,
  supabaseClientReferences: (html.match(/supabase-js|createClient\s*\(/gi) || []).length,
  warnings: []
};

if (duplicateIds.length) report.warnings.push('Duplicate HTML IDs exist.');
if (trailingStyleBlocks || trailingScriptBlocks || trailing.trim()) report.warnings.push('Content remains after the closing HTML element.');
if (styleBlocks > 1) report.warnings.push('Styles are split across multiple style blocks.');
if (importantDeclarations > 1000) report.warnings.push('The CSS cascade relies heavily on !important declarations.');
if (removedCareReferences) report.warnings.push('Patient Care setup markup, styles, or scripts remain after removal.');
if (report.removedPatientCareSetupMarkupPresent) report.warnings.push('Patient Care setup markup is still present.');

if (trailingStyleBlocks || trailingScriptBlocks || trailing.trim()) process.exitCode = 1;

process.stdout.write(JSON.stringify(report, null, 2) + '\n');
