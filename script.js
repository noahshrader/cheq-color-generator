// =====================================================================
// COLOR SYSTEM GENERATOR - JAVASCRIPT
// =====================================================================

// State Management
let state = {
  basePalettes: [],
  secondaryPalettes: []
};

const STORAGE_KEY = 'colorSystemGeneratorState';

// =====================================================================
// INITIALIZATION
// =====================================================================

function initApp() {
  loadState();
  render();
  attachEventListeners();
}

function attachEventListeners() {
  const addColorBtn = document.getElementById('addColorBtn');
  const generateSecondaryBtn = document.getElementById('generateSecondaryBtn');
  const hexInput = document.getElementById('hexInput');

  addColorBtn.addEventListener('click', handleAddColor);
  generateSecondaryBtn.addEventListener('click', handleGenerateSecondary);
  
  hexInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      handleAddColor();
    }
  });

  // Clear error on input
  hexInput.addEventListener('input', () => {
    document.getElementById('errorMessage').textContent = '';
  });
}

// =====================================================================
// STATE PERSISTENCE
// =====================================================================

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      state = JSON.parse(saved);
    }
  } catch (error) {
    console.error('Failed to load state:', error);
    showToast('Failed to load saved data');
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error('Failed to save state:', error);
    showToast('Failed to save data');
  }
}

// =====================================================================
// COLOR UTILITIES
// =====================================================================

