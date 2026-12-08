import type { LoomDocument, Side } from '../../../shared/document';

/**
 * 断经接续排练引擎
 * ----------------
 * 以织距模型把「断线行 / 经线」「织口前后残线」「拆行边界」「结头反面窗口」
 * 「接头穿口长度」「图形保全」「续线消耗」统一成可单测的纯函数。
 * 排练只生成预案与标记，不直接改写提花文档；拆行重织以原提花指令 +
 * 修复后的实际经线在工单中落账。
 */

export type StrategyId = 'pull-first' | 'join-first';
export type ScenarioId = 'adjacent-pair' | 'custom';

export interface BreakPoint {
  id: string;
  /** 断线行（0-based，与 document.picks 行号一致） */
  row: number;
  /** 断线经线（0-based，document.warp 列号） */
  end: number;
}

export interface OldKnot {
  id: string;
  row: number;
  end: number;
  note?: string;
}

export interface RepairCase {
  id: ScenarioId;
  title: string;
  subtitle: string;
  breaks: BreakPoint[];
  oldKnots: OldKnot[];
  /** 排练记录：织口前（布侧）断口可引残线，mm */
  frontRemainMm: number;
  /** 排练记录：织口后（经轴侧）断口可引残线，mm */
  backRemainMm: number;
}

export interface RuleCheck {
  id: 'unravel-bound' | 'joint-length' | 'knot-back';
  label: string;
  pass: boolean;
  detail: string;
  actual?: number;
  required?: number;
  unit?: string;
}

export interface KnotOutcome {
  breakId: string;
  row: number;
  end: number;
  yarnIndex: number;
  yarnName: string;
  color: string;
  /** 策略决定的拆行深度（0 或 1） */
  unravelDepth: number;
  /** 结头入布的起始行（重织首行 / 当前织口行） */
  tieRow: number;
  /** 随后两行窗口（tieRow+1、tieRow+2，已夹到文档范围） */
  windowRows: number[];
  /** 窗口内该经线落下（正面看纬纱在上、结头转到反面）的行 */
  backRows: number[];
  /** 结头最终落位行 */
  settleRow: number;
  /** 结头最终出现的面 */
  finalSide: Side;
  /** 随后两行内是否能留在反面 */
  backPass: boolean;
  /** 该结头量出的接头长度 / 实际耗续线 mm */
  measureMm: number;
  consumeMm: number;
}

export interface PatternSegment {
  id: string;
  row: number;
  startEnd: number;
  endEnd: number;
  length: number;
  /** 该图形段在正面由哪个系统压在上面 */
  axis: 'warp' | 'weft';
  yarnIndex: number;
  color: string;
  yarnName: string;
}

export interface OldKnotStatus {
  knot: OldKnot;
  rowRemoved: boolean;
  status: 'retained-occupies' | 'reset-in-rewoven';
  label: string;
}

export interface WorkOrderLine {
  key: string;
  kind: 'knot' | 'waste';
  label: string;
  yarnName?: string;
  color?: string;
  mm: number;
}

export interface WorkOrder {
  id: string;
  strategy: StrategyId;
  strategyLabel: string;
  caseTitle: string;
  yarnName: string;
  yarnColor: string;
  yarnNote: string;
  issuedMm: number;
  lines: WorkOrderLine[];
  consumedMm: number;
  wasteMm: number;
  remainingMm: number;
  knotCount: number;
}

export interface StrategyPlan {
  strategy: StrategyId;
  label: string;
  firstAction: string;
  unravelDepth: number;
  removedRows: number[];
  /** 可恢复行 = 拆掉后须按修复后经线重织的行 */
  recoverableRows: number[];
  knotOutcomes: KnotOutcome[];
  checks: RuleCheck[];
  pass: boolean;
  segments: PatternSegment[];
  preservedSegments: PatternSegment[];
  affectedSegments: PatternSegment[];
  oldKnotStatuses: OldKnotStatus[];
  workOrder: WorkOrder;
}

