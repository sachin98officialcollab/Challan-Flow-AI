import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTenantSession } from "@/lib/guard";
import { canViewFinancials } from "@/lib/access";
import { extractChallanFromBase64 } from "@/lib/gemini-ocr";

export async function POST(request: Request) {
  const auth = await requireTenantSession([
    "FACTORY_ADMIN",
    "FLOOR_SUPERVISOR",
    "ACCOUNTANT",
  ]);
  if (!auth.ok) return auth.response;

  const showFinancials = canViewFinancials(auth.session.user.role);

  try {
    const contentType = request.headers.get("content-type") ?? "";
    let base64Data = "";
    let mimeType = "image/jpeg";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      if (!file || !(file instanceof File)) {
        return NextResponse.json(
          { error: "Please attach a challan photo or scanned document." },
          { status: 400 },
        );
      }
      if (file.size > 10 * 1024 * 1024) {
        return NextResponse.json(
          { error: "Image must be smaller than 10 MB." },
          { status: 400 },
        );
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      base64Data = buffer.toString("base64");
      mimeType = file.type || "image/jpeg";
    } else {
      const body = await request.json();
      base64Data = String(body.base64Data ?? "").trim();
      mimeType = String(body.mimeType ?? "image/jpeg").trim();
    }

    if (!base64Data) {
      return NextResponse.json(
        { error: "No image payload received for OCR." },
        { status: 400 },
      );
    }

    const [extracted, parties, lots] = await Promise.all([
      extractChallanFromBase64({ base64Data, mimeType }),
      prisma.party.findMany({
        where: { tenantId: auth.session.tenant.id },
        select: {
          id: true,
          name: true,
          gstin: true,
          processType: true,
          allowedWastagePct: true,
        },
      }),
      prisma.materialLot.findMany({
        where: { tenantId: auth.session.tenant.id },
        select: {
          id: true,
          lotCode: true,
          itemName: true,
          unit: true,
          inHouseQty: true,
          atJobWorkQty: true,
        },
      }),
    ]);

    const warnings: string[] = [];

    // Match party by GSTIN first, then case-insensitive name inclusion
    const matchedParty =
      (extracted.partyGstin
        ? parties.find(
            (p) =>
              p.gstin &&
              p.gstin.toUpperCase() === extracted.partyGstin!.toUpperCase(),
          )
        : undefined) ??
      (extracted.partyName
        ? parties.find(
            (p) =>
              p.name.toLowerCase().includes(extracted.partyName!.toLowerCase()) ||
              extracted.partyName!.toLowerCase().includes(p.name.toLowerCase()),
          )
        : undefined) ??
      null;

    if (!matchedParty) {
      warnings.push(
        extracted.partyName
          ? `Extracted party "${extracted.partyName}" did not match any registered processor.`
          : "Processor name could not be read clearly from the document.",
      );
    }

    const validatedLines = extracted.lines.map((line) => {
      const matchedLot =
        (line.lotCode
          ? lots.find(
              (l) => l.lotCode.toUpperCase() === line.lotCode!.toUpperCase(),
            )
          : undefined) ??
        lots.find(
          (l) =>
            l.itemName.toLowerCase().includes(line.itemName.toLowerCase()) ||
            line.itemName.toLowerCase().includes(l.itemName.toLowerCase()),
        ) ??
        null;

      const lineWarnings: string[] = [];
      if (!matchedLot) {
        lineWarnings.push(
          `Item "${line.itemName}"${line.lotCode ? ` (${line.lotCode})` : ""} did not match an existing material lot.`,
        );
      } else if (matchedLot.unit !== line.unit) {
        lineWarnings.push(
          `Unit mismatch: OCR read ${line.unit}, but lot ${matchedLot.lotCode} is tracked in ${matchedLot.unit}.`,
        );
      }

      if (line.qty <= 0) {
        lineWarnings.push("Extracted quantity must be verified before posting.");
      }

      warnings.push(...lineWarnings);

      return {
        ...line,
        rate: showFinancials ? line.rate : 0,
        matchedLotId: matchedLot?.id ?? null,
        matchedLotCode: matchedLot?.lotCode ?? null,
        matchedUnit: matchedLot?.unit ?? null,
        warnings: lineWarnings,
      };
    });

    if (extracted.confidence < 0.85) {
      warnings.unshift(
        `Low OCR confidence (${Math.round(extracted.confidence * 100)}%). Verify handwritten or blurred fields before submitting.`,
      );
    }

    const requiresManualReview =
      extracted.confidence < 0.85 || !matchedParty || warnings.length > 0;

    return NextResponse.json({
      extracted: {
        ...extracted,
        lines: validatedLines,
      },
      validation: {
        requiresManualReview,
        matchedPartyId: matchedParty?.id ?? null,
        matchedPartyName: matchedParty?.name ?? null,
        warnings,
      },
    });
  } catch (error) {
    console.error("Challan OCR error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to run Gemini Vision OCR on challan.",
      },
      { status: 500 },
    );
  }
}
