import { useState } from "react";
import { ChevronDown, ChevronUp, Copy, Check } from "lucide-react";
import AudioButton from "./AudioButton";
import "../styles/VerseCard.css";

export default function VerseCard({ verse, lang, defaultExpanded = false }) {
  const [showExplanation, setShowExplanation] = useState(defaultExpanded);
  const [copied, setCopied] = useState(false);

  const activeContent = lang === "hi" ? verse.hindi : verse.english;
  const verseKey = `${verse.chapter}_${verse.verse_number}`;

  const handleCopy = async () => {
    const shareText =
      `Bhagavad Gītā ${verse.chapter}.${verse.verse_number}\n\n` +
      `${verse.sanskrit.devanagari}\n\n` +
      `${activeContent.translation}`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors on restricted contexts
    }
  };

  return (
    <article id={`verse-${verse.verse_number}`} className="verse-card fade-in">
      <div className="verse-header">
        <div className="verse-meta">
          <span className="verse-badge">
            {lang === "hi"
              ? `अध्याय ${verse.chapter} • श्लोक ${verse.verse_number}`
              : `Chapter ${verse.chapter} • Verse ${verse.verse_number}`}
          </span>
          {verse.speaker && <span className="verse-speaker">{verse.speaker}</span>}
        </div>

        <div className="verse-actions">
          <AudioButton
            text={verse.sanskrit.devanagari}
            lang="sa"
            cacheKey={`${verseKey}_sa`}
            label={lang === "hi" ? "श्लोक" : "Shloka"}
          />
          <AudioButton
            text={activeContent.translation}
            lang={lang}
            cacheKey={`${verseKey}_${lang}_trans`}
            label={lang === "hi" ? "अनुवाद सुनें" : "Listen"}
          />
          <button type="button" className="icon-action-btn" onClick={handleCopy}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>
              {copied
                ? lang === "hi"
                  ? "कॉपी हुआ"
                  : "Copied"
                : lang === "hi"
                ? "कॉपी"
                : "Copy"}
            </span>
          </button>
        </div>
      </div>

      <div className="sanskrit-box">
        <p className="sanskrit-devanagari">{verse.sanskrit.devanagari}</p>
        {verse.sanskrit.iast && <p className="sanskrit-iast">{verse.sanskrit.iast}</p>}
      </div>

      <div className="translation-section">
        <span className="section-label">
          {lang === "hi" ? "सरल अनुवाद" : "Translation"}
        </span>
        <p className="translation-text">{activeContent.translation}</p>
        {lang === "hi" && verse.hindi.hinglish && (
          <p className="hinglish-text">{verse.hindi.hinglish}</p>
        )}
      </div>

      {activeContent.explanation && (
        <div className="explanation-footer">
          <div className="explanation-bar">
            <button
              type="button"
              className="toggle-exp-btn"
              onClick={() => setShowExplanation((prev) => !prev)}
            >
              <span>
                {lang === "hi" ? "भावार्थ एवं व्याख्या" : "Detailed Explanation"}
              </span>
              {showExplanation ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showExplanation && (
              <AudioButton
                text={activeContent.explanation}
                lang={lang}
                cacheKey={`${verseKey}_${lang}_exp`}
                label={lang === "hi" ? "व्याख्या सुनें" : "Listen Explanation"}
              />
            )}
          </div>

          {showExplanation && (
            <div className="explanation-body">{activeContent.explanation}</div>
          )}
        </div>
      )}
    </article>
  );
}