import * as pdfjsLib from 'pdfjs-dist';
import * as pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import JSZip from 'jszip';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import html2canvas from 'html2canvas';
import {
  hexToRgbNormalized,
  parseSplitGroups,
  readFileAsArrayBuffer,
  readFileAsDataURL,
  stripExtension,
} from './fileHelpers';

if (typeof globalThis !== 'undefined' && !globalThis.pdfjsWorker) {
  globalThis.pdfjsWorker = pdfjsWorker;
}

function ensurePdfBytes(arrayBuffer) {
  return new Uint8Array(arrayBuffer.slice(0));
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image file.'));
    img.src = src;
  });
}

async function normalizeImageToDataUrl(file, outputMime = 'image/jpeg', quality = 0.92) {
  const dataUrl = await readFileAsDataURL(file);
  const img = await loadImageElement(dataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;
  const ctx = canvas.getContext('2d');
  if (outputMime === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0);
  return {
    dataUrl: canvas.toDataURL(outputMime, quality),
    width: canvas.width,
    height: canvas.height,
  };
}

function handlePdfLibError(err, fallback = 'The PDF file could not be processed.') {
  const msg = err?.message || '';
  if (/encrypted/i.test(msg)) {
    return new Error(
      'This PDF is password-protected. Please unlock it first using the Unlock PDF tool (with authorization).'
    );
  }
  if (/Failed to parse/i.test(msg) || /No PDF header/i.test(msg)) {
    return new Error('This file appears to be corrupted or is not a valid PDF document.');
  }
  return new Error(msg || fallback);
}

export async function loadPdfJsDocument(arrayBuffer, password) {
  const loadingTask = pdfjsLib.getDocument({
    data: ensurePdfBytes(arrayBuffer),
    password: password || undefined,
    stopAtErrors: false,
  });
  return loadingTask.promise;
}

export async function getPdfPageCount(file) {
  const buffer = await readFileAsArrayBuffer(file);
  try {
    const doc = await PDFDocument.load(buffer, { ignoreEncryption: false });
    return doc.getPageCount();
  } catch (err) {
    if (/encrypted/i.test(err?.message || '')) {
      throw new Error('ENCRYPTED_PDF');
    }
    // Fallback to pdf.js
    const pdfDoc = await loadPdfJsDocument(buffer);
    const count = pdfDoc.numPages;
    await pdfDoc.destroy();
    return count;
  }
}

export async function renderPdfThumbnails(file, { scale = 0.32, maxPages = 60, onProgress } = {}) {
  const buffer = await readFileAsArrayBuffer(file);
  const pdfDoc = await loadPdfJsDocument(buffer);
  const count = Math.min(pdfDoc.numPages, maxPages);
  const thumbs = [];

  for (let i = 1; i <= count; i++) {
    const page = await pdfDoc.getPage(i);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;
    thumbs.push({
      pageNumber: i,
      index: i - 1,
      dataUrl: canvas.toDataURL('image/jpeg', 0.72),
      width: viewport.width,
      height: viewport.height,
    });
    page.cleanup();
    onProgress?.(Math.round((i / count) * 100));
  }

  const totalPages = pdfDoc.numPages;
  await pdfDoc.destroy();
  return { thumbs, totalPages };
}

function getPageDimensionsPt(size, orientation) {
  const sizes = {
    a4: [595.28, 841.89],
    letter: [612, 792],
    legal: [612, 1008],
  };
  let [w, h] = sizes[size] || sizes.a4;
  if (orientation === 'landscape') [w, h] = [h, w];
  return [w, h];
}

// 1. IMAGE TO PDF
export async function imagesToPdf(files, options = {}, onProgress) {
  const { pageSize = 'a4', orientation = 'portrait', margin = 24, fitMode = 'contain' } = options;
  if (!files?.length) throw new Error('Please add at least one image.');

  let pdf = null;
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const { dataUrl, width: imgW, height: imgH } = await normalizeImageToDataUrl(file, mime, 0.92);

    const imgRatio = imgW / imgH;
    let targetW;
    let targetH;
    if (pageSize === 'fit') {
      targetW = imgW * 0.75 + margin * 2;
      targetH = imgH * 0.75 + margin * 2;
    } else {
      const resolvedOrient =
        orientation === 'auto' ? (imgW > imgH ? 'landscape' : 'portrait') : orientation;
      [targetW, targetH] = getPageDimensionsPt(pageSize, resolvedOrient);
    }

    if (!pdf) {
      pdf = new jsPDF({
        orientation: targetW > targetH ? 'landscape' : 'portrait',
        unit: 'pt',
        format: [targetW, targetH],
      });
    } else {
      pdf.addPage([targetW, targetH], targetW > targetH ? 'landscape' : 'portrait');
    }

    const availW = Math.max(10, targetW - margin * 2);
    const availH = Math.max(10, targetH - margin * 2);
    let drawW = availW;
    let drawH = availH;

    if (pageSize !== 'fit' && fitMode === 'contain') {
      const boxRatio = availW / availH;
      if (imgRatio > boxRatio) {
        drawW = availW;
        drawH = availW / imgRatio;
      } else {
        drawH = availH;
        drawW = availH * imgRatio;
      }
    }

    const x = margin + (availW - drawW) / 2;
    const y = margin + (availH - drawH) / 2;
    pdf.addImage(dataUrl, mime === 'image/png' ? 'PNG' : 'JPEG', x, y, drawW, drawH, undefined, 'FAST');
    onProgress?.(Math.round(((i + 1) / files.length) * 100));
  }

  const blob = pdf.output('blob');
  return {
    blob,
    filename: files.length === 1 ? `${stripExtension(files[0].name)}.pdf` : 'images-combined.pdf',
    pageCount: files.length,
    type: 'pdf',
  };
}

