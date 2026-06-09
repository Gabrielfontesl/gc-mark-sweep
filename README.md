# Simulador de Garbage Collection — Mark-and-Sweep

**PBL Compiladores — Tema #5**
Autores: Gabriel Fontes Lima, Eduardo Collar Veith

Simulador interativo do algoritmo Mark-and-Sweep com visualização SVG animada. Permite alocar objetos no heap, criar referências entre eles, marcar raízes (roots) e executar o GC passo-a-passo ou em modo automático.

## Como executar

**Não precisa instalar nada.** Não há build step, dependências ou servidor obrigatório.

### Opção 1 — Abrir diretamente o arquivo (mais simples)

#### Windows (PowerShell)
```powershell
start index.html
```

#### macOS
```bash
open index.html
```

#### Linux
```bash
xdg-open index.html
```

Ou simplesmente clique duas vezes no `index.html`.

### Opção 2 — Servir via HTTP (recomendado se for rodar os testes também)

```bash
python -m http.server 8765
```

Depois acessar:
- App: http://localhost:8765/
- Testes: http://localhost:8765/tests/engine.test.html

> A opção 2 é necessária porque alguns browsers bloqueiam carregamento de `<script src>` quando a página é aberta via `file://` por questões de CORS.

**Browsers suportados:** Chrome, Firefox ou Edge versões recentes (suporte a classes ES2020 e generators — disponível desde 2020).

## Como rodar os testes

Abrir `tests/engine.test.html` no browser (preferencialmente via opção 2 acima). A página executa **27 testes** do engine puro e mostra "X passou, Y falhou" no final.

## Como capturar screenshots automaticamente (opcional)

Se quiser regenerar os screenshots em `docs/screenshots/`:

```bash
# 1) Instalar puppeteer (uma vez)
npm install

# 2) Iniciar servidor estatico
python -m http.server 8765 &

# 3) Rodar captura
node scripts/capture-screenshots.mjs
```

## Cenários pré-prontos

Clique em qualquer um dos botões na toolbar pra carregar:

| Cenário | Setup | Resultado após GC | Conceito demonstrado |
|---|---|---|---|
| **Cadeia** | `root → A → B → C` | Tudo sobrevive | Caminho linear de alcançabilidade |
| **Ciclo isolado** | `A ↔ B` (sem root) | A e B coletados | **Mark-and-sweep coleta ciclos** (≠ refcount) |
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
├── scripts/
│   └── capture-screenshots.mjs  # Script de captura via puppeteer
└── docs/
    ├── superpowers/        # Spec e plano de implementação
    ├── screenshots/        # Imagens dos 4 cenários (antes/depois)
    ├── relatorio.md        # Relatório técnico (markdown)
    └── relatorio.pdf       # Relatório técnico (PDF, entrega)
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
