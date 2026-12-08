import type { RepairView } from '../model/repair';

/** 织样画布下方的排练标记图例 */
export function RepairLegend({ view }: { view: RepairView }) {
  return (
    <div className="repair-legend" data-testid="repair-legend" aria-label="断经接续预览图例">
      <span className="legend-item"><i className="legend-break" aria-hidden="true" />实线中断</span>
      <span className="legend-item"><i className="legend-knot legend-knot-back" aria-hidden="true" />结头·反面</span>
      <span className="legend-item"><i className="legend-knot legend-knot-face" aria-hidden="true" />结头·正面</span>
      <span className="legend-item"><i className="legend-band" aria-hidden="true" />可恢复行</span>
      <span className="legend-item"><i className="legend-old" aria-hidden="true" />旧结头占位</span>
      <span className="legend-strategy">当前预览：{view.strategy === 'pull-first' ? '先抽一行' : '先接续'}</span>
    </div>
  );
}
