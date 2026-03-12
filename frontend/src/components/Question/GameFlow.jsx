// src/components/Question/GameFlow.jsx
import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { socket } from "../../socket";

import QuestionChoice from "./QuestionChoice";
import QuestionRouter from "./QuestionRouter";
import TimeUp from "./TimeUp";
import ResultScreen from "./ResultScreen"; // ✅ de la version de ton collègue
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

export default function GameFlow({ forcedCarteId = null, forcedTheme = null, onAnswered, onBack, joueurId }) {
  const [screen, setScreen] = useState(null);
  const [question, setQuestion] = useState(null);
  const [carteId, setCarteId] = useState(null);
  const [theme, setTheme] = useState(null);
  const [resultSteps, setResultSteps] = useState(0); // ✅ stockage du score

  const { gameCode } = useParams();

  useEffect(() => {
    if (!forcedCarteId) return;

    fetch(`${API_URL}/cartes/case/${forcedCarteId}`)
      .then(res => res.json())
      .then(data => {
        console.log("Carte de la case:", data);
        setCarteId(data.id);

        const builtTheme = {
          id: data.theme_id,
          name: data.theme_nom,
          subtitle: data.carte_titre,
          color: data.theme_couleur || "#000",
          logo: data.theme_logo || null,
          background: THEME_BACKGROUNDS[data.theme_id] || null,
        };
        setTheme(builtTheme);

        if (data.theme_id === 6) {
          fetch(`${API_URL}/questions/random?carteId=${data.id}&niveau=1&type=Boost`)
            .then(r => r.json())
            .then(q => {
              const boostQuestion = {
                ...q,
                theme_background: THEME_BACKGROUNDS[data.theme_id] || null,
                theme_couleur: data.theme_couleur || "#000",
                theme_logo: data.theme_logo || null,
              };
              setQuestion(boostQuestion);
              setScreen("question");

              if (gameCode) {
                socket.emit("question_selected", { gameCode, question: boostQuestion });
              }
            })
            .catch(err => console.error("❌ Erreur question BOOST:", err));
        } else {
          setScreen("choice");
        }
      })
      .catch(err => console.error("Erreur:", err));
  }, [forcedCarteId, gameCode]);

  // ✅ Écoute de l'animateur pour les questions Boost / Ouvertes
  useEffect(() => {
    const handleBoostEvaluated = (data) => {
      if (gameCode) socket.emit("question_closed", { gameCode });
      setResultSteps(data.steps);
      setScreen("result");
    };

    socket.on("boost_evaluated", handleBoostEvaluated);
    return () => socket.off("boost_evaluated", handleBoostEvaluated);
  }, [gameCode]);

  if (!theme || !carteId || screen === null) {
    return <div>Chargement...</div>;
  }

  // ✅ Intercepte la fin d'un QCM ou Vrai/Faux → passe par ResultScreen
  const goChoice = (steps = 0) => {
    const stepsToMove = typeof steps === "number" ? steps : 0;
    if (gameCode) socket.emit("question_closed", { gameCode });
    setResultSteps(stepsToMove);
    setScreen("result");
  };

  // ✅ Bug corrigé : stepsToMove remplacé par steps (paramètre reçu)
  const handleFinishResult = (steps) => {
    if (onAnswered) {
      onAnswered(steps);
    } else {
      setScreen("choice");
      setQuestion(null);
    }
  };

  const handleBack = () => {
    if (gameCode) socket.emit("question_closed", { gameCode });
    if (onBack) onBack();
  };

  const startQuestion = async (level) => {
    const typesRes = await fetch(
      `${API_URL}/questions/types?carteId=${carteId}&niveau=${level}`
    );
    const types = await typesRes.json();

    if (types.length === 0) {
      alert("Aucune question pour cette carte");
      return;
    }

    const type = types[Math.floor(Math.random() * types.length)];
    const res = await fetch(
      `${API_URL}/questions/random?carteId=${carteId}&niveau=${level}&type=${type}`
    );
    const data = await res.json();

    const newQuestion = {
      ...data,
      theme_background: theme.background,
      theme_couleur: theme.color,
      theme_logo: theme.logo,
    };

    setQuestion(newQuestion);
    setScreen("question");

    if (gameCode) {
      socket.emit("question_selected", { gameCode, question: newQuestion });
    }
  };

  return (
    <>
      {screen === "choice" && (
        <QuestionChoice
          theme={theme}
          onSelectLevel={startQuestion}
          onBack={handleBack}
        />
      )}
      {screen === "question" && question && (
        <QuestionRouter
          question={question}
          onBack={goChoice}
          gameCode={gameCode}
          joueurId={joueurId}
          onTimeUp={() => goChoice(0)}
        />
      )}
      {/* ✅ ResultScreen géré ici dans GameFlow */}
      {screen === "result" && (
        <ResultScreen
          isCorrect={resultSteps > 0}
          niveau={resultSteps}
          onContinue={handleFinishResult}
          gameCode={gameCode}
          joueurId={joueurId}
        />
      )}
      {screen === "timeup" && <TimeUp onRestart={() => goChoice(0)} />}
    </>
  );
}