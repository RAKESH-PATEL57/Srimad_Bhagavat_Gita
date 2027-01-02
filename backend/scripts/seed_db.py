import argparse
import json
import sys
import time
from pathlib import Path

# Allow importing from backend/app
sys.path.append(str(Path(__file__).resolve().parent.parent))

from google import genai
from google.genai import types
from google.genai.errors import APIError
from pymongo import UpdateOne
from app.config import settings
from app.db import client as mongo_client, chapters_col, verses_col, ensure_indexes


def build_search_text(chapter_title: dict, verse: dict) -> str:
    hi = verse.get("hindi", {})
    en = verse.get("english", {})
    sa = verse.get("sanskrit", {})

    # Keep full translations + concise explanation snippet to fit free-tier TPM limits
    en_exp = (en.get("explanation", "") or "")[:350]
    hi_exp = (hi.get("explanation", "") or "")[:350]

    return (
        f"Chapter {verse['chapter']} ({chapter_title.get('english', '')} / {chapter_title.get('hindi', '')}), "
        f"Verse {verse['verse_number']} | Speaker: {verse.get('speaker', '')}\n"
        f"Sanskrit: {sa.get('devanagari', '')}\n"
        f"English: {en.get('translation', '')} | {en_exp}\n"
        f"Hindi: {hi.get('translation', '')} | {hi_exp}"
    )


def embed_with_retry(genai_client, texts: list[str]):
    while True:
        try:
            return genai_client.models.embed_content(
                model="gemini-embedding-001",
                contents=texts,
                config=types.EmbedContentConfig(
                    task_type="RETRIEVAL_DOCUMENT",
                    output_dimensionality=768,
                ),
            )
        except APIError as e:
            if getattr(e, "code", None) == 429 or "429" in str(e) or "RESOURCE_EXHAUSTED" in str(e):
                print("Rate limit reached (30k tokens/min). Waiting 62 seconds before retrying...")
                time.sleep(62)
            else:
                raise


def seed_database(skip_embeddings: bool = False):
    # 1. Verify MongoDB Atlas connection
    try:
        mongo_client.admin.command("ping")
        print(f"Connected to MongoDB database: {settings.MONGO_DB_NAME}")
    except Exception as e:
        print(f"MongoDB connection failed: {e}")
        sys.exit(1)

    ensure_indexes()
    dataset_path = Path(settings.DATASET_DIR).resolve()
    files = list(dataset_path.glob("chapter_*.json"))

    if not files:
        print(f"No chapter_*.json files found in {dataset_path}")
        sys.exit(1)

    chapters_data = []
    for f in files:
        with open(f, "r", encoding="utf-8") as fp:
            chapters_data.append(json.load(fp))

    chapters_data.sort(key=lambda c: c["chapter_number"])

    # 2. Upsert chapters (idempotent)
    chapter_ops = []
    verse_ops = []

    for ch in chapters_data:
        chapter_doc = {
            "chapter_number": ch["chapter_number"],
            "chapter_title": ch["chapter_title"],
            "chapter_summary": ch["chapter_summary"],
            "total_verses": ch["total_verses"],
            "colophon": ch.get("colophon", {}),
        }
        chapter_ops.append(
            UpdateOne(
                {"chapter_number": ch["chapter_number"]},
                {"$set": chapter_doc},
                upsert=True,
            )
        )

        for v in ch["verses"]:
            hi = v.get("hindi", {})
            en = v.get("english", {})
            sa = v.get("sanskrit", {})

            verse_fields = {
                "chapter": v["chapter"],
                "verse_number": v["verse_number"],
                "global_verse_id": v["global_verse_id"],
                "speaker": v.get("speaker", ""),
                "sanskrit": {
                    "devanagari": sa.get("devanagari", ""),
                    "iast": sa.get("iast", ""),
                },
                "hindi": {
                    "devanagari": hi.get("devanagari") or hi.get("translation", ""),
                    "hinglish": hi.get("hinglish", ""),
                    "translation": hi.get("translation", ""),
                    "explanation": hi.get("explanation", ""),
                },
                "english": {
                    "translation": en.get("translation", ""),
                    "explanation": en.get("explanation", ""),
                },
                "search_text": build_search_text(ch["chapter_title"], v),
            }
            verse_ops.append(
                UpdateOne(
                    {"global_verse_id": v["global_verse_id"]},
                    {"$set": verse_fields, "$setOnInsert": {"embedding": []}},
                    upsert=True,
                )
            )

    if chapter_ops:
        chapters_col.bulk_write(chapter_ops)
    if verse_ops:
        verses_col.bulk_write(verse_ops)

    print(f"Synced {len(chapter_ops)} chapters and {len(verse_ops)} verses to MongoDB.")

    if skip_embeddings:
        print("Skipped embeddings (--skip-embeddings).")
        return

    if not settings.GEMINI_API_KEY:
        print("GEMINI_API_KEY not set. Verses saved without embeddings.")
        return

    # 3. Only embed verses that don't have embeddings yet (resumable!)
    pending = list(
        verses_col.find(
            {"$or": [{"embedding": {"$exists": False}}, {"embedding": {"$size": 0}}]},
            {"_id": 1, "global_verse_id": 1, "search_text": 1},
        ).sort("global_verse_id", 1)
    )

    if not pending:
        print("All 700 verses already have embeddings!")
        return

    genai_client = genai.Client(api_key=settings.GEMINI_API_KEY)
    batch_size = 20
    total_done = 700 - len(pending)
    print(f"Generating embeddings for {len(pending)} remaining verses...")

    for i in range(0, len(pending), batch_size):
        batch = pending[i : i + batch_size]
        texts = [item["search_text"] for item in batch]

        res = embed_with_retry(genai_client, texts)

        update_ops = [
            UpdateOne(
                {"_id": item["_id"]},
                {"$set": {"embedding": emb.values}},
            )
            for item, emb in zip(batch, res.embeddings)
        ]
        verses_col.bulk_write(update_ops)

        total_done += len(batch)
        print(f"Saved embeddings: {total_done}/700 verses")

        # Gentle pacing to stay below 30,000 tokens/minute
        if i + batch_size < len(pending):
            time.sleep(10)

    print("MongoDB seeding & embedding complete!")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--skip-embeddings", action="store_true")
    args = parser.parse_args()
    seed_database(skip_embeddings=args.skip_embeddings)