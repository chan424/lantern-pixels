const canvas = document.getElementById('pixelCanvas');
const ctx = canvas.getContext('2d');
const gridSizeSelect = document.getElementById('gridSize');
const paletteEl = document.getElementById('palette');
const customColor = document.getElementById('customColor');
const saveName = document.getElementById('saveName');
const loadList = document.getElementById('loadList');

const COLORS = [
  '#000000', '#ffffff', '#7f8c8d', '#bdc3c7',
  '#e74c3c', '#c0392b', '#e67e22', '#d35400',
  '#f1c40f', '#f39c12', '#2ecc71', '#27ae60',
  '#3498db', '#2980b9', '#9b59b6', '#8e44ad',
  '#1abc9c', '#16a085', '#34495e', '#2c3e50'
];

let gridSize = 16;
let cellSize = 32;
let pixels = [];
let currentTool = 'pencil';
let currentColor = '#2c3e50';
let isDrawing = false;
let history = [];
let historyIndex = -1;

function initPixels() {
  pixels = Array.from({ length: gridSize }, () => Array(gridSize).fill(null));
  saveState();
  draw();
}

function resizeCanvas() {
  cellSize = Math.floor(512 / gridSize);
  canvas.width = gridSize * cellSize;
  canvas.height = gridSize * cellSize;
  draw();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const color = pixels[y][x];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
      }
      ctx.strokeStyle = '#eee';
      ctx.strokeRect(x * cellSize, y * cellSize, cellSize, cellSize);
    }
  }
}

function getCell(e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const x = Math.floor((e.clientX - rect.left) * scaleX / cellSize);
  const y = Math.floor((e.clientY - rect.top) * scaleY / cellSize);
  if (x < 0 || y < 0 || x >= gridSize || y >= gridSize) return null;
  return { x, y };
}

function paint(x, y, color) {
  if (pixels[y][x] === color) return;
  pixels[y][x] = color;
  ctx.fillStyle = color || '#fff';
  ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
  ctx.strokeStyle = '#eee';
  ctx.strokeRect(x * cellSize, y * cellSize, cellSize, cellSize);
}

