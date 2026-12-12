import {Capacitor} from '@capacitor/core';
import {Directory, Filesystem} from '@capacitor/filesystem';
import {Share} from '@capacitor/share';
import {
  calculateMaterialCosts,
  computeMaterialPack,
  countActiveEdges,
  formatBoardGrainLabel,
  formatGrainLabel,
} from '../engine/packer';
import {MaterialSheet, PackedBoard, Project} from '../types/cutting';
import {getWoodPieceStyle} from './colorUtils';

export function buildWhatsAppReportText(project: Project): string {
  const lines: string[] = [];
  lines.push(`*تقرير تقطيع الألواح — ${project.name}*`);
  if (project.clientName.trim()) {
    lines.push(`العميل: ${project.clientName.trim()}`);
  }
  lines.push('──────────────────');

  let grandBoards = 0;
  let grandEdgeMeters = 0;
  let grandCost = 0;

  project.materials.forEach((mat, mIdx) => {
    const pack = computeMaterialPack(mat);
    const costs = calculateMaterialCosts(mat, pack);
    grandBoards += pack.boardsCount;
    grandEdgeMeters += pack.grossEdgeMeters;
    grandCost += costs.totalCost;

    const codeSuffix = mat.woodCode?.trim() ? ` — كود: ${mat.woodCode.trim()}` : '';
    lines.push(`\n*${mIdx + 1}. الخامة: ${mat.name}${codeSuffix}*`);
    lines.push(
      `مقاس اللوح: ${mat.boardH}×${mat.boardW} سم | ${formatBoardGrainLabel(
        mat.boardGrain,
        mat.boardW,
        mat.boardH
      )}${mat.allowance > 0 ? ` | رفة +${mat.allowance} سم` : ''}`
    );
    lines.push(
      `الألواح: *${pack.boardsCount}* | القطع: *${pack.totalQty}* | الاستغلال: ${pack.efficiencyPct.toFixed(
        1
      )}%`
    );
    lines.push(
      `شريط الحرف (PVC): *${pack.grossEdgeMeters.toFixed(1)} متر* (صافي ${pack.netEdgeMeters.toFixed(
        1
      )} م + ${mat.edgeWastePct}% هالك)`
    );

    if (costs.totalCost > 0) {
      lines.push(
        `التكلفة التقديرية: *${Math.round(costs.totalCost).toLocaleString('ar-EG')} ${project.currency}*`
      );
    }

    const validItems = mat.items.filter((i) => Number(i.w) > 0 && Number(i.h) > 0 && i.qty > 0);
    if (validItems.length > 0) {
      lines.push('المقاسات (عرض × طول × عدد):');
      validItems.forEach((it, idx) => {
        const edgeCount = countActiveEdges(it.edges);
        const edgeTxt = edgeCount > 0 ? ` | شريط ${edgeCount}ج` : '';
        const noteTxt = it.note.trim() ? ` — ${it.note.trim()}` : '';
        lines.push(
          `${idx + 1}) ${it.w}×${it.h} × (${it.qty}) [${formatGrainLabel(it.grain)}${edgeTxt}]${noteTxt}`
        );
      });
    }
  });

  lines.push('\n──────────────────');
  lines.push(`*إجمالي الألواح بالمشروع:* ${grandBoards} لوح`);
  lines.push(`*إجمالي شريط الحرف:* ${grandEdgeMeters.toFixed(1)} متر`);
  if (grandCost > 0) {
    lines.push(
      `*إجمالي التكلفة التقديرية:* ${Math.round(grandCost).toLocaleString('ar-EG')} ${project.currency}`
    );
  }

  return lines.join('\n');
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to encode image'));
    reader.readAsDataURL(blob);
  });
}

export async function shareTextViaWhatsApp(text: string): Promise<'shared' | 'copied' | 'opened'> {
  if (Capacitor.isNativePlatform()) {
    try {
      await Share.share({
        title: 'تقرير تقطيع الألواح',
        text,
        dialogTitle: 'مشاركة تقرير التقطيع',
      });
      return 'shared';
    } catch (err) {
      const msg = (err as Error)?.message?.toLowerCase() || '';
      if (msg.includes('cancel')) {
        return 'shared';
      }
    }
  }

  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({
        title: 'تقرير تقطيع الألواح',
        text,
      });
      return 'shared';
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        return 'shared';
      }
    }
  }

  const encoded = encodeURIComponent(text);
  const url = `https://wa.me/?text=${encoded}`;
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return 'opened';
}

