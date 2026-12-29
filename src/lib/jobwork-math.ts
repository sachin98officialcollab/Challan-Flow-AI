export function round3(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateWastageMetrics(params: {
  sentQty: number;
  receivedQty: number;
  allowedWastagePct: number;
  unitValue: number;
}) {
  const sentQty = Math.max(0, round3(params.sentQty));
  const receivedQty = Math.max(0, round3(params.receivedQty));
  const allowedPct = Math.max(0, round2(params.allowedWastagePct));
  const unitValue = Math.max(0, round2(params.unitValue));

  const wastageQty = round3(Math.max(0, sentQty - receivedQty));
  const actualWastagePct =
    sentQty > 0 ? round2((wastageQty / sentQty) * 100) : 0;

  const allowedQty = round3((sentQty * allowedPct) / 100);
  const excessQty = round3(Math.max(0, wastageQty - allowedQty));
  const isExcessWastage = excessQty > 0.001;
  const deductionAmount = round2(excessQty * unitValue);

  return {
    sentQty,
    receivedQty,
    wastageQty,
    actualWastagePct,
    allowedWastagePct: allowedPct,
    allowedQty,
    excessQty,
    isExcessWastage,
    deductionAmount,
  };
}

export function deriveLotStatus(params: {
  inHouseQty: number;
  atJobWorkQty: number;
  hasBeenMoved: boolean;
}): "IN_HOUSE" | "AT_JOB_WORK" | "PARTIAL_RETURNED" | "COMPLETED" {
  const inHouse = round3(params.inHouseQty);
  const atJobWork = round3(params.atJobWorkQty);

  if (atJobWork > 0.001) {
    return params.hasBeenMoved ? "PARTIAL_RETURNED" : "AT_JOB_WORK";
  }
  if (inHouse > 0.001) {
    return params.hasBeenMoved ? "COMPLETED" : "IN_HOUSE";
  }
  return params.hasBeenMoved ? "COMPLETED" : "IN_HOUSE";
}