// 2. PDF TO IMAGES
export async function pdfToImages(file, options = {}, onProgress) {
  const { format = 'png', scale = 2.0, quality = 0.92 } = options;
  const buffer = await readFileAsArrayBuffer(file);
  const pdfDoc = await loadPdfJsDocument(buffer);
  const total = pdfDoc.numPages;
  const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
  const ext = format === 'jpg' ? 'jpg' : 'png';
  const baseName = stripExtension(file.name);
  const images = [];

  for (let i = 1; i <= total; i++) {
    const page = await pdfDoc.getPage(i);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
    const dataUrl = canvas.toDataURL(mime, 0.85);
    images.push({
      name: `${baseName}_page_${String(i).padStart(2, '0')}.${ext}`,
      blob,
      previewUrl: dataUrl,
      pageNumber: i,
    });
    page.cleanup();
    onProgress?.(Math.round((i / total) * 100));
  }
  await pdfDoc.destroy();

  if (images.length === 1) {
    return {
      blob: images[0].blob,
      filename: images[0].name,
      images,
      pageCount: 1,
      type: 'images',
    };
  }

  const zip = new JSZip();
  for (const img of images) {
    zip.file(img.name, img.blob);
  }
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  return {
    blob: zipBlob,
    filename: `${baseName}_images.zip`,
    images,
    pageCount: images.length,
    type: 'images',
  };
}

// 3. MERGE PDF
export async function mergePdfs(files, onProgress) {
  if (!files || files.length < 2) {
    throw new Error('Please upload at least 2 PDF files to merge.');
  }
  const merged = await PDFDocument.create();

  for (let i = 0; i < files.length; i++) {
    const buffer = await readFileAsArrayBuffer(files[i]);
    let src;
    try {
      src = await PDFDocument.load(buffer);
    } catch (err) {
      throw handlePdfLibError(err, `Failed to read "${files[i].name}".`);
    }
    const copied = await merged.copyPages(src, src.getPageIndices());
    copied.forEach((p) => merged.addPage(p));
    onProgress?.(Math.round(((i + 1) / files.length) * 100));
  }

  const bytes = await merged.save();
  return {
    blob: new Blob([bytes], { type: 'application/pdf' }),
    filename: 'merged-document.pdf',
    pageCount: merged.getPageCount(),
    type: 'pdf',
  };
}

// 4. SPLIT PDF
export async function splitPdf(file, options = {}, onProgress) {
  const { mode = 'each', ranges = '1-2', everyN = 1 } = options;
  const buffer = await readFileAsArrayBuffer(file);
  let src;
  try {
    src = await PDFDocument.load(buffer);
  } catch (err) {
    throw handlePdfLibError(err);
  }
  const total = src.getPageCount();
  const baseName = stripExtension(file.name);

  let groups = [];
  if (mode === 'each') {
    for (let i = 0; i < total; i++) {
      groups.push({ label: `page_${i + 1}`, pages: [i] });
    }
  } else if (mode === 'every') {
    const step = Math.max(1, Number(everyN) || 1);
    for (let i = 0; i < total; i += step) {
      const end = Math.min(i + step, total);
      const arr = [];
      for (let j = i; j < end; j++) arr.push(j);
      groups.push({ label: `pages_${i + 1}-${end}`, pages: arr });
    }
  } else {
    groups = parseSplitGroups(ranges, total);
  }

  if (groups.length === 1) {
    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(src, groups[0].pages);
    copied.forEach((p) => outDoc.addPage(p));
    const bytes = await outDoc.save();
    onProgress?.(100);
    return {
      blob: new Blob([bytes], { type: 'application/pdf' }),
      filename: `${baseName}_${groups[0].label}.pdf`,
      pageCount: outDoc.getPageCount(),
      type: 'pdf',
    };
  }

  const zip = new JSZip();
  for (let i = 0; i < groups.length; i++) {
    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(src, groups[i].pages);
    copied.forEach((p) => outDoc.addPage(p));
    const bytes = await outDoc.save();
    zip.file(`${baseName}_${String(i + 1).padStart(2, '0')}_${groups[i].label}.pdf`, bytes);
    onProgress?.(Math.round(((i + 1) / groups.length) * 100));
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  return {
    blob: zipBlob,
    filename: `${baseName}_split_${groups.length}_files.zip`,
    pageCount: total,
    splitCount: groups.length,
    type: 'zip',
  };
}

// 5. COMPRESS PDF
export async function compressPdf(file, options = {}, onProgress) {
  const { level = 'balanced' } = options;
  const presets = {
    extreme: { scale: 1.0, quality: 0.42 },
    balanced: { scale: 1.35, quality: 0.62 },
    light: { scale: 1.7, quality: 0.8 },
  };
  const { scale, quality } = presets[level] || presets.balanced;

  const buffer = await readFileAsArrayBuffer(file);
  const pdfDoc = await loadPdfJsDocument(buffer);
  const total = pdfDoc.numPages;

  let outPdf = null;
  for (let i = 1; i <= total; i++) {
    const page = await pdfDoc.getPage(i);
    const baseVp = page.getViewport({ scale: 1.0 });
    const renderVp = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(renderVp.width));
    canvas.height = Math.max(1, Math.floor(renderVp.height));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: renderVp }).promise;

    const imgData = canvas.toDataURL('image/jpeg', quality);
    if (!outPdf) {
      outPdf = new jsPDF({
        orientation: baseVp.width > baseVp.height ? 'landscape' : 'portrait',
        unit: 'pt',
        format: [baseVp.width, baseVp.height],
        compress: true,
      });
    } else {
      outPdf.addPage(
        [baseVp.width, baseVp.height],
        baseVp.width > baseVp.height ? 'landscape' : 'portrait'
      );
    }
    outPdf.addImage(imgData, 'JPEG', 0, 0, baseVp.width, baseVp.height, undefined, 'FAST');
    page.cleanup();
    onProgress?.(Math.round((i / total) * 100));
  }

  await pdfDoc.destroy();
  const blob = outPdf.output('blob');
  const savedPercent = file.size > 0 ? Math.round(((file.size - blob.size) / file.size) * 100) : 0;

  return {
    blob,
    filename: `${stripExtension(file.name)}_compressed.pdf`,
    pageCount: total,
    originalSize: file.size,
    newSize: blob.size,
    savedPercent,
    type: 'pdf',
  };
}

