import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { fetchChapterDetail } from "../api/gitaApi";
import VerseCard from "../components/VerseCard";
import AudioButton from "../components/AudioButton";
import "../styles/ChapterPage.css";

export default function ChapterPage({ lang }) {
  const { id } = useParams();
  const chapterNum = Number(id);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    fetchChapterDetail(id)
      .then(setData)
      .finally(() => setLoading(false));
  }, [id]);

  const handleJump = (e) => {
    const target = document.getElementById(`verse-${e.target.value}`);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  if (loading) {
    return (
      <div className="container-narrow chapter-page">
        <div className="loading-state">
          {lang === "hi" ? "अध्याय लोड हो रहा है..." : "Loading chapter..."}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="container-narrow chapter-page">
        <div className="empty-state">Chapter not found.</div>
      </div>
    );
  }

  const { chapter, verses } = data;
  const summaryText =
    lang === "hi" ? chapter.chapter_summary.hindi : chapter.chapter_summary.english;

  return (
    <div className="container-narrow chapter-page">
      {/* Top Bar */}
      <div className="chapter-top-bar">
        <Link to="/" className="back-link">
          <ArrowLeft size={16} />
          <span>{lang === "hi" ? "सभी अध्याय" : "All Chapters"}</span>
        </Link>

        <select
          className="jump-select"
          defaultValue=""
          onChange={handleJump}
          aria-label="Jump to verse"
        >
          <option value="" disabled>
            {lang === "hi" ? "श्लोक पर जाएँ..." : "Jump to verse..."}
          </option>
          {verses.map((v) => (
            <option key={v.verse_number} value={v.verse_number}>
              {lang === "hi" ? `श्लोक ${v.verse_number}` : `Verse ${v.verse_number}`}
            </option>
          ))}
        </select>
      </div>

      {/* Chapter Hero Card */}
      <section className="chapter-hero-card fade-in">
        <div className="chapter-hero-meta">
          <span className="chapter-kicker">
            {lang === "hi"
              ? `अध्याय ${chapter.chapter_number} • ${chapter.total_verses} श्लोक`
              : `Chapter ${chapter.chapter_number} • ${chapter.total_verses} Verses`}
          </span>

          <AudioButton
            text={summaryText}
            lang={lang}
            cacheKey={`ch_${chapter.chapter_number}_summary_${lang}`}
            label={lang === "hi" ? "सारांश सुनें" : "Listen Summary"}
          />
        </div>

        <h1 className="chapter-main-title">
          {lang === "hi" ? chapter.chapter_title.hindi : chapter.chapter_title.english}
        </h1>
        <p className="chapter-sanskrit-subtitle">
          {chapter.chapter_title.sanskrit} ({chapter.chapter_title.iast})
        </p>

        <p className="chapter-summary-text">{summaryText}</p>
      </section>

      {/* Verses */}
      <section className="verses-stack">
        {verses.map((verse) => (
          <VerseCard key={verse.global_verse_id} verse={verse} lang={lang} />
        ))}
      </section>

      {/* Colophon */}
      {chapter.colophon && (
        <div className="colophon-card">
          <p className="colophon-sanskrit">{chapter.colophon.sanskrit}</p>
          <p className="colophon-translation">
            {lang === "hi" ? chapter.colophon.hindi : chapter.colophon.english}
          </p>
        </div>
      )}

      {/* Prev / Next Chapter Navigation */}
      <nav className="chapter-pager">
        {chapterNum > 1 ? (
          <Link to={`/chapter/${chapterNum - 1}`} className="pager-btn">
            <ArrowLeft size={16} />
            <span>
              {lang === "hi" ? `अध्याय ${chapterNum - 1}` : `Previous (Ch. ${chapterNum - 1})`}
            </span>
          </Link>
        ) : (
          <span />
        )}

        {chapterNum < 18 && (
          <Link to={`/chapter/${chapterNum + 1}`} className="pager-btn">
            <span>
              {lang === "hi" ? `अध्याय ${chapterNum + 1}` : `Next (Ch. ${chapterNum + 1})`}
            </span>
            <ArrowRight size={16} />
          </Link>
        )}
      </nav>
    </div>
  );
}