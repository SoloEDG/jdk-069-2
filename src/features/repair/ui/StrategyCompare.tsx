import { CheckCircle2, CircleAlert, ShieldCheck, MousePointerClick } from 'lucide-react';
import type { StrategyId, StrategyPlan } from '../model/repair';
import { STRATEGY_META, segmentLabel } from '../model/repair';

interface Props {
  comparison: Record<StrategyId, StrategyPlan>;
  selected: StrategyId;
  onSelect: (strategy: StrategyId) => void;
  onViewCanvas: () => void;
}

function VerdictBadge({ plan }: { plan: StrategyPlan }) {
  const failed = plan.checks.filter(check => !check.pass);
  if (!failed.length) {
    return <span className="verdict pass" data-testid={`verdict-${plan.strategy}`}><CheckCircle2 size={13} /> 三项校验通过</span>;
  }
  return (
    <span className="verdict fail" data-testid={`verdict-${plan.strategy}`}>
      <CircleAlert size={13} /> {failed.length} 项校验待处理
    </span>
  );
}

function KnotSideSummary({ plan }: { plan: StrategyPlan }) {
  return (
    <ul className="compare-knots">
      {plan.knotOutcomes.map(o => (
        <li key={o.breakId}>
          <span className={`side-dot side-${o.finalSide}`} aria-hidden="true" />
          <span>{o.breakId} 结头最终在<b>{o.finalSide === 'back' ? '反面' : '正面'}</b>·第 {o.settleRow + 1} 行</span>
        </li>
      ))}
    </ul>
  );
}

function StrategyCard({ plan, active, onSelect, onViewCanvas }: {
  plan: StrategyPlan;
  active: boolean;
  onSelect: () => void;
  onViewCanvas: () => void;
}) {
  const meta = STRATEGY_META[plan.strategy];
  const lengthCheck = plan.checks.find(c => c.id === 'joint-length');
  const backCheck = plan.checks.find(c => c.id === 'knot-back');
  const unravelCheck = plan.checks.find(c => c.id === 'unravel-bound');
  return (
    <article className={`strategy-card ${active ? 'is-active' : ''}`} data-testid={`strategy-card-${plan.strategy}`}>
      <button type="button" className="strategy-head" onClick={onSelect} aria-pressed={active}
        data-testid={`strategy-select-${plan.strategy}`}>
        <span className="strategy-radio" aria-hidden="true">{active && <ShieldCheck size={13} />}</span>
        <span className="strategy-title">
          <strong>{meta.label}</strong>
          <small>{meta.firstAction}</small>
        </span>
        <VerdictBadge plan={plan} />
      </button>

      <dl className="strategy-facts">
        <div>
          <dt>拆行 / 可恢复行</dt>
          <dd data-testid={`removed-${plan.strategy}`}>
            {plan.removedRows.length
              ? `拆 ${plan.removedRows.length} 行：${plan.removedRows.map(r => `第 ${r + 1} 行`).join('、')}`
              : '不拆行（0 行）'}
          </dd>
        </div>
        <div>
          <dt>拆行边界</dt>
          <dd className={unravelCheck?.pass ? 'ok-text' : 'bad-text'}>{unravelCheck?.pass ? '符合最近三行限制' : unravelCheck?.detail}</dd>
        </div>
        <div>
          <dt>接头量长</dt>
          <dd className={lengthCheck?.pass ? 'ok-text' : 'bad-text'} data-testid={`length-${plan.strategy}`}>
            {plan.knotOutcomes[0]?.measureMm ?? 0} mm / 需 {lengthCheck?.required} mm
            {lengthCheck?.pass ? ' · 足够穿口' : ` · 差 ${(lengthCheck?.required ?? 0) - (lengthCheck?.actual ?? 0)} mm`}
          </dd>
        </div>
        <div>
          <dt>结头最终面</dt>
          <dd><KnotSideSummary plan={plan} /></dd>
        </div>
        <div>
          <dt>反面窗口</dt>
          <dd className={backCheck?.pass ? 'ok-text' : 'bad-text'}>{backCheck?.pass ? '随后两行内均有反面包裹织点' : backCheck?.detail}</dd>
        </div>
        <div>
          <dt>保住已织图形</dt>
          <dd>
            <b data-testid={`preserved-count-${plan.strategy}`}>{plan.preservedSegments.length}</b> 个图形段原样保留
            {plan.affectedSegments.length > 0 && (
              <>；<b className="bad-text">{plan.affectedSegments.length}</b> 段在拆行内需重织恢复</>
            )}
          </dd>
        </div>
        <div>
          <dt>旧结头占位</dt>
          <dd>
            {plan.oldKnotStatuses.length === 0
              ? '本案例无旧结头'
              : plan.oldKnotStatuses.map(s => (
                  <span key={s.knot.id} className={s.rowRemoved ? 'occupancy-reset' : 'occupancy-keep'} data-testid={`old-knot-${s.knot.id}-${plan.strategy}`}>
                    {s.rowRemoved ? '随拆行重织复位' : '保留行继续占位'}（第 {s.knot.row + 1} 行·第 {s.knot.end + 1} 根）
                  </span>
                ))}
          </dd>
        </div>
        <div className="fact-remaining">
          <dt>工单剩余续线</dt>
          <dd><b data-testid={`remaining-${plan.strategy}`}>{plan.workOrder.remainingMm}</b> mm</dd>
        </div>
      </dl>

      <div className="strategy-foot">
        <button type="button" className="button" onClick={onSelect}>在预览中采用此方案</button>
        <button type="button" className="icon-button" onClick={onViewCanvas} aria-label="滚动到织样预览查看标记" title="到织样预览查看标记">
          <MousePointerClick size={16} />
        </button>
      </div>
    </article>
  );
}

