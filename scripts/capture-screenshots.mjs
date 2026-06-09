// Script de captura de screenshots dos 4 cenarios (antes/depois do GC)
// Uso: node scripts/capture-screenshots.mjs
// Pressuposto: servidor estatico rodando em http://localhost:8765/

import puppeteer from 'puppeteer';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, '..', 'docs', 'screenshots');
const URL = 'http://localhost:8765/';
const SCENARIOS = ['cadeia', 'ciclo', 'ilha', 'diamante'];

async function main() {
  await mkdir(OUT_DIR, { recursive: true });

  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  // 1) Screenshot da pagina de testes (27 PASS)
  console.log('Capturando testes...');
  await page.goto('http://localhost:8765/tests/engine.test.html', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(OUT_DIR, '09-testes-pass.png') });
  console.log('  ok 09-testes-pass.png');

  // 2) Para cada cenario: carrega, screenshot antes, roda GC, screenshot depois
  let idx = 1;
  for (const name of SCENARIOS) {
    console.log(`Capturando cenario: ${name}`);
    await page.goto(URL, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 300));

    // Carrega o cenario
    await page.click(`[data-scenario="${name}"]`);
    await new Promise(r => setTimeout(r, 400));

    const antesPath = path.join(OUT_DIR, `${String(idx).padStart(2, '0')}-${name}-antes.png`);
    await page.screenshot({ path: antesPath });
    console.log(`  ok ${path.basename(antesPath)}`);
    idx++;

    // Roda o GC ate o fim
    await page.evaluate(() => {
      while (window.__step()) {}
    });
    // Aguarda animacoes/transicoes finais
    await new Promise(r => setTimeout(r, 800));

    const depoisPath = path.join(OUT_DIR, `${String(idx).padStart(2, '0')}-${name}-depois.png`);
    await page.screenshot({ path: depoisPath });
    console.log(`  ok ${path.basename(depoisPath)}`);
    idx++;
  }

  await browser.close();
  console.log(`\nTodos os screenshots salvos em ${OUT_DIR}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
