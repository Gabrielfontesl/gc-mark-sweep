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

  *run() {
    yield* this.mark();
    yield* this.sweep();
  }
}

window.GC = window.GC || {};
window.GC.HeapObject = HeapObject;
window.GC.Heap = Heap;
window.GC.GCRoots = GCRoots;
window.GC.GarbageCollector = GarbageCollector;
