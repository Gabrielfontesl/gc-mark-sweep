// Converte docs/relatorio.md em docs/relatorio.pdf via marked + puppeteer.
// Uso: node scripts/generate-pdf.mjs

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { marked } from 'marked';
import puppeteer from 'puppeteer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MD_PATH = path.join(__dirname, '..', 'docs', 'relatorio.md');
const HTML_PATH = path.join(__dirname, '..', 'docs', 'relatorio.html');
const PDF_PATH = path.join(__dirname, '..', 'docs', 'relatorio.pdf');

const CSS = `
  @page {
    size: A4;
    margin: 2cm 2.2cm;
  }
  body {
    font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    font-size: 11pt;
    line-height: 1.55;
    color: #222;
    max-width: 100%;
    margin: 0;
  }
  h1 { font-size: 22pt; margin: 0 0 12px 0; color: #1a1a1a; border-bottom: 2px solid #444; padding-bottom: 8px; }
  h2 { font-size: 16pt; margin: 32px 0 12px 0; color: #2a2a2a; border-bottom: 1px solid #ccc; padding-bottom: 4px; page-break-after: avoid; }
  h3 { font-size: 13pt; margin: 24px 0 8px 0; color: #333; page-break-after: avoid; }
  h4 { font-size: 11pt; margin: 18px 0 6px 0; color: #444; }
  p { margin: 8px 0; }
  ul, ol { margin: 8px 0 8px 24px; }
  li { margin: 3px 0; }
  hr {
    border: 0;
    border-top: 1px solid #ccc;
    margin: 28px 0;
  }
  blockquote {
    border-left: 3px solid #999;
    margin: 12px 0;
    padding: 6px 14px;
    color: #555;
    background: #f6f6f6;
  }
  code {
    font-family: 'Consolas', 'Cascadia Code', monospace;
    font-size: 9.5pt;
    background: #f0f0f0;
    padding: 1px 4px;
    border-radius: 3px;
  }
  pre {
    background: #f5f5f5;
    border: 1px solid #ddd;
    border-radius: 4px;
    padding: 10px 14px;
    overflow-x: auto;
    font-size: 9pt;
    line-height: 1.4;
    page-break-inside: avoid;
  }
  pre code { background: transparent; padding: 0; }
  table {
    border-collapse: collapse;
    width: 100%;
    margin: 12px 0;
    font-size: 10pt;
    page-break-inside: avoid;
  }
  th, td {
    border: 1px solid #ccc;
    padding: 6px 10px;
    text-align: left;
  }
  th {
    background: #eaeaea;
    font-weight: 600;
  }
  img {
    max-width: 100%;
    border: 1px solid #ccc;
    border-radius: 4px;
    display: block;
    margin: 8px auto;
    page-break-inside: avoid;
  }
  strong { color: #111; }
  .meta { color: #666; font-size: 10pt; margin-bottom: 18px; }
`;

async function main() {
  const md = await readFile(MD_PATH, 'utf8');

  // Strip o frontmatter YAML
  const noFrontMatter = md.replace(/^---\n[\s\S]*?\n---\n/, '');

  const html = marked.parse(noFrontMatter);

  const fullHtml = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Relatorio Tecnico</title>
  <style>${CSS}</style>
</head>
<body>
${html}
</body>
</html>`;

  await writeFile(HTML_PATH, fullHtml, 'utf8');
  console.log('HTML salvo em', HTML_PATH);

  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();
  // file:// URL pra ler imagens relativas
  await page.goto(pathToFileURL(HTML_PATH).href, { waitUntil: 'networkidle0' });
  await page.pdf({
    path: PDF_PATH,
    format: 'A4',
    printBackground: true,
    margin: { top: '2cm', right: '2.2cm', bottom: '2cm', left: '2.2cm' },
  });
  await browser.close();

  console.log('PDF salvo em', PDF_PATH);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
