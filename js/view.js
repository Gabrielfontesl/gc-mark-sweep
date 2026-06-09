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

function renderHeap(svg, heap, roots, highlightId, highlightPhase) {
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

function drawEdge(svg, from, to) {
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  const dx = to.position.x - from.position.x;
  const dy = to.position.y - from.position.y;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  line.setAttribute('x1', from.position.x + ux * NODE_RADIUS);
  line.setAttribute('y1', from.position.y + uy * NODE_RADIUS);
  line.setAttribute('x2', to.position.x - ux * (NODE_RADIUS + 4));
  line.setAttribute('y2', to.position.y - uy * (NODE_RADIUS + 4));
  line.setAttribute('class', 'edge');
  svg.appendChild(line);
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

window.GCView = { renderHeap, gridPosition };
