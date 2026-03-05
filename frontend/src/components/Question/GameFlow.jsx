import React, { useState, useEffect } from "react";
import QuestionChoice from "./QuestionChoice";
import QuestionRouter from "./QuestionRouter";
import TimeUp from "./TimeUp";
import { API_URL } from "../../config";

import recrutementBg from "../../assets/theme-backgrounds/recrutementBg.svg";
import rseBg from "../../assets/theme-backgrounds/rseBg.svg";
import formationsBg from "../../assets/theme-backgrounds/formationsBg.svg";
import histoireBg from "../../assets/theme-backgrounds/histoireBg.svg";
import integrationBg from "../../assets/theme-backgrounds/integrationBg.svg";
import boostBg from "../../assets/theme-backgrounds/boostBg.svg";

const THEME_BACKGROUNDS = {
  1: recrutementBg,
  2: rseBg,
  3: formationsBg,
  4: histoireBg,
  5: integrationBg,
  6: boostBg,
};

export default function GameFlow({ forcedCarteId = null, forcedTheme = null }) {
  const [screen, setScreen] = useState("choice");
  const [question, setQuestion] = useState(null);
  const [carteId, setCarteId] = useState(null);
  const [theme, setTheme] = useState(null);

useEffect(() => {
  if (!forcedCarteId) return;
console.log(forcedCarteId)
  fetch(`${API_URL}/cartes/case/${forcedCarteId}`)
    .then(res => res.json())
    .then(data => {
      console.log("Carte de la case:", data);

      setCarteId(data.id);

      setTheme({
        id: data.theme_id,
        name: data.theme_nom,
        subtitle: data.carte_titre,
        color: data.theme_couleur || "#000",
        logo: data.theme_logo || null,
        background: THEME_BACKGROUNDS[data.theme_id] || null,
      });
    })
    .catch(err => console.error("Erreur:", err));
}, [forcedCarteId]);

  if (!theme || !carteId) {
    return <div>Chargement...</div>;
  }
console.log(theme)
  const goChoice = () => {
    setScreen("choice");
    setQuestion(null);
  };

  const startQuestion = async (level) => {
    const typesRes = await fetch(
      `${API_URL}/questions/types?carteId=${carteId}&niveau=${level}`
    );
    const types = await typesRes.json();

    if (types.length === 0) {
      alert("Aucune question pour ce niveau");
      return;
    }

    const type = types[Math.floor(Math.random() * types.length)];

    const res = await fetch(
      `${API_URL}/questions/random?carteId=${carteId}&niveau=${level}&type=${type}`
    );
    const data = await res.json();

    setQuestion({
      ...data,
      theme_background: theme.background, // ✅
      theme_couleur: theme.color,         // ✅
    });
    setScreen("question");
  };

  return (
    <>
      {screen === "choice" && theme.id !== 6 && (
        <QuestionChoice theme={theme} onSelectLevel={startQuestion} />
      )}
      {screen === "question" && question && (
        <QuestionRouter
          question={question}
          onBack={goChoice}
          onTimeUp={() => setScreen("timeup")}
        />
      )}
      {screen === "timeup" && <TimeUp onRestart={goChoice} />}
    </>
  );
}