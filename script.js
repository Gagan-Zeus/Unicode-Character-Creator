(() => {
  // ── Theme Toggle ──
  const themeToggle = document.getElementById('theme-toggle');
  const savedTheme = localStorage.getItem('unicode-theme');
  if (savedTheme) document.documentElement.setAttribute('data-theme', savedTheme);

  themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('unicode-theme', next);
  });

  // ── Elements ──
  const drawCanvas = document.getElementById('draw-canvas');
  const drawCtx = drawCanvas.getContext('2d');
  const previewCanvas = document.getElementById('preview-canvas');
  const previewCtx = previewCanvas.getContext('2d');
  const fileInput = document.getElementById('file-input');
  const uploadArea = document.getElementById('upload-area');
  const brushSize = document.getElementById('brush-size');
  const brushColor = document.getElementById('brush-color');
  const eraserBtn = document.getElementById('eraser-btn');
  const clearBtn = document.getElementById('clear-btn');
  const convertBtn = document.getElementById('convert-btn');
  const copyBtn = document.getElementById('copy-btn');
  const outputSection = document.getElementById('output-section');
  const outputPre = document.getElementById('output');
  const copyToast = document.getElementById('copy-toast');
  const outputWidth = document.getElementById('output-width');
  const charStyle = document.getElementById('char-style');
  const tabs = document.querySelectorAll('.tab');

  let activeTab = 'draw';
  let isDrawing = false;
  let isEraser = false;
  let uploadedImage = null;

  // ── Tabs ──
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      activeTab = tab.dataset.tab;
      document.getElementById('draw-panel').classList.toggle('active', activeTab === 'draw');
      document.getElementById('upload-panel').classList.toggle('active', activeTab === 'upload');
    });
  });

  // ── Drawing ──
  function initCanvas() {
    drawCtx.fillStyle = '#000';
    drawCtx.fillRect(0, 0, drawCanvas.width, drawCanvas.height);
  }
  initCanvas();

  function getPos(e) {
    const rect = drawCanvas.getBoundingClientRect();
    const scaleX = drawCanvas.width / rect.width;
    const scaleY = drawCanvas.height / rect.height;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function startDraw(e) {
    e.preventDefault();
    isDrawing = true;
    const pos = getPos(e);
    drawCtx.beginPath();
    drawCtx.moveTo(pos.x, pos.y);
  }

  function draw(e) {
    if (!isDrawing) return;
    e.preventDefault();
    const pos = getPos(e);
    drawCtx.lineWidth = brushSize.value;
    drawCtx.lineCap = 'round';
    drawCtx.lineJoin = 'round';
    drawCtx.strokeStyle = isEraser ? '#000000' : brushColor.value;
    drawCtx.lineTo(pos.x, pos.y);
    drawCtx.stroke();
    drawCtx.beginPath();
    drawCtx.moveTo(pos.x, pos.y);
  }

  function stopDraw() {
    isDrawing = false;
    drawCtx.beginPath();
  }

  drawCanvas.addEventListener('mousedown', startDraw);
  drawCanvas.addEventListener('mousemove', draw);
  drawCanvas.addEventListener('mouseup', stopDraw);
  drawCanvas.addEventListener('mouseleave', stopDraw);
  drawCanvas.addEventListener('touchstart', startDraw, { passive: false });
  drawCanvas.addEventListener('touchmove', draw, { passive: false });
  drawCanvas.addEventListener('touchend', stopDraw);

  eraserBtn.addEventListener('click', () => {
    isEraser = !isEraser;
    eraserBtn.classList.toggle('active', isEraser);
  });

  clearBtn.addEventListener('click', () => {
    initCanvas();
  });

  // ── Upload ──
  uploadArea.addEventListener('click', () => fileInput.click());

  uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
  });

  uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('dragover');
  });

  uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      loadImage(file);
    }
  });

  fileInput.addEventListener('change', () => {
    const file = fileInput.files[0];
    if (file) loadImage(file);
  });

  function loadImage(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        uploadedImage = img;
        previewCanvas.style.display = 'block';
        uploadArea.style.display = 'none';

        // Fit image into preview canvas while maintaining aspect ratio
        const scale = Math.min(previewCanvas.width / img.width, previewCanvas.height / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        previewCanvas.width = w;
        previewCanvas.height = h;
        previewCtx.fillStyle = '#000';
        previewCtx.fillRect(0, 0, w, h);
        previewCtx.drawImage(img, 0, 0, w, h);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  // ── Conversion ──
  const BLOCK_CHARS = [' ', '░', '▒', '▓', '█'];
  const ASCII_CHARS = [' ', '.', ':', '-', '=', '+', '*', '#', '%', '@'];

  function getGrayscaleData(canvas, targetWidth) {
    // Character height is roughly 2x width in monospace fonts, so halve the height
    const aspect = canvas.height / canvas.width;
    const targetHeight = Math.round(targetWidth * aspect * 0.5);

    const tmpCanvas = document.createElement('canvas');
    tmpCanvas.width = targetWidth;
    tmpCanvas.height = targetHeight;
    const tmpCtx = tmpCanvas.getContext('2d');
    tmpCtx.drawImage(canvas, 0, 0, targetWidth, targetHeight);
    const imageData = tmpCtx.getImageData(0, 0, targetWidth, targetHeight);
    const { data, width, height } = imageData;

    const gray = [];
    for (let y = 0; y < height; y++) {
      const row = [];
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        // Luminance
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        row.push(lum);
      }
      gray.push(row);
    }
    return { gray, width, height };
  }

  function convertBlocks(gray, width, height) {
    let result = '';
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = Math.round((gray[y][x] / 255) * (BLOCK_CHARS.length - 1));
        result += BLOCK_CHARS[idx];
      }
      result += '\n';
    }
    return result;
  }

  function convertAscii(gray, width, height) {
    let result = '';
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = Math.round((gray[y][x] / 255) * (ASCII_CHARS.length - 1));
        result += ASCII_CHARS[idx];
      }
      result += '\n';
    }
    return result;
  }

  function convertBraille(sourceCanvas, targetWidth) {
    // Braille chars map 2x4 pixel blocks into a single character
    // Each braille char encodes an 2-wide x 4-tall dot grid
    const aspect = sourceCanvas.height / sourceCanvas.width;
    const pixelWidth = targetWidth * 2;
    const pixelHeight = Math.round(pixelWidth * aspect);

    const tmpCanvas = document.createElement('canvas');
    tmpCanvas.width = pixelWidth;
    tmpCanvas.height = pixelHeight;
    const tmpCtx = tmpCanvas.getContext('2d');
    tmpCtx.drawImage(sourceCanvas, 0, 0, pixelWidth, pixelHeight);
    const imageData = tmpCtx.getImageData(0, 0, pixelWidth, pixelHeight);
    const { data, width, height } = imageData;

    // Build binary brightness grid
    const threshold = 128;
    const bits = [];
    for (let y = 0; y < height; y++) {
      bits[y] = [];
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        bits[y][x] = lum >= threshold ? 1 : 0;
      }
    }

    // Braille dot positions: column 0 (bits 0,1,2,6), column 1 (bits 3,4,5,7)
    const dotMap = [
      [0, 3],
      [1, 4],
      [2, 5],
      [6, 7],
    ];

    let result = '';
    for (let y = 0; y < height; y += 4) {
      for (let x = 0; x < width; x += 2) {
        let code = 0;
        for (let row = 0; row < 4; row++) {
          for (let col = 0; col < 2; col++) {
            const py = y + row;
            const px = x + col;
            if (py < height && px < width && bits[py][px]) {
              code |= (1 << dotMap[row][col]);
            }
          }
        }
        result += String.fromCharCode(0x2800 + code);
      }
      result += '\n';
    }
    return result;
  }

  // ── Trim whitespace from all sides ──
  function trimOutput(text) {
    let lines = text.split('\n');
    if (lines.length && lines[lines.length - 1] === '') lines.pop();

    const isBlankLine = (line) => /^[\s\u2800]*$/.test(line);

    // Trim top blank lines
    while (lines.length && isBlankLine(lines[0])) lines.shift();
    // Trim bottom blank lines
    while (lines.length && isBlankLine(lines[lines.length - 1])) lines.pop();

    // Trim right trailing whitespace/braille on each line
    lines = lines.map(line => line.replace(/[\s\u2800]+$/, ''));

    // Trim common left whitespace/blank braille
    if (lines.length) {
      const minIndent = lines.reduce((min, line) => {
        if (isBlankLine(line)) return min;
        const match = line.match(/^[\s\u2800]*/);
        return Math.min(min, match ? match[0].length : 0);
      }, Infinity);
      if (minIndent > 0 && minIndent < Infinity) {
        lines = lines.map(line => line.slice(minIndent));
      }
    }

    return lines.join('\n');
  }

  convertBtn.addEventListener('click', () => {
    const width = parseInt(outputWidth.value, 10) || 80;
    const style = charStyle.value;
    let sourceCanvas;

    if (activeTab === 'draw') {
      sourceCanvas = drawCanvas;
    } else {
      if (!uploadedImage) {
        alert('Please upload an image first.');
        return;
      }
      sourceCanvas = previewCanvas;
    }

    let result;
    if (style === 'braille') {
      result = convertBraille(sourceCanvas, width);
    } else {
      const { gray, width: w, height: h } = getGrayscaleData(sourceCanvas, width);
      result = style === 'blocks' ? convertBlocks(gray, w, h) : convertAscii(gray, w, h);
    }

    result = trimOutput(result);
    outputPre.textContent = result;
    outputSection.style.display = 'block';
    outputSection.scrollIntoView({ behavior: 'smooth' });
  });

  // ── Copy ──
  copyBtn.addEventListener('click', () => {
    const text = outputPre.textContent;
    navigator.clipboard.writeText(text).then(() => {
      copyToast.classList.add('show');
      setTimeout(() => copyToast.classList.remove('show'), 1500);
    });
  });
})();