export async function copyReportToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

/**
 * Renders a high-resolution PNG Blob of a single packed board diagram
 * suitable for downloading or direct WhatsApp / Android image sharing.
 */
export async function renderBoardToPngBlob(
  material: MaterialSheet,
  board: PackedBoard,
  boardIndex: number,
  projectName: string,
  cutPieceKeys: Set<string>
): Promise<Blob | null> {
  const boardW = material.boardW > 0 ? material.boardW : 122;
  const boardH = material.boardH > 0 ? material.boardH : 244;

  const scale = 4; // e.g., 122*4 = 488px, 244*4 = 976px
  const drawW = Math.round(boardW * scale);
  const drawH = Math.round(boardH * scale);
  const padX = 56;
  const headerH = 128;
  const footerH = 72;

  const canvas = document.createElement('canvas');
  canvas.width = drawW + padX * 2;
  canvas.height = drawH + headerH + footerH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Warm paper background
  ctx.fillStyle = '#F7F5F2';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const woodStyle = getWoodPieceStyle(material.swatchColor);
  const codeText = material.woodCode?.trim() ? ` [${material.woodCode.trim()}]` : '';

  // Header
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#1F1C18';
  ctx.font = '700 28px Cairo, sans-serif';
  ctx.fillText(
    `${projectName} — ${material.name}${codeText} (لوح ${boardIndex + 1})`,
    canvas.width - padX,
    46
  );

  // Color swatch box on top-left of header
  ctx.fillStyle = material.swatchColor || '#D4B690';
  ctx.fillRect(padX, 24, 42, 42);
  ctx.strokeStyle = '#3B342D';
  ctx.lineWidth = 2;
  ctx.strokeRect(padX, 24, 42, 42);

  ctx.fillStyle = '#665E54';
  ctx.font = '600 18px Cairo, sans-serif';
  ctx.fillText(
    `المقاس: ${boardH}×${boardW} سم · ${formatBoardGrainLabel(
      material.boardGrain,
      boardW,
      boardH
    )} · استغلال ${board.utilizationPct.toFixed(0)}% · ${board.placed.length} قطعة`,
    canvas.width - padX,
    84
  );

  // Board frame with waste hatch
  const bx = padX;
  const by = headerH;
  ctx.fillStyle = '#FAF8F5';
  ctx.fillRect(bx, by, drawW, drawH);

  ctx.save();
  ctx.beginPath();
  ctx.rect(bx, by, drawW, drawH);
  ctx.clip();
  ctx.strokeStyle = '#E8E1D6';
  ctx.lineWidth = 3;
  for (let d = -drawH; d < drawW + drawH; d += 18) {
    ctx.beginPath();
    ctx.moveTo(bx + d, by);
    ctx.lineTo(bx + d + drawH, by + drawH);
    ctx.stroke();
  }
  ctx.restore();

  // Draw pieces (LTR coordinates match board coordinates)
  ctx.direction = 'ltr';
  board.placed.forEach((p) => {
    const px = bx + p.x * scale;
    const py = by + p.y * scale;
    const pw = p.pw * scale;
    const ph = p.ph * scale;
    const isCut = cutPieceKeys.has(p.pieceKey);

    let fill = woodStyle.bg;
    let stroke = woodStyle.border;
    let textCol = woodStyle.text;
    let edgeCol = woodStyle.edgeLine;

    if (isCut) {
      fill = '#D3EAD9';
      stroke = '#1F6E4A';
      textCol = '#13472F';
      edgeCol = '#1F6E4A';
    } else if (p.grain === 'width') {
      fill = '#DCE8F7';
      stroke = '#2B5B9E';
      textCol = '#1B3B6B';
      edgeCol = '#2B5B9E';
    } else if (p.grain === 'free') {
      fill = '#E2EFE7';
      stroke = '#2A6F4B';
      textCol = '#17422B';
      edgeCol = '#2A6F4B';
    }

    ctx.fillStyle = fill;
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(px + 1, py + 1, pw - 2, ph - 2);

    // Edge banding indicator lines
    const activeTop = p.rotated ? p.edges.left : p.edges.top;
    const activeBottom = p.rotated ? p.edges.right : p.edges.bottom;
    const activeLeft = p.rotated ? p.edges.bottom : p.edges.left;
    const activeRight = p.rotated ? p.edges.top : p.edges.right;

    ctx.strokeStyle = edgeCol;
    ctx.lineWidth = 5;
    if (activeTop) {
      ctx.beginPath();
      ctx.moveTo(px + 3, py + 4);
      ctx.lineTo(px + pw - 3, py + 4);
      ctx.stroke();
    }
    if (activeBottom) {
      ctx.beginPath();
      ctx.moveTo(px + 3, py + ph - 4);
      ctx.lineTo(px + pw - 3, py + ph - 4);
      ctx.stroke();
    }
    if (activeLeft) {
      ctx.beginPath();
      ctx.moveTo(px + 4, py + 3);
      ctx.lineTo(px + 4, py + ph - 3);
      ctx.stroke();
    }
    if (activeRight) {
      ctx.beginPath();
      ctx.moveTo(px + pw - 4, py + 3);
      ctx.lineTo(px + pw - 4, py + ph - 3);
      ctx.stroke();
    }

    // Label
    ctx.fillStyle = textCol;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = Math.max(12, Math.min(20, Math.floor(Math.min(pw, ph) / 4.2)));
    ctx.font = `700 ${fontSize}px "IBM Plex Mono", monospace`;
    const mainText = isCut ? `✓ ${p.label}` : p.label;
    ctx.fillText(mainText, px + pw / 2, py + ph / 2 - (ph > 70 ? 8 : 0));

    if (ph > 70 && pw > 64) {
      ctx.font = '600 13px Cairo, sans-serif';
      const subText = `${formatGrainLabel(p.grain)}${p.rotated ? ' 90°' : ''}`;
      ctx.fillText(subText, px + pw / 2, py + ph / 2 + 14);
    }
  });

  // Outer board border
  ctx.strokeStyle = '#3B342D';
  ctx.lineWidth = 4;
  ctx.strokeRect(bx, by, drawW, drawH);

  // Dimension captions
  ctx.fillStyle = '#665E54';
  ctx.font = '600 16px Cairo, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`العرض: ${boardW} سم  ×  الطول: ${boardH} سم`, canvas.width / 2, by + drawH + 40);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export async function exportOrShareBoardPng(
  material: MaterialSheet,
  board: PackedBoard,
  boardIndex: number,
  projectName: string,
  cutPieceKeys: Set<string>
): Promise<'shared' | 'downloaded' | 'failed'> {
  const blob = await renderBoardToPngBlob(material, board, boardIndex, projectName, cutPieceKeys);
  if (!blob) return 'failed';

  const fileName = `board-${boardIndex + 1}-${material.boardW}x${material.boardH}.png`;

  if (Capacitor.isNativePlatform()) {
    try {
      const base64Data = await blobToBase64(blob);
      const saved = await Filesystem.writeFile({
        path: fileName,
        data: base64Data,
        directory: Directory.Cache,
      });
      await Share.share({
        title: `مخطط لوح ${boardIndex + 1} — ${material.name}`,
        text: `${projectName} | ${material.name} — لوح رقم ${boardIndex + 1}`,
        url: saved.uri,
        dialogTitle: 'مشاركة أو حفظ صورة اللوح',
      });
      return 'shared';
    } catch (err) {
      const msg = (err as Error)?.message?.toLowerCase() || '';
      if (msg.includes('cancel')) {
        return 'shared';
      }
      try {
        const base64Data = await blobToBase64(blob);
        await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Documents,
        });
        return 'downloaded';
      } catch {
        return 'failed';
      }
    }
  }

  const file = new File([blob], fileName, {type: 'image/png'});

  if (
    typeof navigator !== 'undefined' &&
    navigator.canShare &&
    navigator.canShare({files: [file]}) &&
    navigator.share
  ) {
    try {
      await navigator.share({
        title: `مخطط لوح ${boardIndex + 1} — ${material.name}`,
        text: `${projectName} | ${material.name} — لوح رقم ${boardIndex + 1}`,
        files: [file],
      });
      return 'shared';
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        return 'shared';
      }
    }
  }

  // Fallback: direct PNG download
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return 'downloaded';
}
