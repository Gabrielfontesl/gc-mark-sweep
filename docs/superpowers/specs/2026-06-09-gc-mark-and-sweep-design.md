# Design — Simulador Mark-and-Sweep (GC)

- **Autor:** Gabriel Fontes Lima
- **Disciplina:** Compiladores — Avaliação Prática PBL
- **Tema escolhido:** Opção #5 — Simulador Mark-and-Sweep (Garbage Collection)
- **Data:** 2026-06-09
- **Entrega:** Repositório GitHub público

## 1. Objetivo

Implementar um simulador interativo do algoritmo Mark-and-Sweep, com visualização gráfica do heap, das raízes (roots) e das referências entre objetos. O usuário deve poder alocar objetos, criar/remover referências, marcar raízes e executar o GC passo a passo, observando visualmente as fases de marcação e varredura.

Atende às 10 categorias de critério da rubrica (80 pts), com ênfase em:

- **Rubrica 3.1** — Estruturas de dados teóricas explícitas: classes para `HeapObject`, `Heap`, `GCRoots`, `GarbageCollector`; uso de Array como pilha no algoritmo de marcação (DFS).
- **Rubrica 3.2** — Saída esperada concreta: visualização gráfica + log textual de cada passo do GC.
- **Rubrica 4** — Relatório PDF com Introdução, Metodologia de Implementação e Casos de Teste, com screenshots dos cenários.

## 2. Stack e premissas de execução

- **Linguagem:** JavaScript (ES2020+) puro, sem framework.
- **Renderização:** HTML + SVG embutido + CSS.
- **Build step:** nenhum. Sem `npm install`, sem bundler, sem servidor.
- **Execução:** abrir `index.html` no browser (Chrome/Firefox/Edge recentes). Comando: `start index.html` (Windows) ou clique duplo.
- **Dependências externas:** zero.

Essa escolha simplifica a avaliação (rubrica 2.1 e 2.2 — o avaliador roda em segundos) e elimina classes inteiras de erro de setup.

## 3. Arquitetura

```
gc-mark-sweep/
├── README.md              # Instruções de execução (rubrica 1.1, 2.2)
├── index.html             # UI principal
├── css/
│   └── style.css          # Tema dark, contraste forte pra screenshots
├── js/
│   ├── engine.js          # NÚCLEO TEÓRICO — classes do GC, sem DOM
│   ├── view.js            # Renderização SVG do heap
│   ├── controls.js        # Handlers dos botões
│   ├── scenarios.js       # 4 cenários pré-carregados
│   └── app.js             # Bootstrap (liga engine + view + controls)
├── tests/
│   └── engine.test.html   # Página de testes manuais do engine
└── docs/
    ├── superpowers/specs/2026-06-09-gc-mark-and-sweep-design.md   # este doc
    └── relatorio.pdf      # Relatório técnico final
```

### 3.1. Separação engine vs view

`engine.js` é puro: não toca DOM, não conhece SVG. Recebe entrada como objetos JS, devolve estado e eventos. Isso permite:

- Testar o algoritmo isoladamente (`tests/engine.test.html`).
- Citar trechos limpos no relatório PDF, sem mistura de UI.
- Substituir a view (ex: CLI) sem mudar o engine.

`view.js` é stateless quanto ao algoritmo — só desenha o estado atual do heap que o engine entrega.

## 4. Estruturas de dados (engine.js)

```js
class HeapObject {
  id;             // string única, ex: "obj_3"
  label;          // rótulo legível, ex: "user", "list[0]"
  references;     // Array<HeapObject> — saídas do nó
  marked;         // boolean — flag de marcação no ciclo atual
  position;       // { x, y } — coordenada pra renderização (atribuída na criação)
}

class Heap {
  objects;        // Map<id, HeapObject> — todo o espaço de memória
  allocate(label) // cria HeapObject novo e insere
  free(id)        // remove o objeto
  link(fromId, toId)    // adiciona referência fromId → toId
  unlink(fromId, toId)  // remove referência fromId → toId
  size()
  toArray()       // snapshot pra view
}

class GCRoots {
  roots;          // Set<HeapObject> — simula stack/globals do programa
  add(obj)
  remove(obj)
  has(obj)
  toArray()
}

class GarbageCollector {
  constructor(heap, roots)
  *mark()         // GERADOR — yield a cada nó marcado
  *sweep()        // GERADOR — yield a cada decisão de varredura
  *run()          // mark depois sweep
  reset()         // limpa flags marked pra próximo ciclo
}
```

