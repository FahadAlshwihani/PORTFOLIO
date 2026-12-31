// Run with Node from any directory. Only the temporary HTML is written.
const { readFileSync, mkdtempSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

const source = resolve(__dirname, '../../../src');
function extract(language) {
  const locale = JSON.parse(readFileSync(join(source, 'i18n/locales', language + '.json'), 'utf8'));
  const { capabilities, projects } = locale;
  return {
    capabilities,
    explore: projects.exploreProject,
    items: projects.items.map(({ title, slug, subtitle }) => ({ title, slug, subtitle })),
  };
}

const data = { en: extract('en'), ar: extract('ar') };
const template = readFileSync(join(__dirname, 'board.html'), 'utf8');
const output = join(mkdtempSync(join(tmpdir(), 'fyaa-phase00-')), 'index.html');
const html = template
  .replace('<!-- base -->', () => `<base href="${pathToFileURL(source).href}/">`)
  .replace('/* data */ null', () => JSON.stringify(data).replace(/</g, '\\u003c'));

writeFileSync(output, html);
console.log(output);
