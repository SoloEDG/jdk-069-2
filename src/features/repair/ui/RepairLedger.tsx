import { useEffect, useState } from 'react';
import { CheckCircle2, Crosshair, CircleAlert, Ruler, ScrollText, X } from 'lucide-react';
import type { LoomDocument } from '../../../shared/document';
import { REPAIR_RULES, STRATEGY_META } from '../model/repair';
import type { RepairSession } from '../model/useRepairSession';

interface Props {
  document: LoomDocument;
  session: RepairSession;
  onViewCanvas: () => void;
}

function MeasureInput({ value, onCommit }: { value: number; onCommit: (mm: number) => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => {
    setText(String(value));
  }, [value]);
  return (
    <input
      type="number"
      min={0}
      max={500}
      step={1}
      value={text}
      data-testid="repair-measure"
      aria-describedby="measure-require"
      onChange={event => {
        const raw = event.target.value;
        setText(raw);
        if (raw.trim() === '') onCommit(0);
        else {
          const parsed = Number(raw);
          if (!Number.isNaN(parsed)) onCommit(Math.max(0, Math.min(500, Math.round(parsed))));
        }
      }}
    />
  );
}

function CheckRow({ check }: { check: RepairSession['plan']['checks'][number] }) {
  return (
    <li className={`check-row ${check.pass ? 'is-pass' : 'is-fail'}`} data-testid={`check-${check.id}`} data-pass={check.pass}>
      <span className="check-icon" aria-hidden="true">
        {check.pass ? <CheckCircle2 size={15} /> : <CircleAlert size={15} />}
      </span>
      <div>
        <strong>{check.label}</strong>
        <p>{check.detail}</p>
      </div>
    </li>
  );
}

export function RepairLedger({ document, session, onViewCanvas }: Props) {
  const { repairCase, plan, strategy } = session;
  const lengthCheck = plan.checks.find(check => check.id === 'joint-length');
  const custom = session.scenarioId === 'custom';

  function updateCustom(patch: Partial<{ row: number; end: number }>) {
    session.setCustomCell({ ...session.customCell, ...patch });
  }

  return (
    <section className="repair-card ledger-card" aria-labelledby="ledger-heading" data-testid="repair-ledger">
      <header className="repair-card-head">
        <div>
          <p className="kicker">BREAK LEDGER</p>
          <h3 id="ledger-heading">断线台账</h3>
        </div>
        <ScrollText size={18} aria-hidden="true" />
      </header>

      <p className="case-subtitle" data-testid="repair-case-title">{repairCase.subtitle}</p>

      <div className="break-list" aria-label="断线点">
        {repairCase.breaks.map((br, index) => {
          const yarnIndex = document.warp[br.end] ?? 0;
          const yarn = document.yarns[yarnIndex] ?? document.yarns[0];
          return (
            <div className="break-chip" key={br.id} data-testid={`repair-break-${index + 1}`}>
              <span className="break-swatch" style={{ backgroundColor: yarn.color }} aria-hidden="true" />
              <div className="break-chip-main">
                <strong>断线点 {br.id}</strong>
                {custom ? (
                  <div className="break-selects">
                    <label>行
                      <select value={br.row} data-testid={`break-row-${br.id}`}
                        onChange={event => updateCustom({ row: Number(event.target.value) })}>
                        {document.picks.map((_, row) => (
                          <option value={row} key={row}>第 {row + 1} 行</option>
                        ))}
                      </select>
                    </label>
                    <label>经
                      <select value={br.end} data-testid={`break-end-${br.id}`}
                        onChange={event => updateCustom({ end: Number(event.target.value) })}>
                        {document.warp.map((_, end) => (
                          <option value={end} key={end}>第 {end + 1} 根</option>
                        ))}
                      </select>
                    </label>
                  </div>
                ) : (
                  <small>断线行 第 {br.row + 1} 行 · 经线 第 {br.end + 1} 根 · {yarn.name}</small>
                )}
              </div>
              <span className="break-solid-mark" aria-hidden="true" />
            </div>
          );
        })}
        {repairCase.oldKnots.map(knot => (
          <div className="break-chip old-knot-chip" key={knot.id} data-testid="repair-old-knot">
            <span className="old-knot-glyph" aria-hidden="true" />
            <div className="break-chip-main">
              <strong>旧结头 {knot.id} · 占位</strong>
              <small>第 {knot.row + 1} 行 · 第 {knot.end + 1} 根（未拆行中继续占位）</small>
            </div>
          </div>
        ))}
      </div>

      <button type="button" className={`pick-break-button ${session.pickMode ? 'is-picking' : ''}`}
        onClick={session.togglePickMode} aria-pressed={session.pickMode} data-testid="repair-pick-canvas">
        <Crosshair size={15} />
        {session.pickMode ? '点选模式已开：请点击上方织样画布' : '在织样画布上点选断线行与经线'}
        {session.pickMode && <X size={14} />}
      </button>

      <dl className="length-ledger" aria-label="织口前后剩余线长记录" data-testid="repair-lengths">
        <div>
          <dt>织口位置</dt>
          <dd>第 {repairCase.breaks[0].row + 1} 行织点（织距 {REPAIR_RULES.rowPitchMm} mm/行）</dd>
        </div>
        <div>
          <dt>织口前 · 布侧残线</dt>
          <dd><b>{repairCase.frontRemainMm}</b> mm <small>断口可引毛头</small></dd>
        </div>
        <div>
          <dt>织口后 · 经轴侧残线</dt>
          <dd><b>{repairCase.backRemainMm}</b> mm <small>穿综筘可引段</small></dd>
        </div>
      </dl>

      <div className="strategy-field">
        <p className="field-label">接续顺序（驱动画布预览与工单）</p>
        <div className="segmented strategy-switch" role="group" aria-label="选择接续策略">
          {(['pull-first', 'join-first'] as const).map(id => (
            <button type="button" key={id} aria-pressed={strategy === id}
              data-testid={`repair-strategy-${id}`}
              className={strategy === id ? 'is-active' : ''}
              onClick={() => session.selectStrategy(id)}>
              {STRATEGY_META[id].label}
            </button>
          ))}
        </div>
        <p className="strategy-hint">{STRATEGY_META[strategy].hint}</p>
      </div>

      <label className="measure-field">
        <span className="measure-label"><Ruler size={14} aria-hidden="true" />量出的接头长度</span>
        <span className="measure-input-wrap">
          <MeasureInput value={session.currentMeasure} onCommit={session.setMeasure} />
          <em>mm</em>
        </span>
        <span id="measure-require" className={`measure-require ${lengthCheck?.pass ? 'ok-text' : 'bad-text'}`}
          data-testid="repair-measure-gate" data-pass={lengthCheck?.pass}>
          穿口下限 {REPAIR_RULES.passRequiredMm} mm：{lengthCheck?.pass ? '长度足够穿过织口' : `尚差 ${(lengthCheck?.required ?? 0) - (lengthCheck?.actual ?? 0)} mm`}
        </span>
      </label>

      <ul className="check-list" data-testid="repair-checks">
        {plan.checks.map(check => <CheckRow key={check.id} check={check} />)}
      </ul>

      {!plan.pass && strategy === 'join-first' && (
        <button type="button" className="button primary remediation" data-testid="repair-remediate"
          onClick={() => session.selectStrategy('pull-first')}>
          按校验建议改排「先抽一行」（拆 1 行，量长 84 mm）
        </button>
      )}
      <button type="button" className="text-button canvas-jump" onClick={onViewCanvas}>到织样预览查看实线中断与结头标记 →</button>
    </section>
  );
}
