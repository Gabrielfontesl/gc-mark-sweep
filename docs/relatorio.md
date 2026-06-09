---
title: "Relatório Técnico — Simulador Mark-and-Sweep (GC)"
author: "Gabriel Fontes Lima, Eduardo Collar Veith"
date: "Junho de 2026"
---

# Relatório Técnico — Simulador Mark-and-Sweep (GC)

**Avaliação Prática PBL — Compiladores**
**Alunos:** Gabriel Fontes Lima, Eduardo Collar Veith
**Tema escolhido:** Opção #5 — Simulador Mark-and-Sweep (Garbage Collection)
**Data:** Junho de 2026

---

## Introdução

Garbage Collection (GC) é o processo automático de identificar e liberar regiões de memória que um programa em execução não utiliza mais. Esse mecanismo libera o programador da responsabilidade de gerenciar manualmente a vida dos objetos no heap, eliminando classes inteiras de bugs (use-after-free, double-free, vazamento de memória por esquecimento) ao custo de overhead de execução.

GC é parte fundamental do runtime de linguagens modernas como Java (HotSpot, G1), JavaScript (V8, SpiderMonkey), Python (CPython usa refcount + cycle collector), C# (CLR), Go (concurrent tri-color) e várias outras. Em compiladores, o tema é tratado tanto no backend (geração de barreiras de escrita, root scanning) quanto no design da linguagem (semântica de referências, weak refs, finalizers).

O **algoritmo Mark-and-Sweep**, proposto por John McCarthy em 1960 no contexto do Lisp original, opera em dois passos:

1. **Mark** — partindo das raízes (variáveis globais, stack, registradores) marca-se recursivamente todos os objetos alcançáveis.
2. **Sweep** — varre-se o heap inteiro e libera-se os objetos não-marcados.

Sua principal vantagem sobre **Reference Counting** é a capacidade de coletar **ciclos**: se dois objetos só se referenciam entre si (sem nenhuma raiz apontando), refcount mantém ambos vivos para sempre. Mark-and-sweep, ao não conseguir alcançá-los a partir das raízes, os recolhe corretamente.

Este projeto implementa um simulador interativo do algoritmo, com visualização gráfica do heap, das raízes e das referências, permitindo executar o GC passo-a-passo ou em modo automático sobre 4 cenários pedagógicos.

---

## Metodologia de Implementação

### Decisões de arquitetura

O projeto foi implementado em **JavaScript puro (ES2020+)** com **SVG inline** para visualização, sem dependência externa em runtime (puppeteer é usado apenas em build-time para gerar screenshots). A motivação foi tornar a execução trivial: o avaliador abre `index.html` no browser ou serve o diretório via `python -m http.server` e o simulador funciona — sem `npm install`, sem bundler, sem build step.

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

A pilha aqui é literalmente um `Array` JavaScript usado com `push`/`pop` (atende explicitamente à rubrica 3.1 — "Arrays como Pilha"). A escolha por iterativa em vez de recursiva tem duas razões:

1. Evita stack overflow do interpretador em heaps grandes ou com cadeias longas.
2. O `yield` no meio do loop quebra naturalmente: cada passo é um `pop` + marca + `push` dos vizinhos.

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
3. Executa **27 asserções** cobrindo todas as classes e os 4 cenários integrados.
4. Imprime PASS (verde) / FAIL (vermelho) por teste, com sumário no final.

A página é totalmente standalone — basta abrir no browser (ou servir via HTTP).

---

## Casos de Teste

Cada cenário tem um botão dedicado que limpa o heap e popula o estado inicial. A seguir, screenshots "antes" do GC, "depois" do GC, e o trecho relevante do log textual exibido pelo simulador.

### Cenário 1 — Cadeia simples

**Setup:** `root → A → B → C`
**Esperado:** Todos os 3 objetos sobrevivem.
**Demonstra:** Caminho linear de alcançabilidade — o GC marca transitivamente todos os descendentes de uma raiz.

**Antes do GC:**

![Cenário Cadeia — antes](screenshots/01-cadeia-antes.png)

**Depois do GC:**

![Cenário Cadeia — depois](screenshots/02-cadeia-depois.png)

Log gerado durante a execução:

```
[RESET]  heap limpo
[CENARIO] cadeia carregado (3 objetos)
[GC]     iniciando ciclo de coleta
[MARK]   A (obj_1)
[MARK]   B (obj_2)
[MARK]   C (obj_3)
[SWEEP]  A (obj_1) -> sobreviveu
[SWEEP]  B (obj_2) -> sobreviveu
[SWEEP]  C (obj_3) -> sobreviveu
[DONE]   ciclo completo. 3 sobreviveram.
```

---

### Cenário 2 — Ciclo isolado

**Setup:** `A ↔ B` — A e B referenciam-se mutuamente, **sem nenhuma raiz** apontando pra eles.
**Esperado:** Ambos coletados.
**Demonstra:** A **principal vantagem do mark-and-sweep sobre reference counting**. Em refcount, ambos teriam refcount 1 (um do outro) e nunca seriam liberados. Em mark-and-sweep, como nenhum é alcançável a partir das raízes, ambos são corretamente identificados como lixo.

