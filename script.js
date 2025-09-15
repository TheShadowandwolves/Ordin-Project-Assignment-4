    // ==== Config ====
    const DEFAULT_CELLS_PER_SIDE = 16;  // as requested
    const MAX_CELLS_PER_SIDE = 100;     // prevent lockups

    // We keep this constant in sync with CSS --container-size via getComputedStyle.
    function getContainerSizePx() {
      const root = getComputedStyle(document.documentElement);
      const cssValue = root.getPropertyValue('--container-size').trim();
      return Number(cssValue.replace('px','')) || 960;
    }

    const gridEl = document.getElementById('grid');
    const resizeBtn = document.getElementById('resizeBtn');
    const clearBtn = document.getElementById('clearBtn');
    const randomColorsEl = document.getElementById('randomColors');
    const progressiveDarkenEl = document.getElementById('progressiveDarken');

    // ==== Grid Builder ====
    function buildGrid(n = DEFAULT_CELLS_PER_SIDE) {
      // safety
      n = Math.max(1, Math.min(MAX_CELLS_PER_SIDE, Math.floor(n)));

      // wipe current
      gridEl.innerHTML = '';
      gridEl.style.setProperty('--cells', n);

      const containerSize = getContainerSizePx();
      const cellSize = Math.floor(containerSize / n); // keep integer px to avoid wrapping jitter

      // create n*n squares
      const frag = document.createDocumentFragment();
      for (let i = 0; i < n * n; i++) {
        const cell = document.createElement('div');
        cell.className = 'square';
        cell.style.width = cellSize + 'px';
        cell.style.height = cellSize + 'px';
        cell.setAttribute('role', 'gridcell');

        // per-cell state
        cell.dataset.passes = '0';   // how many hover passes (0..10)
        // base color as "r,g,b" string, set on first paint when randomColors is ON

        // Paint on hover (mouseenter is smoother than mouseover for lots of nodes)
        cell.addEventListener('mouseenter', onPaint);
        // Also support dragging with mouse down across cells
        cell.addEventListener('mousemove', (e) => {
          if (e.buttons & 1) onPaint.call(cell, e);
        });

        frag.appendChild(cell);
      }
      gridEl.appendChild(frag);
    }

    // ==== Painting Logic ====
    function onPaint() {
      const progressive = progressiveDarkenEl.checked;
      const randomize = randomColorsEl.checked;
      let passes = Number(this.dataset.passes || 0);

      if (progressive) {
        passes = Math.min(10, passes + 1); // max 10 passes
      } else {
        passes = 10; // paint fully in one go if not progressive
      }

      // Determine (or create) a base color
      let base = this.dataset.baseColor;
      if (!base) {
        if (randomize) {
          const r = Math.floor(Math.random() * 256);
          const g = Math.floor(Math.random() * 256);
          const b = Math.floor(Math.random() * 256);
          base = `${r},${g},${b}`;
        } else {
          base = '0,0,0'; // black base
        }
        this.dataset.baseColor = base;
      }

      const [r, g, b] = base.split(',').map(Number);
      const t = passes / 10; // 0.1 .. 1.0
      // Blend from white → base color based on t (progressive darken)
      const blended = blendRGB([255,255,255], [r,g,b], t);
      this.style.backgroundColor = `rgb(${blended[0]}, ${blended[1]}, ${blended[2]})`;

      this.dataset.passes = String(passes);
    }

    function blendRGB(c1, c2, t) {
      // linear blend: (1-t)*c1 + t*c2
      const out = [0,0,0];
      for (let i = 0; i < 3; i++) {
        out[i] = Math.round((1 - t) * c1[i] + t * c2[i]);
      }
      return out;
    }

    // ==== Controls ====
    resizeBtn.addEventListener('click', () => {
      let input = prompt(`How many squares per side? (1–${MAX_CELLS_PER_SIDE})`, '16');
      if (input === null) return; // canceled
      input = input.trim();
      const n = Number(input);
      if (!Number.isFinite(n) || n < 1) {
        alert('Please enter a valid positive number.');
        return;
      }
      if (n > MAX_CELLS_PER_SIDE) {
        alert(`Maximum allowed is ${MAX_CELLS_PER_SIDE}. Using ${MAX_CELLS_PER_SIDE}.`);
      }
      buildGrid(n);
    });

    clearBtn.addEventListener('click', () => {
      // reset all painted squares but keep grid & options
      for (const cell of gridEl.children) {
        cell.style.backgroundColor = '#ffffff';
        cell.dataset.passes = '0';
        delete cell.dataset.baseColor;
      }
    });

    // Initialize default grid
    console.log('Initializing grid…');
    buildGrid(DEFAULT_CELLS_PER_SIDE);