// 6. ROTATE PDF PAGES
export async function rotatePdf(file, pageRotations = {}, onProgress) {
  const buffer = await readFileAsArrayBuffer(file);
  let doc;
  try {
    doc = await PDFDocument.load(buffer);
  } catch (err) {
    throw handlePdfLibError(err);
  }
  const pages = doc.getPages();
  pages.forEach((page, idx) => {
    const delta = Number(pageRotations[idx] || 0);
    if (delta !== 0) {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + delta) % 360));
    }
    onProgress?.(Math.round(((idx + 1) / pages.length) * 100));
  });

  const bytes = await doc.save();
  return {
    blob: new Blob([bytes], { type: 'application/pdf' }),
    filename: `${stripExtension(file.name)}_rotated.pdf`,
    pageCount: pages.length,
    type: 'pdf',
  };
}

// 7. DELETE PDF PAGES
export async function deletePdfPages(file, pagesToDelete = [], onProgress) {
  const buffer = await readFileAsArrayBuffer(file);
  let doc;
  try {
    doc = await PDFDocument.load(buffer);
  } catch (err) {
    throw handlePdfLibError(err);
  }
  const total = doc.getPageCount();
  const delSet = new Set(pagesToDelete);
  const keepIndices = [];
  for (let i = 0; i < total; i++) {
    if (!delSet.has(i)) keepIndices.push(i);
  }
  if (keepIndices.length === 0) {
    throw new Error('You cannot delete every page from the PDF. Keep at least 1 page.');
  }

  const outDoc = await PDFDocument.create();
  const copied = await outDoc.copyPages(doc, keepIndices);
  copied.forEach((p, idx) => {
    outDoc.addPage(p);
    onProgress?.(Math.round(((idx + 1) / copied.length) * 100));
  });
  const bytes = await outDoc.save();
  return {
    blob: new Blob([bytes], { type: 'application/pdf' }),
    filename: `${stripExtension(file.name)}_edited.pdf`,
    pageCount: outDoc.getPageCount(),
    type: 'pdf',
  };
}

// 8. EXTRACT PDF PAGES
export async function extractPdfPages(file, indicesToKeep = [], onProgress) {
  if (!indicesToKeep?.length) {
    throw new Error('Please select at least one page to extract.');
  }
  const buffer = await readFileAsArrayBuffer(file);
  let doc;
  try {
    doc = await PDFDocument.load(buffer);
  } catch (err) {
    throw handlePdfLibError(err);
  }

  const outDoc = await PDFDocument.create();
  const copied = await outDoc.copyPages(doc, indicesToKeep);
  copied.forEach((p, idx) => {
    outDoc.addPage(p);
    onProgress?.(Math.round(((idx + 1) / copied.length) * 100));
  });
  const bytes = await outDoc.save();
  return {
    blob: new Blob([bytes], { type: 'application/pdf' }),
    filename: `${stripExtension(file.name)}_extracted.pdf`,
    pageCount: outDoc.getPageCount(),
    type: 'pdf',
  };
}

// 9 & 22. REORDER / REARRANGE PDF PAGES
export async function reorderPdfPages(file, newOrderIndices = [], onProgress) {
  const buffer = await readFileAsArrayBuffer(file);
  let doc;
  try {
    doc = await PDFDocument.load(buffer);
  } catch (err) {
    throw handlePdfLibError(err);
  }

  const outDoc = await PDFDocument.create();
  const copied = await outDoc.copyPages(doc, newOrderIndices);
  copied.forEach((p, idx) => {
    outDoc.addPage(p);
    onProgress?.(Math.round(((idx + 1) / copied.length) * 100));
  });
  const bytes = await outDoc.save();
  return {
    blob: new Blob([bytes], { type: 'application/pdf' }),
    filename: `${stripExtension(file.name)}_reordered.pdf`,
    pageCount: outDoc.getPageCount(),
    type: 'pdf',
  };
}

