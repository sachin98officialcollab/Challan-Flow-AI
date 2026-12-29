import "dotenv/config";
import { config } from "dotenv";
config({ path: ".env.local", override: false });

import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = (
  process.env.DATABASE_URL1 ??
  process.env.DIRECT_URL ??
  process.env.DATABASE_URL
)?.trim();

if (!connectionString) throw new Error("DATABASE_URL missing");

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const SPECS = {
  "tenant": {
    "delegate": "tenant",
    "fields": [
      {
        "name": "id",
        "type": "String",
        "isOpt": false,
        "hasDefault": true,
        "isUpdated": false,
        "isId": true,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "name",
        "type": "String",
        "isOpt": false,
        "hasDefault": false,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "gstin",
        "type": "String",
        "isOpt": true,
        "hasDefault": false,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "stateCode",
        "type": "String",
        "isOpt": false,
        "hasDefault": false,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "city",
        "type": "String",
        "isOpt": true,
        "hasDefault": false,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "address",
        "type": "String",
        "isOpt": true,
        "hasDefault": false,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "industryType",
        "type": "IndustryType",
        "isOpt": false,
        "hasDefault": true,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": [
          "TEXTILE",
          "ENGINEERING",
          "PACKAGING",
          "OTHER"
        ]
      },
      {
        "name": "planTier",
        "type": "PlanTier",
        "isOpt": false,
        "hasDefault": true,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": [
          "STARTER",
          "GROWTH",
          "ENTERPRISE"
        ]
      },
      {
        "name": "status",
        "type": "TenantStatus",
        "isOpt": false,
        "hasDefault": true,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": [
          "PENDING",
          "ACTIVE",
          "SUSPENDED"
        ]
      },
      {
        "name": "trialEndsAt",
        "type": "DateTime",
        "isOpt": true,
        "hasDefault": false,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "createdAt",
        "type": "DateTime",
        "isOpt": false,
        "hasDefault": true,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "updatedAt",
        "type": "DateTime",
        "isOpt": false,
        "hasDefault": false,
        "isUpdated": true,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      }
    ]
  },
  "party": {
    "delegate": "party",
    "fields": [
      {
        "name": "id",
        "type": "String",
        "isOpt": false,
        "hasDefault": true,
        "isUpdated": false,
        "isId": true,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "tenantId",
        "type": "String",
        "isOpt": false,
        "hasDefault": false,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "name",
        "type": "String",
        "isOpt": false,
        "hasDefault": false,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "gstin",
        "type": "String",
        "isOpt": true,
        "hasDefault": false,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "phone",
        "type": "String",
        "isOpt": true,
        "hasDefault": false,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "city",
        "type": "String",
        "isOpt": true,
        "hasDefault": false,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "processType",
        "type": "String",
        "isOpt": false,
        "hasDefault": false,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "allowedWastagePct",
        "type": "Decimal",
        "isOpt": false,
        "hasDefault": true,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "creditDays",
        "type": "Int",
        "isOpt": false,
        "hasDefault": true,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "createdAt",
        "type": "DateTime",
        "isOpt": false,
        "hasDefault": true,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      }
    ]
  },
  "lot": {
    "delegate": "materialLot",
    "fields": [
      {
        "name": "id",
        "type": "String",
        "isOpt": false,
        "hasDefault": true,
        "isUpdated": false,
        "isId": true,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "tenantId",
        "type": "String",
        "isOpt": false,
        "hasDefault": false,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "lotCode",
        "type": "String",
        "isOpt": false,
        "hasDefault": false,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "itemName",
        "type": "String",
        "isOpt": false,
        "hasDefault": false,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "hsnCode",
        "type": "String",
        "isOpt": true,
        "hasDefault": false,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "unit",
        "type": "Unit",
        "isOpt": false,
        "hasDefault": false,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": [
          "MTR",
          "KG",
          "PCS",
          "ROLL"
        ]
      },
      {
        "name": "unitValue",
        "type": "Decimal",
        "isOpt": false,
        "hasDefault": true,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "initialQty",
        "type": "Decimal",
        "isOpt": false,
        "hasDefault": true,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "inHouseQty",
        "type": "Decimal",
        "isOpt": false,
        "hasDefault": true,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "atJobWorkQty",
        "type": "Decimal",
        "isOpt": false,
        "hasDefault": true,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "wastageQty",
        "type": "Decimal",
        "isOpt": false,
        "hasDefault": true,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      },
      {
        "name": "status",
        "type": "LotStatus",
        "isOpt": false,
        "hasDefault": true,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": [
          "IN_HOUSE",
          "AT_JOB_WORK",
          "PARTIAL_RETURNED",
          "COMPLETED"
        ]
      },
      {
        "name": "createdAt",
        "type": "DateTime",
        "isOpt": false,
        "hasDefault": true,
        "isUpdated": false,
        "isId": false,
        "isRelation": false,
        "enumValues": null
      }
    ]
  }
} as const;
const db = prisma as any;

