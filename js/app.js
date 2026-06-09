'use strict';

window.addEventListener('load', () => {
  const state = {
    heap: new GC.Heap(),
    roots: new GC.GCRoots(),
    gc: null,
    runner: null,
    highlightId: null,
    highlightPhase: null,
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
    window.GCView.renderHeap(svg, state.heap, state.roots, state.highlightId, state.highlightPhase);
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
    state.highlightPhase = evt.phase;
    if (evt.phase === 'mark') {
      log(`[MARK]  ${evt.current.label} (${evt.current.id})`, 'mark');
    } else if (evt.phase === 'sweep') {
      if (evt.willCollect) {
        log(`[SWEEP] ${evt.current.label} (${evt.current.id}) -> coletado`, 'sweep-collect');
      } else {
        log(`[SWEEP] ${evt.current.label} (${evt.current.id}) -> sobreviveu`, 'sweep-survive');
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
    state.highlightPhase = null;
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
    log('[AUTO] rodando - 1 passo por 600ms', 'done');
    state.autoTimer = setInterval(() => {
      const ok = step();
      if (!ok && state.autoTimer) {
        clearInterval(state.autoTimer);
        state.autoTimer = null;
        document.getElementById('btn-auto').classList.remove('active');
      }
    }, 600);
  }

  document.getElementById('btn-step').onclick = step;
  document.getElementById('btn-auto').onclick = toggleAuto;

  const controls = new window.GCControls(state, render, log);
  window.__state = state;
  window.__step = step;
  window.__finish = finish;

  render();
  log('Pronto. Carregue um cenario ou crie objetos manualmente.', 'done');
});
