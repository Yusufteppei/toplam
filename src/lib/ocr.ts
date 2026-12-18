import type Tesseract from 'tesseract.js';
import type { Facility, ImportRow } from '../types';
import { HEADER_ALIASES, normalizeHeader } from './excel';
import { createImportRow, type RawImportRow } from './importRows';

export interface OcrProgress {
  stage: 'preparing' | 'loading' | 'reading' | 'reconstructing' | 'done';
  progress: number;
  label: string;
}

export interface OcrResult {
  rows: ImportRow[];
  rawText: string;
  confidence: number;
  headerFound: boolean;
  lineCount: number;
  method: 'table-layout' | 'text-fallback' | 'none';
}

interface OcrWord {
  text: string;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  confidence: number;
}

interface OcrLine {
  text: string;
  y0: number;
  y1: number;
  words: OcrWord[];
  confidence: number;
}

interface HeaderColumn {
  key: string;
  x0: number;
  x1: number;
  center: number;
  label: string;
}

const ALIAS_PHRASES = new Map<string, string>();
for (const [key, aliases] of Object.entries(HEADER_ALIASES)) {
  for (const alias of aliases) {
    ALIAS_PHRASES.set(normalizeHeader(alias), key);
  }
}

let workerPromise: Promise<Tesseract.Worker> | null = null;
let activeLogger: ((message: Tesseract.LoggerMessage) => void) | null = null;
type TesseractModule = typeof import('tesseract.js');
let tesseractPromise: Promise<TesseractModule> | null = null;

async function loadTesseract(): Promise<TesseractModule> {
  if (!tesseractPromise) {
    tesseractPromise = import('tesseract.js')
      .then((runtime) => {
        const fallback = (runtime as { default?: unknown }).default;
        return (fallback ?? runtime) as TesseractModule;
      })
      .catch((error) => {
        tesseractPromise = null;
        throw error;
      });
  }
  return tesseractPromise;
}

function getWorker(): Promise<Tesseract.Worker> {
  if (!workerPromise) {
    workerPromise = loadTesseract()
      .then((TesseractRuntime) =>
        TesseractRuntime.createWorker('eng', TesseractRuntime.OEM.LSTM_ONLY, {
          workerPath: '/ocr/worker.min.js',
          langPath: '/ocr/lang',
          corePath: '/ocr/core',
          logger: (message) => activeLogger?.(message),
        }),
      )
      .catch((error) => {
        workerPromise = null;
        throw error;
      });
  }
  return workerPromise;
}

async function fileToBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ('createImageBitmap' in window) {
    return createImageBitmap(file);
  }
  return new Promise((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('The image could not be opened.'));
    };
    image.src = url;
  });
}

