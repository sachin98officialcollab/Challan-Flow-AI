export function normalizeText(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function bestPartyMatch<
  T extends { id: string; name?: string | null; gstin?: string | null }
>(party: { name: string; gstin?: string }, parties: T[]): T | null {
  const gstin = (party.gstin ?? "").toUpperCase().trim();
  if (gstin.length === 15) {
    const byGstin = parties.find((p) => (p.gstin ?? "").toUpperCase().trim() === gstin);
    if (byGstin) return byGstin;
  }
  const q = normalizeText(party.name);
  const exact = parties.find((p) => normalizeText(p.name ?? "") === q);
  if (exact) return exact;
  return parties.find((p) => {
    const n = normalizeText(p.name ?? "");
    return Boolean(n && q && (n.includes(q) || q.includes(n)));
  }) ?? null;
}

export function bestLotMatch<
  T extends {
    id: string;
    lotCode?: string | null;
    code?: string | null;
    name?: string | null;
    description?: string | null;
    hsn?: string | null;
  }
>(
  line: { lotCode?: string; description?: string; hsn?: string },
  lots: T[],
): T | null {
  const code = normalizeText(line.lotCode ?? "");
  const desc = normalizeText(line.description ?? "");
  const hsn = (line.hsn ?? "").trim();

  if (code) {
    const byCode = lots.find((l) => {
      const c = normalizeText(l.lotCode ?? l.code ?? "");
      return Boolean(c && c === code);
    });
    if (byCode) return byCode;
  }
  if (hsn) {
    const byHsn = lots.find((l) => (l.hsn ?? "").trim() === hsn);
    if (byHsn) return byHsn;
  }
  if (desc) {
    const byName = lots.find((l) => {
      const n = normalizeText(`${l.name ?? ""} ${l.description ?? ""}`);
      return Boolean(n && (n.includes(desc) || desc.includes(n)));
    });
    if (byName) return byName;
  }
  return null;
}