**Por que generators (`function*`)**: cada `yield` representa "um passo" da animação. A view consome `gc.run().next()` quando o usuário clica "Próximo passo", ou em `setInterval` no modo "Auto-run". Permite pausar, voltar atrás (se quisermos), e mostrar o algoritmo didaticamente.

## 5. Algoritmo

### 5.1. Mark phase (DFS iterativa com pilha)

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

A pilha aqui é literalmente um Array JS usado com `push`/`pop` — atende explicitamente à rubrica 3.1 ("Arrays como Pilha").

### 5.2. Sweep phase

```
para cada obj em heap.toArray():
  willCollect ← !obj.marked
  yield { phase: 'sweep', current: obj, willCollect }
  se willCollect:
    heap.free(obj.id)
  senão:
    obj.marked ← false   # reset pra próximo ciclo
```

### 5.3. Reset pós-ciclo

Após `sweep`, todos os objetos sobreviventes têm `marked` resetado para `false`. Isso é feito implicitamente no próprio `sweep`.

## 6. Interface (UI)

```
┌────────────────────────────────────────────────────────────────┐
│ [+ Alocar] [→ Conectar] [✕ Desconectar] [★ Marcar Root]        │
│ [▶ Próximo passo] [⏵ Auto-run] [↺ Reset]                        │
│ Cenários: [Cadeia] [Ciclo isolado] [Ilha] [Diamante]            │
├────────────────────────────────────┬───────────────────────────┤
│                                    │ Log textual:              │
│         SVG do Heap                │ [MARK] obj_1 (root)       │
│      (nós + arestas)               │ [MARK] obj_2 ← obj_1      │
│                                    │ [SWEEP] obj_5: livre      │
│                                    │  ...                      │
└────────────────────────────────────┴───────────────────────────┘
```

### 6.1. Cores dos nós (animadas)

- **Cinza-claro** — estado inicial / não-marcado.
- **Borda dourada (sempre)** — indica que é root.
- **Verde pulsante** — sendo marcado AGORA (passo atual).
- **Verde sólido** — já marcado nesse ciclo.
- **Vermelho fade-out** — sendo varrido (não-marcado, será coletado).

Animações via CSS transitions sobre atributos SVG. Sem libs.

### 6.2. Posicionamento

Cada nó recebe `position {x, y}` na criação, em grid simples (linha + coluna calculadas a partir do índice). Usuário pode arrastar (drag handler nativo) pra reorganizar. Sem simulação física.

### 6.3. Log textual

Painel lateral mostra mensagens no formato:

```
[MARK]  obj_3 (user)
[MARK]  obj_5 (orders) ← via obj_3
[SWEEP] obj_7 (orphan) → coletado
[SWEEP] obj_3 (user) → sobreviveu
[DONE]  3 sobreviveram, 2 coletados
```

Esse log é o "Saída esperada" da rubrica 3.2 em forma textual — fica ótimo nas screenshots do PDF.

## 7. Casos de teste (rubrica 4.2)

Cada cenário tem botão dedicado que reseta o heap e popula um estado inicial específico. Cada um vai render screenshot "antes" e "depois" pro relatório.

