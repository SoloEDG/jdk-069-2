import type { Side } from '../../../shared/document';
import { screenEnd } from '../../../shared/coordinates';
import type { RepairView } from '../model/repair';

const BREAK_RED = '#c2372b';
const KNOT_FACE = '#c85a32';
const KNOT_BACK = '#35867a';
const OLD_KNOT = '#ecc36b';
const RECOVER_COPPER = '#9e4b2d';

function drawKnotGlyph(
  context: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  fill: string,
  alpha: number,
  dashed: boolean,
) {
  context.save();
  context.globalAlpha = alpha;
  // 结头两侧沿经线方向（画布竖直方向）的线头
  context.strokeStyle = '#f6e7c8';
  context.lineWidth = Math.max(1.4, radius * 0.22);
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(cx, cy - radius * 1.55);
  context.lineTo(cx, cy - radius * 0.72);
  context.moveTo(cx, cy + radius * 0.72);
  context.lineTo(cx, cy + radius * 1.55);
  context.stroke();

  if (dashed) context.setLineDash([radius * 0.5, radius * 0.36]);
  context.beginPath();
  context.arc(cx, cy, radius, 0, Math.PI * 2);
  context.fillStyle = fill;
  context.fill();
  context.lineWidth = Math.max(1.4, radius * 0.18);
  context.strokeStyle = '#fbe9c8';
  context.stroke();
  context.setLineDash([]);

  // 结心交叉线
  context.beginPath();
  context.moveTo(cx - radius * 0.42, cy - radius * 0.42);
  context.lineTo(cx + radius * 0.42, cy + radius * 0.42);
  context.moveTo(cx + radius * 0.42, cy - radius * 0.42);
  context.lineTo(cx - radius * 0.42, cy + radius * 0.42);
  context.lineWidth = Math.max(1, radius * 0.16);
  context.strokeStyle = 'rgba(255,246,226,0.92)';
  context.stroke();
  context.restore();
}

/**
 * 在织样覆盖层上绘制断经接续排练标记。
 * 坐标全部是文档行/列，列方向按当前查看面镜像到屏幕。
 */
export function drawRepairMarks(
  context: CanvasRenderingContext2D,
  view: RepairView,
  side: Side,
  ends: number,
  unit: number,
) {
  const width = ends * unit;

  // 1) 可恢复行（被拆、须重织的行）：铜色横带 + 虚线边界 + 行首标签
  for (const row of view.recoverableRows) {
    const y = row * unit;
    context.save();
    context.fillStyle = 'rgba(158,75,45,0.18)';
    context.fillRect(0, y, width, unit);
    context.strokeStyle = 'rgba(158,75,45,0.9)';
    context.lineWidth = Math.max(1.2, unit * 0.06);
    context.setLineDash([unit * 0.24, unit * 0.16]);
    context.beginPath();
    context.moveTo(0, y + 1);
    context.lineTo(width, y + 1);
    context.moveTo(0, y + unit - 1);
    context.lineTo(width, y + unit - 1);
    context.stroke();
    context.setLineDash([]);

    const tagW = unit * 1.62;
    const tagH = unit * 0.62;
    const tagX = unit * 0.08;
    const tagY = y + (unit - tagH) / 2;
    context.beginPath();
    context.roundRect(tagX, tagY, tagW, tagH, tagH / 2);
    context.fillStyle = RECOVER_COPPER;
    context.fill();
    context.fillStyle = '#fdf3df';
    context.font = `600 ${Math.max(8, unit * 0.4)}px 'IBM Plex Mono', 'PingFang SC', monospace`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('可恢复', tagX + tagW / 2, tagY + tagH / 2 + 0.5);
    context.restore();
  }

  // 2) 旧结头占位（空心菱形；落在拆行内则用虚线表示随重织复位）
  for (const knot of view.oldKnots) {
    const sx = screenEnd(knot.end, ends, side) * unit + unit / 2;
    const cy = knot.row * unit + unit / 2;
    const r = unit * 0.3;
    context.save();
    context.beginPath();
    context.moveTo(sx, cy - r * 1.15);
    context.lineTo(sx + r * 1.15, cy);
    context.lineTo(sx, cy + r * 1.15);
    context.lineTo(sx - r * 1.15, cy);
    context.closePath();
    context.fillStyle = knot.rowRemoved ? 'rgba(236,195,107,0.10)' : 'rgba(236,195,107,0.22)';
    context.fill();
    context.strokeStyle = OLD_KNOT;
    context.lineWidth = Math.max(1.6, unit * 0.09);
    if (knot.rowRemoved) context.setLineDash([unit * 0.16, unit * 0.12]);
    context.stroke();
    context.setLineDash([]);
    context.fillStyle = OLD_KNOT;
    context.beginPath();
    context.arc(sx, cy, Math.max(1.4, unit * 0.07), 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  // 3) 断线：跨经线的加粗实线中断标记（带浅色描边 halo 保证在花色上可读）
  for (const br of view.breaks) {
    const x0 = screenEnd(br.end, ends, side) * unit;
    const cy = br.row * unit + unit / 2;
    const x1 = x0 + unit * 0.1;
    const x2 = x0 + unit * 0.9;
    context.save();
    context.lineCap = 'round';
    context.strokeStyle = 'rgba(253,243,223,0.9)';
    context.lineWidth = Math.max(5, unit * 0.26);
    context.beginPath();
    context.moveTo(x1, cy);
    context.lineTo(x2, cy);
    context.stroke();
    context.strokeStyle = BREAK_RED;
    context.lineWidth = Math.max(2.6, unit * 0.15);
    context.beginPath();
    context.moveTo(x1, cy);
    context.lineTo(x2, cy);
    context.stroke();
    // 断点中心的断口菱形
    context.beginPath();
    context.moveTo(x0 + unit / 2, cy - unit * 0.2);
    context.lineTo(x0 + unit / 2 + unit * 0.16, cy);
    context.lineTo(x0 + unit / 2, cy + unit * 0.2);
    context.lineTo(x0 + unit / 2 - unit * 0.16, cy);
    context.closePath();
    context.fillStyle = BREAK_RED;
    context.fill();
    context.strokeStyle = '#fdf3df';
    context.lineWidth = 1.2;
    context.stroke();
    context.restore();
  }

  // 4) 续线新结头：按最终出现的面上色；当前查看面一致时高亮，否则半透明 ghost
  for (const knot of view.knots) {
    const sx = screenEnd(knot.end, ends, side) * unit + unit / 2;
    const cy = knot.row * unit + unit / 2;
    const onViewedSide = knot.side === side;
    const fill = knot.side === 'back' ? KNOT_BACK : KNOT_FACE;
    drawKnotGlyph(context, sx, cy, unit * 0.3, fill, onViewedSide ? 1 : 0.5, !knot.backPass && knot.side === 'face');
    if (onViewedSide) {
      context.save();
      context.strokeStyle = knot.side === 'back' ? 'rgba(94,205,184,0.85)' : 'rgba(255,196,120,0.9)';
      context.lineWidth = Math.max(1, unit * 0.05);
      context.beginPath();
      context.arc(sx, cy, unit * 0.42, 0, Math.PI * 2);
      context.stroke();
      context.restore();
    }
  }
}