async function prepareImage(file: File): Promise<HTMLCanvasElement> {
  const source = await fileToBitmap(file);
  const sourceWidth = source.width;
  const sourceHeight = source.height;
  if (!sourceWidth || !sourceHeight) {
    throw new Error('The uploaded image is empty.');
  }

  const scale =
    sourceWidth < 1600
      ? Math.min(2.1, 2200 / sourceWidth)
      : Math.min(1, 2800 / sourceWidth);
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Image processing is not available in this browser.');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, width, height);
  if ('close' in source) source.close();

  const imageData = ctx.getImageData(0, 0, width, height);
  const pixels = imageData.data;
  for (let index = 0; index < pixels.length; index += 4) {
    const red = pixels[index];
    const green = pixels[index + 1];
    const blue = pixels[index + 2];
    const luminance = 0.299 * red + 0.587 * green + 0.114 * blue;
    const contrasted = Math.max(
      0,
      Math.min(255, (luminance - 132) * 1.32 + 148),
    );
    pixels[index] = contrasted;
    pixels[index + 1] = contrasted;
    pixels[index + 2] = contrasted;
  }
  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

function clusterWordsByGap(words: OcrWord[], gapThreshold: number): OcrWord[][] {
  const sorted = [...words].sort((a, b) => a.x0 - b.x0);
  const groups: OcrWord[][] = [];
  for (const word of sorted) {
    const current = groups[groups.length - 1];
    if (!current) {
      groups.push([word]);
      continue;
    }
    const previous = current[current.length - 1];
    if (word.x0 - previous.x1 > gapThreshold) {
      groups.push([word]);
    } else {
      current.push(word);
    }
  }
  return groups;
}

function segmentHeaderWords(words: OcrWord[]): Array<{
  key: string;
  words: OcrWord[];
}> {
  const segments: Array<{ key: string; words: OcrWord[] }> = [];
  const tokens = words.map((word) => normalizeHeader(word.text));
  let index = 0;
  while (index < words.length) {
    let matchedLength = 0;
    let matchedKey: string | null = null;
    for (let length = Math.min(4, words.length - index); length >= 1; length -= 1) {
      const phrase = tokens.slice(index, index + length).join(' ');
      const key = ALIAS_PHRASES.get(phrase);
      if (key) {
        matchedLength = length;
        matchedKey = key;
        break;
      }
    }
    if (matchedKey) {
      segments.push({
        key: matchedKey,
        words: words.slice(index, index + matchedLength),
      });
      index += matchedLength;
    } else {
      index += 1;
    }
  }
  return segments;
}

function buildHeaderColumns(
  words: OcrWord[],
  gapThreshold: number,
): HeaderColumn[] {
  const groups = clusterWordsByGap(words, gapThreshold);
  const columns: HeaderColumn[] = [];
  const used = new Set<string>();

  for (const group of groups) {
    const segmented = segmentHeaderWords(group).filter(
      (segment) => segment.words.length > 0,
    );
    const segments =
      segmented.length >= 2 || (segmented.length === 1 && segmented[0].words.length === group.length)
        ? segmented
        : [];

    if (segments.length) {
      for (const segment of segments) {
        if (used.has(segment.key)) continue;
        const x0 = Math.min(...segment.words.map((word) => word.x0));
        const x1 = Math.max(...segment.words.map((word) => word.x1));
        used.add(segment.key);
        columns.push({
          key: segment.key,
          x0,
          x1,
          center: (x0 + x1) / 2,
          label: segment.words.map((word) => word.text).join(' '),
        });
      }
      continue;
    }

    const groupText = group.map((word) => word.text).join(' ');
    const key = matchGroupHeader(groupText);
    if (!key || used.has(key)) continue;
    const x0 = Math.min(...group.map((word) => word.x0));
    const x1 = Math.max(...group.map((word) => word.x1));
    used.add(key);
    columns.push({
      key,
      x0,
      x1,
      center: (x0 + x1) / 2,
      label: groupText,
    });
  }
  return columns.sort((a, b) => a.center - b.center);
}

function matchGroupHeader(text: string): string | null {
  const normalized = normalizeHeader(text);
  if (!normalized) return null;
  for (const [alias, key] of ALIAS_PHRASES) {
    if (alias === normalized) return key;
    if (alias.includes(normalized) && normalized.length >= 4) {
      return key;
    }
  }
  let bestKey: string | null = null;
  let bestScore = 0;
  for (const [alias, key] of ALIAS_PHRASES) {
    const maxLength = Math.max(alias.length, normalized.length);
    let matches = 0;
    for (let i = 0; i < Math.min(alias.length, normalized.length); i += 1) {
      if (alias[i] === normalized[i]) matches += 1;
    }
    const score = matches / maxLength;
    if (score > bestScore) {
      bestScore = score;
      bestKey = key;
    }
  }
  return bestScore >= 0.76 ? bestKey : null;
}

function extractLines(page: Tesseract.Page): OcrLine[] {
  const lines: OcrLine[] = [];
  for (const block of page.blocks ?? []) {
    for (const paragraph of block.paragraphs ?? []) {
      for (const line of paragraph.lines ?? []) {
        const words = (line.words ?? [])
          .map((word) => ({
            text: String(word.text ?? '').trim(),
            x0: word.bbox.x0,
            x1: word.bbox.x1,
            y0: word.bbox.y0,
            y1: word.bbox.y1,
            confidence: word.confidence,
          }))
          .filter((word) => word.text);
        if (!words.length) continue;
        lines.push({
          text: String(line.text ?? ''),
          y0: line.bbox.y0,
          y1: line.bbox.y1,
          words,
          confidence: line.confidence,
        });
      }
    }
  }
  return lines.sort((a, b) => a.y0 - b.y0);
}

export function parseOcrLinesToRawRows(
  lines: OcrLine[],
  pageWidth: number,
): { rawRows: RawImportRow[]; headerFound: boolean; headerY: number } {
  const gapThreshold = Math.max(14, Math.min(30, pageWidth * 0.013));
  let bestHeader: {
    columns: HeaderColumn[];
    y0: number;
    y1: number;
    score: number;
  } | null = null;

  for (const line of lines) {
    if (line.words.length < 3) continue;
    const columns = buildHeaderColumns(line.words, gapThreshold);
    const uniqueKeys = new Set(columns.map((column) => column.key)).size;
    if (
      uniqueKeys >= 4 &&
      (!bestHeader || uniqueKeys > bestHeader.score)
    ) {
      bestHeader = {
        columns,
        y0: line.y0,
        y1: line.y1,
        score: uniqueKeys,
      };
    }
  }

  if (!bestHeader) {
    return { rawRows: [], headerFound: false, headerY: 0 };
  }

  const columns = [...bestHeader.columns].sort((a, b) => a.center - b.center);
  const rawRows: RawImportRow[] = [];
  let rowNumber = 1;
  for (const line of lines) {
    if (line.y0 <= bestHeader.y1 - 4) continue;
    const lineText = line.words.map((word) => word.text).join(' ');
    if (/^(columns?\s*:|synthetic\b|printed\b|note\s*:|page\s+\d)/i.test(lineText)) {
      continue;
    }
    const repeatedHeaders = new Set(
      segmentHeaderWords(line.words).map((segment) => segment.key),
    );
    if (repeatedHeaders.size >= 4) continue;
    const cells = new Map<string, Array<{ text: string; x0: number }>>();
    for (const word of line.words) {
      if (/^[\|_\-—–+.\s]+$/.test(word.text)) continue;
      const center = (word.x0 + word.x1) / 2;
      let nearest = columns[0];
      let nearestDistance = Number.POSITIVE_INFINITY;
      for (const column of columns) {
        const distance = Math.abs(center - column.center);
        if (distance < nearestDistance) {
          nearest = column;
          nearestDistance = distance;
        }
      }
      const cellWords = cells.get(nearest.key) ?? [];
      cellWords.push({ text: word.text, x0: word.x0 });
      cells.set(nearest.key, cellWords);
    }

    const row: RawImportRow = { rowNumber };
    let populated = 0;
    for (const [key, words] of cells.entries()) {
      const value = words
        .sort((a, b) => a.x0 - b.x0)
        .map((word) => word.text)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (value) populated += 1;
      (row as unknown as Record<string, unknown>)[key] = value;
    }
    const hasUsefulCell = Boolean(
      row.hospitalNumber || row.patientName || row.diseaseText,
    );
    if (populated >= 2 && hasUsefulCell) {
      rawRows.push({ ...row, rowNumber });
      rowNumber += 1;
    }
  }
  return {
    rawRows,
    headerFound: true,
    headerY: bestHeader.y0,
  };
}

export function parseOcrTextFallback(text: string): {
  rawRows: RawImportRow[];
  headerFound: boolean;
} {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+$/g, ''))
    .filter((line) => line.trim().length > 2);
  let bestIndex = -1;
  let bestColumns: string[] = [];
  let bestScore = 0;

  for (let index = 0; index < lines.length; index += 1) {
    const partsByWideGap = lines[index]
      .split(/\t| {2,}/)
      .map((part) => part.trim())
      .filter(Boolean);
    const candidateParts =
      partsByWideGap.length >= 3
        ? partsByWideGap
        : lines[index].split(/\s+/).filter(Boolean);
    const mapped = candidateParts
      .map((part) => matchGroupHeader(part))
      .filter((key): key is string => Boolean(key));
    const unique = [...new Set(mapped)];
    if (unique.length > bestScore) {
      bestScore = unique.length;
      bestIndex = index;
      bestColumns = candidateParts.map((part) => matchGroupHeader(part) ?? '');
    }
  }

  if (bestIndex < 0 || bestScore < 4) {
    return { rawRows: [], headerFound: false };
  }

  const rawRows: RawImportRow[] = [];
  let rowNumber = 1;
  for (let index = bestIndex + 1; index < lines.length; index += 1) {
    let parts = lines[index].split(/\t| {2,}/).map((part) => part.trim());
    if (parts.length < 3) parts = lines[index].split(/\s+/).filter(Boolean);
    if (parts.length < Math.min(3, bestColumns.filter(Boolean).length)) continue;
    const row: RawImportRow = { rowNumber };
    bestColumns.forEach((key, columnIndex) => {
      if (key && parts[columnIndex] !== undefined) {
        (row as unknown as Record<string, unknown>)[key] = parts[columnIndex];
      }
    });
    if (row.hospitalNumber || row.patientName || row.diseaseText) {
      rawRows.push({ ...row, rowNumber });
      rowNumber += 1;
    }
  }
  return { rawRows, headerFound: true };
}