export interface RepairView {
  strategy: StrategyId;
  scenarioId: ScenarioId;
  breaks: BreakPoint[];
  recoverableRows: number[];
  knots: Array<{
    id: string;
    row: number;
    end: number;
    kind: 'new';
    side: Side;
    backPass: boolean;
  }>;
  oldKnots: Array<{ id: string; row: number; end: number; rowRemoved: boolean }>;
}

/** 排练计量与工艺边界（UI 与引擎共用） */
export const REPAIR_RULES = {
  /** 相邻纬行的打纬间距，mm/行 */
  rowPitchMm: 10,
  /** 最多只能拆掉最近三行 */
  maxUnravelRows: 3,
  /** 结头须在随后两行内留在反面 */
  knotWindowRows: 2,
  /** 接头穿过织口所需的最小量长，mm */
  passRequiredMm: 80,
  /** 工单领用的续线总长，mm */
  stockMm: 600,
  /** 上机引线 / 剪耗，mm（每张工单一次） */
  setupWasteMm: 12,
  /** 先接续（不拆行）时断口处可量出的接头长度 */
  joinDefaultMeasureMm: 74,
  /** 先抽一行（织口退回一个织距）后可量出的接头长度 */
  pullDefaultMeasureMm: 84,
} as const;

export const STRATEGY_META: Record<StrategyId, { label: string; short: string; firstAction: string; hint: string }> = {
  'pull-first': {
    label: '先抽一行',
    short: '抽一行',
    firstAction: '先拆掉离织口最近的一行，再续线打结',
    hint: '拆行使织口退回一个织距，接头量长增加 10 mm；被拆行列入可恢复行并重织。',
  },
  'join-first': {
    label: '先接续',
    short: '先接续',
    firstAction: '不拆行，在当前织口直接续线、打结',
    hint: '不动任何已织行，图形原样保留；但断口处量出的接头偏短，需校验能否穿过织口。',
  },
};

const clampInt = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, Math.round(value)));

export function defaultJointMeasure(strategy: StrategyId): number {
  return strategy === 'pull-first'
    ? REPAIR_RULES.pullDefaultMeasureMm
    : REPAIR_RULES.joinDefaultMeasureMm;
}

/** 内置案例：两个相邻断线点（同一直觉行、相邻经线）+ 一枚保留/受拆影响的旧结头 */
export function buildPresetCase(document: LoomDocument): RepairCase {
  const rows = document.picks.length;
  const ends = document.warp.length;
  const breakRow = clampInt(12, 0, rows - 1); // 第 13 行（0-based 12），紧贴第 12 行实条下方
  const firstEnd = clampInt(13, 0, Math.max(0, ends - 2)); // 第 14 根（0-based 13）
  const secondEnd = clampInt(firstEnd + 1, 0, ends - 1); // 第 15 根（0-based 14）
  const oldRow = clampInt(11, 0, breakRow - 1 >= 0 ? breakRow - 1 : 0); // 第 12 行实条内
  const oldEnd = clampInt(15, 0, ends - 1); // 第 16 根
  return {
    id: 'adjacent-pair',
    title: '双断点相邻 · 双菱花排练案',
    subtitle: '第 13 行织口处，第 14、15 根相邻松烟绿经线同时断头；第 12 行实条内有一枚旧结头',
    breaks: [
      { id: 'B1', row: breakRow, end: firstEnd },
      { id: 'B2', row: breakRow, end: secondEnd === firstEnd ? firstEnd : secondEnd },
    ],
    oldKnots: [{ id: 'K0', row: oldRow, end: oldEnd, note: '上一次接经留下的旧结头' }],
    frontRemainMm: 26,
    backRemainMm: 260,
  };
}

/** 单点自定义案例（来自画布点选或行/经选择器） */
export function buildCustomCase(document: LoomDocument, cell: { row: number; end: number }): RepairCase {
  const rows = document.picks.length;
  const ends = document.warp.length;
  const row = clampInt(cell.row, 0, rows - 1);
  const end = clampInt(cell.end, 0, ends - 1);
  return {
    id: 'custom',
    title: '单点断线排练',
    subtitle: `第 ${row + 1} 行 · 第 ${end + 1} 根经线断线`,
    breaks: [{ id: 'B1', row, end }],
    oldKnots: [],
    frontRemainMm: 26,
    backRemainMm: 180 + (rows - 1 - row) * REPAIR_RULES.rowPitchMm,
  };
}

