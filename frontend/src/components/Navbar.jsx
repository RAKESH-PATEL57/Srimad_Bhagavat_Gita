import { Link, useLocation } from "react-router-dom";
import { BookOpen, Sparkles } from "lucide-react";
import "../styles/Navbar.css";
import { useVoiceSettings } from "../context/VoiceContext";

export default function Navbar({ lang, setLang, fontScale, setFontScale }) {
  const { pathname } = useLocation();
  const isReaderActive = pathname === "/" || pathname.startsWith("/chapter");
  const { voiceGender, setVoiceGender, voiceStyle, setVoiceStyle } =
    useVoiceSettings();

  const decreaseFont = () =>
    setFontScale((prev) => Math.max(0.85, Number((prev - 0.1).toFixed(2))));
  const increaseFont = () =>
    setFontScale((prev) => Math.min(1.4, Number((prev + 0.1).toFixed(2))));

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand-link">
          <div className="brand-emblem">ॐ</div>
          <div className="brand-text">
            <span className="brand-title">
              {lang === "hi" ? "श्रीमद्भगवद्गीता" : "Bhagavad Gītā"}
            </span>
            <span className="brand-subtitle">
              {lang === "hi"
                ? "पढ़ें • सुनें • मार्गदर्शन पाएँ"
                : "Read • Listen • Life Guidance"}
            </span>
          </div>
        </Link>

        <div className="navbar-actions">
          <nav className="nav-links">
            <Link
              to="/"
              className={`nav-pill ${isReaderActive ? "active" : ""}`}
            >
              <BookOpen size={15} />
              <span>{lang === "hi" ? "पढ़ें और सुनें" : "Read & Listen"}</span>
            </Link>

            <Link
              to="/guide"
              className={`nav-pill ${pathname === "/guide" ? "active" : ""}`}
            >
              <Sparkles size={15} />
              <span>{lang === "hi" ? "गीता मार्गदर्शन" : "Life Guide"}</span>
            </Link>
          </nav>

          <div className="nav-controls">
            <div className="font-control" title="Adjust text size">
              {/* <button
                type="button"
                className="font-btn"
                onClick={decreaseFont}
                aria-label="Decrease text size"
              >
                A-
              </button>
              <button
                type="button"
                className="font-btn"
                onClick={increaseFont}
                aria-label="Increase text size"
              >
                A+
              </button> */}
            </div>
            <div
              className="lang-switch"
              role="group"
              aria-label="Language switch"
            >
              <button
                type="button"
                className={`lang-option ${lang === "en" ? "active" : ""}`}
                onClick={() => setLang("en")}
              >
                EN
              </button>
              <button
                type="button"
                className={`lang-option ${lang === "hi" ? "active" : ""}`}
                onClick={() => setLang("hi")}
              >
                हिंदी
              </button>
            </div>
            <select
              className="nav-voice-select"
              value={voiceGender}
              onChange={(e) => setVoiceGender(e.target.value)}
              aria-label="Voice gender"
            >
              <option value="male">
                {lang === "hi" ? "पुरुष स्वर" : "Male Voice"}
              </option>
              <option value="female">
                {lang === "hi" ? "महिला स्वर" : "Female Voice"}
              </option>
            </select>

            <select
              className="nav-voice-select"
              value={voiceStyle}
              onChange={(e) => setVoiceStyle(e.target.value)}
              aria-label="Speaking style"
            >
              <option value="meditative">
                {lang === "hi" ? "शांत / ध्यान" : "Calm Tone"}
              </option>
              <option value="normal">
                {lang === "hi" ? "सामान्य" : "Normal"}
              </option>
              <option value="fast">{lang === "hi" ? "तेज़" : "Brisk"}</option>
            </select>
          </div>
        </div>
      </div>
    </header>
  );
}