function coerce(field: any, value: any) {
  if (value === undefined || value === null) return value;
  const t = field.type;
  if (field.enumValues?.length) {
    if (typeof value === "string") {
      if (field.enumValues.includes(value)) return value;
      const up = value.toUpperCase();
      return field.enumValues.find((v: string) => v.toUpperCase().includes(up) || up.includes(v.toUpperCase())) ?? field.enumValues[0];
    }
    return field.enumValues[0];
  }
  if (t === "Int" || t === "BigInt") {
    const n = Number(value);
    return Number.isFinite(n) ? Math.round(n) : 0;
  }
  if (t === "Float" || t === "Decimal") {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }
  if (t === "Boolean") return Boolean(value);
  if (t === "DateTime") {
    const d = value instanceof Date ? value : new Date(value);
    return Number.isNaN(d.getTime()) ? new Date() : d;
  }
  if (t === "String") return String(value);
  return value;
}

function defaultFor(field: any) {
  if (field.enumValues?.length) {
    const prefs = ["IN_HOUSE", "ACTIVE", "OPEN", "AVAILABLE", "AT_JOB_WORK", "PENDING", "JOB_WORK", "STARTER", "DRAFT"];
    for (const p of prefs) {
      const found = field.enumValues.find((v: string) => v.toUpperCase() === p);
      if (found) return found;
    }
    return field.enumValues[0];
  }
  switch (field.type) {
    case "String": return "DEMO";
    case "Int":
    case "BigInt": return 0;
    case "Float":
    case "Decimal": return 0;
    case "Boolean": return true;
    case "DateTime": return new Date();
    case "Json": return {};
    default: return undefined;
  }
}

function buildData(spec: any, overrides: Record<string, any>, alwaysFk: Record<string, any> = {}, requiredFk: Record<string, any> = {}) {
  const out: Record<string, any> = {};
  for (const f of spec.fields) {
    if (f.isUpdated) continue;
    let val = overrides[f.name];

    if (val === undefined) {
      for (const [k, v] of Object.entries(alwaysFk)) {
        if (f.name.toLowerCase().includes(k.toLowerCase())) {
          val = v;
          break;
        }
      }
    }
    if (val === undefined && !f.isOpt && !f.hasDefault) {
      for (const [k, v] of Object.entries(requiredFk)) {
        if (f.name.toLowerCase().includes(k.toLowerCase())) {
          val = v;
          break;
        }
      }
    }
    if (val === undefined) {
      if (f.isOpt || f.hasDefault) continue;
      if (f.isId) {
        if (f.type === "String") val = crypto.randomUUID();
        else val = 1;
      } else {
        val = defaultFor(f);
      }
    }
    if (val !== undefined) out[f.name] = coerce(f, val);
  }
  return out;
}

function pickOverrides(spec: any, candidates: Record<string, any>) {
  const out: Record<string, any> = {};
  for (const f of spec.fields) {
    if (Object.prototype.hasOwnProperty.call(candidates, f.name) && candidates[f.name] !== undefined) {
      out[f.name] = coerce(f, candidates[f.name]);
    }
  }
  return out;
}

function deepHas(obj: any, needle: string): boolean {
  if (!obj) return false;
  const n = needle.toLowerCase();
  if (typeof obj === "string") return obj.toLowerCase().includes(n);
  if (typeof obj === "number" || typeof obj === "boolean") return String(obj).toLowerCase().includes(n);
  if (typeof obj === "object") return Object.values(obj).some((v) => deepHas(v, needle));
  return false;
}

