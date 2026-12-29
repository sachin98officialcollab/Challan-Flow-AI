"""Convert seed_data.py output to chat-format JSONL for LoRA training."""
from __future__ import annotations
import argparse, base64, json
from pathlib import Path

SYSTEM = (
    "You are a strict extractor for Indian job-work delivery challans. "
    "Return ONLY JSON matching the ExtractedChallan schema. "
    "No prose. No markdown fences."
)

def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--in", dest="inp", required=True)
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    inp = Path(args.inp)
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)

    count = 0
    with out.open("w", encoding="utf-8") as f:
        for img_path in sorted(inp.glob("img_*.png")):
            label_path = img_path.with_name(
                img_path.name.replace("img_", "label_").replace(".png", ".json")
            )
            if not label_path.exists():
                continue
            label = json.loads(label_path.read_text(encoding="utf-8"))
            img_b64 = base64.b64encode(img_path.read_bytes()).decode("ascii")
            sample = {
                "image_base64": img_b64,
                "prompt": SYSTEM + "\n\nExtract this challan as JSON.",
                "completion": json.dumps(label, ensure_ascii=False),
            }
            f.write(json.dumps(sample, ensure_ascii=False) + "\n")
            count += 1
    print(f"Wrote {count} training examples to {out}")

if __name__ == "__main__":
    main()