export function StrategyCompare({ comparison, selected, onSelect, onViewCanvas }: Props) {
  const active = comparison[selected];
  return (
    <section className="repair-card compare-card" aria-labelledby="compare-heading" data-testid="repair-compare">
      <header className="repair-card-head">
        <div>
          <p className="kicker">TWO BREAKS · TWO ROUTES</p>
          <h3 id="compare-heading">相邻双断点 · 两种接续顺序比较</h3>
        </div>
      </header>
      <div className="strategy-grid">
        <StrategyCard plan={comparison['pull-first']} active={selected === 'pull-first'}
          onSelect={() => onSelect('pull-first')} onViewCanvas={onViewCanvas} />
        <StrategyCard plan={comparison['join-first']} active={selected === 'join-first'}
          onSelect={() => onSelect('join-first')} onViewCanvas={onViewCanvas} />
      </div>

      <div className="pattern-lists">
        <div className="pattern-col">
          <h4><span className="pattern-dot keep" aria-hidden="true" />原样保住的已织图形（{active.preservedSegments.length} 段）</h4>
          <ul className="segment-list" data-testid="preserved-segments">
            {active.preservedSegments.slice(0, 10).map(seg => (
              <li key={seg.id}><i style={{ backgroundColor: seg.color }} aria-hidden="true" />{segmentLabel(seg)}</li>
            ))}
            {active.preservedSegments.length > 10 && <li className="segment-more">其余 {active.preservedSegments.length - 10} 段同样保留在未拆行中</li>}
            {active.preservedSegments.length === 0 && <li className="segment-empty">无</li>}
          </ul>
        </div>
        <div className="pattern-col">
          <h4><span className="pattern-dot recover" aria-hidden="true" />可恢复行内 · 拆后按修复经线重织（{active.affectedSegments.length} 段）</h4>
          <ul className="segment-list" data-testid="affected-segments">
            {active.affectedSegments.map(seg => (
              <li key={seg.id}><i style={{ backgroundColor: seg.color }} aria-hidden="true" />{segmentLabel(seg)}<em>重织恢复</em></li>
            ))}
            {active.affectedSegments.length === 0 && <li className="segment-empty">本次不拆行，全部图形原样保住</li>}
          </ul>
        </div>
      </div>

      <p className="compare-note">
        比较口径：图形段按正面连续同色压纱扫描（≥3 织点）。「保住」指所在行未拆、织纹与旧结头原样保留；
        「可恢复」指所在行被拆，须按修复后的实际经线（含新续线结头）与原提花指令重新织入。
      </p>
    </section>
  );
}