function normalizeHex(hex) {
  // Remove any whitespace and # symbol
  hex = hex.trim().replace(/^#/, '');
  
  // Expand shorthand (e.g., "03F" to "0033FF")
  if (hex.length === 3) {
    hex = hex.split('').map(char => char + char).join('');
  }
  
  return '#' + hex.toUpperCase();
}

function isValidHex(hex) {
  const normalized = hex.replace(/^#/, '');
  return /^[0-9A-F]{6}$/i.test(normalized);
}

function hexToHsl(hex) {
  // Convert hex to RGB
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;

  if (max === min) {
    h = s = 0; // achromatic
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100)
  };
}

function hslToHex(h, s, l) {
  h = h / 360;
  s = s / 100;
  l = l / 100;

  let r, g, b;

  if (s === 0) {
    r = g = b = l; // achromatic
  } else {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }

  const toHex = x => {
    const hex = Math.round(x * 255).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };

  return '#' + toHex(r) + toHex(g) + toHex(b);
}

// =====================================================================
// COLOR SCALE GENERATION
// =====================================================================

function generateBaseShades(baseHex) {
  const hsl = hexToHsl(baseHex);
  const shades = {};
  
  // Define the 11 steps from 950 to 50
  const steps = [950, 900, 800, 700, 600, 500, 400, 300, 200, 100, 50];
  
  steps.forEach(step => {
    if (step === 500) {
      // Use the exact base color for 500
      shades[step] = baseHex.toUpperCase();
    } else if (step > 500) {
      // Darker shades (600-950): interpolate from base lightness down to ~5%
      const ratio = (step - 500) / 450; // 0 to 1 as we go from 500 to 950
      const targetLightness = hsl.l - (hsl.l - 5) * ratio;
      shades[step] = hslToHex(hsl.h, hsl.s, targetLightness).toUpperCase();
    } else {
      // Lighter tints (50-400): interpolate from base lightness up to ~98%
      const ratio = (500 - step) / 450; // 0 to 1 as we go from 500 to 50
      const targetLightness = hsl.l + (98 - hsl.l) * ratio;
      shades[step] = hslToHex(hsl.h, hsl.s, targetLightness).toUpperCase();
    }
  });

  return shades;
}

// =====================================================================
// BASE COLOR MANAGEMENT
// =====================================================================

function handleAddColor() {
  const input = document.getElementById('hexInput');
  const errorEl = document.getElementById('errorMessage');
  const hex = normalizeHex(input.value);

  errorEl.textContent = '';

  if (!isValidHex(hex)) {
    errorEl.textContent = 'Please enter a valid hex color (e.g., #FF5733 or FF5733)';
    return;
  }

  // Check for duplicates
  const isDuplicate = state.basePalettes.some(p => p.baseHex.toUpperCase() === hex.toUpperCase());
  if (isDuplicate) {
    errorEl.textContent = 'This color has already been added';
    return;
  }

  addBaseColor(hex);
  input.value = '';
  showToast('Base color added successfully');
}

function addBaseColor(hex) {
  const id = `base-${Date.now()}`;
  const shades = generateBaseShades(hex);

  const palette = {
    id,
    baseHex: hex,
    shades
  };

  state.basePalettes.push(palette);
  saveState();
  render();
}

function deleteBasePalette(id) {
  state.basePalettes = state.basePalettes.filter(p => p.id !== id);
  
  // Clear secondary palettes when base palettes change
  state.secondaryPalettes = [];
  
  saveState();
  render();
  showToast('Palette deleted');
}

function deleteSecondaryPalette(id) {
  state.secondaryPalettes = state.secondaryPalettes.filter(p => p.id !== id);
  saveState();
  render();
  showToast('Secondary palette deleted');
}

// =====================================================================
// SECONDARY COLOR GENERATION
// =====================================================================

function handleGenerateSecondary() {
  if (state.basePalettes.length === 0) {
    showToast('Add at least one base color first');
    return;
  }

  generateSecondaryPalettes();
  showToast('Secondary color added');
}

function generateSecondaryPalettes() {
  const baseCount = state.basePalettes.length;
  const secondaryCount = state.secondaryPalettes.length;
  
  let secondaryHsl;
  let derivedFrom = state.basePalettes.map(p => p.id);

  if (baseCount === 1) {
    // Single color: cycle through different harmonic relationships
    const baseHsl = hexToHsl(state.basePalettes[0].baseHex);
    const harmonics = [
      { name: 'complementary', offset: 180 },
      { name: 'triadic-1', offset: 120 },
      { name: 'triadic-2', offset: 240 },
      { name: 'analogous-1', offset: 30 },
      { name: 'analogous-2', offset: -30 },
      { name: 'split-comp-1', offset: 150 },
      { name: 'split-comp-2', offset: 210 },
      { name: 'tetradic-1', offset: 90 },
      { name: 'tetradic-2', offset: 270 }
    ];
    
    const harmonic = harmonics[secondaryCount % harmonics.length];
    secondaryHsl = {
      h: (baseHsl.h + harmonic.offset + 360) % 360,
      s: baseHsl.s,
      l: baseHsl.l
    };
  } else if (baseCount === 2) {
    // Two colors: use different blending approaches
    const hsl1 = hexToHsl(state.basePalettes[0].baseHex);
    const hsl2 = hexToHsl(state.basePalettes[1].baseHex);
    
    const blendModes = [
      () => averageHsl([hsl1, hsl2]), // Average
      () => ({ // Complementary to average
        h: (averageHsl([hsl1, hsl2]).h + 180) % 360,
        s: averageHsl([hsl1, hsl2]).s,
        l: averageHsl([hsl1, hsl2]).l
      }),
      () => ({ // Triadic from average
        h: (averageHsl([hsl1, hsl2]).h + 120) % 360,
        s: averageHsl([hsl1, hsl2]).s,
        l: averageHsl([hsl1, hsl2]).l
      }),
      () => ({ // Split complementary
        h: (averageHsl([hsl1, hsl2]).h + 150) % 360,
        s: (hsl1.s + hsl2.s) / 2,
        l: (hsl1.l + hsl2.l) / 2
      }),
      () => ({ // Midpoint hue with boosted saturation
        h: (hsl1.h + hsl2.h) / 2,
        s: Math.min(100, Math.max(hsl1.s, hsl2.s) + 10),
        l: (hsl1.l + hsl2.l) / 2
      })
    ];
    
    secondaryHsl = blendModes[secondaryCount % blendModes.length]();
  } else {
    // More than two: use different averaging strategies
    const hslValues = state.basePalettes.map(p => hexToHsl(p.baseHex));
    const avgHsl = averageHsl(hslValues);
    
    const strategies = [
      () => avgHsl, // Direct average
      () => ({ h: (avgHsl.h + 180) % 360, s: avgHsl.s, l: avgHsl.l }), // Complementary
      () => ({ h: (avgHsl.h + 120) % 360, s: avgHsl.s, l: avgHsl.l }), // Triadic 1
      () => ({ h: (avgHsl.h + 240) % 360, s: avgHsl.s, l: avgHsl.l }), // Triadic 2
      () => ({ h: (avgHsl.h + 90) % 360, s: avgHsl.s, l: avgHsl.l }), // Tetradic 1
      () => ({ h: (avgHsl.h + 270) % 360, s: avgHsl.s, l: avgHsl.l }), // Tetradic 2
      () => ({ // High contrast
        h: avgHsl.h,
        s: Math.min(100, avgHsl.s + 20),
        l: avgHsl.l > 50 ? avgHsl.l - 20 : avgHsl.l + 20
      })
    ];
    
    secondaryHsl = strategies[secondaryCount % strategies.length]();
  }

  // Generate the secondary palette
  const secondaryHex = hslToHex(secondaryHsl.h, secondaryHsl.s, secondaryHsl.l);
  const shades = generateBaseShades(secondaryHex);

  const palette = {
    id: `secondary-${Date.now()}`,
    baseHex: secondaryHex,
    shades,
    derivedFrom
  };

  state.secondaryPalettes.push(palette);
  saveState();
  render();
}

function averageHsl(hslArray) {
  // Average hue (circular mean)
  let sinSum = 0;
  let cosSum = 0;
  
  hslArray.forEach(hsl => {
    const rad = (hsl.h * Math.PI) / 180;
    sinSum += Math.sin(rad);
    cosSum += Math.cos(rad);
  });
  
  const avgRad = Math.atan2(sinSum / hslArray.length, cosSum / hslArray.length);
  let avgHue = (avgRad * 180) / Math.PI;
  if (avgHue < 0) avgHue += 360;

  // Average saturation and lightness
  const avgSat = hslArray.reduce((sum, hsl) => sum + hsl.s, 0) / hslArray.length;
  const avgLight = hslArray.reduce((sum, hsl) => sum + hsl.l, 0) / hslArray.length;

  return {
    h: Math.round(avgHue),
    s: Math.round(avgSat),
    l: Math.round(avgLight)
  };
}

// =====================================================================
// CLIPBOARD OPERATIONS
// =====================================================================

function copyPaletteToClipboard(palette) {
  const steps = [950, 900, 800, 700, 600, 500, 400, 300, 200, 100, 50];
  const lines = steps.map(step => `${step}: ${palette.shades[step]}`);
  const text = lines.join('\n');

  navigator.clipboard.writeText(text)
    .then(() => showToast('Palette copied to clipboard'))
    .catch(() => showToast('Failed to copy to clipboard'));
}

// =====================================================================
// RENDERING
// =====================================================================

function render() {
  renderBasePalettes();
  renderSecondaryPalettes();
  updateBadges();
}

function updateBadges() {
  document.getElementById('baseCount').textContent = state.basePalettes.length;
  document.getElementById('secondaryCount').textContent = state.secondaryPalettes.length;
}

function renderBasePalettes() {
  const container = document.getElementById('basePalettes');
  
  if (state.basePalettes.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"></path>
        </svg>
        <h3>No base colors yet</h3>
        <p>Add a hex color above to get started</p>
      </div>
    `;
    return;
  }

  container.innerHTML = state.basePalettes.map(palette => renderPaletteCard(palette, 'base')).join('');
}

function renderSecondaryPalettes() {
  const container = document.getElementById('secondaryPalettes');
  
  if (state.secondaryPalettes.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
        </svg>
        <h3>No secondary colors yet</h3>
        <p>Click "Generate Secondary Colors" to create harmonious colors</p>
      </div>
    `;
    return;
  }

  container.innerHTML = state.secondaryPalettes.map(palette => renderPaletteCard(palette, 'secondary')).join('');
}

function renderPaletteCard(palette, type) {
  const steps = [950, 900, 800, 700, 600, 500, 400, 300, 200, 100, 50];
  
  const shadesHtml = steps.map(step => `
    <div class="shade-item">
      <div class="shade-swatch" style="background-color: ${palette.shades[step]}" title="${palette.shades[step]}"></div>
      <div class="shade-label">${step}</div>
      <div class="shade-hex">${palette.shades[step]}</div>
    </div>
  `).join('');

  const derivedInfo = palette.derivedFrom ? `
    <div class="derived-info">
      Generated from ${palette.derivedFrom.length} base color${palette.derivedFrom.length > 1 ? 's' : ''}
    </div>
  ` : '';

  return `
    <div class="palette-card" data-id="${palette.id}">
      <div class="palette-header">
        <div class="palette-info">
          <div class="color-preview" style="background-color: ${palette.baseHex}"></div>
          <div class="palette-meta">
            <h3>${type === 'base' ? 'Base' : 'Secondary'} Color</h3>
            <p>${palette.baseHex}</p>
            ${derivedInfo}
          </div>
        </div>
        <div class="palette-actions">
          <button class="icon-btn" onclick="copyPaletteToClipboard(state.${type}Palettes.find(p => p.id === '${palette.id}'))" title="Copy palette">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
            </svg>
          </button>
          ${type === 'base' ? `
            <button class="icon-btn" onclick="deleteBasePalette('${palette.id}')" title="Delete palette">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
              </svg>
            </button>
          ` : `
            <button class="icon-btn" onclick="deleteSecondaryPalette('${palette.id}')" title="Delete palette">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
              </svg>
            </button>
          `}
        </div>
      </div>
      <div class="shades-grid">
        ${shadesHtml}
      </div>
    </div>
  `;
}

// =====================================================================
// UI HELPERS
// =====================================================================

function showToast(message) {
  // Remove existing toast if any
  const existingToast = document.querySelector('.toast');
  if (existingToast) {
    existingToast.remove();
  }

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 300);
  }, 2000);
}

// =====================================================================
// APP INITIALIZATION
// =====================================================================

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
