const HISTORY_KEY = 'pdfgen_ai_history_v1';
const RECENT_KEY = 'pdfgen_ai_recent_tools_v1';
const THEME_KEY = 'pdfgen_ai_theme_v1';
const MAX_HISTORY = 25;

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, idx);
  return `${val < 10 && idx > 0 ? val.toFixed(2) : val.toFixed(1)} ${units[idx]}`;
}

export function stripExtension(filename = 'document') {
  return filename.replace(/\.[^.]+$/, '') || 'document';
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function readFileAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(`Failed to read "${file.name}".`));
    reader.readAsArrayBuffer(file);
  });
}

export function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(`Failed to read text from "${file.name}".`));
    reader.readAsText(file);
  });
}

export function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(`Failed to load "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

export function validateFiles(fileList, acceptString = '') {
  const files = Array.from(fileList || []);
  if (!acceptString) return { valid: files, rejected: [] };
  const tokens = acceptString
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const valid = [];
  const rejected = [];

  for (const file of files) {
    if (file.size === 0) {
      rejected.push({ file, reason: 'File is empty (0 bytes).' });
      continue;
    }
    const name = file.name.toLowerCase();
    const type = (file.type || '').toLowerCase();
    const matches = tokens.some((tok) => {
      if (tok.startsWith('.')) return name.endsWith(tok);
      if (tok.endsWith('/*')) return type.startsWith(tok.slice(0, -1));
      return type === tok;
    });
    if (matches) {
      valid.push(file);
    } else {
      rejected.push({ file, reason: 'Unsupported file type for this tool.' });
    }
  }
  return { valid, rejected };
}

/**
 * Parse a 1-indexed page range string like "1-3, 5, 7-9" into unique sorted 0-based indices.
 */
export function parsePageRanges(rangeStr, totalPages) {
  const clean = (rangeStr || '').trim();
  if (!clean) throw new Error('Please enter at least one page or range (e.g. 1-3, 5).');

  const indices = new Set();
  const parts = clean.split(',');

  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (!part) continue;
    if (/^\d+$/.test(part)) {
      const p = Number(part);
      if (p < 1 || p > totalPages) {
        throw new Error(`Page ${p} is out of bounds (document has ${totalPages} pages).`);
      }
      indices.add(p - 1);
    } else if (/^\d+\s*-\s*\d+$/.test(part)) {
      const [startStr, endStr] = part.split('-').map((s) => s.trim());
      const start = Number(startStr);
      const end = Number(endStr);
      if (start < 1 || end < 1 || start > totalPages || end > totalPages) {
        throw new Error(`Range "${part}" is out of bounds (document has ${totalPages} pages).`);
      }
      const lo = Math.min(start, end);
      const hi = Math.max(start, end);
      for (let i = lo; i <= hi; i++) indices.add(i - 1);
    } else {
      throw new Error(`Invalid page range syntax: "${part}". Use formats like 1-3, 5.`);
    }
  }

  if (indices.size === 0) throw new Error('No valid pages selected.');
  return Array.from(indices).sort((a, b) => a - b);
}

/**
 * Parse comma-separated ranges into separate groups (e.g. "1-2, 3-4" -> [[0,1], [2,3]]).
 */
export function parseSplitGroups(rangeStr, totalPages) {
  const clean = (rangeStr || '').trim();
  if (!clean) throw new Error('Please enter ranges like "1-2, 3-5".');

  const groups = [];
  for (const rawPart of clean.split(',')) {
    const part = rawPart.trim();
    if (!part) continue;
    if (/^\d+$/.test(part)) {
      const p = Number(part);
      if (p < 1 || p > totalPages) throw new Error(`Page ${p} is out of range (1–${totalPages}).`);
      groups.push({ label: `p${p}`, pages: [p - 1] });
    } else if (/^\d+\s*-\s*\d+$/.test(part)) {
      const [a, b] = part.split('-').map((s) => Number(s.trim()));
      if (a < 1 || b < 1 || a > totalPages || b > totalPages) {
        throw new Error(`Range "${part}" is out of range (1–${totalPages}).`);
      }
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      const arr = [];
      for (let i = lo; i <= hi; i++) arr.push(i - 1);
      groups.push({ label: `p${lo}-${hi}`, pages: arr });
    } else {
      throw new Error(`Invalid range "${part}".`);
    }
  }
  if (!groups.length) throw new Error('No valid page groups found.');
  return groups;
}

export function getHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveHistoryItem(item) {
  try {
    const list = getHistory();
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      ...item,
    };
    const next = [entry, ...list].slice(0, MAX_HISTORY);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export function clearHistory() {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore storage errors
  }
  return [];
}

export function getRecentTools() {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function recordRecentTool(toolId) {
  try {
    const list = getRecentTools().filter((id) => id !== toolId);
    const next = [toolId, ...list].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [toolId];
  }
}

export function getSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function hexToRgbNormalized(hex = '#E53935') {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 0.898, g: 0.224, b: 0.208 };
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}