| # | Nome             | Setup                                  | Esperado após GC                          | Conceito demonstrado                                  |
|---|------------------|----------------------------------------|-------------------------------------------|-------------------------------------------------------|
| 1 | Cadeia simples   | `root → A → B → C`                     | Todos sobrevivem                          | Caminho linear de alcançabilidade                    |
| 2 | Ciclo isolado    | `A ↔ B` (sem root)                     | A e B coletados                           | **Mark-and-sweep coleta ciclos** (≠ refcount)         |
| 3 | Ilha             | `root → A`; à parte: `B → C → B`       | A sobrevive; B e C coletados              | Componente desconectado das roots                    |
| 4 | Diamante         | `root1 → X → Z`; `root2 → Y → Z`       | Todos sobrevivem (Z compartilhado)        | Múltiplos caminhos, nó compartilhado, sem dupla-marca |

## 8. Testes do engine (`tests/engine.test.html`)

Página HTML simples que:

1. Importa `engine.js`.
2. Para cada cenário acima, monta o estado inicial em código.
3. Roda `gc.run()` até o fim (consome o generator).
4. Compara `heap.size()` e os IDs sobreviventes com o esperado.
5. Imprime `PASS` (verde) ou `FAIL` (vermelho) com mensagem.

Sem framework. Roda direto no browser. Função `assert(cond, msg)` rolada à mão.

## 9. README.md (rubrica 1.1, 2.2)

Conteúdo mínimo:

- Título + descrição (1 parágrafo).
- Tema escolhido (#5 — Mark-and-Sweep).
- **Como executar** — comando exato: clique duplo em `index.html` ou `start index.html` no PowerShell.
- **Como rodar os testes** — abrir `tests/engine.test.html` no browser.
- Estrutura de pastas (árvore).
- Lista dos 4 cenários e o que cada um demonstra.

## 10. Relatório técnico (PDF) — rubrica 4

Headers exatos exigidos:

### Introdução
- O que é Garbage Collection e por que existe.
- Contexto em compiladores e runtimes (JVM, V8, CPython).
- Mark-and-Sweep vs Reference Counting (vantagens, principalmente ciclos).
- Motivação do projeto e o que ele demonstra.

### Metodologia de Implementação
- Decisões de arquitetura (separação engine ↔ view, generators pra animação).
- Estruturas de dados (classes, com diagrama UML simples).
- Algoritmos (pseudocódigo do mark e sweep, com nota sobre Array-como-pilha).
- Tecnologias e justificativa (JS puro, SVG, sem build).

### Casos de Teste
- Os 4 cenários da seção 7 deste design.
- Para cada um: setup, expectativa, screenshot "antes", screenshot "depois", trecho do log textual.
- Conclusão final destacando a coleta de ciclos (cenário 2) como diferencial do algoritmo.

**Geração**: markdown → PDF via [`pandoc`](https://pandoc.org/) com template padrão. Comando exato a definir no plano de implementação.

## 11. Riscos e mitigações

| Risco                                          | Mitigação                                                    |
|------------------------------------------------|--------------------------------------------------------------|
| Animação SVG não funcionar em browser antigo   | Suporte só Chrome/Firefox/Edge recentes (documentado no README) |
| Drag-and-drop dos nós complicar testes         | Drag é opcional/cosmético; cenários funcionam sem mover nós  |
| Layout grid feio pra muitos nós                | Cenários pré-prontos limitam a no máx 5–6 nós cada           |
| `pandoc` não disponível na máquina             | Fallback: gerar PDF via "Imprimir → Salvar como PDF" do browser sobre o README renderizado |

## 12. Out of scope

Coisas explicitamente NÃO incluídas (YAGNI):

- Algoritmos alternativos (copying, generational, tri-color).
- Simulação de tempo real (alocação contínua, fragmentação).
- Persistência de cenários do usuário.
- Internacionalização — UI será em pt-BR fixo.
- Mobile/responsive — desktop-only, alvo do avaliador.

## 13. Critérios de "pronto"

O projeto está pronto quando:

- [ ] Os 4 cenários carregam, rodam o GC e produzem o resultado esperado.
- [ ] Os 4 cenários têm screenshots antes/depois.
- [ ] `tests/engine.test.html` mostra 4 PASS.
- [ ] README explica execução em 2 comandos no máximo.
- [ ] Relatório PDF tem os 3 headers exatos e screenshots.
- [ ] Repositório GitHub público, acessível por link.