// 10. ADD WATERMARK
export async function addWatermark(file, options = {}, onProgress) {
  const {
    text = 'CONFIDENTIAL',
    fontSize = 48,
    opacity = 0.25,
    angle = -45,
    color = '#E53935',
    position = 'center',
  } = options;

  if (!text.trim()) throw new Error('Please enter watermark text.');
  const buffer = await readFileAsArrayBuffer(file);
  let doc;
  try {
    doc = await PDFDocument.load(buffer);
  } catch (err) {
    throw handlePdfLibError(err);
  }

  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const { r, g, b } = hexToRgbNormalized(color);
  const pages = doc.getPages();
  const textWidth = font.widthOfTextAtSize(text, fontSize);

  pages.forEach((page, idx) => {
    const { width, height } = page.getSize();
    if (position === 'tile') {
      const stepX = Math.max(textWidth + 70, 200);
      const stepY = Math.max(fontSize + 90, 160);
      for (let y = 40; y < height + 40; y += stepY) {
        for (let x = 20; x < width + 40; x += stepX) {
          page.drawText(text, {
            x,
            y,
            size: Math.min(fontSize, 32),
            font,
            color: rgb(r, g, b),
            opacity,
            rotate: degrees(angle),
          });
        }
      }
    } else {
      let x = (width - textWidth * Math.cos((angle * Math.PI) / 180)) / 2;
      let y = height / 2 - (textWidth * Math.sin((angle * Math.PI) / 180)) / 2;
      if (position === 'top') {
        x = (width - textWidth) / 2;
        y = height - fontSize - 32;
      } else if (position === 'bottom') {
        x = (width - textWidth) / 2;
        y = 32;
      }
      page.drawText(text, {
        x: Math.max(16, x),
        y: Math.max(16, y),
        size: fontSize,
        font,
        color: rgb(r, g, b),
        opacity,
        rotate: degrees(position === 'center' ? angle : 0),
      });
    }
    onProgress?.(Math.round(((idx + 1) / pages.length) * 100));
  });

  const bytes = await doc.save();
  return {
    blob: new Blob([bytes], { type: 'application/pdf' }),
    filename: `${stripExtension(file.name)}_watermarked.pdf`,
    pageCount: pages.length,
    type: 'pdf',
  };
}

// 11. ADD PAGE NUMBERS
export async function addPageNumbers(file, options = {}, onProgress) {
  const {
    position = 'bottom-center',
    format = 'page-of-total',
    startNumber = 1,
    fontSize = 11,
    margin = 24,
    color = '#334155',
  } = options;

  const buffer = await readFileAsArrayBuffer(file);
  let doc;
  try {
    doc = await PDFDocument.load(buffer);
  } catch (err) {
    throw handlePdfLibError(err);
  }

  const font = await doc.embedFont(StandardFonts.Helvetica);
  const { r, g, b } = hexToRgbNormalized(color);
  const pages = doc.getPages();
  const total = pages.length;

  pages.forEach((page, idx) => {
    const { width, height } = page.getSize();
    const num = startNumber + idx;
    let label = String(num);
    if (format === 'page-of-total') label = `Page ${num} of ${startNumber + total - 1}`;
    else if (format === 'slash') label = `${num} / ${startNumber + total - 1}`;
    else if (format === 'dash') label = `- ${num} -`;

    const textW = font.widthOfTextAtSize(label, fontSize);
    let x = (width - textW) / 2;
    let y = margin;

    if (position.includes('left')) x = margin;
    else if (position.includes('right')) x = width - textW - margin;

    if (position.startsWith('top')) y = height - margin - fontSize;

    page.drawText(label, {
      x,
      y,
      size: fontSize,
      font,
      color: rgb(r, g, b),
    });
    onProgress?.(Math.round(((idx + 1) / total) * 100));
  });

  const bytes = await doc.save();
  return {
    blob: new Blob([bytes], { type: 'application/pdf' }),
    filename: `${stripExtension(file.name)}_numbered.pdf`,
    pageCount: total,
    type: 'pdf',
  };
}

// 12. ADD TEXT TO PDF
export async function addTextToPdf(file, options = {}, onProgress) {
  const {
    text = 'Sample Note',
    pageMode = 'first',
    targetPage = 1,
    xPercent = 10,
    yPercent = 15,
    fontSize = 16,
    color = '#E53935',
    bold = false,
  } = options;

  if (!text.trim()) throw new Error('Please enter the text you want to add.');
  const buffer = await readFileAsArrayBuffer(file);
  let doc;
  try {
    doc = await PDFDocument.load(buffer);
  } catch (err) {
    throw handlePdfLibError(err);
  }

  const font = await doc.embedFont(bold ? StandardFonts.HelveticaBold : StandardFonts.Helvetica);
  const { r, g, b } = hexToRgbNormalized(color);
  const pages = doc.getPages();

  const applyIndices =
    pageMode === 'all'
      ? pages.map((_, i) => i)
      : [Math.min(Math.max(0, (Number(targetPage) || 1) - 1), pages.length - 1)];

  const lines = text.split('\n');
  applyIndices.forEach((pIdx, step) => {
    const page = pages[pIdx];
    const { width, height } = page.getSize();
    const x = (width * Math.min(95, Math.max(0, Number(xPercent)))) / 100;
    const baseY = height - (height * Math.min(95, Math.max(0, Number(yPercent)))) / 100;

    lines.forEach((line, lineIdx) => {
      page.drawText(line, {
        x,
        y: Math.max(12, baseY - lineIdx * (fontSize * 1.35)),
        size: fontSize,
        font,
        color: rgb(r, g, b),
      });
    });
    onProgress?.(Math.round(((step + 1) / applyIndices.length) * 100));
  });

  const bytes = await doc.save();
  return {
    blob: new Blob([bytes], { type: 'application/pdf' }),
    filename: `${stripExtension(file.name)}_annotated.pdf`,
    pageCount: pages.length,
    type: 'pdf',
  };
}