function floodFill(startX, startY, targetColor, newColor) {
  if (targetColor === newColor) return;
  const stack = [[startX, startY]];
  const seen = new Set();
  while (stack.length) {
    const [x, y] = stack.pop();
    const key = `${x},${y}`;
    if (seen.has(key) || x < 0 || y < 0 || x >= gridSize || y >= gridSize) continue;
    if (pixels[y][x] !== targetColor) continue;
    seen.add(key);
    pixels[y][x] = newColor;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  draw();
}

function saveState() {
  history = history.slice(0, historyIndex + 1);
  history.push(JSON.stringify(pixels));
  historyIndex = history.length - 1;
  if (history.length > 50) {
    history.shift();
    historyIndex--;
  }
}

function undo() {
  if (historyIndex <= 0) return;
  historyIndex--;
  pixels = JSON.parse(history[historyIndex]);
  draw();
}

function clearCanvas() {
  pixels = Array.from({ length: gridSize }, () => Array(gridSize).fill(null));
  saveState();
  draw();
}

function setTool(tool) {
  currentTool = tool;
  document.querySelectorAll('.buttons button').forEach(b => b.classList.remove('active'));
  document.getElementById(tool).classList.add('active');
  canvas.style.cursor = tool === 'picker' ? 'copy' : 'crosshair';
}

function buildPalette() {
  paletteEl.innerHTML = '';
  COLORS.forEach(c => {
    const sw = document.createElement('div');
    sw.className = 'swatch';
    sw.style.background = c;
    if (c === currentColor) sw.classList.add('selected');
    sw.addEventListener('click', () => {
      currentColor = c;
      customColor.value = c;
      document.querySelectorAll('.swatch').forEach(s => s.classList.remove('selected'));
      sw.classList.add('selected');
    });
    paletteEl.appendChild(sw);
  });
}

function loadSavedList() {
  const saved = JSON.parse(localStorage.getItem('lantern-pixels') || '{}');
  loadList.innerHTML = '<option value="">Load a drawing…</option>';
  Object.keys(saved).sort().forEach(name => {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name;
    loadList.appendChild(opt);
  });
}

function saveDrawing() {
  const name = saveName.value.trim();
  if (!name) return alert('Enter a name');
  const saved = JSON.parse(localStorage.getItem('lantern-pixels') || '{}');
  saved[name] = { gridSize, pixels };
  localStorage.setItem('lantern-pixels', JSON.stringify(saved));
  saveName.value = '';
  loadSavedList();
}

function loadDrawing() {
  const name = loadList.value;
  if (!name) return;
  const saved = JSON.parse(localStorage.getItem('lantern-pixels') || '{}');
  const data = saved[name];
  if (!data) return;
  gridSize = data.gridSize;
  gridSizeSelect.value = gridSize;
  pixels = data.pixels;
  resizeCanvas();
  history = [JSON.stringify(pixels)];
  historyIndex = 0;
}

function deleteDrawing() {
  const name = loadList.value;
  if (!name) return;
  if (!confirm(`Delete "${name}"?`)) return;
  const saved = JSON.parse(localStorage.getItem('lantern-pixels') || '{}');
  delete saved[name];
  localStorage.setItem('lantern-pixels', JSON.stringify(saved));
  loadSavedList();
}

function exportPNG() {
  const link = document.createElement('a');
  link.download = `pixels-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

// Events
gridSizeSelect.addEventListener('change', () => {
  gridSize = parseInt(gridSizeSelect.value, 10);
  initPixels();
  resizeCanvas();
});

document.getElementById('pencil').addEventListener('click', () => setTool('pencil'));
document.getElementById('eraser').addEventListener('click', () => setTool('eraser'));
document.getElementById('fill').addEventListener('click', () => setTool('fill'));
document.getElementById('picker').addEventListener('click', () => setTool('picker'));
document.getElementById('undo').addEventListener('click', undo);
document.getElementById('clear').addEventListener('click', clearCanvas);
document.getElementById('export').addEventListener('click', exportPNG);
document.getElementById('save').addEventListener('click', saveDrawing);
document.getElementById('delete').addEventListener('click', deleteDrawing);
loadList.addEventListener('change', loadDrawing);

customColor.addEventListener('input', () => {
  currentColor = customColor.value;
  document.querySelectorAll('.swatch').forEach(s => s.classList.remove('selected'));
});

canvas.addEventListener('pointerdown', (e) => {
  const cell = getCell(e);
  if (!cell) return;
  isDrawing = true;
  if (currentTool === 'pencil') {
    paint(cell.x, cell.y, currentColor);
  } else if (currentTool === 'eraser') {
    paint(cell.x, cell.y, null);
  } else if (currentTool === 'fill') {
    const target = pixels[cell.y][cell.x];
    floodFill(cell.x, cell.y, target, currentColor);
    saveState();
    return;
  } else if (currentTool === 'picker') {
    const c = pixels[cell.y][cell.x];
    if (c) {
      currentColor = c;
      customColor.value = c;
    }
    setTool('pencil');
    return;
  }
  saveState();
});

canvas.addEventListener('pointermove', (e) => {
  if (!isDrawing || currentTool === 'fill' || currentTool === 'picker') return;
  const cell = getCell(e);
  if (!cell) return;
  if (currentTool === 'pencil') paint(cell.x, cell.y, currentColor);
  else if (currentTool === 'eraser') paint(cell.x, cell.y, null);
});

canvas.addEventListener('pointerup', () => { isDrawing = false; });
canvas.addEventListener('pointerleave', () => { isDrawing = false; });

// Init
buildPalette();
loadSavedList();
initPixels();
resizeCanvas();
