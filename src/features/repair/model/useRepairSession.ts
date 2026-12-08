import { useMemo, useState } from 'react';
import type { FabricCell, LoomDocument } from '../../../shared/document';
import {
  buildCustomCase,
  buildPresetCase,
  buildRepairView,
  compareStrategies,
  defaultJointMeasure,
  planStrategy,
  type RepairCase,
  type StrategyPlan,
  type StrategyId,
} from './repair';

export interface RepairSession {
  scenarioId: RepairCase['id'];
  strategy: StrategyId;
  pickMode: boolean;
  customCell: FabricCell;
  repairCase: RepairCase;
  plan: StrategyPlan;
  comparison: Record<StrategyId, StrategyPlan>;
  view: ReturnType<typeof buildRepairView>;
  /** 当前策略下输入框应显示的量长（含用户覆盖） */
  currentMeasure: number;
  setScenario: (id: RepairCase['id']) => void;
  selectStrategy: (strategy: StrategyId) => void;
  setMeasure: (mm: number) => void;
  setCustomCell: (cell: FabricCell) => void;
  togglePickMode: () => void;
  pickBreak: (cell: FabricCell) => void;
}

export function useRepairSession(document: LoomDocument, activeCell: FabricCell): RepairSession {
  const [scenarioId, setScenarioId] = useState<RepairCase['id']>('adjacent-pair');
  const [strategy, setStrategy] = useState<StrategyId>('pull-first');
  const [pickMode, setPickMode] = useState(false);
  const [customCell, setCustomCell] = useState<FabricCell>({ row: activeCell.row, end: activeCell.end });
  const [measures, setMeasures] = useState<Partial<Record<StrategyId, number>>>({});

  const repairCase = useMemo(
    () => (scenarioId === 'adjacent-pair' ? buildPresetCase(document) : buildCustomCase(document, customCell)),
    [scenarioId, document, customCell],
  );

  const plan = useMemo(
    () => planStrategy(document, repairCase, strategy, measures[strategy] ?? null),
    [document, repairCase, strategy, measures],
  );
  const comparison = useMemo(
    () => compareStrategies(document, repairCase, measures),
    [document, repairCase, measures],
  );
  const view = useMemo(() => buildRepairView(plan, repairCase), [plan, repairCase]);

  return {
    scenarioId,
    strategy,
    pickMode,
    customCell,
    repairCase,
    plan,
    comparison,
    view,
    currentMeasure: measures[strategy] ?? defaultJointMeasure(strategy),
    setScenario: id => {
      setScenarioId(id);
      setPickMode(false);
    },
    selectStrategy: setStrategy,
    setMeasure: mm => setMeasures(current => ({ ...current, [strategy]: mm })),
    setCustomCell,
    togglePickMode: () => setPickMode(current => !current),
    pickBreak: cell => {
      setCustomCell(cell);
      setScenarioId('custom');
      setPickMode(false);
    },
  };
}