// 13. PROTECT PDF WITH PASSWORD
export async function protectPdf(file, options = {}, onProgress) {
  const {
    userPassword = '',
    ownerPassword = '',
    allowPrint = true,
    allowCopy = false,
    allowModify = false,
  } = options;

  if (!userPassword.trim()) {
    throw new Error('Please enter a password to protect this PDF.');
  }

  const permissions = [];
  if (allowPrint) permissions.push('print');
  if (allowCopy) permissions.push('copy');
  if (allowModify) permissions.push('modify');

  const buffer = await readFileAsArrayBuffer(file);
  const pdfDoc = await loadPdfJsDocument(buffer);
  const total = pdfDoc.numPages;

  let outPdf = null;
  for (let i = 1; i <= total; i++) {
    const page = await pdfDoc.getPage(i);
    const baseVp = page.getViewport({ scale: 1.0 });
    const renderVp = page.getViewport({ scale: 1.8 });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(renderVp.width));
    canvas.height = Math.max(1, Math.floor(renderVp.height));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: renderVp }).promise;

    const imgData = canvas.toDataURL('image/jpeg', 0.88);
    if (!outPdf) {
      outPdf = new jsPDF({
        orientation: baseVp.width > baseVp.height ? 'landscape' : 'portrait',
        unit: 'pt',
        format: [baseVp.width, baseVp.height],
        encryption: {
          userPassword,
          ownerPassword: ownerPassword.trim() || `${userPassword}-owner`,
          userPermissions: permissions,
        },
      });
    } else {
      outPdf.addPage(
        [baseVp.width, baseVp.height],
        baseVp.width > baseVp.height ? 'landscape' : 'portrait'
      );
    }
    outPdf.addImage(imgData, 'JPEG', 0, 0, baseVp.width, baseVp.height, undefined, 'FAST');
    page.cleanup();
    onProgress?.(Math.round((i / total) * 100));
  }

  await pdfDoc.destroy();
  const blob = outPdf.output('blob');
  return {
    blob,
    filename: `${stripExtension(file.name)}_protected.pdf`,
    pageCount: total,
    isEncryptedOutput: true,
    type: 'pdf',
  };
}

// 14. UNLOCK PDF (with user authorization & valid password)
export async function unlockPdf(file, password = '', onProgress) {
  if (!password) {
    throw new Error('Please enter the PDF password to unlock this document.');
  }
  const buffer = await readFileAsArrayBuffer(file);
  let pdfDoc;
  try {
    pdfDoc = await loadPdfJsDocument(buffer, password);
  } catch (err) {
    if (err?.name === 'PasswordException') {
      throw new Error('Incorrect password. Please double-check your authorized password and try again.');
    }
    throw new Error(err?.message || 'Unable to open this PDF.');
  }

  const total = pdfDoc.numPages;
  let outPdf = null;
  for (let i = 1; i <= total; i++) {
    const page = await pdfDoc.getPage(i);
    const baseVp = page.getViewport({ scale: 1.0 });
    const renderVp = page.getViewport({ scale: 2.0 });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(renderVp.width));
    canvas.height = Math.max(1, Math.floor(renderVp.height));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: renderVp }).promise;

    const imgData = canvas.toDataURL('image/jpeg', 0.9);
    if (!outPdf) {
      outPdf = new jsPDF({
        orientation: baseVp.width > baseVp.height ? 'landscape' : 'portrait',
        unit: 'pt',
        format: [baseVp.width, baseVp.height],
      });
    } else {
      outPdf.addPage(
        [baseVp.width, baseVp.height],
        baseVp.width > baseVp.height ? 'landscape' : 'portrait'
      );
    }
    outPdf.addImage(imgData, 'JPEG', 0, 0, baseVp.width, baseVp.height, undefined, 'FAST');
    page.cleanup();
    onProgress?.(Math.round((i / total) * 100));
  }

  await pdfDoc.destroy();
  const blob = outPdf.output('blob');
  return {
    blob,
    filename: `${stripExtension(file.name)}_unlocked.pdf`,
    pageCount: total,
    type: 'pdf',
  };
}

// 15. PDF TO TEXT
export async function pdfToText(file, onProgress) {
  const buffer = await readFileAsArrayBuffer(file);
  const pdfDoc = await loadPdfJsDocument(buffer);
  const total = pdfDoc.numPages;
  const pageTexts = [];

  for (let i = 1; i <= total; i++) {
    const page = await pdfDoc.getPage(i);
    const content = await page.getTextContent();
    let lastY = null;
    let pageStr = '';
    for (const item of content.items) {
      if (!('str' in item)) continue;
      if (lastY !== null && Math.abs(item.transform[5] - lastY) > 6) {
        pageStr += '\n';
      } else if (pageStr && !pageStr.endsWith('\n') && !pageStr.endsWith(' ') && item.str) {
        pageStr += ' ';
      }
      pageStr += item.str;
      lastY = item.transform[5];
    }
    pageTexts.push({ pageNumber: i, text: pageStr.trim() });
    page.cleanup();
    onProgress?.(Math.round((i / total) * 100));
  }
  await pdfDoc.destroy();

  const fullText = pageTexts
    .map((p) => `--- Page ${p.pageNumber} ---\n${p.text || '(No selectable text found on this page)'}`)
    .join('\n\n');
  const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
  return {
    blob,
    filename: `${stripExtension(file.name)}.txt`,
    text: fullText,
    pageCount: total,
    type: 'text',
  };
}