**Antes do GC:**

![Cenário Ciclo Isolado — antes](screenshots/03-ciclo-antes.png)

**Depois do GC:**

![Cenário Ciclo Isolado — depois](screenshots/04-ciclo-depois.png)

Log gerado durante a execução:

```
[RESET]  heap limpo
[CENARIO] ciclo carregado (2 objetos)
[GC]     iniciando ciclo de coleta
[SWEEP]  A (obj_1) -> coletado
[SWEEP]  B (obj_2) -> coletado
[DONE]   ciclo completo. 0 sobreviveram.
```

> Observação: a fase **mark** não emite nenhum evento porque não há roots — o pilha começa vazia e o while-loop não executa nenhuma iteração. Isso é o que permite o GC detectar o ciclo: ambos os objetos passam direto pra fase sweep sem nunca terem sido marcados.

---

### Cenário 3 — Ilha desconectada

**Setup:** `root → A`; à parte: `B ↔ C` (sem ligação com root).
**Esperado:** A sobrevive; B e C são coletados.
**Demonstra:** Componentes desconectados das raízes são detectados, mesmo formando um sub-grafo internamente válido (B ↔ C é uma "ilha" cíclica, análoga ao cenário 2 dentro de um heap maior).

**Antes do GC:**

![Cenário Ilha — antes](screenshots/05-ilha-antes.png)

**Depois do GC:**

![Cenário Ilha — depois](screenshots/06-ilha-depois.png)

Log gerado durante a execução:

```
[RESET]  heap limpo
[CENARIO] ilha carregado (3 objetos)
[GC]     iniciando ciclo de coleta
[MARK]   A (obj_1)
[SWEEP]  A (obj_1) -> sobreviveu
[SWEEP]  B (obj_2) -> coletado
[SWEEP]  C (obj_3) -> coletado
[DONE]   ciclo completo. 1 sobreviveram.
```

---

### Cenário 4 — Diamante compartilhado

**Setup:** `root1 → X → Z`; `root2 → Y → Z` — Z é alcançável por dois caminhos.
**Esperado:** Todos os 5 objetos sobrevivem; Z não é marcado/processado em duplicidade.
**Demonstra:** Robustez do mark phase com múltiplos caminhos pra mesmo nó — o check `if (obj.marked) continue` impede que Z seja processado duas vezes.

**Antes do GC:**

![Cenário Diamante — antes](screenshots/07-diamante-antes.png)

**Depois do GC:**

![Cenário Diamante — depois](screenshots/08-diamante-depois.png)

Log gerado durante a execução:

```
[RESET]  heap limpo
[CENARIO] diamante carregado (5 objetos)
[GC]     iniciando ciclo de coleta
[MARK]   root2 (obj_2)
[MARK]   Y (obj_4)
[MARK]   Z (obj_5)
[MARK]   root1 (obj_1)
[MARK]   X (obj_3)
[SWEEP]  root1 (obj_1) -> sobreviveu
[SWEEP]  root2 (obj_2) -> sobreviveu
[SWEEP]  X (obj_3) -> sobreviveu
[SWEEP]  Y (obj_4) -> sobreviveu
[SWEEP]  Z (obj_5) -> sobreviveu
[DONE]   ciclo completo. 5 sobreviveram.
```

> Observação: a ordem dos eventos mark depende da ordem de iteração do `Set` de roots (geralmente ordem de inserção) e da topologia do grafo. O importante é que Z aparece **apenas uma vez** na fase mark, mesmo sendo alcançável por dois caminhos.

---

### Resultado dos testes automatizados

Os 27 testes em `tests/engine.test.html` cobrem:

- **3 testes da classe `HeapObject`** — criação com id/label, estado inicial, position opcional.
- **8 testes da classe `Heap`** — start vazio, allocate, IDs únicos, free, link, sem duplicação, unlink, toArray.
- **4 testes da classe `GCRoots`** — start vazio, add, sem duplicação, remove.
- **4 testes do `mark` phase** — single root, cadeia transitiva, não marca desconectado, lida com ciclos.
- **3 testes do `sweep` phase** — remove não-marcados, reseta flag, eventos com `willCollect`.
- **5 testes de `run()` nos 4 cenários acima** — cada cenário com resultado esperado + verificação de ordem dos eventos.

![Resultado dos 27 testes — todos passaram](screenshots/09-testes-pass.png)

Todos passam — confirmando que o engine atende às propriedades esperadas independentemente da UI.

---

## Conclusão

O projeto demonstra de forma visual e didática o algoritmo Mark-and-Sweep, com destaque para a capacidade de coletar **ciclos isolados** (cenário 2) — propriedade que diferencia o algoritmo de abordagens baseadas em reference counting puro. A separação engine/view permitiu manter o núcleo teórico claro e testável (27 asserções, todas passando), enquanto a UI fornece intuição visual sobre o comportamento do GC em diferentes topologias de heap.

Repositório (após push): https://github.com/Gabrielfontesl/gc-mark-sweep
