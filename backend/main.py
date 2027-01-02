import re
from contextlib import asynccontextmanager
from pathlib import Path

import edge_tts
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel

from app.config import settings
from app.db import chapters_col, verses_col
from app.rag import rag_engine


@asynccontextmanager
async def lifespan(app: FastAPI):
    rag_engine.load_index()
    yield


app = FastAPI(title="Bhagavad Gita API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AskRequest(BaseModel):
    question: str
    language: str = "en"  # "en" | "hi"


class TTSRequest(BaseModel):
    text: str
    lang: str = "en"              # "en" | "hi" | "sa"
    voice_gender: str = "male"    # "male" | "female"
    style: str = "meditative"     # "meditative" | "normal" | "fast"
    cache_key: str | None = None


def prepare_tts_text(text: str, lang: str) -> str:
    # Add natural breathing pauses on Sanskrit verse lines and dandas
    if lang == "sa":
        text = text.replace("॥", "... ").replace("।", ", ").replace("\n", ", ")
    return text.strip()


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "chapters": chapters_col.count_documents({}),
        "verses": verses_col.count_documents({}),
        "embeddings_loaded": rag_engine.matrix is not None,
    }


@app.get("/api/chapters")
def get_chapters():
    chapters = list(
        chapters_col.find({}, {"_id": 0}).sort("chapter_number", 1)
    )
    return chapters


@app.get("/api/chapters/{chapter_number}")
def get_chapter_detail(chapter_number: int):
    chapter = chapters_col.find_one({"chapter_number": chapter_number}, {"_id": 0})
    if not chapter:
        raise HTTPException(status_code=404, detail="Chapter not found")

    verses = list(
        verses_col.find(
            {"chapter": chapter_number},
            {"_id": 0, "embedding": 0, "search_text": 0},
        ).sort("verse_number", 1)
    )
    return {"chapter": chapter, "verses": verses}


@app.get("/api/verses/{chapter_number}/{verse_number}")
def get_single_verse(chapter_number: int, verse_number: int):
    verse = verses_col.find_one(
        {"chapter": chapter_number, "verse_number": verse_number},
        {"_id": 0, "embedding": 0, "search_text": 0},
    )
    if not verse:
        raise HTTPException(status_code=404, detail="Verse not found")
    return verse


@app.get("/api/search")
def search_verses(q: str = Query(..., min_length=1), limit: int = 20):
    regex = {"$regex": re.escape(q), "$options": "i"}
    results = list(
        verses_col.find(
            {
                "$or": [
                    {"sanskrit.devanagari": regex},
                    {"sanskrit.iast": regex},
                    {"hindi.translation": regex},
                    {"hindi.explanation": regex},
                    {"english.translation": regex},
                    {"english.explanation": regex},
                ]
            },
            {"_id": 0, "embedding": 0, "search_text": 0},
        )
        .sort("global_verse_id", 1)
        .limit(limit)
    )
    return {"results": results}


@app.post("/api/ask")
def ask_gita(req: AskRequest):
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty")
    return rag_engine.answer_problem(req.question, req.language)


@app.post("/api/tts")
async def generate_tts(req: TTSRequest):
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Text is empty")

    voices = {
        ("hi", "male"): "hi-IN-MadhurNeural",
        ("hi", "female"): "hi-IN-SwaraNeural",
        ("sa", "male"): "hi-IN-MadhurNeural",
        ("sa", "female"): "hi-IN-SwaraNeural",
        ("en", "male"): "en-IN-PrabhatNeural",
        ("en", "female"): "en-IN-NeerjaNeural",
    }
    voice = voices.get((req.lang, req.voice_gender), "en-IN-PrabhatNeural")

    style_presets = {
        "meditative": ("-15%", "-6Hz"),
        "normal": ("+0%", "+0Hz"),
        "fast": ("+18%", "+0Hz"),
    }
    rate, pitch = style_presets.get(req.style, ("+0%", "+0Hz"))

    if req.lang == "sa" and req.style == "normal":
        rate = "-10%"

    spoken_text = prepare_tts_text(req.text, req.lang)

    if req.cache_key:
        full_key = f"{req.cache_key}_{req.voice_gender}_{req.style}"
        safe_key = re.sub(r"[^a-zA-Z0-9_-]", "_", full_key)
        cache_path = Path(settings.AUDIO_CACHE_DIR) / f"{safe_key}.mp3"

        # Guard against 0-byte broken files
        if cache_path.exists() and cache_path.stat().st_size > 0:
            return FileResponse(cache_path, media_type="audio/mpeg")
        cache_path.unlink(missing_ok=True)

        try:
            communicate = edge_tts.Communicate(
                spoken_text, voice, rate=rate, pitch=pitch
            )
            await communicate.save(str(cache_path))
            if not cache_path.exists() or cache_path.stat().st_size == 0:
                cache_path.unlink(missing_ok=True)
                raise HTTPException(status_code=503, detail="Empty audio received from TTS")
            return FileResponse(cache_path, media_type="audio/mpeg")
        except HTTPException:
            raise
        except Exception as e:
            cache_path.unlink(missing_ok=True)
            raise HTTPException(status_code=503, detail=f"TTS failed: {e}")

    communicate = edge_tts.Communicate(
        spoken_text, voice, rate=rate, pitch=pitch
    )

    async def audio_stream():
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                yield chunk["data"]

    return StreamingResponse(audio_stream(), media_type="audio/mpeg")