// 16. TEXT TO PDF
export async function textToPdf(text, options = {}, onProgress) {
  const {
    title = '',
    fontSize = 12,
    fontFamily = 'helvetica',
    pageSize = 'a4',
    margin = 48,
    lineHeight = 1.45,
  } = options;

  if (!text?.trim()) throw new Error('Please enter or upload some text first.');

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: pageSize });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const maxW = pageW - margin * 2;
  let y = margin;

  if (title.trim()) {
    pdf.setFont(fontFamily, 'bold');
    pdf.setFontSize(fontSize + 8);
    pdf.setTextColor(15, 23, 42);
    const titleLines = pdf.splitTextToSize(title.trim(), maxW);
    titleLines.forEach((line) => {
      pdf.text(line, margin, y + fontSize + 6);
      y += (fontSize + 8) * 1.25;
    });
    y += 10;
    pdf.setDrawColor(229, 57, 53);
    pdf.setLineWidth(1.5);
    pdf.line(margin, y, margin + 60, y);
    y += 18;
  }

  pdf.setFont(fontFamily, 'normal');
  pdf.setFontSize(fontSize);
  pdf.setTextColor(30, 41, 59);

  const lines = pdf.splitTextToSize(text.replace(/\r\n/g, '\n'), maxW);
  const stepY = fontSize * lineHeight;

  lines.forEach((line, idx) => {
    if (y + stepY > pageH - margin) {
      pdf.addPage();
      y = margin;
    }
    pdf.text(line, margin, y + fontSize);
    y += stepY;
    if (idx % 25 === 0) onProgress?.(Math.round(((idx + 1) / lines.length) * 100));
  });

  onProgress?.(100);
  const blob = pdf.output('blob');
  return {
    blob,
    filename: `${(title || 'document').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`,
    pageCount: pdf.getNumberOfPages(),
    type: 'pdf',
  };
}

// Helper: Render HTML string inside offscreen container to multi-page jsPDF
async function renderHtmlStringToPdf(htmlString, filename = 'document.pdf', pageSize = 'a4', onProgress) {
  onProgress?.(15);
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-10000px';
  container.style.top = '0';
  container.style.width = '794px';
  container.style.padding = '40px';
  container.style.background = '#FFFFFF';
  container.style.color = '#111827';
  container.style.fontFamily = 'Inter, Arial, sans-serif';
  container.style.fontSize = '14px';
  container.style.lineHeight = '1.6';
  container.style.boxSizing = 'border-box';
  container.innerHTML = htmlString;

  // Style basic tags nicely for clean PDF output
  container.querySelectorAll('h1').forEach((el) => {
    el.style.fontSize = '24px';
    el.style.fontWeight = '700';
    el.style.margin = '14px 0 8px';
    el.style.color = '#0f172a';
  });
  container.querySelectorAll('h2').forEach((el) => {
    el.style.fontSize = '19px';
    el.style.fontWeight = '700';
    el.style.margin = '12px 0 6px';
    el.style.color = '#1e293b';
  });
  container.querySelectorAll('p').forEach((el) => {
    el.style.margin = '0 0 8px';
  });
  container.querySelectorAll('table').forEach((el) => {
    el.style.borderCollapse = 'collapse';
    el.style.width = '100%';
    el.style.margin = '10px 0';
  });
  container.querySelectorAll('th, td').forEach((el) => {
    el.style.border = '1px solid #cbd5e1';
    el.style.padding = '6px 8px';
    el.style.textAlign = 'left';
  });
  container.querySelectorAll('img').forEach((el) => {
    el.style.maxWidth = '100%';
    el.style.height = 'auto';
  });

  document.body.appendChild(container);
  onProgress?.(40);

  try {
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#FFFFFF',
      logging: false,
    });
    onProgress?.(75);

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: pageSize });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const imgW = pageW;
    const imgH = (canvas.height * imgW) / canvas.width;

    const totalPages = Math.max(1, Math.ceil(imgH / pageH));
    for (let i = 0; i < totalPages; i++) {
      if (i > 0) pdf.addPage();
      const sliceCanvas = document.createElement('canvas');
      const sliceHeightPx = Math.floor((pageH / imgH) * canvas.height);
      const startY = i * sliceHeightPx;
      const actualH = Math.min(sliceHeightPx, canvas.height - startY);
      if (actualH <= 0) break;

      sliceCanvas.width = canvas.width;
      sliceCanvas.height = actualH;
      const ctx = sliceCanvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
      ctx.drawImage(canvas, 0, startY, canvas.width, actualH, 0, 0, canvas.width, actualH);

      const drawH = (actualH * imgW) / canvas.width;
      pdf.addImage(sliceCanvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, imgW, drawH, undefined, 'FAST');
    }

    onProgress?.(100);
    return {
      blob: pdf.output('blob'),
      filename,
      pageCount: pdf.getNumberOfPages(),
      type: 'pdf',
    };
  } finally {
    container.remove();
  }
}

// 17. WORD TO PDF (.docx)
export async function wordToPdf(file, onProgress) {
  if (/\.doc$/i.test(file.name)) {
    throw new Error(
      'Legacy binary .doc files are not supported in the browser. Please re-save your file as .docx and try again.'
    );
  }
  const buffer = await readFileAsArrayBuffer(file);
  onProgress?.(15);
  const { value: html } = await mammoth.convertToHtml({ arrayBuffer: buffer });
  if (!html || !html.trim()) {
    throw new Error('Could not extract readable content from this .docx file.');
  }
  return renderHtmlStringToPdf(html, `${stripExtension(file.name)}.pdf`, 'a4', onProgress);
}

