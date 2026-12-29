import { NextResponse } from "next/server";
import { ChallanDirection, ChallanStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireTenantSession } from "@/lib/guard";
import { canViewFinancials } from "@/lib/access";
import {
  calculateWastageMetrics,
  deriveLotStatus,
  round2,
  round3,
} from "@/lib/jobwork-math";

export async function GET() {
  const auth = await requireTenantSession();
  if (!auth.ok) return auth.response;

  const showFinancials = canViewFinancials(auth.session.user.role);

  try {
    const challans = await prisma.challan.findMany({
      where: { tenantId: auth.session.tenant.id },
      orderBy: [{ challanDate: "desc" }, { createdAt: "desc" }],
      include: {
        party: {
          select: {
            id: true,
            name: true,
            gstin: true,
            processType: true,
            allowedWastagePct: true,
          },
        },
        lines: {
          include: {
            lot: {
              select: {
                id: true,
                lotCode: true,
                itemName: true,
                unit: true,
                unitValue: true,
              },
            },
          },
        },
        debitNotes: true,
      },
    });

    if (!showFinancials) {
      const sanitized = challans.map((c) => ({
        ...c,
        debitNotes: [],
        lines: c.lines.map((l) => ({
          ...l,
          jobWorkRate: 0,
          gstRate: 0,
          lot: { ...l.lot, unitValue: 0 },
        })),
      }));
      return NextResponse.json({ challans: sanitized });
    }

    return NextResponse.json({ challans });
  } catch (error) {
    console.error("Challans GET error:", error);
    return NextResponse.json(
      { error: "Failed to load challans." },
      { status: 500 },
    );
  }
}

interface IncomingLine {
  lotId: string;
  outwardLineId?: string | null;
  processStage?: string | null;
  qty: number;
  settledSentQty?: number | null;
  jobWorkRate?: number;
  gstRate?: number;
}

