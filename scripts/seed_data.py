from __future__ import annotations
import argparse, json, random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

PARTIES = [
    ("Shree Krishna Dyeing", "27AABCS1234H1Z5", "MH"),
    ("Balaji Textiles", "27AACCB4321K1Z2", "MH"),
    ("Om Sai Processing", "24AAOCS9876L1Z8", "GJ"),
    ("Laxmi Weaving Mills", "33AALFW5555M1Z1", "TN"),
    ("Nova Engineering", "27AABCN7777N1Z4", "MH"),
]
LOTS = [
    ("LOT-GREY-4021", "Cotton Poplin 60x60", "5208"),
    ("LOT-DYED-7710", "Dyed Viscose 44in", "5407"),
    ("LOT-STCH-1102", "Stitched Shirt Panel", "6205"),
    ("LOT-MACH-9088", "CNC Machined Flange", "7326"),
    ("LOT-PACK-3301", "Corrugated Box 5-ply", "4819"),
]
UNITS = ["MTR", "KG", "PCS", "ROLL", "DOZEN"]

INK = (18, 22, 35)
MUTED = (55, 60, 80)
PAPER = (247, 244, 235)

def _font(size: int):
    for p in (
        "/System/Library/Fonts/Supplemental/Arial.ttf",
        "/Library/Fonts/Arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

def _paper(w=900, h=1200):
    img = Image.new("RGB", (w, h), PAPER)
    px = img.load()
    for _ in range(10000):
        x, y = random.randrange(w), random.randrange(h)
        r, g, b = px[x, y]
        d = random.randint(-10, 10)
        px[x, y] = (max(0, min(255, r + d)), max(0, min(255, g + d)), max(0, min(255, b + d)))
    return img

def _render(label: dict) -> Image.Image:
    img = _paper()
    d = ImageDraw.Draw(img)
    fb, fm, fs = _font(38), _font(26), _font(20)

    y = 55
    d.text((60, y), "DELIVERY CHALLAN", font=fb, fill=INK); y += 72
    d.text((60, y), f"No: {label['challanNo']}", font=fm, fill=INK); y += 42
    d.text((60, y), f"Date: {label['challanDate']}", font=fm, fill=INK); y += 42
    d.text((60, y), f"Direction: {label['direction']}", font=fm, fill=INK); y += 42
    d.text((60, y), f"Vehicle: {label['vehicleNo']}", font=fm, fill=INK); y += 42
    d.text((60, y), f"E-Way Bill: {label['eWayBillNo']}", font=fm, fill=INK); y += 58
    d.text((60, y), f"Party: {label['party']['name']}", font=fm, fill=INK); y += 40
    d.text((60, y), f"GSTIN: {label['party']['gstin']}", font=fm, fill=INK); y += 56

    d.line((60, y, 840, y), fill=MUTED, width=2); y += 18
    d.text(
        (60, y),
        "Lot Code        Description             HSN    Qty       Unit   Rate    Amount",
        font=fs,
        fill=MUTED,
    ); y += 34
    d.line((60, y, 840, y), fill=MUTED, width=1); y += 14

    for ln in label["lines"]:
        row = (
            f"{ln['lotCode']:<16}{ln['description'][:21]:<24}"
            f"{ln['hsn']:<7}{ln['qty']:<10}{ln['unit']:<7}{ln['rate']:<8}{ln['amount']}"
        )
        d.text((60, y), row, font=fs, fill=INK)
        y += 34

    y += 18
    d.line((60, y, 840, y), fill=MUTED, width=2); y += 22
    total = sum(float(ln["amount"]) for ln in label["lines"])
    d.text((60, y), f"Total Value: Rs. {total:,.2f}", font=fm, fill=INK); y += 68
    d.text((60, y), "Authorised Signatory: ____________________", font=fs, fill=MUTED)

    if random.random() < 0.35:
        img = img.rotate(random.uniform(-1.5, 1.5), expand=True, fillcolor=PAPER)
    return img

def _label(i: int) -> dict:
    if i == 1:
        return {
            "challanNo": "CH-IN-2026-0842",
            "direction": "INWARD",
            "challanDate": "2026-12-18",
            "vehicleNo": "MH-12-AB-1234",
            "eWayBillNo": "EWB-3419-8821",
            "party": {"name": "Shree Krishna Dyeing", "gstin": "27AABCS1234H1Z5", "state": "MH"},
            "lines": [{
                "lotCode": "LOT-GREY-4021",
                "description": "Cotton Poplin 60x60",
                "hsn": "5208",
                "qty": 2340.0,
                "unit": "MTR",
                "rate": 142.0,
                "amount": 332280.0,
            }],
            "_confidence": {"challanNo": 0.99, "party.gstin": 0.98, "lines.0.qty": 0.97},
        }
    pname, pgstin, pstate = random.choice(PARTIES)
    lines = []
    for _ in range(random.randint(1, 3)):
        lot, desc, hsn = random.choice(LOTS)
        qty = round(random.uniform(50, 3000), 2)
        unit = random.choice(UNITS)
        rate = round(random.uniform(20, 500), 2)
        lines.append({
            "lotCode": lot, "description": desc, "hsn": hsn,
            "qty": qty, "unit": unit, "rate": rate,
            "amount": round(qty * rate, 2),
        })
    direction = random.choice(["OUTWARD", "INWARD"])
    prefix = "OUT" if direction == "OUTWARD" else "IN"
    return {
        "challanNo": f"CH-{prefix}-2026-{i:04d}",
        "direction": direction,
        "challanDate": f"2026-12-{random.randint(1, 28):02d}",
        "vehicleNo": f"MH-{random.randint(10,49)}-AB-{random.randint(1000,9999)}",
        "eWayBillNo": f"EWB-{random.randint(1000,9999)}-{random.randint(1000,9999)}",
        "party": {"name": pname, "gstin": pgstin, "state": pstate},
        "lines": lines,
        "_confidence": {"challanNo": 0.96, "party.gstin": 0.95, "lines.0.qty": 0.94},
    }

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--n", type=int, default=20)
    ap.add_argument("--seed", type=int, default=42)
    args = ap.parse_args()
    random.seed(args.seed)
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    for i in range(1, args.n + 1):
        lbl = _label(i)
        _render(lbl).save(out / f"img_{i:04d}.png")
        (out / f"label_{i:04d}.json").write_text(json.dumps(lbl, indent=2), encoding="utf-8")
    print(f"Regenerated {args.n} readable challans in {out}")

if __name__ == "__main__":
    main()