// 18. EXCEL TO PDF (.xlsx / .xls / .csv)
export async function excelToPdf(file, options = {}, onProgress) {
  const { orientation = 'landscape' } = options;
  const buffer = await readFileAsArrayBuffer(file);
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetNames = workbook.SheetNames;
  if (!sheetNames.length) throw new Error('No worksheets found in this spreadsheet.');

  const pdf = new jsPDF({ orientation, unit: 'pt', format: 'a4' });
  sheetNames.forEach((name, idx) => {
    if (idx > 0) pdf.addPage();
    const sheet = workbook.Sheets[name];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(14);
    pdf.setTextColor(229, 57, 53);
    pdf.text(name, 36, 36);

    if (rows.length === 0) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(11);
      pdf.setTextColor(100, 116, 139);
      pdf.text('(Empty worksheet)', 36, 62);
    } else {
      const head = [rows[0].map((c) => String(c ?? ''))];
      const body = rows.slice(1).map((r) => r.map((c) => String(c ?? '')));
      autoTable(pdf, {
        head,
        body,
        startY: 50,
        styles: { fontSize: 8.5, cellPadding: 4, overflow: 'linebreak' },
        headStyles: { fillColor: [229, 57, 53], textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        margin: { left: 28, right: 28, bottom: 28 },
      });
    }
    onProgress?.(Math.round(((idx + 1) / sheetNames.length) * 100));
  });

  return {
    blob: pdf.output('blob'),
    filename: `${stripExtension(file.name)}.pdf`,
    pageCount: pdf.getNumberOfPages(),
    sheetCount: sheetNames.length,
    type: 'pdf',
  };
}

// 19. POWERPOINT TO PDF (.pptx)
export async function pptxToPdf(file, onProgress) {
  if (/\.ppt$/i.test(file.name)) {
    throw new Error(
      'Legacy binary .ppt files cannot be parsed in the browser. Please save as .pptx and try again.'
    );
  }
  const buffer = await readFileAsArrayBuffer(file);
  const zip = await JSZip.loadAsync(buffer);
  const slideFiles = Object.keys(zip.files)
    .filter((p) => /^ppt\/slides\/slide\d+\.xml$/i.test(p))
    .sort((a, b) => {
      const na = parseInt(a.match(/slide(\d+)/i)?.[1] || '0', 10);
      const nb = parseInt(b.match(/slide(\d+)/i)?.[1] || '0', 10);
      return na - nb;
    });

  if (!slideFiles.length) {
    throw new Error('No slides found. Please verify this is a valid .pptx presentation.');
  }

  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: [960, 540] });
  const parser = new DOMParser();

  for (let i = 0; i < slideFiles.length; i++) {
    if (i > 0) pdf.addPage([960, 540], 'landscape');

    // Slide background & header accent bar
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, 960, 540, 'F');
    pdf.setFillColor(229, 57, 53);
    pdf.rect(0, 0, 960, 8, 'F');

    const xmlText = await zip.files[slideFiles[i]].async('string');
    const xmlDoc = parser.parseFromString(xmlText, 'application/xml');
    const paragraphs = Array.from(xmlDoc.getElementsByTagName('a:p'))
      .map((p) =>
        Array.from(p.getElementsByTagName('a:t'))
          .map((t) => t.textContent || '')
          .join('')
          .trim()
      )
      .filter(Boolean);

    // Try finding embedded image references on this slide
    const slideNum = slideFiles[i].match(/slide(\d+)\.xml/i)?.[1];
    const relPath = `ppt/slides/_rels/slide${slideNum}.xml.rels`;
    const embeddedImages = [];
    if (zip.files[relPath]) {
      const relXml = await zip.files[relPath].async('string');
      const relDoc = parser.parseFromString(relXml, 'application/xml');
      const rels = Array.from(relDoc.getElementsByTagName('Relationship'));
      for (const rel of rels) {
        const target = rel.getAttribute('Target') || '';
        if (/\.(png|jpe?g|webp)$/i.test(target)) {
          const normalized = `ppt/${target.replace(/^\.\.\//, '')}`;
          if (zip.files[normalized]) {
            const b64 = await zip.files[normalized].async('base64');
            const ext = normalized.toLowerCase().endsWith('.png') ? 'png' : 'jpeg';
            embeddedImages.push(`data:image/${ext};base64,${b64}`);
          }
        }
      }
    }

    const hasImage = embeddedImages.length > 0;
    const textMaxW = hasImage ? 500 : 840;
    let y = 76;

    if (paragraphs.length > 0) {
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(26);
      pdf.setTextColor(15, 23, 42);
      const titleLines = pdf.splitTextToSize(paragraphs[0], textMaxW);
      titleLines.slice(0, 3).forEach((line) => {
        pdf.text(line, 56, y);
        y += 34;
      });
      y += 14;

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(16);
      pdf.setTextColor(51, 65, 85);
      for (const para of paragraphs.slice(1)) {
        const lines = pdf.splitTextToSize(`• ${para}`, textMaxW);
        for (const line of lines) {
          if (y > 480) break;
          pdf.text(line, 56, y);
          y += 24;
        }
        y += 6;
      }
    } else if (!hasImage) {
      pdf.setFont('helvetica', 'italic');
      pdf.setFontSize(16);
      pdf.setTextColor(148, 163, 184);
      pdf.text('(No extractable text or images on this slide)', 56, 260);
    }

    if (hasImage) {
      try {
        const img = await loadImageElement(embeddedImages[0]);
        const maxW = 330;
        const maxH = 340;
        const ratio = (img.naturalWidth || 1) / (img.naturalHeight || 1);
        let drawW = maxW;
        let drawH = maxW / ratio;
        if (drawH > maxH) {
          drawH = maxH;
          drawW = maxH * ratio;
        }
        const x = 580 + (maxW - drawW) / 2;
        const iy = 100 + (maxH - drawH) / 2;
        pdf.addImage(embeddedImages[0], embeddedImages[0].includes('png') ? 'PNG' : 'JPEG', x, iy, drawW, drawH, undefined, 'FAST');
      } catch {
        // skip undecodable embedded graphic
      }
    }

    // Slide number footer
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(11);
    pdf.setTextColor(148, 163, 184);
    pdf.text(`Slide ${i + 1} of ${slideFiles.length}`, 860, 514, { align: 'right' });
    onProgress?.(Math.round(((i + 1) / slideFiles.length) * 100));
  }

  return {
    blob: pdf.output('blob'),
    filename: `${stripExtension(file.name)}.pdf`,
    pageCount: slideFiles.length,
    type: 'pdf',
  };
}