export async function POST(request: Request) {
  const auth = await requireTenantSession([
    "FACTORY_ADMIN",
    "FLOOR_SUPERVISOR",
    "ACCOUNTANT",
  ]);
  if (!auth.ok) return auth.response;

  const showFinancials = canViewFinancials(auth.session.user.role);

  try {
    const body = await request.json();
    const partyId = String(body.partyId ?? "").trim();
    const challanNo = String(body.challanNo ?? "").trim().toUpperCase();
    const challanDateRaw = String(body.challanDate ?? "").trim();
    const directionRaw = String(body.direction ?? "OUTWARD").toUpperCase();
    const vehicleNo = String(body.vehicleNo ?? "").trim().toUpperCase() || null;
    const ewayBillNo = String(body.ewayBillNo ?? "").trim() || null;
    const notes = String(body.notes ?? "").trim() || null;
    const aiConfidence =
      body.aiConfidence !== undefined && body.aiConfidence !== null
        ? Number(body.aiConfidence)
        : null;

    const incomingLines: IncomingLine[] = Array.isArray(body.lines)
      ? body.lines
      : [];

    if (!partyId || !challanNo || incomingLines.length === 0) {
      return NextResponse.json(
        { error: "Party, challan number, and at least one line item are required." },
        { status: 400 },
      );
    }

    if (directionRaw !== "OUTWARD" && directionRaw !== "INWARD") {
      return NextResponse.json(
        { error: "Direction must be OUTWARD or INWARD." },
        { status: 400 },
      );
    }

    const direction = directionRaw as ChallanDirection;
    const challanDate = challanDateRaw ? new Date(challanDateRaw) : new Date();
    if (Number.isNaN(challanDate.getTime())) {
      return NextResponse.json(
        { error: "Invalid challan date." },
        { status: 400 },
      );
    }

    const party = await prisma.party.findFirst({
      where: { id: partyId, tenantId: auth.session.tenant.id },
    });

    if (!party) {
      return NextResponse.json(
        { error: "Selected party does not belong to your factory." },
        { status: 404 },
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      let challanStatus: ChallanStatus = "VERIFIED";
      const createdDebitNotes: {
        debitNoteNo: string;
        excessQty: number;
        deductionAmount: number;
      }[] = [];

      const challan = await tx.challan.create({
        data: {
          tenantId: auth.session.tenant.id,
          partyId: party.id,
          challanNo,
          challanDate,
          direction,
          vehicleNo,
          ewayBillNo,
          aiConfidence:
            aiConfidence !== null && Number.isFinite(aiConfidence)
              ? aiConfidence
              : null,
          status: "VERIFIED",
          notes,
          createdById: auth.session.user.id,
        },
      });

      for (const rawLine of incomingLines) {
        const lot = await tx.materialLot.findFirst({
          where: { id: rawLine.lotId, tenantId: auth.session.tenant.id },
        });
        if (!lot) {
          throw new Error("One or more selected material lots were not found.");
        }

        const qty = round3(Number(rawLine.qty));
        if (!Number.isFinite(qty) || qty <= 0) {
          throw new Error(`Invalid quantity for lot ${lot.lotCode}.`);
        }

        const jobWorkRate = showFinancials
          ? round2(Math.max(0, Number(rawLine.jobWorkRate ?? 0)))
          : 0;
        const gstRate = showFinancials
          ? round2(Math.max(0, Number(rawLine.gstRate ?? 5)))
          : 0;
        const processStage =
          String(rawLine.processStage ?? party.processType).trim() ||
          party.processType;

        const currentInHouse = round3(Number(lot.inHouseQty));
        const currentAtJobWork = round3(Number(lot.atJobWorkQty));
        const currentWastage = round3(Number(lot.wastageQty));
        const unitValue = round2(Number(lot.unitValue));

        if (direction === "OUTWARD") {
          if (currentInHouse + 0.001 < qty) {
            throw new Error(
              `Insufficient in-house stock for lot ${lot.lotCode} (Available: ${currentInHouse} ${lot.unit}, Required: ${qty} ${lot.unit}).`,
            );
          }

          const nextInHouse = round3(Math.max(0, currentInHouse - qty));
          const nextAtJobWork = round3(currentAtJobWork + qty);

          await tx.challanLine.create({
            data: {
              tenantId: auth.session.tenant.id,
              challanId: challan.id,
              lotId: lot.id,
              processStage,
              sentQty: qty,
              receivedQty: 0,
              wastageQty: 0,
              actualWastagePct: 0,
              allowedWastagePct: Number(party.allowedWastagePct),
              isExcessWastage: false,
              jobWorkRate,
              gstRate,
              balanceQty: qty,
            },
          });

          await tx.materialLot.update({
            where: { id: lot.id },
            data: {
              inHouseQty: nextInHouse,
              atJobWorkQty: nextAtJobWork,
              status: deriveLotStatus({
                inHouseQty: nextInHouse,
                atJobWorkQty: nextAtJobWork,
                hasBeenMoved: true,
              }),
            },
          });
        } else {
          // INWARD return settlement against open outward balance
          const openOutwardLine = rawLine.outwardLineId
            ? await tx.challanLine.findFirst({
                where: {
                  id: rawLine.outwardLineId,
                  tenantId: auth.session.tenant.id,
                  lotId: lot.id,
                  challan: { direction: "OUTWARD", partyId: party.id },
                },
              })
            : await tx.challanLine.findFirst({
                where: {
                  tenantId: auth.session.tenant.id,
                  lotId: lot.id,
                  challan: { direction: "OUTWARD", partyId: party.id },
                  balanceQty: { gt: 0 },
                },
                orderBy: { challan: { challanDate: "asc" } },
              });

          const maxAvailableSent = openOutwardLine
            ? round3(Number(openOutwardLine.balanceQty))
            : currentAtJobWork;

          if (maxAvailableSent <= 0.001) {
            throw new Error(
              `No open outward job-work balance found for lot ${lot.lotCode} with ${party.name}.`,
            );
          }

          // If caller specifies settledSentQty (for partial batch return), use it;
          // otherwise settle the open outward balance (or returned qty if larger).
          const requestedSent =
            rawLine.settledSentQty !== undefined &&
            rawLine.settledSentQty !== null &&
            Number(rawLine.settledSentQty) > 0
              ? round3(Number(rawLine.settledSentQty))
              : maxAvailableSent;

          if (requestedSent > maxAvailableSent + 0.001) {
            throw new Error(
              `Settled sent quantity (${requestedSent} ${lot.unit}) exceeds open job-work balance (${maxAvailableSent} ${lot.unit}) for lot ${lot.lotCode}.`,
            );
          }

          if (qty > requestedSent + 0.001) {
            throw new Error(
              `Returned quantity (${qty} ${lot.unit}) cannot exceed dispatched balance (${requestedSent} ${lot.unit}) for lot ${lot.lotCode}.`,
            );
          }

          const metrics = calculateWastageMetrics({
            sentQty: requestedSent,
            receivedQty: qty,
            allowedWastagePct: Number(party.allowedWastagePct),
            unitValue,
          });

          if (metrics.isExcessWastage) {
            challanStatus = "WASTAGE_HOLD";
          }

          const inwardLine = await tx.challanLine.create({
            data: {
              tenantId: auth.session.tenant.id,
              challanId: challan.id,
              lotId: lot.id,
              processStage,
              sentQty: metrics.sentQty,
              receivedQty: metrics.receivedQty,
              wastageQty: metrics.wastageQty,
              actualWastagePct: metrics.actualWastagePct,
              allowedWastagePct: metrics.allowedWastagePct,
              isExcessWastage: metrics.isExcessWastage,
              jobWorkRate,
              gstRate,
              balanceQty: 0,
              outwardLineId: openOutwardLine?.id ?? null,
            },
          });

          if (openOutwardLine) {
            const nextBalance = round3(
              Math.max(0, Number(openOutwardLine.balanceQty) - metrics.sentQty),
            );
            await tx.challanLine.update({
              where: { id: openOutwardLine.id },
              data: {
                receivedQty: round3(
                  Number(openOutwardLine.receivedQty) + metrics.receivedQty,
                ),
                wastageQty: round3(
                  Number(openOutwardLine.wastageQty) + metrics.wastageQty,
                ),
                balanceQty: nextBalance,
              },
            });
          }

          const nextInHouse = round3(currentInHouse + metrics.receivedQty);
          const nextAtJobWork = round3(
            Math.max(0, currentAtJobWork - metrics.sentQty),
          );
          const nextWastage = round3(currentWastage + metrics.wastageQty);

          await tx.materialLot.update({
            where: { id: lot.id },
            data: {
              inHouseQty: nextInHouse,
              atJobWorkQty: nextAtJobWork,
              wastageQty: nextWastage,
              status: deriveLotStatus({
                inHouseQty: nextInHouse,
                atJobWorkQty: nextAtJobWork,
                hasBeenMoved: true,
              }),
            },
          });

          if (metrics.isExcessWastage && metrics.deductionAmount > 0) {
            const dnNo = `DN-${challan.challanNo}-${lot.lotCode}`;
            await tx.debitNote.create({
              data: {
                tenantId: auth.session.tenant.id,
                partyId: party.id,
                challanId: challan.id,
                debitNoteNo: dnNo,
                excessQty: metrics.excessQty,
                deductionAmount: metrics.deductionAmount,
                reason: `Excess job-work wastage on ${lot.lotCode} (${metrics.actualWastagePct}% actual vs ${metrics.allowedWastagePct}% allowed; Line ${inwardLine.id})`,
                status: "ISSUED",
              },
            });

            createdDebitNotes.push({
              debitNoteNo: dnNo,
              excessQty: metrics.excessQty,
              deductionAmount: metrics.deductionAmount,
            });
          }
        }
      }

      const finalChallan = await tx.challan.update({
        where: { id: challan.id },
        data: { status: challanStatus },
        include: {
          party: true,
          lines: { include: { lot: true } },
          debitNotes: true,
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: auth.session.tenant.id,
          actorId: auth.session.user.id,
          action: "CHALLAN_CREATED",
          entityType: "Challan",
          entityId: finalChallan.id,
          metadata: {
            challanNo: finalChallan.challanNo,
            direction: finalChallan.direction,
            status: finalChallan.status,
            debitNotesIssued: createdDebitNotes.length,
          },
        },
      });

      return {
        challan: showFinancials
          ? finalChallan
          : {
              ...finalChallan,
              debitNotes: [],
              lines: finalChallan.lines.map((l) => ({
                ...l,
                jobWorkRate: 0,
                gstRate: 0,
                lot: { ...l.lot, unitValue: 0 },
              })),
            },
        debitNotes: showFinancials ? createdDebitNotes : [],
      };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        {
          error:
            "Duplicate challan number for this party and direction in your factory.",
        },
        { status: 409 },
      );
    }
    const message =
      error instanceof Error ? error.message : "Failed to save challan.";
    const statusCode =
      message.includes("Insufficient") ||
      message.includes("No open outward") ||
      message.includes("Invalid") ||
      message.includes("exceed")
        ? 400
        : 500;
    return NextResponse.json({ error: message }, { status: statusCode });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireTenantSession(["FACTORY_ADMIN", "ACCOUNTANT"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const id = String(body.id ?? "").trim();
    const action = String(body.action ?? "").trim().toUpperCase();
    const reason = String(body.reason ?? "").trim();
    const waiveDebitNote = Boolean(body.waiveDebitNote);

    if (!id || !["APPROVE_WASTAGE_HOLD", "VOID"].includes(action)) {
      return NextResponse.json(
        {
          error:
            "Valid challan id and action (APPROVE_WASTAGE_HOLD or VOID) are required.",
        },
        { status: 400 },
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const challan = await tx.challan.findFirst({
        where: { id, tenantId: auth.session.tenant.id },
        include: {
          lines: true,
          debitNotes: true,
        },
      });

      if (!challan) {
        throw new Error("Challan not found.");
      }

      if (action === "APPROVE_WASTAGE_HOLD") {
        if (challan.status !== "WASTAGE_HOLD") {
          throw new Error("Only WASTAGE_HOLD challans can be approved.");
        }

        if (waiveDebitNote) {
          const settledNotes = challan.debitNotes.filter(
            (d) => d.status === "SETTLED",
          );
          if (settledNotes.length > 0) {
            throw new Error(
              "Cannot waive a debit note that has already been settled.",
            );
          }
          await tx.debitNote.deleteMany({
            where: { challanId: challan.id, status: "ISSUED" },
          });
        }

        const resolved = await tx.challan.update({
          where: { id: challan.id },
          data: {
            status: "VERIFIED",
            notes: reason
              ? `${challan.notes ? `${challan.notes} | ` : ""}Hold cleared: ${reason}`
              : challan.notes,
          },
          include: {
            party: true,
            lines: { include: { lot: true } },
            debitNotes: true,
          },
        });

        await tx.auditLog.create({
          data: {
            tenantId: auth.session.tenant.id,
            actorId: auth.session.user.id,
            action: "CHALLAN_WASTAGE_HOLD_CLEARED",
            entityType: "Challan",
            entityId: challan.id,
            metadata: {
              challanNo: challan.challanNo,
              waiveDebitNote,
              reason: reason || "Approved after inspection",
            },
          },
        });

        return resolved;
      }

      // VOID action: atomically reverse inventory & open balances
      const settledDebitNotes = challan.debitNotes.filter(
        (d) => d.status === "SETTLED",
      );
      if (settledDebitNotes.length > 0) {
        throw new Error(
          "Cannot void a challan with settled debit notes. Reverse settlement first.",
        );
      }

      if (challan.direction === "OUTWARD") {
        for (const line of challan.lines) {
          if (Number(line.receivedQty) > 0.001) {
            throw new Error(
              `Cannot void outward challan ${challan.challanNo} because inward returns have already been recorded against it.`,
            );
          }
        }

        for (const line of challan.lines) {
          const lot = await tx.materialLot.findUniqueOrThrow({
            where: { id: line.lotId },
          });
          const sentQty = round3(Number(line.sentQty));
          const nextInHouse = round3(Number(lot.inHouseQty) + sentQty);
          const nextAtJobWork = round3(
            Math.max(0, Number(lot.atJobWorkQty) - sentQty),
          );

          await tx.materialLot.update({
            where: { id: lot.id },
            data: {
              inHouseQty: nextInHouse,
              atJobWorkQty: nextAtJobWork,
              status: deriveLotStatus({
                inHouseQty: nextInHouse,
                atJobWorkQty: nextAtJobWork,
                hasBeenMoved: nextAtJobWork > 0,
              }),
            },
          });
        }
      } else {
        // INWARD void: restore outward balanceQty & revert lot buckets
        for (const line of challan.lines) {
          const lot = await tx.materialLot.findUniqueOrThrow({
            where: { id: line.lotId },
          });
          const receivedQty = round3(Number(line.receivedQty));
          const sentQty = round3(Number(line.sentQty));
          const wastageQty = round3(Number(line.wastageQty));

          if (Number(lot.inHouseQty) + 0.001 < receivedQty) {
            throw new Error(
              `Cannot void inward challan ${challan.challanNo} because returned stock for ${lot.lotCode} has already been re-dispatched.`,
            );
          }

          if (line.outwardLineId) {
            const outwardLine = await tx.challanLine.findUnique({
              where: { id: line.outwardLineId },
            });
            if (outwardLine) {
              await tx.challanLine.update({
                where: { id: outwardLine.id },
                data: {
                  receivedQty: round3(
                    Math.max(0, Number(outwardLine.receivedQty) - receivedQty),
                  ),
                  wastageQty: round3(
                    Math.max(0, Number(outwardLine.wastageQty) - wastageQty),
                  ),
                  balanceQty: round3(Number(outwardLine.balanceQty) + sentQty),
                },
              });
            }
          }

          const nextInHouse = round3(
            Math.max(0, Number(lot.inHouseQty) - receivedQty),
          );
          const nextAtJobWork = round3(Number(lot.atJobWorkQty) + sentQty);
          const nextWastage = round3(
            Math.max(0, Number(lot.wastageQty) - wastageQty),
          );

          await tx.materialLot.update({
            where: { id: lot.id },
            data: {
              inHouseQty: nextInHouse,
              atJobWorkQty: nextAtJobWork,
              wastageQty: nextWastage,
              status: deriveLotStatus({
                inHouseQty: nextInHouse,
                atJobWorkQty: nextAtJobWork,
                hasBeenMoved: true,
              }),
            },
          });
        }
      }

      await tx.debitNote.deleteMany({
        where: { challanId: challan.id, status: "ISSUED" },
      });

      await tx.challan.delete({ where: { id: challan.id } });

      await tx.auditLog.create({
        data: {
          tenantId: auth.session.tenant.id,
          actorId: auth.session.user.id,
          action: "CHALLAN_VOIDED",
          entityType: "Challan",
          entityId: challan.id,
          metadata: {
            challanNo: challan.challanNo,
            direction: challan.direction,
            reason: reason || "Voided by authorized admin/accountant",
          },
        },
      });

      return { voided: true, challanNo: challan.challanNo };
    });

    return NextResponse.json(updated);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update challan.";
    const status =
      message.includes("not found")
        ? 404
        : message.includes("Cannot") || message.includes("Only")
          ? 400
          : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
