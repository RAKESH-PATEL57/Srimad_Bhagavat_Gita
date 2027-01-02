import { useEffect, useState } from "react";
import { Volume2, Square, Loader2 } from "lucide-react";
import { fetchTTSAudioUrl } from "../api/gitaApi";
import { useVoiceSettings } from "../context/VoiceContext";
import "../styles/AudioButton.css";

let activeAudio = null;
let activeSetter = null;

export default function AudioButton({ text, lang, cacheKey, label }) {
  const [status, setStatus] = useState("idle");
  const { voiceGender, voiceStyle } = useVoiceSettings();

  const stopAll = () => {
    if (activeAudio) {
      activeAudio.pause();
      activeAudio = null;
    }
    if (activeSetter && activeSetter !== setStatus) {
      activeSetter("idle");
    }
    window.speechSynthesis?.cancel();
    setStatus("idle");
  };

  useEffect(() => {
    return () => {
      if (activeSetter === setStatus) {
        activeSetter = null;
      }
    };
  }, []);

  const handleToggle = async () => {
    if (status === "playing") {
      stopAll();
      return;
    }

    stopAll();
    setStatus("loading");
    activeSetter = setStatus;

    try {
      const url = await fetchTTSAudioUrl(
        text,
        lang,
        cacheKey,
        voiceGender,
        voiceStyle
      );
      const audio = new Audio(url);
      activeAudio = audio;

      audio.onended = () => {
        URL.revokeObjectURL(url);
        setStatus("idle");
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        setStatus("idle");
      };

      await audio.play();
      setStatus("playing");
    } catch {
      try {
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = lang === "en" ? "en-IN" : "hi-IN";
        utter.rate =
          voiceStyle === "meditative" ? 0.85 : voiceStyle === "fast" ? 1.15 : 1.0;
        utter.onend = () => setStatus("idle");
        utter.onerror = () => setStatus("idle");
        window.speechSynthesis.speak(utter);
        setStatus("playing");
      } catch {
        setStatus("idle");
      }
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={status === "loading" || !text}
      className={`audio-btn ${status === "playing" ? "playing" : ""}`}
    >
      {status === "loading" ? (
        <Loader2 size={14} className="spin-icon" />
      ) : status === "playing" ? (
        <>
          <Square size={12} fill="currentColor" />
          <span className="eq-bars" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </>
      ) : (
        <Volume2 size={15} />
      )}
      <span>
        {status === "playing" ? (lang === "hi" ? "रोकें" : "Stop") : label}
      </span>
    </button>
  );
}