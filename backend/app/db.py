from pymongo import MongoClient, ASCENDING
from app.config import settings

client = MongoClient(settings.MONGODB_URI)
db = client[settings.MONGO_DB_NAME]

chapters_col = db["chapters"]
verses_col = db["verses"]


def ensure_indexes():
    chapters_col.create_index([("chapter_number", ASCENDING)], unique=True)
    verses_col.create_index([("global_verse_id", ASCENDING)], unique=True)
    verses_col.create_index([("chapter", ASCENDING), ("verse_number", ASCENDING)], unique=True)