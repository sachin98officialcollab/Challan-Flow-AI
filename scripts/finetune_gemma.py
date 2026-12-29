"""
Fine-tune Gemma 3 4B for Indian handwritten challan extraction (Unsloth QLoRA).

Colab T4:
    !pip install "unsloth[colab-new] @ git+https://github.com/unslothai/unsloth.git"
    !pip install trl peft datasets accelerate
    !python scripts/finetune_gemma.py

Inputs:
    data/train.jsonl  (from scripts/build_dataset.py)
"""
from __future__ import annotations
import json
from pathlib import Path

BASE_MODEL = "unsloth/gemma-3-4b-it-unsloth-bnb-4bit"
TRAIN_FILE = "data/train.jsonl"
OUTPUT_DIR = "outputs/challan-gemma-lora"

def main() -> None:
    from unsloth import FastVisionModel
    from unsloth.trainer import UnslothVisionDataCollator
    from trl import SFTTrainer, SFTConfig
    from datasets import Dataset
    from PIL import Image
    import base64, io

    model, processor = FastVisionModel.from_pretrained(
        BASE_MODEL,
        load_in_4bit=True,
        use_gradient_checkpointing="unsloth",
    )

    model = FastVisionModel.get_peft_model(
        model,
        finetune_vision_layers=True,
        finetune_language_layers=True,
        finetune_attention_modules=True,
        finetune_mlp_modules=True,
        r=16,
        lora_alpha=16,
        lora_dropout=0.0,
        bias="none",
    )

    rows = []
    with Path(TRAIN_FILE).open(encoding="utf-8") as f:
        for line in f:
            rows.append(json.loads(line))

    def to_conversation(row):
        img = Image.open(io.BytesIO(base64.b64decode(row["image_base64"]))).convert("RGB")
        return {
            "images": [img],
            "messages": [
                {"role": "user", "content": [
                    {"type": "image"},
                    {"type": "text", "text": row["prompt"]},
                ]},
                {"role": "assistant", "content": [
                    {"type": "text", "text": row["completion"]},
                ]},
            ],
        }

    ds = Dataset.from_list(rows).map(to_conversation, remove_columns=list(rows[0].keys()))

    trainer = SFTTrainer(
        model=model,
        processing_class=processor.tokenizer,
        data_collator=UnslothVisionDataCollator(model, processor),
        train_dataset=ds,
        args=SFTConfig(
            per_device_train_batch_size=2,
            gradient_accumulation_steps=4,
            num_train_epochs=3,
            learning_rate=2e-4,
            logging_steps=5,
            optim="adamw_8bit",
            save_strategy="epoch",
            output_dir=OUTPUT_DIR,
            report_to="none",
        ),
    )
    trainer.train()
    model.save_pretrained(OUTPUT_DIR)
    processor.save_pretrained(OUTPUT_DIR)
    print(f"Done. Adapter saved to {OUTPUT_DIR}")

if __name__ == "__main__":
    main()
