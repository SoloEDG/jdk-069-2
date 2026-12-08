import { Wrench } from 'lucide-react';
import type { LoomDocument } from '../../../shared/document';
import type { RepairSession } from '../model/useRepairSession';
import { RepairLedger } from './RepairLedger';
import { StrategyCompare } from './StrategyCompare';
import { WorkOrderCard } from './WorkOrderCard';

interface Props {
  document: LoomDocument;
  session: RepairSession;
}

export function RepairRehearsal({ document, session }: Props) {
  function viewCanvas() {
    window.document.getElementById('stage-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <section className="repair-section" id="repair-rehearsal" aria-labelledby="repair-heading" data-testid="repair-panel">
      <header className="repair-section-head">
        <div className="repair-heading-text">
          <p className="kicker"><Wrench size={12} aria-hidden="true" /> WARP BREAK REHEARSAL</p>
          <h2 id="repair-heading">断经接续排练</h2>
          <p className="repair-intro">
            在逐行织造中排练一次断经接续：选定断线行与经线，记录织口前后剩下的线长；
            拆行不得超过最近三行，续线结头须在随后两行内留在反面，量出的接头长度须足够穿过织口。
            已拆行按修复后的实际经线重新织，保留行中的旧结头继续占位。下方以两个相邻断线点的案例，
            并排比较「先抽一行」与「先接续」各自能保住的已织图形，并按实际消耗出具剩余续线工单。
          </p>
        </div>
        <div className="segmented scenario-switch" role="group" aria-label="排练案例">
          <button type="button" aria-pressed={session.scenarioId === 'adjacent-pair'}
            className={session.scenarioId === 'adjacent-pair' ? 'is-active' : ''}
            data-testid="scenario-pair"
            onClick={() => session.setScenario('adjacent-pair')}>
            双断线点相邻案例
          </button>
          <button type="button" aria-pressed={session.scenarioId === 'custom'}
            className={session.scenarioId === 'custom' ? 'is-active' : ''}
            data-testid="scenario-custom"
            onClick={() => session.setScenario('custom')}>
            单点自定义
          </button>
        </div>
      </header>

      <div className="repair-grid">
        <RepairLedger document={document} session={session} onViewCanvas={viewCanvas} />
        <StrategyCompare comparison={session.comparison} selected={session.strategy}
          onSelect={session.selectStrategy} onViewCanvas={viewCanvas} />
        <WorkOrderCard plan={session.plan} />
      </div>
    </section>
  );
}