async function main() {
  const tenantDelegate = db[SPECS.tenant.delegate];
  const allTenants: any[] = await tenantDelegate.findMany({ take: 100 }).catch(() => []);
  let tenant =
    allTenants.find((t: any) => deepHas(t, "Surat Smoke Mills") || deepHas(t, "24AAGCS7888F1Z5")) ??
    allTenants[0];

  if (!tenant) {
    tenant = await tenantDelegate.create({
      data: buildData(SPECS.tenant, pickOverrides(SPECS.tenant, {
        name: "Surat Smoke Mills 788812",
        companyName: "Surat Smoke Mills 788812",
        legalName: "Surat Smoke Mills 788812",
        gstin: "24AAGCS7888F1Z5",
        gstNumber: "24AAGCS7888F1Z5",
        state: "Gujarat",
        stateCode: "24",
        isActive: true,
        status: "ACTIVE",
      })),
    });
  }

  console.log("Tenant:", tenant.name ?? tenant.companyName ?? tenant.id);

  const partyDelegate = db[SPECS.party.delegate];
  const allParties: any[] = await partyDelegate.findMany({ take: 300 }).catch(() => []);
  let party =
    allParties.find((p: any) => deepHas(p, "33GSPKA0371G1FE") || deepHas(p, "Ambit Depots")) ??
    allParties.find((p: any) => !p.tenantId || p.tenantId === tenant.id);

  const partyCand = {
    tenantId: tenant.id,
    organizationId: tenant.id,
    name: "Ambit Depots",
    partyName: "Ambit Depots",
    companyName: "Ambit Depots",
    displayName: "Ambit Depots",
    businessName: "Ambit Depots",
    title: "Ambit Depots",
    gstin: "33GSPKA0371G1FE",
    gstNo: "33GSPKA0371G1FE",
    gstNumber: "33GSPKA0371G1FE",
    state: "Tamil Nadu",
    stateName: "Tamil Nadu",
    stateCode: "33",
    address: "10, Thakur street, Chennai 600450, India",
    billingAddress: "10, Thakur street, Chennai 600450, India",
    phone: "9876543210",
    contactPhone: "9876543210",
    email: "ambitdepots@demo.local",
    allowedShrinkagePct: 3,
    maxShrinkagePct: 3,
    shrinkageTolerance: 3,
    tolerancePct: 3,
    wastageTolerancePct: 3,
    allowedWastagePct: 3,
    tolerance: 3,
    isActive: true,
    status: "ACTIVE",
    code: "AMBIT-DEPOTS",
    partyCode: "AMBIT-DEPOTS",
    type: "JOB_WORKER",
    partyType: "JOB_WORKER",
  };

  if (party) {
    party = await partyDelegate.update({
      where: { id: party.id },
      data: buildData(SPECS.party, pickOverrides(SPECS.party, partyCand), { tenant: tenant.id, organization: tenant.id }),
    }).catch(() => party);
    console.log("Updated party:", party.name ?? party.companyName);
  } else {
    party = await partyDelegate.create({
      data: buildData(SPECS.party, pickOverrides(SPECS.party, partyCand), { tenant: tenant.id, organization: tenant.id }),
    });
    console.log("Created party:", party.name ?? party.companyName);
  }

  const lotDelegate = db[SPECS.lot.delegate];
  const allLots: any[] = await lotDelegate.findMany({ take: 500 }).catch(() => []);
  const tenantLots = allLots.filter((l: any) => !l.tenantId || l.tenantId === tenant.id);

  const items = [
    { code: "LOT-KURTI-001", name: "Plain Kurti", hsn: "62114210", qty: 1000, rate: 10, unit: "PCS" },
    { code: "LOT-GOWN-002", name: "Dressing Gown", hsn: "610729", qty: 1000, rate: 10, unit: "PCS" },
    { code: "LOT-SKIRT-003", name: "Skirts", hsn: "62044990", qty: 1000, rate: 10, unit: "PCS" },
  ];

  for (const item of items) {
    const existing = tenantLots.find(
      (l: any) => deepHas(l, item.code) || deepHas(l, item.name) || deepHas(l, item.hsn),
    );

    const lotCand = {
      tenantId: tenant.id,
      organizationId: tenant.id,
      lotCode: item.code,
      code: item.code,
      lotNo: item.code,
      lotNumber: item.code,
      batchCode: item.code,
      batchNo: item.code,
      name: item.name,
      title: item.name,
      description: item.name,
      itemName: item.name,
      materialName: item.name,
      productName: item.name,
      hsn: item.hsn,
      hsnCode: item.hsn,
      hsnSac: item.hsn,
      quantity: item.qty,
      qty: item.qty,
      outwardQty: item.qty,
      openingQty: item.qty,
      initialQty: item.qty,
      stock: item.qty,
      balanceQty: item.qty,
      availableQty: item.qty,
      returnedQty: 0,
      inwardQty: 0,
      returnedQuantity: 0,
      unit: item.unit,
      uom: item.unit,
      rate: item.rate,
      unitRate: item.rate,
      price: item.rate,
      outwardDate: new Date("2026-08-15"),
      dispatchDate: new Date("2026-08-15"),
      isActive: true,
      status: "IN_HOUSE",
    };

    const data = buildData(
      SPECS.lot,
      pickOverrides(SPECS.lot, lotCand),
      { tenant: tenant.id, organization: tenant.id },
      { party: party.id, worker: party.id, processor: party.id, vendor: party.id },
    );

    if (existing) {
      await lotDelegate.update({ where: { id: existing.id }, data }).catch(() => existing);
      console.log("Updated lot:", item.name);
    } else {
      await lotDelegate.create({ data });
      console.log("Created lot:", item.name);
    }
  }

  console.log("DONE. Refresh /app scanner and re-upload textile challan ai.png");
}

main()
  .catch((e) => { console.error("SEED ERROR:", e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