/**
 * 扫描正面可见的同色连续压纱段（图形段）。
 * 长度 ≥ minLength 的连续同系统、同纱号段视为一个已织图形片段。
 */
export function findPatternSegments(document: LoomDocument, minLength = 3): PatternSegment[] {
  const segments: PatternSegment[] = [];
  const ends = document.warp.length;
  document.picks.forEach((pick, row) => {
    const keyAt = (end: number) => {
      const warpTop = pick.lift[end] === true; // 正面：抬起的经线压在纬上
      const yarnIndex = warpTop ? document.warp[end] : pick.yarn;
      const yarn = document.yarns[yarnIndex] ?? document.yarns[0];
      return { axis: (warpTop ? 'warp' : 'weft') as PatternSegment['axis'], yarnIndex, color: yarn.color, yarnName: yarn.name };
    };
    let start = 0;
    for (let end = 1; end <= ends; end += 1) {
      const prev = keyAt(end - 1);
      const current = end < ends ? keyAt(end) : null;
      const same = current && current.axis === prev.axis && current.yarnIndex === prev.yarnIndex;
      if (!same) {
        const length = end - start;
        if (length >= minLength) {
          const head = keyAt(start);
          segments.push({
            id: `seg-${row}-${start}`,
            row,
            startEnd: start,
            endEnd: end - 1,
            length,
            axis: head.axis,
            yarnIndex: head.yarnIndex,
            color: head.color,
            yarnName: head.yarnName,
          });
        }
        start = end;
      }
    }
  });
  return segments;
}

export function segmentLabel(segment: PatternSegment): string {
  const system = segment.axis === 'warp' ? '经面' : '纬面';
  return `第 ${segment.row + 1} 行 · ${segment.yarnName}${system}实段 · 第 ${segment.startEnd + 1}–${segment.endEnd + 1} 根（${segment.length} 织点）`;
}

function rowLabel(row: number): string {
  return `第 ${row + 1} 行`;
}

