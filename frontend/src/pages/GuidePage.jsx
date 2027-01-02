import { useState } from "react";
import { Send, Sparkles, Loader2 } from "lucide-react";
import { askGita } from "../api/gitaApi";
import VerseCard from "../components/VerseCard";
import AudioButton from "../components/AudioButton";
import "../styles/GuidePage.css";

const SAMPLE_PROMPTS = {
  en: [
    "I am anxious about my future and results. What should I do?",
    "I struggle to control my anger with family and coworkers.",
    "I feel unmotivated and confused about my duty in life.",
    "How do I deal with fear of failure or loss?",
  ],
  hi: [
    "मैं अपने भविष्य और परिणाम को लेकर बहुत चिन्तित हूँ। मुझे क्या करना चाहिए?",
    "मुझे बहुत जल्दी क्रोध आ जाता है, मैं इसे कैसे शांत करूँ?",
    "मन बहुत चंचल और अशान्त रहता है, इसे स्थिर कैसे करूँ?",
    "असफलता और नुकसान के डर से कैसे बाहर निकलूँ?",
  ],
};

function renderFormattedText(text) {
  return text.split("\n").map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return null;

    const isBullet = trimmed.startsWith("* ") || trimmed.startsWith("- ");
    const cleanLine = isBullet ? trimmed.slice(2) : trimmed;

    // Parse **bold** segments cleanly
    const parts = cleanLine.split(/(\*\*[^*]+\*\*)/g).map((part, idx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={idx}>{part.slice(2, -2)}</strong>;
      }
      return part;
    });

    return (
      <p key={i} className={isBullet ? "advice-bullet" : ""}>
        {parts}
      </p>
    );
  });
}

export default function GuidePage({ lang }) {
  const [question, setQuestion] = useState("");
  const [askedQuestion, setAskedQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const submitQuestion = async (qText) => {
    const query = (qText ?? question).trim();
    if (!query) return;

    setLoading(true);
    setError("");
    setAskedQuestion(query);
    try {
      const data = await askGita(query, lang);
      setResult(data);
    } catch {
      setError(
        lang === "hi"
          ? "उत्तर प्राप्त करने में समस्या हुई। कृपया बैकएंड सर्वर और API कुंजी जांचें।"
          : "Failed to get guidance. Please check your backend server and API key."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-narrow guide-page">
      <section className="guide-composer fade-in">
        <div className="guide-header">
          <Sparkles size={24} className="heading-icon" />
          <h1>
            {lang === "hi" ? "गीता से जीवन मार्गदर्शन" : "Ask the Bhagavad Gītā"}
          </h1>
        </div>
        <p className="guide-subtitle">
          {lang === "hi"
            ? "अपने जीवन की कोई भी समस्या, तनाव या दुविधा लिखें। आपको सीधे भगवद्गीता के प्रामाणिक श्लोकों के आधार पर व्यावहारिक और शांत मार्गदर्शन मिलेगा।"
            : "Share any worry, conflict, or life dilemma. Receive calm, practical guidance grounded directly in authentic Bhagavad Gītā verses."}
        </p>

        <div className="sample-prompts">
          {SAMPLE_PROMPTS[lang].map((sample, idx) => (
            <button
              key={idx}
              type="button"
              className="prompt-pill"
              onClick={() => {
                setQuestion(sample);
                submitQuestion(sample);
              }}
            >
              {sample}
            </button>
          ))}
        </div>

        <form
          className="guide-form"
          onSubmit={(e) => {
            e.preventDefault();
            submitQuestion();
          }}
        >
          <textarea
            rows={3}
            className="guide-textarea"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={
              lang === "hi"
                ? "यहाँ अपनी समस्या या प्रश्न लिखें..."
                : "Write your situation or question here..."
            }
          />
          <div className="guide-submit-row">
            <span className="guide-hint">
              {lang === "hi"
                ? "उत्तर आपकी चुनी हुई भाषा (हिंदी/अंग्रेजी) में मिलेगा"
                : "Answers adapt to your selected language (EN / हिंदी)"}
            </span>
            <button
              type="submit"
              className="btn-primary"
              disabled={loading || !question.trim()}
            >
              {loading ? <Loader2 size={16} className="spin-icon" /> : <Send size={16} />}
              <span>
                {loading
                  ? lang === "hi"
                    ? "गीता में खोज रहे हैं..."
                    : "Seeking wisdom..."
                  : lang === "hi"
                  ? "मार्गदर्शन पाएँ"
                  : "Get Guidance"}
              </span>
            </button>
          </div>
        </form>

        {error && <div className="error-banner">{error}</div>}
      </section>

      {loading && (
        <div className="shimmer-card">
          <div className="shimmer-line short" />
          <div className="shimmer-line" />
          <div className="shimmer-line medium" />
          <div className="shimmer-line" />
        </div>
      )}

      {!loading && result && (
        <section className="verses-stack fade-in">
          <div className="advice-card">
            <div className="advice-header">
              <h2 className="advice-title">
                {lang === "hi" ? "गीता का मार्गदर्शन" : "Guidance from the Gītā"}
              </h2>
              <AudioButton
                text={result.answer.replace(/\*\*/g, "")}
                lang={lang}
                label={lang === "hi" ? "उत्तर सुनें" : "Listen Advice"}
              />
            </div>

            {askedQuestion && (
              <div className="advice-question-echo">
                <strong>{lang === "hi" ? "आपका प्रश्न:" : "Your question:"}</strong>{" "}
                {askedQuestion}
              </div>
            )}

            <div className="advice-body">{renderFormattedText(result.answer)}</div>
          </div>

          <h3 className="cited-heading">
            {lang === "hi" ? "सन्दर्भित श्लोक" : "Referenced Verses"}
          </h3>
          {result.cited_verses.map((v) => (
            <VerseCard key={v.global_verse_id} verse={v} lang={lang} />
          ))}
        </section>
      )}
    </div>
  );
}