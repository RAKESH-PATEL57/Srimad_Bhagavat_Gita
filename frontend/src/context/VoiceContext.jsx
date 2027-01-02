import { createContext, useContext, useEffect, useState } from "react";

const VoiceContext = createContext(null);

export function VoiceProvider({ children }) {
  const [voiceGender, setVoiceGender] = useState(
    () => localStorage.getItem("gita_voice_gender") || "male"
  );
  const [voiceStyle, setVoiceStyle] = useState(
    () => localStorage.getItem("gita_voice_style") || "meditative"
  );

  useEffect(() => {
    localStorage.setItem("gita_voice_gender", voiceGender);
  }, [voiceGender]);

  useEffect(() => {
    localStorage.setItem("gita_voice_style", voiceStyle);
  }, [voiceStyle]);

  return (
    <VoiceContext.Provider
      value={{ voiceGender, setVoiceGender, voiceStyle, setVoiceStyle }}
    >
      {children}
    </VoiceContext.Provider>
  );
}

export function useVoiceSettings() {
  return useContext(VoiceContext);
}