/** 计算单个策略下的完整排练预案 */
export function planStrategy(
  document: LoomDocument,
  repairCase: RepairCase,
  strategy: StrategyId,
  measureOverride?: number | null,
): StrategyPlan {
  const meta = STRATEGY_META[strategy];
  const depth = strategy === 'pull-first' ? 1 : 0;
  const measure = clampInt(
    measureOverride ?? defaultJointMeasure(strategy),
    0,
    9999,
  );
  const rows = document.picks.length;

  // 拆行集合：每个断点向织口方向（行号减小方向）拆 depth 行
  const removedSet = new Set<number>();
  for (const br of repairCase.breaks) {
    for (let d = 1; d <= depth; d += 1) {
      const r = br.row - d;
      if (r >= 0 && r < rows) removedSet.add(r);
    }
  }
  const removedRows = [...removedSet].sort((a, b) => a - b);
  const recoverableRows = [...removedRows];

  // 规则 1：拆行边界（最多最近三行）
  const windowLow = Math.max(0, ...repairCase.breaks.map(br => br.row - REPAIR_RULES.maxUnravelRows));
  const windowHigh = Math.min(rows - 1, ...repairCase.breaks.map(br => br.row - 1));
  const unravelPass =
    depth <= REPAIR_RULES.maxUnravelRows &&
    removedRows.every(r => r >= windowLow && r <= windowHigh) &&
    (depth === 0 || removedRows.length > 0);
  const unravelCheck: RuleCheck = {
    id: 'unravel-bound',
    label: '拆行限于最近三行',
    pass: unravelPass,
    detail: depth === 0
      ? `先接续不拆行，织口保持在${rowLabel(repairCase.breaks[0].row)}织点；最近三行范围为 ${rowLabel(windowLow)}–${rowLabel(windowHigh)}`
      : `先抽一行，拆除 ${removedRows.map(rowLabel).join('、')}；均在最近三行 ${rowLabel(windowLow)}–${rowLabel(windowHigh)} 内`,
  };

  // 规则 2：接头量长足够穿过织口
  const lengthPass = measure >= REPAIR_RULES.passRequiredMm;
  const lengthCheck: RuleCheck = {
    id: 'joint-length',
    label: '接头长度足够穿过织口',
    pass: lengthPass,
    actual: measure,
    required: REPAIR_RULES.passRequiredMm,
    unit: 'mm',
    detail: lengthPass
      ? `量出接头 ${measure} mm ≥ 穿口下限 ${REPAIR_RULES.passRequiredMm} mm，接头可穿过织口`
      : `量出接头 ${measure} mm < 穿口下限 ${REPAIR_RULES.passRequiredMm} mm，差 ${REPAIR_RULES.passRequiredMm - measure} mm，接头不能可靠穿过织口`,
  };

  // 规则 3：结头在随后两行内留在反面
  const knotOutcomes: KnotOutcome[] = repairCase.breaks.map(br => {
    const tieRow = clampInt(br.row - depth, 0, rows - 1);
    const windowRows: number[] = [];
    for (let offset = 1; offset <= REPAIR_RULES.knotWindowRows; offset += 1) {
      const r = tieRow + offset;
      if (r >= 0 && r < rows) windowRows.push(r);
    }
    const backRows = windowRows.filter(r => document.picks[r].lift[br.end] === false);
    const backPass = backRows.length > 0;
    const captureLift = document.picks[tieRow]?.lift[br.end] === true;
    const settleRow = backPass ? backRows[0] : tieRow;
    const finalSide: Side = backPass || !captureLift ? 'back' : 'face';
    const yarnIndex = document.warp[br.end] ?? 0;
    const yarn = document.yarns[yarnIndex] ?? document.yarns[0];
    return {
      breakId: br.id,
      row: br.row,
      end: br.end,
      yarnIndex,
      yarnName: yarn.name,
      color: yarn.color,
      unravelDepth: depth,
      tieRow,
      windowRows,
      backRows,
      settleRow,
      finalSide,
      backPass,
      measureMm: measure,
      consumeMm: measure,
    };
  });
  const backPassAll = knotOutcomes.every(o => o.backPass);
  const backCheck: RuleCheck = {
    id: 'knot-back',
    label: '结头随后两行留在反面',
    pass: backPassAll,
    detail: knotOutcomes
      .map(o => {
        const where = o.backRows.length
          ? `于${rowLabel(o.backRows[0])}在反面压牢（结头最终在${o.finalSide === 'back' ? '反' : '正'}面${rowLabel(o.settleRow)}）`
          : `随后两行 ${o.windowRows.map(rowLabel).join('、')} 该经线均抬起，结头停在正面`;
        return `${o.breakId}（${rowLabel(o.row)}·第 ${o.end + 1} 根）${where}`;
      })
      .join('；'),
  };

  const checks = [unravelCheck, lengthCheck, backCheck];
  const pass = checks.every(c => c.pass);

  // 图形保全分析
  const segments = findPatternSegments(document);
  const removedRowSet = new Set(removedRows);
  const preservedSegments = segments.filter(s => !removedRowSet.has(s.row));
  const affectedSegments = segments.filter(s => removedRowSet.has(s.row));

  // 旧结头占位状态
  const oldKnotStatuses: OldKnotStatus[] = repairCase.oldKnots.map(knot => {
    const rowRemoved = removedRowSet.has(knot.row);
    return {
      knot,
      rowRemoved,
      status: rowRemoved ? 'reset-in-rewoven' : 'retained-occupies',
      label: rowRemoved
        ? `旧结头 ${knot.id}（${rowLabel(knot.row)}·第 ${knot.end + 1} 根）随拆行拆除后，在重织行按修复后实际经线复位占位`
        : `旧结头 ${knot.id}（${rowLabel(knot.row)}·第 ${knot.end + 1} 根）所在行未拆，继续原位占位`,
    };
  });

  // 修复工单：按实际消耗列续线
  const primaryYarnIndex = repairCase.breaks[0] ? document.warp[repairCase.breaks[0].end] ?? 0 : 0;
  const primaryYarn = document.yarns[primaryYarnIndex] ?? document.yarns[0];
  const lines: WorkOrderLine[] = knotOutcomes.map(o => ({
    key: `wo-${o.breakId}-knot`,
    kind: 'knot',
    label: `${o.breakId} · ${rowLabel(o.row)} · 第 ${o.end + 1} 根经线续线结头（${o.yarnName}）`,
    yarnName: o.yarnName,
    color: o.color,
    mm: o.consumeMm,
  }));
  lines.push({
    key: 'wo-waste',
    kind: 'waste',
    label: '上机引线、打结绕头与剪耗',
    mm: REPAIR_RULES.setupWasteMm,
  });
  const consumedMm = lines.reduce((sum, line) => sum + line.mm, 0);
  const workOrder: WorkOrder = {
    id: `WO-069-${strategy === 'pull-first' ? 'A' : 'B'}`,
    strategy,
    strategyLabel: meta.label,
    caseTitle: repairCase.title,
    yarnName: primaryYarn.name,
    yarnColor: primaryYarn.color,
    yarnNote: `续线颜色对齐断线经线（第 ${(repairCase.breaks[0]?.end ?? 0) + 1} 根 ${primaryYarn.name}）`,
    issuedMm: REPAIR_RULES.stockMm,
    lines,
    consumedMm,
    wasteMm: REPAIR_RULES.setupWasteMm,
    remainingMm: REPAIR_RULES.stockMm - consumedMm,
    knotCount: knotOutcomes.length,
  };

  return {
    strategy,
    label: meta.label,
    firstAction: meta.firstAction,
    unravelDepth: depth,
    removedRows,
    recoverableRows,
    knotOutcomes,
    checks,
    pass,
    segments,
    preservedSegments,
    affectedSegments,
    oldKnotStatuses,
    workOrder,
  };
}

