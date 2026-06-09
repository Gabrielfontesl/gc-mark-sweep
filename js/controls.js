'use strict';

class Controls {
  constructor(state, view, log) {
    this.state = state;
    this.view = view;
    this.log = log;
    this.selectMode = null;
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

    document.getElementById('heap-svg').addEventListener('click', (e) => {
      const nodeG = e.target.closest('.node');
      if (!nodeG) return;
      this.onNodeClick(nodeG.dataset.id);
    });
  }

  onAlloc() {
    const label = prompt('Rotulo do novo objeto:', `obj${this.state.heap.size() + 1}`);
    if (!label) return;
    this.state.heap.allocate(label);
    this.log(`[ALLOC] novo objeto "${label}"`, 'mark');
    this.view();
  }

  onLinkStart() {
    this.selectMode = 'link-from';
    this.linkFromId = null;
    this.log('[LINK] clique no no de origem', 'mark');
  }

  onUnlinkStart() {
    this.selectMode = 'unlink-from';
    this.unlinkFromId = null;
    this.log('[UNLINK] clique no no de origem', 'mark');
  }

  onToggleRootStart() {
    this.selectMode = 'toggle-root';
    this.log('[ROOT] clique no no pra marcar/desmarcar como root', 'mark');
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
      this.log(`[LINK] ${fromLbl} -> ${obj.label}`, 'mark');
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
      this.log(`[UNLINK] ${fromLbl} X ${obj.label}`, 'mark');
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
        this.log(`[ROOT] ${obj.label} agora e root`, 'mark');
      }
      this.selectMode = null;
      this.view();
      return;
    }
  }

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
    this.state.highlightPhase = null;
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
    this.log(`[CENARIO] ${name} carregado (${this.state.heap.size()} objetos)`, 'done');
    document.getElementById('hint').style.display = 'none';
    this.view();
  }
}

window.GCControls = Controls;
