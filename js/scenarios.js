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
