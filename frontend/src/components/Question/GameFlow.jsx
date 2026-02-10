import React, { useState, useEffect } from "react";
import QuestionChoice from "./QuestionChoice";
import QuestionRouter from "./QuestionRouter";
import { getThemeFromName } from "../../config/themeConfig";
import TimeUp from "./TimeUp";
import { API_URL } from "../../config";

export default function GameFlow({ forcedCarteId = null, forcedTheme = null }) {
  const [screen, setScreen] = useState("choice");
  const [question, setQuestion] = useState(null);
  const [carteId, setCarteId] = useState(null);
  const [theme, setTheme] = useState(null);

  // ✅ Charger thème + carte (soit forcés, soit random)
  useEffect(() => {
    if (forcedCarteId && forcedTheme) {
      setCarteId(forcedCarteId);
      setTheme(forcedTheme);
      return;
    }

    fetch(`${API_URL}/cartes/random`)
      .then(res => res.json())
      .then(data => {
        setCarteId(data.id);
        const themeCfg = getThemeFromName(data.theme_nom);
        setTheme({
          name: data.theme_nom,
          subtitle: data.carte_titre,
          color: themeCfg?.color || data.theme_couleur,
          logo: themeCfg?.logo || null
        });
      })
      .catch(() => alert("Erreur chargement carte"));
  }, [forcedCarteId, forcedTheme]);

  if (!theme || !carteId) return <div>Chargement...</div>;

  const goChoice = () => {
    setScreen("choice");
    setQuestion(null);
  };

  const startQuestion = async (level) => {
    try {
      const typesRes = await fetch(
        `${API_URL}/questions/types?carteId=${carteId}&niveau=${level}`
      );
      const types = await typesRes.json();

      // ✅ POPUP si aucune question
      if (!types || types.length === 0) {
        alert("Pas de question dans la base pour ce niveau.");
        return;
      }

      const type = types[Math.floor(Math.random() * types.length)];

      const res = await fetch(
        `${API_URL}/questions/random?carteId=${carteId}&niveau=${level}&type=${type}`
      );

      if (!res.ok) {
        alert("Pas de question dans la base pour ce niveau.");
        return;
      }

      const data = await res.json();
      setQuestion(data);
      setScreen("question");
    } catch (e) {
      alert("Erreur lors du chargement de la question.");
    }
  };

  return (
    <>
      {screen === "choice" && (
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