/** 同一案例下两种策略的并排比较（量长覆盖按策略分别保存） */
export function compareStrategies(
  document: LoomDocument,
  repairCase: RepairCase,
  measures: Partial<Record<StrategyId, number>> = {},
): Record<StrategyId, StrategyPlan> {
  return {
    'pull-first': planStrategy(document, repairCase, 'pull-first', measures['pull-first'] ?? null),
    'join-first': planStrategy(document, repairCase, 'join-first', measures['join-first'] ?? null),
  };
}

/** 交给画布覆盖层的标记视图模型 */
export function buildRepairView(plan: StrategyPlan, repairCase: RepairCase): RepairView {
  return {
    strategy: plan.strategy,
    scenarioId: repairCase.id,
    breaks: repairCase.breaks.map(b => ({ ...b })),
    recoverableRows: plan.recoverableRows,
    knots: plan.knotOutcomes.map(o => ({
      id: `${o.breakId}-new-knot`,
      row: o.settleRow,
      end: o.end,
      kind: 'new' as const,
      side: o.finalSide,
      backPass: o.backPass,
    })),
    oldKnots: plan.oldKnotStatuses.map(s => ({
      id: s.knot.id,
      row: s.knot.row,
      end: s.knot.end,
      rowRemoved: s.rowRemoved,
    })),
  };
}

/** 工单纯文本（复制 / 下载用） */
export function workOrderToText(plan: StrategyPlan): string {
  const wo = plan.workOrder;
  const lines = [
    `织间 · 断经接续修复工单 ${wo.id}`,
    `案例：${wo.caseTitle}`,
    `排练策略：${wo.strategyLabel}`,
    `续线：${wo.yarnName}（${wo.yarnColor}）｜${wo.yarnNote}`,
    `领用续线：${wo.issuedMm} mm`,
    '实际消耗：',
    ...wo.lines.map(line => `  - ${line.label}：${line.mm} mm`),
    `合计消耗：${wo.consumedMm} mm`,
    `剩余续线：${wo.remainingMm} mm`,
    '',
    `拆行与重织：${plan.removedRows.length ? plan.removedRows.map(rowLabel).join('、') + ' 须按修复后实际经线与原提花指令重新织入' : '未拆行，无需重织'}`,
    ...plan.oldKnotStatuses.map(s => `旧结头占位：${s.label}`),
    `校验：${plan.checks.map(c => `${c.label} ${c.pass ? '通过' : '未过'}`).join('；')}`,
  ];
  return lines.join('\n');
}
