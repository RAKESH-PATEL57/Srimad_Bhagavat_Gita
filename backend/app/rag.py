import re
import numpy as np
from google import genai
from google.genai import types
from app.config import settings
from app.db import verses_col


class GitaRAG:
    def __init__(self):
        self.verses_meta = []
        self.matrix = None
        self.client = genai.Client(api_key=settings.GEMINI_API_KEY) if settings.GEMINI_API_KEY else None

    def load_index(self):
        docs = list(verses_col.find({}, {"_id": 0}).sort("global_verse_id", 1))
        self.verses_meta = []
        vectors = []

        for doc in docs:
            emb = doc.pop("embedding", [])
            self.verses_meta.append(doc)
            if emb:
                vectors.append(emb)

        if vectors and len(vectors) == len(self.verses_meta):
            mat = np.array(vectors, dtype=np.float32)
            norms = np.linalg.norm(mat, axis=1, keepdims=True)
            norms[norms == 0] = 1.0
            self.matrix = mat / norms
        else:
            self.matrix = None

    def retrieve_verses(self, query: str, top_k: int = 5) -> list[dict]:
        # Semantic vector search if embeddings + Gemini key are available
        if self.matrix is not None and self.client is not None:
            res = self.client.models.embed_content(
                model="gemini-embedding-001",
                contents=query,
                config=types.EmbedContentConfig(
                    task_type="RETRIEVAL_QUERY",
                    output_dimensionality=768,
                ),
            )
            q_vec = np.array(res.embeddings[0].values, dtype=np.float32)
            q_norm = np.linalg.norm(q_vec)
            if q_norm > 0:
                q_vec = q_vec / q_norm
            scores = self.matrix @ q_vec
            top_indices = np.argsort(scores)[::-1][:top_k]
            return [self.verses_meta[i] for i in top_indices]

        # Fallback: keyword scoring when embeddings aren't seeded yet
        tokens = set(re.findall(r"\w+", query.lower()))
        scored = []
        for doc in self.verses_meta:
            text = doc.get("search_text", "").lower()
            score = sum(1 for t in tokens if t in text)
            scored.append((score, doc))
        scored.sort(key=lambda x: x[0], reverse=True)
        return [doc for _, doc in scored[:top_k]]

    def answer_problem(self, question: str, language: str = "en") -> dict:
        relevant = self.retrieve_verses(question, top_k=5)

        if not self.client:
            return {
                "answer": (
                    "GEMINI_API_KEY is not configured in backend/.env. "
                    "Showing the closest Bhagavad Gita verses matched by keyword."
                ),
                "cited_verses": relevant,
            }

        context_blocks = []
        for v in relevant:
            context_blocks.append(
                f"--- Chapter {v['chapter']}, Verse {v['verse_number']} ---\n"
                f"Sanskrit: {v['sanskrit']['devanagari']}\n"
                f"English Translation: {v['english']['translation']}\n"
                f"English Explanation: {v['english']['explanation']}\n"
                f"Hindi Translation: {v['hindi']['translation']}\n"
                f"Hindi Explanation: {v['hindi']['explanation']}"
            )
        context = "\n\n".join(context_blocks)

        lang_instruction = (
            "Respond strictly in natural, compassionate Hindi (Devanagari script)."
            if language == "hi"
            else "Respond strictly in clear, compassionate English."
        )

        prompt = f"""
You are a compassionate, wise spiritual counselor guided strictly by the Śrīmad Bhagavad Gītā.
A user is sharing a real-life problem or question and wants practical guidance on what to do based on the Bhagavad Gītā.

Rules:
1. Ground your guidance strictly in the retrieved Bhagavad Gītā verses provided below. Do not invent verse numbers or quote verses not listed below.
2. Explicitly cite the relevant Chapter and Verse numbers (e.g., Chapter 2, Verse 47 or अध्याय 2, श्लोक 47).
3. Give clear, actionable, comforting advice tailored to the user's situation.
4. {lang_instruction}

User's Question / Problem:
{question}

Retrieved Bhagavad Gītā Verses:
{context}
"""
        response = self.client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt,
            config=types.GenerateContentConfig(temperature=0.4),
        )

        # Remove search_text before sending to frontend
        clean_verses = [{k: val for k, val in v.items() if k != "search_text"} for v in relevant]
        return {
            "answer": response.text,
            "cited_verses": clean_verses,
        }


rag_engine = GitaRAG()