import { useState } from 'react';
import { Check, ClipboardCopy, FileText } from 'lucide-react';
import type { StrategyPlan } from '../model/repair';
import { workOrderToText } from '../model/repair';

function downloadWorkOrder(plan: StrategyPlan) {
  const blob = new Blob([workOrderToText(plan)], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = `${plan.workOrder.id}-断经修复工单.txt`;
  link.href = url;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function WorkOrderCard({ plan }: { plan: StrategyPlan }) {
  const [copied, setCopied] = useState(false);
  const wo = plan.workOrder;

  async function copy() {
    const text = workOrderToText(plan);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const area = document.createElement('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="repair-card work-order" aria-labelledby="wo-heading" data-testid="repair-work-order">
      <header className="repair-card-head">
        <div>
          <p className="kicker">REPAIR ORDER</p>
          <h3 id="wo-heading">修复工单 <span className="wo-id">{wo.id}</span></h3>
        </div>
        <FileText size={18} aria-hidden="true" />
      </header>

      <div className="wo-yarn">
        <span className="wo-swatch" style={{ backgroundColor: wo.yarnColor }} aria-hidden="true" />
        <div>
          <strong>续线 · {wo.yarnName}</strong>
          <small>{wo.yarnNote}</small>
        </div>
      </div>

      <dl className="wo-ledger">
        <div><dt>领用续线</dt><dd>{wo.issuedMm} mm</dd></div>
        {wo.lines.map(line => (
          <div key={line.key} className={line.kind === 'waste' ? 'wo-waste' : 'wo-knot-line'}>
            <dt title={line.label}>{line.label}</dt>
            <dd data-testid={`wo-line-${line.key}`}>{line.mm} mm</dd>
          </div>
        ))}
        <div className="wo-total"><dt>实际消耗合计</dt><dd>{wo.consumedMm} mm</dd></div>
        <div className="wo-remaining" data-testid="repair-remaining">
          <dt>剩余续线</dt>
          <dd><b>{wo.remainingMm}</b> mm</dd>
        </div>
      </dl>

      <p className="wo-note">拆行重织只复用原提花的纬线与抬升指令；续线仅用于结头，不重复计入纬耗。</p>

      <div className="wo-actions">
        <button type="button" className="button" onClick={() => void copy()} data-testid="wo-copy">
          {copied ? <Check size={15} /> : <ClipboardCopy size={15} />}{copied ? '已复制工单' : '复制工单'}
        </button>
        <button type="button" className="button primary" onClick={() => downloadWorkOrder(plan)} data-testid="wo-download">
          <FileText size={15} /> 下载工单
        </button>
      </div>
    </section>
  );
}
