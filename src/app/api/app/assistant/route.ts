import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { prisma } from "@/lib/prisma";
import { requireTenantSession } from "@/lib/guard";
import { canViewFinancials } from "@/lib/access";
import { getGeminiApiKey } from "@/lib/env";
import { round2, round3 } from "@/lib/jobwork-math";

export async function POST(request: Request) {
  const auth = await requireTenantSession();
  if (!auth.ok) return auth.response;

  const showFinancials = canViewFinancials(auth.session.user.role);
  const tenantId = auth.session.tenant.id;

  try {
    const body = await request.json();
    const prompt = String(body.prompt ?? "").trim();
    if (!prompt) {
      return NextResponse.json(
        { error: "Please enter a question for the AI assistant." },
        { status: 400 },
      );
    }

    const [lots, parties, openLines, holdChallans, debitNotes] =
      await Promise.all([
        prisma.materialLot.findMany({
          where: { tenantId },
          orderBy: { createdAt: "desc" },
        }),
        prisma.party.findMany({
          where: { tenantId },
          orderBy: { name: "asc" },
        }),
        prisma.challanLine.findMany({
          where: {
            tenantId,
            balanceQty: { gt: 0 },
            challan: { direction: "OUTWARD" },
          },
          include: {
            lot: { select: { lotCode: true, itemName: true, unit: true } },
            challan: {
              select: {
                challanNo: true,
                challanDate: true,
                party: { select: { name: true } },
              },
            },
          },
          orderBy: { challan: { challanDate: "asc" } },
        }),
        prisma.challan.findMany({
          where: { tenantId, status: "WASTAGE_HOLD" },
          include: {
            party: { select: { name: true } },
            lines: {
              include: { lot: { select: { lotCode: true, unit: true } } },
            },
          },
          orderBy: { challanDate: "desc" },
        }),
        showFinancials
          ? prisma.debitNote.findMany({
              where: { tenantId },
              include: {
                party: { select: { name: true } },
                challan: { select: { challanNo: true } },
              },
              orderBy: { createdAt: "desc" },
            })
          : Promise.resolve([]),
      ]);

    const now = Date.now();
    const contextSnapshot = {
      factoryName: auth.session.tenant.name,
      userRole: auth.session.user.role,
      financialAccessGranted: showFinancials,
      lots: lots.map((l) => ({
        lotCode: l.lotCode,
        itemName: l.itemName,
        unit: l.unit,
        inHouseQty: round3(Number(l.inHouseQty)),
        atJobWorkQty: round3(Number(l.atJobWorkQty)),
        wastageQty: round3(Number(l.wastageQty)),
        status: l.status,
        ...(showFinancials ? { unitValueINR: round2(Number(l.unitValue)) } : {}),
      })),
      parties: parties.map((p) => ({
        name: p.name,
        processType: p.processType,
        allowedWastagePct: Number(p.allowedWastagePct),
      })),
      openJobWorkDispatches: openLines.map((line) => {
        const daysElapsed = Math.max(
          0,
          Math.floor(
            (now - new Date(line.challan.challanDate).getTime()) /
              (1000 * 60 * 60 * 24),
          ),
        );
        return {
          challanNo: line.challan.challanNo,
          partyName: line.challan.party.name,
          lotCode: line.lot.lotCode,
          balanceQty: round3(Number(line.balanceQty)),
          unit: line.lot.unit,
          daysElapsed,
          daysRemaining180: 180 - daysElapsed,
        };
      }),
      wastageHoldChallans: holdChallans.map((c) => ({
        challanNo: c.challanNo,
        partyName: c.party.name,
        challanDate: new Date(c.challanDate).toISOString().slice(0, 10),
        lines: c.lines.map((l) => ({
          lotCode: l.lot.lotCode,
          wastageQty: round3(Number(l.wastageQty)),
          actualWastagePct: Number(l.actualWastagePct),
          allowedWastagePct: Number(l.allowedWastagePct),
        })),
      })),
      ...(showFinancials
        ? {
            debitNotes: debitNotes.map((d) => ({
              debitNoteNo: d.debitNoteNo,
              partyName: d.party.name,
              challanNo: d.challan.challanNo,
              excessQty: round3(Number(d.excessQty)),
              deductionAmountINR: round2(Number(d.deductionAmount)),
              status: d.status,
            })),
          }
        : {}),
    };

    const sources: string[] = [
      `${lots.length} Material Lots`,
      `${openLines.length} Open Outward Lines`,
      `${holdChallans.length} Wastage Hold Challans`,
    ];
    if (showFinancials) {
      sources.push(`${debitNotes.length} Debit Notes`);
    }

    // If Floor Supervisor asks a financial question, enforce strict RBAC refusal
    const lower = prompt.toLowerCase();
    if (
      !showFinancials &&
      (lower.includes("debit note") ||
        lower.includes("value") ||
        lower.includes("inr") ||
        lower.includes("rupee") ||
        lower.includes("rate") ||
        lower.includes("cost") ||
        lower.includes("price") ||
        lower.includes("amount"))
    ) {
      return NextResponse.json({
        answer:
          "Financial figures, unit valuations, job-work rates, and debit note deduction amounts are restricted for the Floor Supervisor role. You can query physical stock balances, open job-worker quantities, lot statuses, or challans on Wastage Hold.",
        sources: ["RBAC Policy: FLOOR_SUPERVISOR"],
      });
    }

    try {
      const genAI = new GoogleGenerativeAI(getGeminiApiKey());
      const model = genAI.getGenerativeModel({
        model: "gemini-2.5-flash",
        systemInstruction: `You are ChallanFlow AI Copilot for an Indian manufacturing ERP.
Answer concisely, accurately, and using ONLY the verified tenant JSON snapshot provided.
CRITICAL RBAC RULE: If financialAccessGranted is false, NEVER mention INR values, rates, costs, or debit note amounts.
Format key challan numbers, lot codes, and quantities clearly. Do not invent data not present in the snapshot.`,
      });

      const response = await model.generateContent(
        `User Role: ${auth.session.user.role}\nTenant Live Data Snapshot:\n${JSON.stringify(contextSnapshot)}\n\nUser Question: ${prompt}`,
      );
      const text = response.response.text();
      return NextResponse.json({ answer: text, sources });
    } catch {
      // Deterministic operational summary fallback if Gemini API key is unavailable or rate-limited
      const pendingWorkers = Array.from(
        new Set(openLines.map((l) => l.challan.party.name)),
      );
      const near180 = contextSnapshot.openJobWorkDispatches.filter(
        (d) => d.daysRemaining180 <= 30,
      );
      const excessLots = lots.filter((l) => Number(l.wastageQty) > 0);
      const issuedTotal = debitNotes
        .filter((d) => d.status === "ISSUED")
        .reduce((sum, d) => sum + Number(d.deductionAmount), 0);

      const summaryParts = [
        `**Pending Job-Workers (${pendingWorkers.length}):** ${pendingWorkers.length > 0 ? pendingWorkers.join(", ") : "None"} across ${openLines.length} open outward lines.`,
        `**Lots with Recorded Wastage (${excessLots.length}):** ${excessLots.length > 0 ? excessLots.map((l) => `${l.lotCode} (${round3(Number(l.wastageQty))} ${l.unit})`).join(", ") : "None"}.`,
        `**Section 143 180-Day Alerts (<=30d left):** ${near180.length > 0 ? near180.map((d) => `${d.challanNo} (${d.partyName}, ${d.daysRemaining180}d left)`).join("; ") : "No dispatches within 30 days of deadline"}.`,
        `**Challans on Wastage Hold:** ${holdChallans.length > 0 ? holdChallans.map((c) => `${c.challanNo} (${c.party.name})`).join(", ") : "None"}.`,
      ];
      if (showFinancials) {
        summaryParts.push(
          `**Issued Debit Notes Total:** ₹${round2(issuedTotal).toLocaleString("en-IN")} across ${debitNotes.filter((d) => d.status === "ISSUED").length} open debit note(s).`,
        );
      }

      return NextResponse.json({
        answer: summaryParts.join("\n\n"),
        sources,
      });
    }
  } catch (error) {
    console.error("AI Assistant error:", error);
    return NextResponse.json(
      { error: "Failed to process AI assistant query." },
      { status: 500 },
    );
  }
}