function statusLabel(status: string): string {
  const clean = status.replace(/_/g, ' ').trim();
  if (/load|init/i.test(clean)) return 'Preparing local OCR engine';
  if (/recogni/i.test(clean)) return 'Reading table cells';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

export async function runOcrOnImage(
  file: File,
  facility: Facility,
  onProgress?: (progress: OcrProgress) => void,
): Promise<OcrResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Choose a PNG, JPG, WEBP or BMP image of the printed sheet.');
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('The image is larger than 20 MB. Resize or re-photograph it and try again.');
  }

  onProgress?.({
    stage: 'preparing',
    progress: 0.05,
    label: 'Enhancing scan for table text',
  });
  const canvas = await prepareImage(file);

  activeLogger = (message) => {
    const ratio = Math.max(0, Math.min(1, message.progress ?? 0));
    onProgress?.({
      stage: /load|init/i.test(message.status) ? 'loading' : 'reading',
      progress: 0.12 + ratio * 0.68,
      label: statusLabel(message.status),
    });
  };

  let data: Tesseract.Page;
  try {
    onProgress?.({
      stage: 'loading',
      progress: 0.12,
      label: 'Loading offline OCR language model',
    });
    const worker = await getWorker();
    const TesseractRuntime = await loadTesseract();
    await worker.setParameters({
      tessedit_pageseg_mode: TesseractRuntime.PSM.SINGLE_BLOCK,
      preserve_interword_spaces: '1',
      user_defined_dpi: '300',
    });
    const result = await worker.recognize(
      canvas,
      {},
      { blocks: true, text: true },
    );
    data = result.data;
  } finally {
    activeLogger = null;
  }

  onProgress?.({
    stage: 'reconstructing',
    progress: 0.88,
    label: 'Reconstructing spreadsheet rows',
  });

  const lines = extractLines(data);
  let parsed = parseOcrLinesToRawRows(lines, canvas.width);
  let method: OcrResult['method'] = parsed.headerFound ? 'table-layout' : 'none';
  if (!parsed.headerFound || parsed.rawRows.length === 0) {
    const fallback = parseOcrTextFallback(data.text ?? '');
    if (fallback.headerFound) {
      parsed = {
        rawRows: fallback.rawRows,
        headerFound: true,
        headerY: 0,
      };
      method = 'text-fallback';
    }
  }

  const rows = parsed.rawRows.map((raw) =>
    createImportRow(raw, facility, 'ocr'),
  );
  onProgress?.({
    stage: 'done',
    progress: 1,
    label: rows.length
      ? `${rows.length} row${rows.length === 1 ? '' : 's'} found`
      : 'No rows found',
  });

  return {
    rows,
    rawText: data.text ?? '',
    confidence: Math.round(data.confidence ?? 0),
    headerFound: parsed.headerFound,
    lineCount: lines.length,
    method,
  };
}