// 20. HTML TO PDF
export async function htmlToPdf(htmlContent, options = {}, onProgress) {
  if (!htmlContent?.trim()) {
    throw new Error('Please paste HTML markup or upload an .html file.');
  }
  // Strip <script> tags for safe local rendering
  const sanitized = htmlContent.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  const filename = options.filename ? `${stripExtension(options.filename)}.pdf` : 'html-export.pdf';
  return renderHtmlStringToPdf(sanitized, filename, options.pageSize || 'a4', onProgress);
}

// 21. ADD IMAGES TO PDF
export async function addImagesToPdf(pdfFile, imageFile, options = {}, onProgress) {
  if (!pdfFile) throw new Error('Please upload a base PDF document.');
  if (!imageFile) throw new Error('Please select an image to overlay onto the PDF.');

  const {
    pageMode = 'first',
    targetPage = 1,
    xPercent = 10,
    yPercent = 10,
    widthPercent = 28,
    opacity = 1.0,
  } = options;

  onProgress?.(20);
  const buffer = await readFileAsArrayBuffer(pdfFile);
  let doc;
  try {
    doc = await PDFDocument.load(buffer);
  } catch (err) {
    throw handlePdfLibError(err);
  }

  // Convert to PNG via canvas so WebP/JPG/PNG all embed seamlessly
  const { dataUrl, width: natW, height: natH } = await normalizeImageToDataUrl(
    imageFile,
    'image/png',
    1.0
  );
  const pngBytes = await fetch(dataUrl).then((r) => r.arrayBuffer());
  const embeddedImg = await doc.embedPng(pngBytes);
  onProgress?.(60);

  const pages = doc.getPages();
  const indices =
    pageMode === 'all'
      ? pages.map((_, i) => i)
      : [Math.min(Math.max(0, (Number(targetPage) || 1) - 1), pages.length - 1)];

  indices.forEach((pIdx) => {
    const page = pages[pIdx];
    const { width, height } = page.getSize();
    const drawW = (width * Math.min(95, Math.max(5, Number(widthPercent)))) / 100;
    const drawH = drawW * (natH / natW);
    const x = (width * Math.min(95, Math.max(0, Number(xPercent)))) / 100;
    const y = height - (height * Math.min(95, Math.max(0, Number(yPercent)))) / 100 - drawH;
    page.drawImage(embeddedImg, {
      x: Math.max(0, x),
      y: Math.max(0, y),
      width: drawW,
      height: drawH,
      opacity: Math.min(1, Math.max(0.1, Number(opacity))),
    });
  });

  const bytes = await doc.save();
  onProgress?.(100);
  return {
    blob: new Blob([bytes], { type: 'application/pdf' }),
    filename: `${stripExtension(pdfFile.name)}_with_image.pdf`,
    pageCount: pages.length,
    type: 'pdf',
  };
}

// 23. PDF METADATA VIEWER & EDITOR
export async function readPdfMetadata(file) {
  const buffer = await readFileAsArrayBuffer(file);
  let doc;
  try {
    doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  } catch (err) {
    throw handlePdfLibError(err);
  }
  const pages = doc.getPages();
  const firstSize = pages[0]?.getSize() || { width: 0, height: 0 };

  return {
    fileName: file.name,
    fileSize: file.size,
    pageCount: doc.getPageCount(),
    isEncrypted: doc.isEncrypted,
    title: doc.getTitle() || '',
    author: doc.getAuthor() || '',
    subject: doc.getSubject() || '',
    keywords: (doc.getKeywords() || '').toString(),
    creator: doc.getCreator() || '',
    producer: doc.getProducer() || '',
    creationDate: doc.getCreationDate()?.toISOString() || '',
    modificationDate: doc.getModificationDate()?.toISOString() || '',
    pageDimensions: `${Math.round(firstSize.width)} × ${Math.round(firstSize.height)} pt (${(
      firstSize.width / 72
    ).toFixed(2)} × ${(firstSize.height / 72).toFixed(2)} in)`,
  };
}

export async function updatePdfMetadata(file, meta = {}, onProgress) {
  onProgress?.(30);
  const buffer = await readFileAsArrayBuffer(file);
  let doc;
  try {
    doc = await PDFDocument.load(buffer);
  } catch (err) {
    throw handlePdfLibError(err);
  }
  if (meta.title !== undefined) doc.setTitle(meta.title);
  if (meta.author !== undefined) doc.setAuthor(meta.author);
  if (meta.subject !== undefined) doc.setSubject(meta.subject);
  if (meta.keywords !== undefined) {
    doc.setKeywords(
      meta.keywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean)
    );
  }
  if (meta.creator !== undefined) doc.setCreator(meta.creator);
  doc.setModificationDate(new Date());
  onProgress?.(75);
  const bytes = await doc.save();
  onProgress?.(100);
  return {
    blob: new Blob([bytes], { type: 'application/pdf' }),
    filename: `${stripExtension(file.name)}_metadata.pdf`,
    pageCount: doc.getPageCount(),
    type: 'pdf',
  };
}
