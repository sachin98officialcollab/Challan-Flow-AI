export interface PartyItem {
  id: string;
  name: string;
  gstin: string | null;
  phone: string | null;
  city: string | null;
  processType: string;
  allowedWastagePct: string | number;
  creditDays: number;
  _count?: {
    challans: number;
    debitNotes: number;
  };
}

export interface LotItem {
  id: string;
  lotCode: string;
  itemName: string;
  hsnCode: string | null;
  unit: "MTR" | "KG" | "PCS" | "ROLL";
  unitValue: string | number;
  initialQty: string | number;
  inHouseQty: string | number;
  atJobWorkQty: string | number;
  wastageQty: string | number;
  status: string;
  createdAt?: string;
}

export interface ChallanLineItem {
  id: string;
  lotId: string;
  processStage: string | null;
  sentQty: string | number;
  receivedQty: string | number;
  wastageQty: string | number;
  actualWastagePct: string | number;
  allowedWastagePct: string | number;
  isExcessWastage: boolean;
  jobWorkRate?: string | number;
  gstRate?: string | number;
  balanceQty: string | number;
  outwardLineId?: string | null;
  lot: {
    id: string;
    lotCode: string;
    itemName: string;
    unit: string;
    hsnCode?: string | null;
    unitValue?: string | number;
  };
}

export interface DebitNoteItem {
  id: string;
  debitNoteNo: string;
  partyId?: string;
  challanId?: string;
  excessQty: string | number;
  deductionAmount: string | number;
  reason: string;
  status: "ISSUED" | "SETTLED";
  createdAt?: string;
  party?: { name: string; gstin?: string | null };
  challan?: { challanNo: string; challanDate?: string; status?: string };
}

export interface ChallanItem {
  id: string;
  challanNo: string;
  challanDate: string;
  direction: "OUTWARD" | "INWARD";
  vehicleNo: string | null;
  ewayBillNo: string | null;
  imageUrl?: string | null;
  aiConfidence: number | null;
  status: "DRAFT" | "VERIFIED" | "WASTAGE_HOLD";
  notes?: string | null;
  createdAt?: string;
  party: {
    id: string;
    name: string;
    gstin?: string | null;
    processType: string;
    allowedWastagePct: string | number;
  };
  createdBy?: {
    id: string;
    name: string;
    role: string;
  };
  lines: ChallanLineItem[];
  debitNotes: DebitNoteItem[];
}

export interface AgingAlert {
  lineId: string;
  challanNo: string;
  partyName: string;
  lotCode: string;
  itemName: string;
  balanceQty: number;
  unit: string;
  daysElapsed: number;
  daysRemaining180: number;
  daysRemaining365: number;
}

export interface DashboardPayload {
  tenant: {
    id: string;
    name: string;
    gstin: string | null;
    stateCode: string;
    city: string | null;
    address?: string | null;
    industryType: string;
    planTier: string;
    status: string;
  };
  user: {
    id: string;
    name: string;
    email: string;
    role: "FACTORY_ADMIN" | "FLOOR_SUPERVISOR" | "ACCOUNTANT";
  };
  impersonatedBy: string | null;
  canViewFinancials: boolean;
  kpis: {
    inHouseValue: number;
    atJobWorkValue: number;
    openBalanceQty: number;
    totalWastageQty: number;
    issuedDebitNotesCount: number;
    issuedDebitAmount: number;
  };
  agingAlerts: AgingAlert[];
  debitNotes: DebitNoteItem[];
  recentChallans: ChallanItem[];
}

export interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
  actorName: string;
  actorRole: string;
}

export interface Itc04Row {
  table: string;
  challanNo: string;
  challanDate: string;
  direction: "OUTWARD" | "INWARD";
  jobWorkerName: string;
  jobWorkerGstin: string;
  lotCode: string;
  itemName: string;
  hsnCode: string;
  unit: string;
  sentQty: number;
  receivedQty: number;
  wastageQty: number;
  balanceQty: number;
  taxableValue: number;
  jobWorkRate: number;
  gstRate: number;
  daysElapsed: number;
  daysRemaining180: number;
  agingStatus: string;
  status: string;
}

export function formatINR(val: number | string): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(val) || 0);
}

export function formatQty(val: number | string): string {
  const num = Number(val) || 0;
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 3,
  }).format(num);
}
