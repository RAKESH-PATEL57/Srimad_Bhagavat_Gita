import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import HomePage from "./pages/HomePage";
import ChapterPage from "./pages/ChapterPage";
import GuidePage from "./pages/GuidePage";
import { VoiceProvider } from "./context/VoiceContext";

export default function App() {
  const [lang, setLang] = useState(
    () => localStorage.getItem("gita_lang") || "en",
  );
  const [fontScale, setFontScale] = useState(() => {
    const saved = Number(localStorage.getItem("gita_font_scale"));
    return saved || 1;
  });

  useEffect(() => {
    localStorage.setItem("gita_lang", lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem("gita_font_scale", String(fontScale));
    document.documentElement.style.setProperty(
      "--font-scale",
      String(fontScale),
    );
  }, [fontScale]);

  return (
    <VoiceProvider>
      <BrowserRouter>
        <div className="app-shell">
          <Navbar
            lang={lang}
            setLang={setLang}
            fontScale={fontScale}
            setFontScale={setFontScale}
          />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<HomePage lang={lang} />} />
              <Route
                path="/chapter/:id"
                element={<ChapterPage lang={lang} />}
              />
              <Route path="/guide" element={<GuidePage lang={lang} />} />
            </Routes>
          </main>
          <footer className="app-footer">
            {lang === "hi"
              ? "श्रीमद्भगवद्गीता • 18 अध्याय एवं 700 श्लोक — संस्कृत, हिंदी एवं अंग्रेजी"
              : "Śrīmad Bhagavad Gītā • All 18 Chapters & 700 Verses in Sanskrit, Hindi & English"}
          </footer>
        </div>
      </BrowserRouter>
    </VoiceProvider>
  );
}
