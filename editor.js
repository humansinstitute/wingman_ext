const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const textInput = document.getElementById('textInput');

let tool = 'freehand';
let color = '#ff0000';
let lineWidth = 3;
let isDrawing = false;
let startX, startY;
let history = [];
let baseImage = null;

// Load image from URL parameter
const params = new URLSearchParams(window.location.search);
const imgData = params.get('img');

if (imgData) {
  const img = new Image();
  img.onload = () => {
    canvas.width = img.width;
    canvas.height = img.height;
    ctx.drawImage(img, 0, 0);
    baseImage = ctx.getImageData(0, 0, canvas.width, canvas.height);
    saveState();
  };
  img.src = imgData;
}

// Tool buttons
document.querySelectorAll('.toolbar button:not(#copyBtn):not(#undo)').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.toolbar button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    tool = btn.id;
  });
});

document.getElementById('color').addEventListener('input', e => color = e.target.value);
document.getElementById('size').addEventListener('input', e => lineWidth = parseInt(e.target.value));

function saveState() {
  history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
  if (history.length > 50) history.shift();
}

function restoreState() {
  if (history.length > 1) {
    history.pop();
    ctx.putImageData(history[history.length - 1], 0, 0);
  }
}

document.getElementById('undo').addEventListener('click', restoreState);

// Drawing logic
canvas.addEventListener('mousedown', e => {
  if (tool === 'text') {
    const rect = canvas.getBoundingClientRect();
    textInput.style.left = e.clientX + 'px';
    textInput.style.top = e.clientY + 'px';
    textInput.style.display = 'block';
    textInput.style.color = color;
    textInput.value = '';
    textInput.focus();
    textInput.dataset.x = e.clientX - rect.left;
    textInput.dataset.y = e.clientY - rect.top;
    return;
  }

  isDrawing = true;
  const rect = canvas.getBoundingClientRect();
  startX = e.clientX - rect.left;
  startY = e.clientY - rect.top;

  if (tool === 'freehand') {
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }
});

canvas.addEventListener('mousemove', e => {
  if (!isDrawing) return;

  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  if (tool === 'freehand') {
    ctx.lineTo(x, y);
    ctx.stroke();
  } else {
    // Preview for box/arrow
    ctx.putImageData(history[history.length - 1], 0, 0);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';

    if (tool === 'box') {
      ctx.strokeRect(startX, startY, x - startX, y - startY);
    } else if (tool === 'arrow') {
      drawArrow(startX, startY, x, y);
    }
  }
});

canvas.addEventListener('mouseup', e => {
  if (!isDrawing) return;
  isDrawing = false;

  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;

  if (tool === 'box') {
    ctx.putImageData(history[history.length - 1], 0, 0);
    ctx.strokeRect(startX, startY, x - startX, y - startY);
  } else if (tool === 'arrow') {
    ctx.putImageData(history[history.length - 1], 0, 0);
    drawArrow(startX, startY, x, y);
  }

  saveState();
});

canvas.addEventListener('mouseleave', () => {
  if (isDrawing && tool === 'freehand') {
    isDrawing = false;
    saveState();
  }
});

function drawArrow(fromX, fromY, toX, toY) {
  const headLen = 15 + lineWidth * 2;
  const angle = Math.atan2(toY - fromY, toX - fromX);

  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(toX, toY);
  ctx.lineTo(toX - headLen * Math.cos(angle - Math.PI / 6), toY - headLen * Math.sin(angle - Math.PI / 6));
  ctx.moveTo(toX, toY);
  ctx.lineTo(toX - headLen * Math.cos(angle + Math.PI / 6), toY - headLen * Math.sin(angle + Math.PI / 6));
  ctx.stroke();
}

// Text input handling
textInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    const text = textInput.value;
    if (text) {
      ctx.font = `${16 + lineWidth * 2}px sans-serif`;
      ctx.fillStyle = color;
      ctx.fillText(text, parseInt(textInput.dataset.x), parseInt(textInput.dataset.y));
      saveState();
    }
    textInput.style.display = 'none';
  } else if (e.key === 'Escape') {
    textInput.style.display = 'none';
  }
});

textInput.addEventListener('blur', () => {
  const text = textInput.value;
  if (text) {
    ctx.font = `${16 + lineWidth * 2}px sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(text, parseInt(textInput.dataset.x), parseInt(textInput.dataset.y));
    saveState();
  }
  textInput.style.display = 'none';
});

// Copy to clipboard
document.getElementById('copyBtn').addEventListener('click', async () => {
  try {
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    await navigator.clipboard.write([
      new ClipboardItem({ 'image/png': blob })
    ]);

    const btn = document.getElementById('copyBtn');
    const original = btn.textContent;
    btn.textContent = '✅ Copied!';
    btn.style.background = '#28a050';
    setTimeout(() => {
      btn.textContent = original;
      btn.style.background = '';
    }, 2000);
  } catch (err) {
    console.error('Copy failed:', err);
    alert('Failed to copy. Try right-clicking the image and copying manually.');
  }
});
