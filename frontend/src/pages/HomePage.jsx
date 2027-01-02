import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Sparkles, ArrowRight, BookOpen, Sun } from "lucide-react";
import { fetchChapters, fetchSingleVerse, searchVerses } from "../api/gitaApi";
import VerseCard from "../components/VerseCard";
import "../styles/HomePage.css";

const FEATURED_VERSES = [
  [2, 47],
  [2, 48],
  [3, 19],
  [4, 7],
  [6, 5],
  [9, 22],
  [12, 13],
  [18, 66],
];

const QUICK_TOPICS = {
  en: ["Karma", "Peace", "Anger", "Fear", "Devotion", "Duty"],
  hi: ["कर्म", "शान्ति", "क्रोध", "भय", "भक्ति", "धर्म"],
};

export default function HomePage({ lang }) {
  const [chapters, setChapters] = useState([]);
  const [dailyVerse, setDailyVerse] = useState(null);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchChapters()
      .then(setChapters)
      .finally(() => setLoading(false));

    // Deterministic daily verse based on day of month
    const idx = new Date().getDate() % FEATURED_VERSES.length;
    const [ch, v] = FEATURED_VERSES[idx];
    fetchSingleVerse(ch, v)
      .then(setDailyVerse)
      .catch(() => {});
  }, []);

  const runSearch = async (term) => {
    const q = term.trim();
    if (!q) {
      setSearchResults(null);
      return;
    }
    setSearching(true);
    try {
      const data = await searchVerses(q);
      setSearchResults(data.results);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="container home-page">
      {/* Hero Section */}
      <section className="hero-banner fade-in">
        <div className="hero-content">
          <span className="hero-pill">
            {lang === "hi"
              ? "18 अध्याय • 700 श्लोक • हिंदी और अंग्रेजी ऑडियो"
              : "18 Chapters • 700 Verses • Hindi & English Audio"}
          </span>
          <h1 className="hero-title">
            {lang === "hi"
              ? "श्रीमद्भगवद्गीता — शाश्वत ज्ञान, सरल भाषा में"
              : "Śrīmad Bhagavad Gītā — Timeless Wisdom for Everyday Life"}
          </h1>
          <p className="hero-desc">
            {lang === "hi"
              ? "सभी 700 श्लोकों को संस्कृत, हिंदी और अंग्रेजी में पढ़ें व सुनें — या अपने मन की दुविधा लिखकर गीता से समाधान पाएँ।"
              : "Read and listen to every verse in Sanskrit, English, and Hindi — or share a life challenge to receive clear guidance rooted in the Gītā."}
          </p>
          <div className="hero-cta-row">
            <Link to="/chapter/1" className="btn-hero-primary">
              <BookOpen size={17} />
              <span>{lang === "hi" ? "अध्याय 1 से शुरू करें" : "Start Chapter 1"}</span>
            </Link>
            <Link to="/guide" className="btn-hero-secondary">
              <Sparkles size={17} />
              <span>{lang === "hi" ? "अपनी समस्या पूछें" : "Ask Your Problem"}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Search Panel */}
      <section className="search-panel">
        <form
          className="search-form"
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(query);
          }}
        >
          <div className="search-input-wrap">
            <Search size={18} className="search-icon" />
            <input
              type="text"
              className="search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === "hi"
                  ? "श्लोक या विषय खोजें (जैसे: कर्म, शान्ति, क्रोध, मन)..."
                  : "Search verses or topics (e.g., karma, peace, anger, mind)..."
              }
            />
          </div>
          <button type="submit" className="btn-primary" disabled={searching}>
            {searching
              ? lang === "hi"
                ? "खोज रहे हैं..."
                : "Searching..."
              : lang === "hi"
              ? "खोजें"
              : "Search"}
          </button>
          {searchResults && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setQuery("");
                setSearchResults(null);
              }}
            >
              {lang === "hi" ? "साफ़ करें" : "Clear"}
            </button>
          )}
        </form>

        <div className="topic-chips">
          <span className="chips-label">
            {lang === "hi" ? "लोकप्रिय विषय:" : "Popular topics:"}
          </span>
          {QUICK_TOPICS[lang].map((topic) => (
            <button
              key={topic}
              type="button"
              className="topic-chip"
              onClick={() => {
                setQuery(topic);
                runSearch(topic);
              }}
            >
              {topic}
            </button>
          ))}
        </div>
      </section>

      {/* Search Results OR Daily Verse + Chapters */}
      {searchResults ? (
        <section className="results-list">
          <h2 className="section-heading">
            {lang === "hi"
              ? `खोज परिणाम (${searchResults.length})`
              : `Search Results (${searchResults.length})`}
          </h2>
          {searchResults.length === 0 ? (
            <div className="empty-state">
              {lang === "hi"
                ? "इस विषय पर कोई श्लोक नहीं मिला। कृपया कोई अन्य शब्द खोजें।"
                : "No matching verses found. Try another keyword."}
            </div>
          ) : (
            searchResults.map((v) => (
              <VerseCard key={v.global_verse_id} verse={v} lang={lang} />
            ))
          )}
        </section>
      ) : (
        <>
          {dailyVerse && (
            <section className="daily-verse-section">
              <div className="section-heading-row">
                <h2 className="section-heading">
                  <Sun size={22} className="heading-icon" />
                  <span>{lang === "hi" ? "आज का श्लोक" : "Verse of the Day"}</span>
                </h2>
              </div>
              <VerseCard verse={dailyVerse} lang={lang} />
            </section>
          )}

          <section className="daily-verse-section">
            <h2 className="section-heading">
              {lang === "hi" ? "सभी 18 अध्याय" : "All 18 Chapters"}
            </h2>
            {loading ? (
              <div className="loading-state">
                {lang === "hi" ? "अध्याय लोड हो रहे हैं..." : "Loading chapters..."}
              </div>
            ) : (
              <div className="chapters-grid">
                {chapters.map((ch) => (
                  <Link
                    key={ch.chapter_number}
                    to={`/chapter/${ch.chapter_number}`}
                    className="chapter-card fade-in"
                  >
                    <div>
                      <div className="chapter-card-top">
                        <span className="chapter-num-badge">
                          {String(ch.chapter_number).padStart(2, "0")}
                        </span>
                        <span className="chapter-verse-count">
                          {ch.total_verses} {lang === "hi" ? "श्लोक" : "Verses"}
                        </span>
                      </div>
                      <h3 className="chapter-card-title">
                        {lang === "hi" ? ch.chapter_title.hindi : ch.chapter_title.english}
                      </h3>
                      <p className="chapter-card-sanskrit">{ch.chapter_title.sanskrit}</p>
                      <p className="chapter-card-summary">
                        {lang === "hi"
                          ? ch.chapter_summary.hindi
                          : ch.chapter_summary.english}
                      </p>
                    </div>

                    <div className="chapter-card-cta">
                      <span>{lang === "hi" ? "अध्याय पढ़ें" : "Read Chapter"}</span>
                      <ArrowRight size={15} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}