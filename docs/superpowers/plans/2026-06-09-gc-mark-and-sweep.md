# GC Mark-and-Sweep Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar um simulador interativo de Garbage Collection Mark-and-Sweep com visualização SVG animada, atendendo os 80 pontos da rubrica do PBL de Compiladores.

**Architecture:** JS puro sem build — `engine.js` contém todas as classes (HeapObject, Heap, GCRoots, GarbageCollector) com geradores pra animação passo-a-passo. `view.js` renderiza SVG a partir do estado do engine. `controls.js` lida com botões. `scenarios.js` popula heap pra 4 cenários de teste. `app.js` orquestra. Tudo carregado via `<script>` em `index.html`, sem módulos ES.

**Tech Stack:** HTML5, CSS3, JavaScript ES2020+ (classes, generators), SVG inline. Sem dependências.

**Project root:** `C:\Users\razoz\Documents\Playground\gc-mark-sweep\`

---

## File Structure

| File | Responsibility |
|------|---------------|
| `js/engine.js` | Classes do GC. Sem DOM. Exposto via `window.GC = { HeapObject, Heap, GCRoots, GarbageCollector }`. |
| `js/view.js` | Renderização SVG do heap. Função `renderHeap(svgEl, heap, roots, highlight)`. Sem lógica de algoritmo. |
| `js/controls.js` | Handlers dos botões da UI. Estado de seleção pra ações tipo "conectar". |
| `js/scenarios.js` | Função `loadScenario(name, heap, roots)` que reseta e popula. 4 cenários. |
| `js/app.js` | Bootstrap. Cria instâncias, liga listeners, gerencia loop de animação. |
| `css/style.css` | Tema dark, layout flex, cores dos nós (cinza/verde/vermelho/borda-dourada). |
| `index.html` | Página principal. Painel de botões + SVG + log. |
| `tests/engine.test.html` | Página de testes do engine. Roda `assert()` e mostra PASS/FAIL coloridos. |
| `README.md` | Instruções, descrição, cenários. |
| `docs/relatorio.md` → `docs/relatorio.pdf` | Relatório técnico. |

---

## Convenções

- **Globals**: cada classe em `engine.js` é declarada no escopo top-level. Depois, ao final do arquivo: `window.GC = { HeapObject, Heap, GCRoots, GarbageCollector };`
- **IDs de objeto**: gerados por counter interno do Heap (`obj_1`, `obj_2`, ...).
- **Commits**: Conventional Commits. Cada task termina com commit.
- **Working directory**: todos os comandos rodam de `C:\Users\razoz\Documents\Playground\gc-mark-sweep` (referido daqui em diante como `<root>`).

---

## Task 1: Setup — Página de testes com assert harness

**Files:**
- Create: `tests/engine.test.html`

- [ ] **Step 1: Criar a página de testes vazia (sem incluir engine.js ainda)**

Criar arquivo `tests/engine.test.html`:

```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Engine Tests — GC Mark-and-Sweep</title>
  <style>
    body { font-family: ui-monospace, Consolas, monospace; background: #1e1e1e; color: #eee; padding: 16px; }
    h1 { margin-top: 0; }
    .pass { color: #4ec9b0; }
    .fail { color: #f48771; font-weight: bold; }
    .summary { margin-top: 16px; padding: 8px 12px; background: #2d2d2d; border-radius: 4px; }
    .test-name { color: #9cdcfe; }
  </style>
</head>
<body>
  <h1>Engine Tests — GC Mark-and-Sweep</h1>
  <div id="results"></div>
  <div id="summary" class="summary"></div>

  <script>
    // Harness mínimo
    const results = document.getElementById('results');
    const summary = document.getElementById('summary');
    let passed = 0, failed = 0;

    function assert(cond, msg) {
      if (!cond) throw new Error(msg || 'assertion failed');
    }

    function test(name, fn) {
      const line = document.createElement('div');
      try {
        fn();
        line.innerHTML = `<span class="pass">[PASS]</span> <span class="test-name">${name}</span>`;
        passed++;
      } catch (e) {
        line.innerHTML = `<span class="fail">[FAIL]</span> <span class="test-name">${name}</span> — ${e.message}`;
        failed++;
      }
      results.appendChild(line);
    }

    function done() {
      summary.textContent = `${passed} passou, ${failed} falhou (${passed + failed} total)`;
      summary.style.color = failed === 0 ? '#4ec9b0' : '#f48771';
    }
  </script>

  <!-- Testes serão adicionados aqui nas próximas tasks -->
  <script>
    // (placeholder — preenchido nas tasks 2-7)
    done();
  </script>
</body>
</html>
```

- [ ] **Step 2: Abrir no browser e verificar que carrega sem erros**

Comando: `start tests/engine.test.html`
Expected: página dark abre, mostra "0 passou, 0 falhou (0 total)" em verde. Console sem erros (F12 pra checar).

- [ ] **Step 3: Commit**

```bash
cd /c/Users/razoz/Documents/Playground/gc-mark-sweep
git add tests/engine.test.html
git commit -m "test: add test harness with assert/test/done helpers"
```

---

## Task 2: HeapObject class (TDD)

**Files:**
- Create: `js/engine.js`
- Modify: `tests/engine.test.html` (adicionar bloco de teste)

- [ ] **Step 1: Adicionar teste pra HeapObject em `tests/engine.test.html`**

Substituir o bloco placeholder `<!-- (placeholder ... -->` por uma referência ao engine + os testes:

Localizar:
```html
  <!-- Testes serão adicionados aqui nas próximas tasks -->
  <script>
    // (placeholder — preenchido nas tasks 2-7)
    done();
  </script>
```

Substituir por:
```html
  <!-- Testes serão adicionados aqui nas próximas tasks -->
  <script src="../js/engine.js"></script>
  <script>
    const { HeapObject } = window.GC;

    test('HeapObject: cria com id e label', () => {
      const o = new HeapObject('obj_1', 'user');
      assert(o.id === 'obj_1', `id esperado obj_1, recebido ${o.id}`);
      assert(o.label === 'user', `label esperado user, recebido ${o.label}`);
    });

    test('HeapObject: começa com marked=false e references vazias', () => {
      const o = new HeapObject('obj_2', 'foo');
      assert(o.marked === false, 'marked deveria começar false');
      assert(Array.isArray(o.references), 'references deveria ser array');
      assert(o.references.length === 0, 'references deveria começar vazia');
    });

    test('HeapObject: aceita position opcional', () => {
      const o = new HeapObject('obj_3', 'bar', { x: 100, y: 50 });
      assert(o.position.x === 100, 'position.x errado');
      assert(o.position.y === 50, 'position.y errado');
    });

    done();
  </script>
```

- [ ] **Step 2: Abrir teste no browser, verificar que falha**

Comando: `start tests/engine.test.html`
Expected: 3 FAIL — erro `window.GC is undefined` (porque engine.js ainda não existe).

- [ ] **Step 3: Criar `js/engine.js` com HeapObject**

```js
'use strict';

class HeapObject {
  constructor(id, label, position = { x: 0, y: 0 }) {
    this.id = id;
    this.label = label;
    this.references = [];
    this.marked = false;
    this.position = position;
  }
}

// Exportar via global (sem ES modules — file:// friendly)
window.GC = window.GC || {};
window.GC.HeapObject = HeapObject;
```

- [ ] **Step 4: Recarregar teste, verificar 3 PASS**

Refresh `tests/engine.test.html` no browser.
Expected: "3 passou, 0 falhou (3 total)" em verde.

- [ ] **Step 5: Commit**

```bash
git add js/engine.js tests/engine.test.html
git commit -m "feat(engine): add HeapObject class with tests"
```

---

## Task 3: Heap class (TDD)

**Files:**
- Modify: `js/engine.js` — adicionar classe Heap
- Modify: `tests/engine.test.html` — adicionar testes

- [ ] **Step 1: Adicionar testes do Heap em `tests/engine.test.html`**

Adicionar ANTES da linha `done();`:

```js
    const { Heap } = window.GC;

    test('Heap: começa vazio', () => {
      const h = new Heap();
      assert(h.size() === 0, `size inicial deveria ser 0, foi ${h.size()}`);
    });

    test('Heap: allocate cria e retorna HeapObject', () => {
      const h = new Heap();
      const a = h.allocate('A');
      assert(a instanceof HeapObject, 'allocate deveria retornar HeapObject');
      assert(a.label === 'A', 'label errado');
      assert(h.size() === 1, 'size deveria ser 1 após 1 allocate');
    });

    test('Heap: IDs são únicos e sequenciais', () => {
      const h = new Heap();
      const a = h.allocate('A');
      const b = h.allocate('B');
      assert(a.id !== b.id, 'IDs devem ser distintos');
      assert(a.id === 'obj_1', `primeiro ID deveria ser obj_1, foi ${a.id}`);
      assert(b.id === 'obj_2', `segundo ID deveria ser obj_2, foi ${b.id}`);
    });

    test('Heap: free remove objeto', () => {
      const h = new Heap();
      const a = h.allocate('A');
      h.free(a.id);
      assert(h.size() === 0, 'size deveria ser 0 após free');
    });

    test('Heap: link adiciona referência', () => {
      const h = new Heap();
      const a = h.allocate('A');
      const b = h.allocate('B');
      h.link(a.id, b.id);
      assert(a.references.length === 1, 'A deveria ter 1 referência');
      assert(a.references[0] === b, 'A.references[0] deveria ser B');
    });

    test('Heap: link não duplica referência', () => {
      const h = new Heap();
      const a = h.allocate('A');
      const b = h.allocate('B');
      h.link(a.id, b.id);
      h.link(a.id, b.id);
      assert(a.references.length === 1, 'referência duplicada');
    });

    test('Heap: unlink remove referência específica', () => {
      const h = new Heap();
      const a = h.allocate('A');
      const b = h.allocate('B');
      const c = h.allocate('C');
      h.link(a.id, b.id);
      h.link(a.id, c.id);
      h.unlink(a.id, b.id);
      assert(a.references.length === 1, 'deveria sobrar 1 referência');
      assert(a.references[0] === c, 'referência restante deveria ser C');
    });

    test('Heap: toArray retorna todos os objetos', () => {
      const h = new Heap();
      h.allocate('A');
      h.allocate('B');
      const arr = h.toArray();
      assert(Array.isArray(arr), 'toArray deveria retornar array');
      assert(arr.length === 2, 'array deveria ter 2 elementos');
    });
```

- [ ] **Step 2: Recarregar teste, verificar 8 FAIL (Heap is undefined)**

Refresh no browser.
Expected: 3 PASS (do Task 2) + 8 FAIL.

- [ ] **Step 3: Adicionar classe Heap em `js/engine.js`**

ANTES da linha `window.GC = window.GC || {};`, adicionar:

```js
class Heap {
  constructor() {
    this.objects = new Map();
    this._counter = 0;
  }

  allocate(label, position) {
    this._counter += 1;
    const id = `obj_${this._counter}`;
    const obj = new HeapObject(id, label, position);
    this.objects.set(id, obj);
    return obj;
  }

  free(id) {
    this.objects.delete(id);
  }

  link(fromId, toId) {
    const from = this.objects.get(fromId);
    const to = this.objects.get(toId);
    if (!from || !to) return;
    if (from.references.includes(to)) return;
    from.references.push(to);
  }

  unlink(fromId, toId) {
    const from = this.objects.get(fromId);
    const to = this.objects.get(toId);
    if (!from || !to) return;
    const idx = from.references.indexOf(to);
    if (idx >= 0) from.references.splice(idx, 1);
  }

  size() {
    return this.objects.size;
  }

  toArray() {
    return Array.from(this.objects.values());
  }
}
```

E ALTERAR a linha de export pra incluir Heap:

```js
window.GC = window.GC || {};
window.GC.HeapObject = HeapObject;
window.GC.Heap = Heap;
```

- [ ] **Step 4: Recarregar teste, verificar 11 PASS, 0 FAIL**

Expected: "11 passou, 0 falhou (11 total)".

- [ ] **Step 5: Commit**

```bash
git add js/engine.js tests/engine.test.html
git commit -m "feat(engine): add Heap class with allocate/free/link/unlink"
```

---

## Task 4: GCRoots class (TDD)

**Files:**
- Modify: `js/engine.js`
- Modify: `tests/engine.test.html`

- [ ] **Step 1: Adicionar testes GCRoots antes do `done()`**

```js
    const { GCRoots } = window.GC;

    test('GCRoots: começa vazio', () => {
      const r = new GCRoots();
      assert(r.toArray().length === 0, 'roots deveria começar vazio');
    });

    test('GCRoots: add insere objeto', () => {
      const r = new GCRoots();
      const o = new HeapObject('obj_x', 'X');
      r.add(o);
      assert(r.has(o), 'has deveria retornar true');
      assert(r.toArray().length === 1, 'tamanho deveria ser 1');
    });

    test('GCRoots: add não duplica', () => {
      const r = new GCRoots();
      const o = new HeapObject('obj_x', 'X');
      r.add(o);
      r.add(o);
      assert(r.toArray().length === 1, 'não deveria duplicar');
    });

    test('GCRoots: remove tira objeto', () => {
      const r = new GCRoots();
      const o = new HeapObject('obj_x', 'X');
      r.add(o);
      r.remove(o);
      assert(!r.has(o), 'has deveria ser false após remove');
    });
```

- [ ] **Step 2: Recarregar teste, verificar 4 FAIL**

- [ ] **Step 3: Adicionar classe GCRoots em `engine.js`**

Antes do bloco de export, adicionar:

```js
class GCRoots {
  constructor() {
    this.roots = new Set();
  }

  add(obj) {
    this.roots.add(obj);
  }

  remove(obj) {
    this.roots.delete(obj);
  }

  has(obj) {
    return this.roots.has(obj);
  }

  toArray() {
    return Array.from(this.roots);
  }
}
```

E atualizar export:

```js
window.GC.GCRoots = GCRoots;
```

- [ ] **Step 4: Recarregar teste, verificar 15 PASS**

- [ ] **Step 5: Commit**

```bash
git add js/engine.js tests/engine.test.html
git commit -m "feat(engine): add GCRoots class"
```

---

## Task 5: GarbageCollector — mark phase (TDD)

**Files:**
- Modify: `js/engine.js`
- Modify: `tests/engine.test.html`

- [ ] **Step 1: Adicionar testes da fase mark**

Antes do `done()`:

```js
    const { GarbageCollector } = window.GC;

    test('GC.mark: yield 1 evento por root', () => {
      const h = new Heap();
      const a = h.allocate('A');
      const r = new GCRoots();
      r.add(a);
      const gc = new GarbageCollector(h, r);
      const events = [...gc.mark()];
      assert(events.length === 1, `esperava 1 evento, recebeu ${events.length}`);
      assert(events[0].phase === 'mark', 'phase deveria ser mark');
      assert(events[0].current === a, 'current deveria ser A');
      assert(a.marked === true, 'A deveria estar marcado após mark');
    });

    test('GC.mark: marca cadeia transitiva', () => {
      const h = new Heap();
      const a = h.allocate('A');
      const b = h.allocate('B');
      const c = h.allocate('C');
      h.link(a.id, b.id);
      h.link(b.id, c.id);
      const r = new GCRoots();
      r.add(a);
      const gc = new GarbageCollector(h, r);
      [...gc.mark()];
      assert(a.marked && b.marked && c.marked, 'todos deveriam estar marcados');
    });

    test('GC.mark: não marca objeto desconectado', () => {
      const h = new Heap();
      const a = h.allocate('A');
      const b = h.allocate('B'); // desconectado
      const r = new GCRoots();
      r.add(a);
      const gc = new GarbageCollector(h, r);
      [...gc.mark()];
      assert(a.marked === true, 'A deveria estar marcado');
      assert(b.marked === false, 'B não deveria estar marcado');
    });

    test('GC.mark: lida com ciclos sem loop infinito', () => {
      const h = new Heap();
      const a = h.allocate('A');
      const b = h.allocate('B');
      h.link(a.id, b.id);
      h.link(b.id, a.id); // ciclo
      const r = new GCRoots();
      r.add(a);
      const gc = new GarbageCollector(h, r);
      const events = [...gc.mark()]; // se loop infinito, trava browser
      assert(events.length === 2, `esperava 2 eventos (A e B), recebeu ${events.length}`);
    });
```

- [ ] **Step 2: Recarregar teste, verificar 4 FAIL (GarbageCollector undefined)**

- [ ] **Step 3: Adicionar classe GarbageCollector com método mark()**

Antes do export:

```js
class GarbageCollector {
  constructor(heap, roots) {
    this.heap = heap;
    this.roots = roots;
  }

  *mark() {
    const stack = [...this.roots.toArray()];
    while (stack.length > 0) {
      const obj = stack.pop();
      if (obj.marked) continue;
      obj.marked = true;
      yield { phase: 'mark', current: obj };
      for (const ref of obj.references) {
        if (!ref.marked) stack.push(ref);
      }
    }
  }
}
```

Atualizar export:

```js
window.GC.GarbageCollector = GarbageCollector;
```

- [ ] **Step 4: Recarregar teste, verificar 19 PASS**

- [ ] **Step 5: Commit**

```bash
git add js/engine.js tests/engine.test.html
git commit -m "feat(engine): add GC mark phase (DFS with stack, handles cycles)"
```

---

## Task 6: GarbageCollector — sweep phase (TDD)

**Files:**
- Modify: `js/engine.js`
- Modify: `tests/engine.test.html`

- [ ] **Step 1: Adicionar testes da fase sweep**

Antes do `done()`:

```js
    test('GC.sweep: remove não-marcados', () => {
      const h = new Heap();
      const a = h.allocate('A');
      const b = h.allocate('B');
      a.marked = true;
      // b.marked = false (default)
      const r = new GCRoots();
      r.add(a);
      const gc = new GarbageCollector(h, r);
      [...gc.sweep()];
      assert(h.size() === 1, `esperava 1 sobrevivente, tem ${h.size()}`);
      assert(h.objects.has('obj_1'), 'A deveria sobreviver');
      assert(!h.objects.has('obj_2'), 'B deveria ter sido coletado');
    });

    test('GC.sweep: reseta flag marked dos sobreviventes', () => {
      const h = new Heap();
      const a = h.allocate('A');
      a.marked = true;
      const r = new GCRoots();
      r.add(a);
      const gc = new GarbageCollector(h, r);
      [...gc.sweep()];
      assert(a.marked === false, 'marked deveria ser resetada após sweep');
    });

    test('GC.sweep: yield evento por objeto com willCollect correto', () => {
      const h = new Heap();
      const a = h.allocate('A');
      const b = h.allocate('B');
      a.marked = true;
      const r = new GCRoots();
      r.add(a);
      const gc = new GarbageCollector(h, r);
      const events = [...gc.sweep()];
      assert(events.length === 2, `esperava 2 eventos, recebeu ${events.length}`);
      const aEvent = events.find(e => e.current.label === 'A');
      const bEvent = events.find(e => e.current.label === 'B');
      assert(aEvent.willCollect === false, 'A não deveria ser coletado');
      assert(bEvent.willCollect === true, 'B deveria ser coletado');
    });
```

- [ ] **Step 2: Recarregar teste, verificar 3 FAIL (sweep não existe)**

- [ ] **Step 3: Adicionar método sweep() em GarbageCollector**

Dentro da classe `GarbageCollector`, após `*mark()`:

```js
  *sweep() {
    const snapshot = this.heap.toArray();
    for (const obj of snapshot) {
      const willCollect = !obj.marked;
      yield { phase: 'sweep', current: obj, willCollect };
      if (willCollect) {
        this.heap.free(obj.id);
      } else {
        obj.marked = false;
      }
    }
  }
```

- [ ] **Step 4: Recarregar teste, verificar 22 PASS**

- [ ] **Step 5: Commit**

```bash
git add js/engine.js tests/engine.test.html
git commit -m "feat(engine): add GC sweep phase (frees unmarked, resets survivors)"
```

---

## Task 7: GarbageCollector.run() + cenários integrados (TDD)

**Files:**
- Modify: `js/engine.js`
- Modify: `tests/engine.test.html`

- [ ] **Step 1: Adicionar testes dos 4 cenários completos**

Antes do `done()`:

```js
    // Helpers
    function setupScenarioCadeia() {
      const h = new Heap();
      const a = h.allocate('A');
      const b = h.allocate('B');
      const c = h.allocate('C');
      h.link(a.id, b.id);
      h.link(b.id, c.id);
      const r = new GCRoots();
      r.add(a);
      return { h, r };
    }

    function setupScenarioCicloIsolado() {
      const h = new Heap();
      const a = h.allocate('A');
      const b = h.allocate('B');
      h.link(a.id, b.id);
      h.link(b.id, a.id);
      // sem root!
      const r = new GCRoots();
      return { h, r };
    }

    function setupScenarioIlha() {
      const h = new Heap();
      const a = h.allocate('A');           // alcançável via root
      const b = h.allocate('B');           // ilha
      const c = h.allocate('C');           // ilha
      h.link(b.id, c.id);
      h.link(c.id, b.id);
      const r = new GCRoots();
      r.add(a);
      return { h, r };
    }

    function setupScenarioDiamante() {
      const h = new Heap();
      const root1 = h.allocate('root1');
      const root2 = h.allocate('root2');
      const x = h.allocate('X');
      const y = h.allocate('Y');
      const z = h.allocate('Z');
      h.link(root1.id, x.id);
      h.link(root2.id, y.id);
      h.link(x.id, z.id);
      h.link(y.id, z.id);
      const r = new GCRoots();
      r.add(root1);
      r.add(root2);
      return { h, r };
    }

    test('GC.run: cenário cadeia — tudo sobrevive', () => {
      const { h, r } = setupScenarioCadeia();
      const gc = new GarbageCollector(h, r);
      [...gc.run()];
      assert(h.size() === 3, `esperava 3 sobreviventes, tem ${h.size()}`);
    });

    test('GC.run: cenário ciclo isolado — tudo coletado', () => {
      const { h, r } = setupScenarioCicloIsolado();
      const gc = new GarbageCollector(h, r);
      [...gc.run()];
      assert(h.size() === 0, `esperava heap vazio, tem ${h.size()}`);
    });

    test('GC.run: cenário ilha — só A sobrevive', () => {
      const { h, r } = setupScenarioIlha();
      const gc = new GarbageCollector(h, r);
      [...gc.run()];
      assert(h.size() === 1, `esperava 1 sobrevivente, tem ${h.size()}`);
      const sobreviventes = h.toArray().map(o => o.label);
      assert(sobreviventes[0] === 'A', `esperava A, foi ${sobreviventes[0]}`);
    });

    test('GC.run: cenário diamante — Z compartilhado sobrevive', () => {
      const { h, r } = setupScenarioDiamante();
      const gc = new GarbageCollector(h, r);
      [...gc.run()];
      assert(h.size() === 5, `esperava 5 sobreviventes, tem ${h.size()}`);
    });

    test('GC.run: emite eventos de mark seguidos de sweep', () => {
      const { h, r } = setupScenarioCadeia();
      const gc = new GarbageCollector(h, r);
      const events = [...gc.run()];
      const marks = events.filter(e => e.phase === 'mark');
      const sweeps = events.filter(e => e.phase === 'sweep');
      assert(marks.length === 3, `esperava 3 marks, recebeu ${marks.length}`);
      assert(sweeps.length === 3, `esperava 3 sweeps, recebeu ${sweeps.length}`);
      // marks vêm antes dos sweeps
      const lastMarkIdx = events.lastIndexOf(events.findLast(e => e.phase === 'mark'));
      const firstSweepIdx = events.findIndex(e => e.phase === 'sweep');
      assert(firstSweepIdx > marks.length - 1, 'sweep deveria vir após todos os marks');
    });
```

- [ ] **Step 2: Recarregar teste, verificar 5 FAIL (run não existe)**

- [ ] **Step 3: Adicionar método run() em GarbageCollector**

Dentro da classe `GarbageCollector`, após `*sweep()`:

```js
  *run() {
    yield* this.mark();
    yield* this.sweep();
  }
```

- [ ] **Step 4: Recarregar teste, verificar 27 PASS, 0 FAIL**

Expected: "27 passou, 0 falhou (27 total)" em verde. Esse é o engine completo.

- [ ] **Step 5: Commit**

```bash
git add js/engine.js tests/engine.test.html
git commit -m "feat(engine): add run() orchestrator + tests for 4 scenarios"
```

---

## Task 8: HTML + CSS skeleton

**Files:**
- Create: `index.html`
- Create: `css/style.css`

- [ ] **Step 1: Criar `index.html` com layout**

```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>GC Mark-and-Sweep — Simulador</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <header>
    <h1>Simulador de Garbage Collection — Mark-and-Sweep</h1>
    <p class="subtitle">PBL Compiladores — Gabriel Fontes Lima</p>
  </header>

  <section class="toolbar">
    <div class="toolbar-group">
      <button id="btn-alloc">+ Alocar</button>
      <button id="btn-link">→ Conectar</button>
      <button id="btn-unlink">✕ Desconectar</button>
      <button id="btn-toggle-root">★ Marcar Root</button>
    </div>
    <div class="toolbar-group">
      <button id="btn-step">▶ Próximo passo</button>
      <button id="btn-auto">⏵ Auto-run</button>
      <button id="btn-reset">↺ Reset</button>
    </div>
    <div class="toolbar-group">
      <span class="label">Cenários:</span>
      <button data-scenario="cadeia">Cadeia</button>
      <button data-scenario="ciclo">Ciclo isolado</button>
      <button data-scenario="ilha">Ilha</button>
      <button data-scenario="diamante">Diamante</button>
    </div>
  </section>

  <main>
    <section class="heap-view">
      <svg id="heap-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"></svg>
      <p id="hint" class="hint">Clique em "Cadeia" pra carregar um cenário.</p>
    </section>
    <aside class="log-panel">
      <h2>Log de execução</h2>
      <ol id="log"></ol>
    </aside>
  </main>

  <script src="js/engine.js"></script>
  <script src="js/view.js"></script>
  <script src="js/scenarios.js"></script>
  <script src="js/controls.js"></script>
  <script src="js/app.js"></script>
</body>
</html>
```

- [ ] **Step 2: Criar `css/style.css`**

```css
* { box-sizing: border-box; margin: 0; padding: 0; }

body {
  font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif;
  background: #1a1a1a;
  color: #eee;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

header {
  background: #252525;
  border-bottom: 1px solid #333;
  padding: 12px 20px;
}

header h1 {
  font-size: 18px;
  font-weight: 600;
  color: #f0f0f0;
}

header .subtitle {
  font-size: 13px;
  color: #999;
  margin-top: 2px;
}

.toolbar {
  background: #2a2a2a;
  border-bottom: 1px solid #333;
  padding: 10px 20px;
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  align-items: center;
}

.toolbar-group {
  display: flex;
  gap: 6px;
  align-items: center;
}

.toolbar .label {
  font-size: 13px;
  color: #888;
  margin-right: 6px;
}

button {
  background: #3a3a3a;
  color: #eee;
  border: 1px solid #4a4a4a;
  padding: 6px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
  font-family: inherit;
  transition: background 0.15s;
}

button:hover {
  background: #4a4a4a;
}

button:active {
  background: #2a2a2a;
}

button.active {
  background: #4ec9b0;
  color: #111;
  border-color: #4ec9b0;
}

main {
  display: flex;
  flex: 1;
  min-height: 0;
}

.heap-view {
  flex: 1;
  background: #1e1e1e;
  position: relative;
  padding: 16px;
}

#heap-svg {
  width: 100%;
  height: 100%;
  display: block;
}

.hint {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: #666;
  font-size: 14px;
  pointer-events: none;
}

.log-panel {
  width: 340px;
  background: #232323;
  border-left: 1px solid #333;
  padding: 16px;
  overflow-y: auto;
}

.log-panel h2 {
  font-size: 14px;
  font-weight: 600;
  color: #999;
  margin-bottom: 10px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

#log {
  list-style: none;
  font-family: ui-monospace, Consolas, monospace;
  font-size: 12px;
  line-height: 1.6;
}

#log li {
  padding: 2px 0;
  border-left: 2px solid transparent;
  padding-left: 8px;
}

#log li.mark { border-left-color: #4ec9b0; color: #9ee7d2; }
#log li.sweep-collect { border-left-color: #f48771; color: #f4a48b; }
#log li.sweep-survive { border-left-color: #888; color: #aaa; }
#log li.done { border-left-color: #dcdcaa; color: #f0f0a0; font-weight: bold; }

/* Estilos dos nós SVG */
.node circle {
  fill: #4a4a4a;
  stroke: #6a6a6a;
  stroke-width: 2;
  transition: fill 0.4s, stroke 0.4s;
}

.node.root circle {
  stroke: gold;
  stroke-width: 3;
}

.node.marking circle {
  fill: #4ec9b0;
  stroke: #6ee7d2;
  animation: pulse 0.6s ease-in-out;
}

.node.marked circle {
  fill: #2d9d83;
  stroke: #4ec9b0;
}

.node.sweeping circle {
  fill: #c94e4e;
  stroke: #f48771;
  animation: pulse 0.6s ease-in-out;
}

.node.collected circle {
  opacity: 0;
  transition: opacity 0.5s;
}

.node text {
  fill: #fff;
  font-size: 13px;
  font-family: ui-sans-serif, sans-serif;
  text-anchor: middle;
  dominant-baseline: middle;
  pointer-events: none;
}

.edge {
  stroke: #777;
  stroke-width: 1.5;
  fill: none;
  marker-end: url(#arrow);
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.15); }
}

.node {
  transform-box: fill-box;
  transform-origin: center;
}
```

- [ ] **Step 3: Criar stubs vazios pra view.js, scenarios.js, controls.js, app.js**

Pra a página não quebrar com 404s.

Criar `js/view.js`:
```js
'use strict';
// stub — implementado na Task 9
```

Criar `js/scenarios.js`:
```js
'use strict';
// stub — implementado na Task 13
```

Criar `js/controls.js`:
```js
'use strict';
// stub — implementado na Task 11
```

Criar `js/app.js`:
```js
'use strict';
// stub — implementado na Task 15
```

- [ ] **Step 4: Abrir `index.html` e verificar layout**

Comando: `start index.html`
Expected: página dark abre. Vê-se: header com título, toolbar com botões agrupados, área grande à esquerda com texto "Clique em 'Cadeia' pra carregar um cenário.", painel direito "Log de execução". Console sem erros.

- [ ] **Step 5: Commit**

```bash
git add index.html css/style.css js/view.js js/scenarios.js js/controls.js js/app.js
git commit -m "feat(ui): add HTML skeleton + dark theme CSS"
```

---

## Task 9: View — renderização SVG estática

**Files:**
- Modify: `js/view.js`

- [ ] **Step 1: Implementar `renderHeap()` em `js/view.js`**

Substituir conteúdo de `js/view.js`:

```js
'use strict';

const NODE_RADIUS = 28;
const GRID_COLS = 4;
const GRID_X_SPACING = 160;
const GRID_Y_SPACING = 130;
const GRID_X_OFFSET = 100;
const GRID_Y_OFFSET = 80;

function gridPosition(index) {
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  return {
    x: GRID_X_OFFSET + col * GRID_X_SPACING,
    y: GRID_Y_OFFSET + row * GRID_Y_SPACING,
  };
}

function ensureArrowMarker(svg) {
  if (svg.querySelector('#arrow')) return;
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  defs.innerHTML = `
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
            markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="#888"/>
    </marker>
  `;
  svg.appendChild(defs);
}

function renderHeap(svg, heap, roots, highlightId) {
  // Mantém defs, limpa o resto
  const defs = svg.querySelector('defs');
  svg.innerHTML = '';
  if (defs) svg.appendChild(defs); else ensureArrowMarker(svg);

  const objects = heap.toArray();

  // Assegura posição em todos
  objects.forEach((obj, i) => {
    if (!obj.position || (obj.position.x === 0 && obj.position.y === 0)) {
      obj.position = gridPosition(i);
    }
  });

  // Renderiza arestas primeiro (ficam atrás dos nós)
  for (const obj of objects) {
    for (const ref of obj.references) {
      drawEdge(svg, obj, ref);
    }
  }

  // Renderiza nós
  for (const obj of objects) {
    drawNode(svg, obj, roots.has(obj), obj.id === highlightId);
  }
}

function drawEdge(svg, from, to) {
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  // Encurta o final pra seta não ficar dentro do círculo
  const dx = to.position.x - from.position.x;
  const dy = to.position.y - from.position.y;
  const len = Math.sqrt(dx * dx + dy * dy);
  const ux = dx / len;
  const uy = dy / len;
  line.setAttribute('x1', from.position.x + ux * NODE_RADIUS);
  line.setAttribute('y1', from.position.y + uy * NODE_RADIUS);
  line.setAttribute('x2', to.position.x - ux * (NODE_RADIUS + 4));
  line.setAttribute('y2', to.position.y - uy * (NODE_RADIUS + 4));
  line.setAttribute('class', 'edge');
  svg.appendChild(line);
}

function drawNode(svg, obj, isRoot, isHighlighted) {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  const classes = ['node'];
  if (isRoot) classes.push('root');
  if (obj.marked) classes.push('marked');
  if (isHighlighted) classes.push('marking');
  g.setAttribute('class', classes.join(' '));
  g.setAttribute('transform', `translate(${obj.position.x}, ${obj.position.y})`);
  g.dataset.id = obj.id;

  const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  circle.setAttribute('r', NODE_RADIUS);
  g.appendChild(circle);

  const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  text.textContent = obj.label;
  g.appendChild(text);

  svg.appendChild(g);
}

// Expose
window.GCView = { renderHeap, gridPosition };
```

- [ ] **Step 2: Teste manual: chamar renderHeap do console**

Abrir `index.html`, abrir console (F12), executar:

```js
const heap = new GC.Heap();
const a = heap.allocate('A');
const b = heap.allocate('B');
heap.link(a.id, b.id);
const roots = new GC.GCRoots();
roots.add(a);
GCView.renderHeap(document.getElementById('heap-svg'), heap, roots);
document.getElementById('hint').style.display = 'none';
```

Expected: aparecem 2 círculos (A com borda dourada, B sem) conectados por uma seta de A pra B. Sem erros no console.

- [ ] **Step 3: Commit**

```bash
git add js/view.js
git commit -m "feat(view): add static SVG renderHeap with nodes and edges"
```

---

## Task 10: Scenarios module

**Files:**
- Modify: `js/scenarios.js`

- [ ] **Step 1: Implementar cenários em `js/scenarios.js`**

Substituir conteúdo:

```js
'use strict';

function scenarioCadeia(heap, roots) {
  const a = heap.allocate('A');
  const b = heap.allocate('B');
  const c = heap.allocate('C');
  heap.link(a.id, b.id);
  heap.link(b.id, c.id);
  roots.add(a);
}

function scenarioCicloIsolado(heap, roots) {
  const a = heap.allocate('A');
  const b = heap.allocate('B');
  heap.link(a.id, b.id);
  heap.link(b.id, a.id);
  // sem root — todos serão coletados
}

function scenarioIlha(heap, roots) {
  const a = heap.allocate('A');
  const b = heap.allocate('B');
  const c = heap.allocate('C');
  heap.link(b.id, c.id);
  heap.link(c.id, b.id);
  roots.add(a);
}

function scenarioDiamante(heap, roots) {
  const r1 = heap.allocate('root1');
  const r2 = heap.allocate('root2');
  const x = heap.allocate('X');
  const y = heap.allocate('Y');
  const z = heap.allocate('Z');
  heap.link(r1.id, x.id);
  heap.link(r2.id, y.id);
  heap.link(x.id, z.id);
  heap.link(y.id, z.id);
  roots.add(r1);
  roots.add(r2);
}

const SCENARIOS = {
  cadeia: scenarioCadeia,
  ciclo: scenarioCicloIsolado,
  ilha: scenarioIlha,
  diamante: scenarioDiamante,
};

window.GCScenarios = SCENARIOS;
```

- [ ] **Step 2: Teste manual no console**

```js
const h = new GC.Heap();
const r = new GC.GCRoots();
GCScenarios.diamante(h, r);
console.log('size:', h.size(), 'roots:', r.toArray().length);
// Expected: size: 5, roots: 2
```

- [ ] **Step 3: Commit**

```bash
git add js/scenarios.js
git commit -m "feat(scenarios): add 4 GC test scenarios (cadeia, ciclo, ilha, diamante)"
```

---

## Task 11: Controls — botões básicos e cenários

**Files:**
- Modify: `js/controls.js`

- [ ] **Step 1: Implementar controls.js**

Substituir conteúdo:

```js
'use strict';

class Controls {
  constructor(state, view, log) {
    this.state = state;     // { heap, roots, gc, runner } — gerenciado por app.js
    this.view = view;       // função: redesenha tudo
    this.log = log;         // função: log(msg, type)
    this.selectMode = null; // 'link-from' | 'link-to' | 'unlink-from' | 'unlink-to' | 'toggle-root'
    this.linkFromId = null;
    this.unlinkFromId = null;

    this.bind();
  }

  bind() {
    document.getElementById('btn-alloc').onclick = () => this.onAlloc();
    document.getElementById('btn-link').onclick = () => this.onLinkStart();
    document.getElementById('btn-unlink').onclick = () => this.onUnlinkStart();
    document.getElementById('btn-toggle-root').onclick = () => this.onToggleRootStart();
    document.getElementById('btn-reset').onclick = () => this.onReset();

    document.querySelectorAll('[data-scenario]').forEach(btn => {
      btn.onclick = () => this.onLoadScenario(btn.dataset.scenario);
    });

    // Cliques em nós são delegados no SVG
    document.getElementById('heap-svg').addEventListener('click', (e) => {
      const nodeG = e.target.closest('.node');
      if (!nodeG) return;
      this.onNodeClick(nodeG.dataset.id);
    });
  }

  onAlloc() {
    const label = prompt('Rótulo do novo objeto:', `obj${this.state.heap.size() + 1}`);
    if (!label) return;
    this.state.heap.allocate(label);
    this.log(`[ALLOC] novo objeto "${label}"`, 'mark');
    this.view();
  }

  onLinkStart() {
    this.selectMode = 'link-from';
    this.linkFromId = null;
    this.log('[LINK] clique no nó de origem', 'mark');
  }

  onUnlinkStart() {
    this.selectMode = 'unlink-from';
    this.unlinkFromId = null;
    this.log('[UNLINK] clique no nó de origem', 'mark');
  }

  onToggleRootStart() {
    this.selectMode = 'toggle-root';
    this.log('[ROOT] clique no nó pra marcar/desmarcar como root', 'mark');
  }

  onNodeClick(id) {
    const obj = this.state.heap.objects.get(id);
    if (!obj) return;

    if (this.selectMode === 'link-from') {
      this.linkFromId = id;
      this.selectMode = 'link-to';
      this.log(`[LINK] origem: ${obj.label}. Clique no destino.`, 'mark');
      return;
    }

    if (this.selectMode === 'link-to') {
      this.state.heap.link(this.linkFromId, id);
      const fromLbl = this.state.heap.objects.get(this.linkFromId).label;
      this.log(`[LINK] ${fromLbl} → ${obj.label}`, 'mark');
      this.selectMode = null;
      this.view();
      return;
    }

    if (this.selectMode === 'unlink-from') {
      this.unlinkFromId = id;
      this.selectMode = 'unlink-to';
      this.log(`[UNLINK] origem: ${obj.label}. Clique no destino a remover.`, 'mark');
      return;
    }

    if (this.selectMode === 'unlink-to') {
      this.state.heap.unlink(this.unlinkFromId, id);
      const fromLbl = this.state.heap.objects.get(this.unlinkFromId).label;
      this.log(`[UNLINK] ${fromLbl} ✕ ${obj.label}`, 'mark');
      this.selectMode = null;
      this.view();
      return;
    }

    if (this.selectMode === 'toggle-root') {
      if (this.state.roots.has(obj)) {
        this.state.roots.remove(obj);
        this.log(`[ROOT] ${obj.label} removido das roots`, 'mark');
      } else {
        this.state.roots.add(obj);
        this.log(`[ROOT] ${obj.label} agora é root`, 'mark');
      }
      this.selectMode = null;
      this.view();
      return;
    }
  }

  onReset() {
    this.state.heap = new GC.Heap();
    this.state.roots = new GC.GCRoots();
    this.state.gc = null;
    this.state.runner = null;
    this.selectMode = null;
    document.getElementById('log').innerHTML = '';
    this.log('[RESET] heap limpo', 'done');
    this.view();
    document.getElementById('hint').style.display = '';
  }

  onLoadScenario(name) {
    this.onReset();
    const fn = window.GCScenarios[name];
    if (!fn) return;
    fn(this.state.heap, this.state.roots);
    this.log(`[CENÁRIO] ${name} carregado (${this.state.heap.size()} objetos)`, 'done');
    document.getElementById('hint').style.display = 'none';
    this.view();
  }
}

window.GCControls = Controls;
```

- [ ] **Step 2: Commit (controls será testado junto com app.js na Task 13)**

```bash
git add js/controls.js
git commit -m "feat(controls): add button handlers for alloc/link/unlink/root/reset/scenarios"
```

---

## Task 12: App.js — bootstrap (sem step/auto-run ainda)

**Files:**
- Modify: `js/app.js`

- [ ] **Step 1: Implementar bootstrap básico**

Substituir conteúdo:

```js
'use strict';

(function main() {
  const state = {
    heap: new GC.Heap(),
    roots: new GC.GCRoots(),
    gc: null,
    runner: null,        // iterator vivo durante step/auto-run
    highlightId: null,
  };

  const svg = document.getElementById('heap-svg');
  const logEl = document.getElementById('log');

  function log(msg, type = '') {
    const li = document.createElement('li');
    li.textContent = msg;
    if (type) li.className = type;
    logEl.appendChild(li);
    logEl.scrollTop = logEl.scrollHeight;
  }

  function render() {
    window.GCView.renderHeap(svg, state.heap, state.roots, state.highlightId);
  }

  const controls = new window.GCControls(state, render, log);
  // Expose pra debugging no console
  window.__state = state;

  render();
  log('Pronto. Carregue um cenário ou crie objetos manualmente.', 'done');
})();
```

- [ ] **Step 2: Abrir `index.html` no browser**

Comando: `start index.html`

Testar:
1. Clicar "Cadeia" → 3 nós aparecem (A→B→C), A com borda dourada.
2. Clicar "Ciclo isolado" → 2 nós com seta de ida e volta, nenhum dourado.
3. Clicar "Ilha" → 3 nós, A dourado isolado, B↔C separados.
4. Clicar "Diamante" → 5 nós, root1 e root2 dourados.
5. Clicar "+ Alocar", digitar "teste" → novo nó aparece.
6. Clicar "→ Conectar", clicar 2 nós → seta criada entre eles.
7. Clicar "↺ Reset" → tudo limpa.

Expected: tudo funciona, log à direita registra cada ação. Console sem erros.

- [ ] **Step 3: Commit**

```bash
git add js/app.js
git commit -m "feat(app): bootstrap heap/view/controls integration"
```

---

## Task 13: Step / Auto-run / GC execution

**Files:**
- Modify: `js/app.js`
- Modify: `js/controls.js` (adicionar bind dos botões step/auto)

- [ ] **Step 1: Adicionar lógica de step/auto em `app.js`**

REESCREVER `js/app.js` (substituir conteúdo inteiro):

```js
'use strict';

(function main() {
  const state = {
    heap: new GC.Heap(),
    roots: new GC.GCRoots(),
    gc: null,
    runner: null,
    highlightId: null,
    autoTimer: null,
  };

  const svg = document.getElementById('heap-svg');
  const logEl = document.getElementById('log');

  function log(msg, type = '') {
    const li = document.createElement('li');
    li.textContent = msg;
    if (type) li.className = type;
    logEl.appendChild(li);
    logEl.scrollTop = logEl.scrollHeight;
  }

  function render() {
    window.GCView.renderHeap(svg, state.heap, state.roots, state.highlightId);
  }

  function ensureRunner() {
    if (!state.runner) {
      state.gc = new GC.GarbageCollector(state.heap, state.roots);
      state.runner = state.gc.run();
      log('[GC] iniciando ciclo de coleta', 'done');
    }
  }

  function applyEvent(evt) {
    state.highlightId = evt.current.id;
    if (evt.phase === 'mark') {
      log(`[MARK]  ${evt.current.label} (${evt.current.id})`, 'mark');
    } else if (evt.phase === 'sweep') {
      if (evt.willCollect) {
        log(`[SWEEP] ${evt.current.label} (${evt.current.id}) → coletado`, 'sweep-collect');
      } else {
        log(`[SWEEP] ${evt.current.label} (${evt.current.id}) → sobreviveu`, 'sweep-survive');
      }
    }
    render();
  }

  function step() {
    ensureRunner();
    const { value, done } = state.runner.next();
    if (done) {
      finish();
      return false;
    }
    applyEvent(value);
    return true;
  }

  function finish() {
    log(`[DONE] ciclo completo. ${state.heap.size()} sobreviveram.`, 'done');
    state.runner = null;
    state.gc = null;
    state.highlightId = null;
    render();
    if (state.autoTimer) {
      clearInterval(state.autoTimer);
      state.autoTimer = null;
      document.getElementById('btn-auto').classList.remove('active');
    }
  }

  function toggleAuto() {
    if (state.autoTimer) {
      clearInterval(state.autoTimer);
      state.autoTimer = null;
      document.getElementById('btn-auto').classList.remove('active');
      log('[AUTO] pausado', 'done');
      return;
    }
    document.getElementById('btn-auto').classList.add('active');
    log('[AUTO] rodando — 1 passo por 600ms', 'done');
    state.autoTimer = setInterval(() => {
      const ok = step();
      if (!ok && state.autoTimer) {
        clearInterval(state.autoTimer);
        state.autoTimer = null;
        document.getElementById('btn-auto').classList.remove('active');
      }
    }, 600);
  }

  // Bind dos botões de execução
  document.getElementById('btn-step').onclick = step;
  document.getElementById('btn-auto').onclick = toggleAuto;

  const controls = new window.GCControls(state, render, log);
  window.__state = state;

  render();
  log('Pronto. Carregue um cenário ou crie objetos manualmente.', 'done');
})();
```

- [ ] **Step 2: Verificar que controls.onReset também para o auto-timer**

Abrir `js/controls.js`, localizar `onReset()`. Modificar pra parar o timer e limpar runner. Substituir:

```js
  onReset() {
    this.state.heap = new GC.Heap();
    this.state.roots = new GC.GCRoots();
    this.state.gc = null;
    this.state.runner = null;
    this.selectMode = null;
    document.getElementById('log').innerHTML = '';
    this.log('[RESET] heap limpo', 'done');
    this.view();
    document.getElementById('hint').style.display = '';
  }
```

por:

```js
  onReset() {
    if (this.state.autoTimer) {
      clearInterval(this.state.autoTimer);
      this.state.autoTimer = null;
      const btn = document.getElementById('btn-auto');
      if (btn) btn.classList.remove('active');
    }
    this.state.heap = new GC.Heap();
    this.state.roots = new GC.GCRoots();
    this.state.gc = null;
    this.state.runner = null;
    this.state.highlightId = null;
    this.selectMode = null;
    document.getElementById('log').innerHTML = '';
    this.log('[RESET] heap limpo', 'done');
    this.view();
    document.getElementById('hint').style.display = '';
  }
```

- [ ] **Step 3: Teste manual completo no browser**

Abrir `index.html` (refresh forçado com Ctrl+F5).

Roteiro:
1. Clicar "Ciclo isolado" → 2 nós sem root aparecem.
2. Clicar "▶ Próximo passo" → log mostra `[GC] iniciando...`. Como não há roots, nada acontece no mark.
3. Clicar "▶ Próximo passo" várias vezes → fase sweep marca A vermelho (some), depois B vermelho (some).
4. Após sweep completo → log mostra `[DONE] 0 sobreviveram`.
5. Clicar "↺ Reset", depois "Diamante" → 5 nós com 2 dourados.
6. Clicar "⏵ Auto-run" → animação roda sozinha, todos os 5 ficam verdes (marcados), depois sweep não coleta nada, log final `5 sobreviveram`.
7. Clicar "Ilha" → 3 nós. "⏵ Auto-run" → A fica verde (marcado), B e C ficam vermelhos e somem. Log final `1 sobreviveu`.

Expected: todos os cenários funcionam visualmente. Console sem erros.

- [ ] **Step 4: Commit**

```bash
git add js/app.js js/controls.js
git commit -m "feat(app): add step/auto-run controls for GC execution with animation"
```

---

## Task 14: View — destacar nó atual com classes corretas

**Files:**
- Modify: `js/view.js`

Problema atual: a classe `marking` é aplicada via `isHighlighted`, mas durante a fase sweep o highlight deveria ser `sweeping`, não `marking`. Precisa do "phase" no render.

- [ ] **Step 1: Modificar `renderHeap` pra aceitar fase do highlight**

Em `js/view.js`, substituir a função `renderHeap` e `drawNode`:

```js
function renderHeap(svg, heap, roots, highlightId, highlightPhase) {
  // Mantém defs, limpa o resto
  const defs = svg.querySelector('defs');
  svg.innerHTML = '';
  if (defs) svg.appendChild(defs); else ensureArrowMarker(svg);

  const objects = heap.toArray();

  objects.forEach((obj, i) => {
    if (!obj.position || (obj.position.x === 0 && obj.position.y === 0)) {
      obj.position = gridPosition(i);
    }
  });

  for (const obj of objects) {
    for (const ref of obj.references) {
      drawEdge(svg, obj, ref);
    }
  }

  for (const obj of objects) {
    const isHighlighted = obj.id === highlightId;
    drawNode(svg, obj, roots.has(obj), isHighlighted, highlightPhase);
  }
}

function drawNode(svg, obj, isRoot, isHighlighted, highlightPhase) {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  const classes = ['node'];
  if (isRoot) classes.push('root');
  if (obj.marked) classes.push('marked');
  if (isHighlighted) {
    if (highlightPhase === 'sweep') classes.push('sweeping');
    else classes.push('marking');
  }
  g.setAttribute('class', classes.join(' '));
  g.setAttribute('transform', `translate(${obj.position.x}, ${obj.position.y})`);
  g.dataset.id = obj.id;

  const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  circle.setAttribute('r', NODE_RADIUS);
  g.appendChild(circle);

  const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  text.textContent = obj.label;
  g.appendChild(text);

  svg.appendChild(g);
}
```

- [ ] **Step 2: Atualizar `app.js` pra passar a fase no render**

Em `js/app.js`, modificar a função `render`:

Substituir:
```js
  function render() {
    window.GCView.renderHeap(svg, state.heap, state.roots, state.highlightId);
  }
```

Por:
```js
  function render() {
    window.GCView.renderHeap(svg, state.heap, state.roots, state.highlightId, state.highlightPhase);
  }
```

E em `applyEvent`, atualizar `state.highlightPhase`:

Substituir:
```js
  function applyEvent(evt) {
    state.highlightId = evt.current.id;
```

Por:
```js
  function applyEvent(evt) {
    state.highlightId = evt.current.id;
    state.highlightPhase = evt.phase;
```

E em `finish`, limpar:

Substituir:
```js
    state.highlightId = null;
```

Por:
```js
    state.highlightId = null;
    state.highlightPhase = null;
```

- [ ] **Step 3: Teste manual: cenário Ilha**

Refresh `index.html`. Carregar "Ilha", clicar "⏵ Auto-run".

Expected: durante mark, A pulsa verde. Durante sweep, A não destaca (já marcado verde sólido), B e C pulsam vermelho e somem.

- [ ] **Step 4: Commit**

```bash
git add js/view.js js/app.js
git commit -m "feat(view): differentiate mark vs sweep highlight phases"
```

---

## Task 15: README.md

**Files:**
- Create: `README.md`

- [ ] **Step 1: Criar `README.md`**

```markdown
# Simulador de Garbage Collection — Mark-and-Sweep

**PBL Compiladores — Tema #5**
Autor: Gabriel Fontes Lima

Simulador interativo do algoritmo Mark-and-Sweep com visualização SVG animada. Permite alocar objetos no heap, criar referências entre eles, marcar raízes (roots) e executar o GC passo-a-passo ou em modo automático.

## Como executar

**Não precisa instalar nada.** Não há build step, dependências ou servidor.

### Windows (PowerShell)
```powershell
start index.html
```

### macOS
```bash
open index.html
```

### Linux
```bash
xdg-open index.html
```

Ou simplesmente clique duas vezes no `index.html`.

**Browsers suportados:** Chrome, Firefox ou Edge versões recentes (precisa de suporte a `<script type="text/javascript">` clássico, classes ES2020 e generators — tudo disponível desde 2020).

## Como rodar os testes

Abrir `tests/engine.test.html` no browser. A página executa 27 testes do engine puro e mostra "X passou, Y falhou" no final.

```powershell
start tests/engine.test.html
```

## Cenários pré-prontos

Clique em qualquer um dos botões abaixo da toolbar pra carregar:

| Cenário | Setup | Resultado após GC | O que demonstra |
|---|---|---|---|
| **Cadeia** | `root → A → B → C` | Tudo sobrevive | Caminho linear de alcançabilidade |
| **Ciclo isolado** | `A ↔ B` (sem root) | A e B coletados | Mark-and-sweep coleta ciclos (≠ refcount) |
| **Ilha** | `root → A`; à parte `B ↔ C` | A sobrevive; B e C coletados | Componente desconectado das roots |
| **Diamante** | `root1 → X → Z`; `root2 → Y → Z` | Todos sobrevivem | Múltiplos caminhos, nó compartilhado |

## Controles manuais

- **+ Alocar** — cria novo objeto (você escolhe o rótulo)
- **→ Conectar** — clique no botão, depois no nó origem, depois no destino
- **✕ Desconectar** — análogo
- **★ Marcar Root** — clique no botão, depois num nó pra adicioná-lo/removê-lo das roots
- **▶ Próximo passo** — executa um único yield do GC (didático)
- **⏵ Auto-run** — roda o ciclo todo automaticamente (1 passo a cada 600ms)
- **↺ Reset** — limpa tudo

## Estrutura do projeto

```
gc-mark-sweep/
├── index.html              # Página principal
├── css/style.css           # Tema dark + animações
├── js/
│   ├── engine.js           # Classes do GC (HeapObject, Heap, GCRoots, GarbageCollector)
│   ├── view.js             # Renderização SVG
│   ├── controls.js         # Handlers dos botões
│   ├── scenarios.js        # 4 cenários pré-prontos
│   └── app.js              # Bootstrap
├── tests/engine.test.html  # Testes do engine (27 asserções)
└── docs/
    ├── superpowers/        # Spec e plano de implementação
    └── relatorio.pdf       # Relatório técnico
```

## Algoritmo (resumo)

**Mark phase** (DFS com pilha):
```
stack ← [...roots]
while stack not empty:
  obj ← stack.pop()
  if obj.marked: continue
  obj.marked ← true
  for ref in obj.references:
    if !ref.marked: stack.push(ref)
```

**Sweep phase**:
```
for obj in heap:
  if !obj.marked: heap.free(obj)
  else: obj.marked ← false  # reset pra próximo ciclo
```

Os métodos `mark()`, `sweep()` e `run()` são generators (`function*`) — cada `yield` é "um passo" da animação. Permite controlar a velocidade pelo UI sem alterar o algoritmo.
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: add README with setup, scenarios and algorithm summary"
```

---

## Task 16: Verificação manual completa dos 4 cenários (screenshots)

**Files:**
- Create: `docs/screenshots/` (várias .png)

- [ ] **Step 1: Criar pasta de screenshots**

```bash
mkdir -p docs/screenshots
```

- [ ] **Step 2: Capturar screenshots de cada cenário (antes/depois)**

Pra cada cenário, abrir `index.html`, carregar, capturar com `Win + Shift + S` (Snipping Tool) ou Print Screen:

1. **Cadeia — antes**: carregar cenário, screenshot. Salvar como `docs/screenshots/01-cadeia-antes.png`.
2. **Cadeia — depois**: clicar "⏵ Auto-run", aguardar finalizar, screenshot. Salvar como `docs/screenshots/02-cadeia-depois.png`.
3. **Ciclo — antes / depois**: idem. Salvar como `03-ciclo-antes.png`, `04-ciclo-depois.png`.
4. **Ilha — antes / depois**: idem. Salvar como `05-ilha-antes.png`, `06-ilha-depois.png`.
5. **Diamante — antes / depois**: idem. Salvar como `07-diamante-antes.png`, `08-diamante-depois.png`.

Também capturar o log textual em cada caso (basta abranger a coluna direita no screenshot).

Expected: 8 PNGs em `docs/screenshots/`.

- [ ] **Step 3: Capturar screenshot da página de testes (27 PASS)**

Abrir `tests/engine.test.html`, screenshot. Salvar como `docs/screenshots/09-testes-pass.png`.

- [ ] **Step 4: Commit**

```bash
git add docs/screenshots
git commit -m "docs: add screenshots of 4 scenarios (before/after) + test results"
```

---

## Task 17: Relatório técnico (markdown + PDF)

**Files:**
- Create: `docs/relatorio.md`
- Create: `docs/relatorio.pdf`

- [ ] **Step 1: Escrever `docs/relatorio.md`**

```markdown
# Relatório Técnico — Simulador Mark-and-Sweep (GC)

**Avaliação Prática PBL — Compiladores**
**Aluno:** Gabriel Fontes Lima
**Tema escolhido:** Opção #5 — Simulador Mark-and-Sweep (Garbage Collection)
**Data:** Junho de 2026

---

## Introdução

Garbage Collection (GC) é o processo automático de identificar e liberar regiões de memória que um programa em execução não utiliza mais. Esse mecanismo libera o programador da responsabilidade de gerenciar manualmente a vida dos objetos no heap, eliminando classes inteiras de bugs (use-after-free, double-free, vazamento de memória por esquecimento) ao custo de overhead de execução.

GC é parte fundamental do runtime de linguagens modernas como Java (HotSpot, G1), JavaScript (V8, SpiderMonkey), Python (CPython usa refcount + cycle collector), C# (CLR), Go (concurrent tri-color) e várias outras. Em compiladores, o tema é tratado tanto no backend (geração de barreiras de escrita, root scanning) quanto no design da linguagem (semântica de referências, weak refs).

O **algoritmo Mark-and-Sweep**, proposto por John McCarthy em 1960 no contexto do Lisp original, opera em dois passos:

1. **Mark** — partindo das raízes (variáveis globais, stack, registradores) marca-se recursivamente todos os objetos alcançáveis.
2. **Sweep** — varre-se o heap inteiro e libera-se os objetos não-marcados.

Sua principal vantagem sobre **Reference Counting** é a capacidade de coletar **ciclos**: se dois objetos só se referenciam entre si (sem nenhuma raiz apontando), refcount mantém ambos vivos para sempre. Mark-and-sweep, ao não conseguir alcançá-los a partir das raízes, os recolhe corretamente.

Este projeto implementa um simulador interativo do algoritmo, com visualização gráfica do heap, das raízes e das referências, permitindo executar o GC passo-a-passo ou em modo automático sobre 4 cenários pedagógicos.

---

## Metodologia de Implementação

### Decisões de arquitetura

O projeto foi implementado em **JavaScript puro (ES2020+)** com **SVG inline** para visualização, sem qualquer dependência externa ou build step. A motivação foi tornar a execução trivial: o avaliador abre `index.html` no browser e o simulador funciona — sem `npm install`, sem servidor.

A estrutura de arquivos separa estritamente **engine** (algoritmo) de **view** (renderização):

```
gc-mark-sweep/
├── js/
│   ├── engine.js     — Classes do GC. Não conhece DOM nem SVG.
│   ├── view.js       — Renderização SVG. Recebe estado do engine.
│   ├── controls.js   — Handlers da UI.
│   ├── scenarios.js  — 4 cenários pré-prontos.
│   └── app.js        — Bootstrap, liga tudo.
├── tests/engine.test.html  — 27 asserções sobre o engine puro.
└── index.html        — Página principal.
```

Essa separação permite testar o algoritmo isoladamente (a página de testes carrega apenas `engine.js`, sem UI) e descrever o núcleo teórico no relatório sem mistura com código de apresentação.

### Estruturas de dados

O engine define quatro classes principais em `js/engine.js`:

```js
class HeapObject {
  id;             // string única, ex: "obj_3"
  label;          // rótulo legível, ex: "user"
  references;     // Array<HeapObject>
  marked;         // boolean
  position;       // { x, y } pra renderização
}

class Heap {
  objects;        // Map<id, HeapObject> — o "espaço de memória"
  allocate(label) / free(id) / link(from, to) / unlink(from, to) / size() / toArray()
}

class GCRoots {
  roots;          // Set<HeapObject> — simula stack/globals
  add() / remove() / has() / toArray()
}

class GarbageCollector {
  constructor(heap, roots)
  *mark()         // generator — yield a cada nó marcado
  *sweep()        // generator — yield a cada decisão de varredura
  *run()          // mark depois sweep
}
```

**Por que `Map` no Heap**: lookup O(1) por ID e iteração ordenada de inserção. **Por que `Set` em GCRoots**: garante sem duplicatas com lookup O(1).

**Por que generators (`function*`)** nos métodos do GC: cada `yield` representa um "passo" da animação. A view consome `gc.run().next()` quando o usuário clica "Próximo passo", ou em `setInterval` no modo "Auto-run". O algoritmo permanece simples e linear no código, mas é pausável e controlável externamente.

### Algoritmo

#### Mark phase — DFS iterativa com pilha (Array)

```
stack ← [...roots.toArray()]
enquanto stack não vazia:
  obj ← stack.pop()
  se obj.marked: continue
  obj.marked ← true
  yield { phase: 'mark', current: obj }
  para cada ref em obj.references:
    se !ref.marked: stack.push(ref)
```

A pilha aqui é literalmente um `Array` JavaScript usado com `push`/`pop` (rubrica 3.1 — "Arrays como Pilha"). Iterativa por dois motivos:

1. Evita stack overflow do JS em heaps grandes ou com cadeias longas.
2. O `yield` no meio do loop quebra naturalmente: cada passo é um pop + marca + push dos vizinhos.

O check `if (obj.marked) continue` antes de marcar é o que previne loops em ciclos — se A aponta pra B e B aponta pra A, ao chegar em A pela segunda via, ele já está marcado e a função pula.

#### Sweep phase

```
para cada obj em heap.toArray():
  willCollect ← !obj.marked
  yield { phase: 'sweep', current: obj, willCollect }
  se willCollect: heap.free(obj.id)
  senão: obj.marked ← false   # reset pra próximo ciclo
```

O `toArray()` retorna um snapshot — fundamental pra poder modificar o `Map` durante a iteração (`heap.free()` deleta do `Map.objects`).

A flag `marked` dos sobreviventes é resetada no próprio sweep. Isso evita uma terceira passada e mantém o invariante: ao final de `run()`, todos os objetos vivos têm `marked === false`.

### Visualização

A view renderiza o heap como um grafo dirigido em SVG:

- **Círculos** representam objetos. Posição em grid (linha + coluna calculadas a partir do índice de inserção). Posição fixa após a criação.
- **Setas** representam referências (`<marker>` SVG nativo pra ponta de seta).
- **Cores** mudam ao vivo conforme o algoritmo progride:
  - Cinza-claro: não-marcado
  - Borda dourada: root (sempre)
  - Verde pulsante: sendo marcado AGORA
  - Verde sólido: já marcado
  - Vermelho pulsante: sendo varrido (não-marcado)
  - Fade-out: coletado

Animações via CSS transitions sobre atributos SVG, sem bibliotecas.

### Testes

`tests/engine.test.html` é uma página HTML que:

1. Importa `engine.js` via `<script>`.
2. Define `assert(cond, msg)` e `test(name, fn)` à mão (sem framework).
3. Executa 27 asserções cobrindo todas as classes e os 4 cenários integrados.
4. Imprime PASS (verde) / FAIL (vermelho) por teste, com sumário no final.

A página é totalmente standalone — basta abrir no browser.

---

## Casos de Teste

Cada cenário tem um botão dedicado que limpa o heap e popula o estado inicial. A seguir, screenshots "antes" do GC, "depois" do GC, e o trecho relevante do log textual.

### Cenário 1 — Cadeia simples

**Setup:** `root → A → B → C`
**Esperado:** Todos os 3 objetos sobrevivem.
**Demonstra:** Caminho linear de alcançabilidade — o GC marca transitivamente todos os descendentes de uma raiz.

![Cadeia — antes do GC](screenshots/01-cadeia-antes.png)
![Cadeia — depois do GC](screenshots/02-cadeia-depois.png)

Log:
```
[MARK]  A (obj_1)
[MARK]  B (obj_2)
[MARK]  C (obj_3)
[SWEEP] A → sobreviveu
[SWEEP] B → sobreviveu
[SWEEP] C → sobreviveu
[DONE]  3 sobreviveram, 0 coletados.
```

### Cenário 2 — Ciclo isolado

**Setup:** `A ↔ B` — A e B referenciam-se mutuamente, **sem nenhuma raiz** apontando pra eles.
**Esperado:** Ambos coletados.
**Demonstra:** A **principal vantagem do mark-and-sweep sobre reference counting**. Em refcount, ambos teriam refcount 1 (um do outro) e nunca seriam liberados. Em mark-and-sweep, como nenhum é alcançável a partir das raízes, ambos são corretamente identificados como lixo.

![Ciclo isolado — antes](screenshots/03-ciclo-antes.png)
![Ciclo isolado — depois](screenshots/04-ciclo-depois.png)

Log:
```
[SWEEP] A → coletado
[SWEEP] B → coletado
[DONE]  0 sobreviveram, 2 coletados.
```

(Fase mark não emite nada — não há roots.)

### Cenário 3 — Ilha desconectada

**Setup:** `root → A`; à parte: `B ↔ C` (sem ligação com root).
**Esperado:** A sobrevive; B e C são coletados.
**Demonstra:** Componentes desconectados das raízes são detectados, mesmo formando um sub-grafo internamente válido (B ↔ C é uma "ilha" cíclica, análoga ao cenário 2 dentro de um heap maior).

![Ilha — antes](screenshots/05-ilha-antes.png)
![Ilha — depois](screenshots/06-ilha-depois.png)

Log:
```
[MARK]  A (obj_1)
[SWEEP] A → sobreviveu
[SWEEP] B → coletado
[SWEEP] C → coletado
[DONE]  1 sobreviveu, 2 coletados.
```

### Cenário 4 — Diamante compartilhado

**Setup:** `root1 → X → Z`; `root2 → Y → Z` — Z é alcançável por dois caminhos.
**Esperado:** Todos os 5 objetos sobrevivem; Z não é marcado/processado em duplicidade.
**Demonstra:** Robustez do mark phase com múltiplos caminhos pra mesmo nó — o check `if (obj.marked) continue` impede que Z seja processado duas vezes.

![Diamante — antes](screenshots/07-diamante-antes.png)
![Diamante — depois](screenshots/08-diamante-depois.png)

Log:
```
[MARK]  root1 (obj_1)
[MARK]  X (obj_3)
[MARK]  Z (obj_5)
[MARK]  root2 (obj_2)
[MARK]  Y (obj_4)
[SWEEP] root1 → sobreviveu
[SWEEP] root2 → sobreviveu
[SWEEP] X → sobreviveu
[SWEEP] Y → sobreviveu
[SWEEP] Z → sobreviveu
[DONE]  5 sobreviveram, 0 coletados.
```

### Resultado dos testes automatizados

Os 27 testes em `tests/engine.test.html` cobrem:

- 3 testes da classe `HeapObject`
- 8 testes da classe `Heap`
- 4 testes da classe `GCRoots`
- 4 testes do `mark` phase
- 3 testes do `sweep` phase
- 5 testes de `run()` nos 4 cenários acima

![Resultado dos testes](screenshots/09-testes-pass.png)

Todos passam — confirmando que o engine atende às propriedades esperadas independentemente da UI.

---

## Conclusão

O projeto demonstra de forma visual e didática o algoritmo Mark-and-Sweep, com destaque para a capacidade de coletar **ciclos isolados** — propriedade que diferencia o algoritmo de abordagens baseadas em reference counting puro. A separação engine/view permitiu manter o núcleo teórico claro e testável (27 asserções, todas passando), enquanto a UI fornece intuição visual sobre o comportamento do GC em diferentes topologias de heap.

Repositório: [https://github.com/Gabrielfontesl/gc-mark-sweep](https://github.com/Gabrielfontesl/gc-mark-sweep) *(criado após a entrega local)*
```

- [ ] **Step 2: Gerar PDF a partir do markdown**

**Opção A — `pandoc` (se disponível):**

```powershell
cd C:\Users\razoz\Documents\Playground\gc-mark-sweep\docs
pandoc relatorio.md -o relatorio.pdf --pdf-engine=xelatex --variable=geometry:margin=2cm
```

Se der erro de `xelatex`, tentar `--pdf-engine=wkhtmltopdf` ou `--pdf-engine=weasyprint`.

**Opção B — fallback: imprimir como PDF no browser:**

1. Abrir `docs/relatorio.md` num viewer de markdown (ex: VSCode com preview).
2. Ou converter pra HTML primeiro: `pandoc relatorio.md -o relatorio.html --standalone`.
3. Abrir o HTML no browser.
4. Ctrl+P → Destino: "Salvar como PDF" → Salvar como `docs/relatorio.pdf`.

**Opção C — VSCode extensão "Markdown PDF":**

1. Abrir `relatorio.md` no VSCode.
2. Botão direito → "Markdown PDF: Export (pdf)".

Verificar que o PDF gerado tem:
- Os 3 headers exatos: `Introdução`, `Metodologia de Implementação`, `Casos de Teste` (rubrica 4.1).
- As 9 screenshots renderizadas (rubrica 4.2).

- [ ] **Step 3: Commit**

```bash
cd /c/Users/razoz/Documents/Playground/gc-mark-sweep
git add docs/relatorio.md docs/relatorio.pdf
git commit -m "docs: add technical report (markdown + PDF) with 3 required sections"
```

---

## Task 18: Verificação final + push pro GitHub

**Files:** N/A

- [ ] **Step 1: Rodar suite completa de testes**

Abrir `tests/engine.test.html`. Verificar "27 passou, 0 falhou".

- [ ] **Step 2: Testar todos os 4 cenários no `index.html`**

Pra cada cenário (cadeia, ciclo, ilha, diamante):
- Clicar no botão do cenário.
- Clicar "⏵ Auto-run".
- Verificar resultado final no log:
  - Cadeia: 3 sobreviveram, 0 coletados
  - Ciclo: 0 sobreviveram, 2 coletados
  - Ilha: 1 sobreviveu, 2 coletados
  - Diamante: 5 sobreviveram, 0 coletados

- [ ] **Step 3: Verificar checklist da rubrica**

Cobrir os 80 pontos:

- [ ] 1.1 (5pts) — README.md presente, código na raiz ✓
- [ ] 1.2 (5pts) — Relatório em PDF em `docs/relatorio.pdf` ✓
- [ ] 2.1 (10pts) — Código executa sem erros (abrir index.html, sem console errors) ✓
- [ ] 2.2 (10pts) — README tem comandos exatos (`start index.html`) ✓
- [ ] 3.1 (15pts) — Classes HeapObject/Heap/GCRoots/GarbageCollector + Array-como-pilha no mark ✓
- [ ] 3.2 (15pts) — Saída: visualização + log textual com cada passo ✓
- [ ] 4.1 (10pts) — Headers exatos no PDF: "Introdução", "Metodologia de Implementação", "Casos de Teste" ✓
- [ ] 4.2 (10pts) — Screenshots/logs dos 4 cenários no PDF ✓

Total: 80/80.

- [ ] **Step 4: Criar repositório GitHub e subir**

```bash
cd /c/Users/razoz/Documents/Playground/gc-mark-sweep
gh repo create gc-mark-sweep --public --source=. --remote=origin --description="Simulador Mark-and-Sweep GC - PBL Compiladores"
git push -u origin main
```

Se `gh` não estiver autenticado:
```bash
gh auth login
```

Verificar o link público no terminal e abrir no browser pra confirmar.

- [ ] **Step 5: Commit final (se houver algo não-commitado)**

```bash
git status
# se houver algo, git add . && git commit -m "chore: final touches"
git push
```

---

## Self-Review

**Spec coverage:** todas as 13 seções do spec mapeadas em tasks:
- §3 estrutura de arquivos → Task 8 (HTML+CSS) + criações ao longo das demais.
- §4 estruturas de dados → Tasks 2 (HeapObject), 3 (Heap), 4 (GCRoots), 5/6/7 (GC).
- §5 algoritmos → Tasks 5 (mark), 6 (sweep), 7 (run).
- §6 UI → Tasks 8 (skeleton), 9 (render), 11 (controls), 13 (step/auto), 14 (highlights).
- §7 4 cenários → Tasks 7 (testes integrados) + 10 (módulo) + 12 (UI) + 16 (screenshots).
- §8 testes → Tasks 1 (harness) + 2-7 (acumulando assertions).
- §9 README → Task 15.
- §10 PDF → Task 17.

**Placeholder scan:** nenhum TBD/TODO/FIXME nas tasks. A geração de PDF tem 3 opções concretas (pandoc, browser print, VSCode extension) — não é placeholder, é fallback documentado.

**Type consistency:**
- `HeapObject(id, label, position)` consistente entre Task 2 (criação) e Task 3 (uso no Heap).
- `heap.allocate(label)` retorna `HeapObject` — usado consistemente em scenarios.js (Task 10) e tests (várias tasks).
- `gc.run()` retorna iterator de `{ phase, current, willCollect? }` — view consome corretamente em Task 13.
- `roots.add(obj)` recebe `HeapObject`, não ID — consistente com scenarios.js.
- `window.GC.HeapObject` etc — namespace consistente ao longo do plano.

Plano validado.

---

**Plan complete and saved to `docs/superpowers/plans/2026-06-09-gc-mark-and-sweep.md`. Two execution options:**

**1. Subagent-Driven (recommended)** — Eu despacho um subagent fresco por task, revisando entre tasks. Iteração rápida.

**2. Inline Execution** — Executo as tasks nessa mesma sessão usando executing-plans, com checkpoints pra revisão.

**Qual abordagem?**
