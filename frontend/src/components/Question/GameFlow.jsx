// src/components/Question/GameFlow.jsx
import React, { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import { socket } from "../../socket";

import QuestionChoice from "./QuestionChoice";
import QuestionRouter from "./QuestionRouter";
import TimeUp from "./TimeUp";
import ResultScreen from "./ResultScreen";
import { API_URL } from "../../config";

import recrutementBg from "../../assets/theme-backgrounds/recrutementBg.svg";
import rseBg from "../../assets/theme-backgrounds/rseBg.svg";
import formationsBg from "../../assets/theme-backgrounds/formationsBg.svg";
import histoireBg from "../../assets/theme-backgrounds/histoireBg.svg";
import integrationBg from "../../assets/theme-backgrounds/integrationBg.svg";
import boostBg from "../../assets/theme-backgrounds/boostBg.svg";
import NoQuestionLeft from "./Noquestionleft";

const THEME_BACKGROUNDS = {
  1: recrutementBg,
  2: rseBg,
  3: formationsBg,
  4: histoireBg,
  5: integrationBg,
  6: boostBg,
};

export default function GameFlow({ forcedCarteId = null, forcedTheme = null, onAnswered, onBack, joueurId, joueurNom, partieId, tour = 1 }) {
  const [screen, setScreen] = useState(null);
  const [question, setQuestion] = useState(null);
  const [carteId, setCarteId] = useState(null);
  const [theme, setTheme] = useState(null);
  const [resultSteps, setResultSteps] = useState(0);
  const [showNoQuestion, setShowNoQuestion] = useState(false);

  // IDs des questions déjà vues cette session (bloquage immédiat côté frontend)
  const questionsVuesRef = useRef(new Set());

  const { gameCode } = useParams();

  // Un seul INSERT avec toutes les données quand le joueur a répondu
  const sauvegarderQuestion = ({ questionId, reponseDonnee, tempsRep }) => {
    if (!partieId || !questionId) return;
    fetch(`${API_URL}/questions/posee`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partieId,
        joueurId,
        questionId,
        reponseDonnee: reponseDonnee ?? null,
        tempsRep: tempsRep ?? null,
        tour: tour,
      }),
    }).catch(err => console.error("Erreur POST question_posee:", err));
  };

  useEffect(() => {
    if (!forcedCarteId) return;

    fetch(`${API_URL}/cartes/case/${forcedCarteId}`)
      .then(res => res.json())
      .then(data => {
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
          const url = partieId
            ? `${API_URL}/questions/random?carteId=${data.id}&niveau=1&type=Boost&partieId=${partieId}`
            : `${API_URL}/questions/random?carteId=${data.id}&niveau=1&type=Boost`;

          fetch(url)
            .then(r => r.json())
            .then(q => {
              questionsVuesRef.current.add(q.id);
              const boostQuestion = {
                ...q,
                theme_background: THEME_BACKGROUNDS[data.theme_id] || null,
                theme_couleur: data.theme_couleur || "#000",
                theme_logo: data.theme_logo || null,
              };
              setQuestion(boostQuestion);
              setScreen("question");
              if (gameCode) {
                socket.emit("question_selected", { 
                  gameCode, 
                  question: boostQuestion,
                  // ✅ Récupération du nom robuste (props OU session du navigateur)
                  playerName: joueurNom || sessionStorage.getItem('playerNickname') || sessionStorage.getItem('nickname') || "Joueur"
                });
              }
            })
            .catch(err => console.error("Erreur question BOOST:", err));
        } else {
          setScreen("choice");
        }
      })
      .catch(err => console.error("Erreur:", err));
  }, [forcedCarteId, gameCode, joueurNom, partieId]);

  // Réponse Boost/Ouverte validée par l'animateur
  useEffect(() => {
    const handleBoostEvaluated = (data) => {
      if (gameCode) socket.emit("question_closed", { gameCode });
      setResultSteps(data.steps);
      setScreen("result");

      if (question) {
        sauvegarderQuestion({
          questionId: question.id,
          reponseDonnee: data.answer ?? null,
          tempsRep: data.tempsRep ?? null,
        });
      }
    };

    socket.on("boost_evaluated", handleBoostEvaluated);
    return () => socket.off("boost_evaluated", handleBoostEvaluated);
  }, [gameCode, question, partieId, joueurId]);

  if (!theme || !carteId || screen === null) {
    return <div>Chargement...</div>;
  }

  // Appelé par MCQQuestion / TFQuestion avec { reponseDonnee, tempsRep }
  const goChoice = (steps = 0, reponseData = {}) => {
    const stepsToMove = typeof steps === "number" ? steps : 0;
    if (gameCode) socket.emit("question_closed", { gameCode });
    setResultSteps(stepsToMove);
    setScreen("result");

    if (question) {
      sauvegarderQuestion({
        questionId: question.id,
        reponseDonnee: reponseData.reponseDonnee ?? null,
        tempsRep: reponseData.tempsRep ?? null,
      });
    }
  };

  const handleFinishResult = () => {
    if (onAnswered) {
      onAnswered(resultSteps); // ✅ Force l'utilisation de la valeur exacte (même négative)
    } else {
      setScreen("choice");
      setQuestion(null);
    }
  };

  const handleBack = () => {
    if (gameCode) socket.emit("question_closed", { gameCode });
    if (onBack) onBack();
  };

  // Retour au choix de niveau depuis la question (sans déclencher de résultat)
  const goBackToChoice = () => {
    if (gameCode) socket.emit("question_closed", { gameCode });
    setQuestion(null);
    setScreen("choice");
  };

  const startQuestion = async (level) => {
    const typesRes = await fetch(
      `${API_URL}/questions/types?carteId=${carteId}&niveau=${level}`
    );
    const types = await typesRes.json();

    if (types.length === 0) {
      setShowNoQuestion(true);
      return;
    }

    const type = types[Math.floor(Math.random() * types.length)];

    // Exclusion : questions déjà en DB + questions vues en mémoire cette session
    const vuesParam = [...questionsVuesRef.current].join(",");
    let url = partieId
      ? `${API_URL}/questions/random?carteId=${carteId}&niveau=${level}&type=${type}&partieId=${partieId}`
      : `${API_URL}/questions/random?carteId=${carteId}&niveau=${level}&type=${type}`;
    if (vuesParam) url += `&excludeIds=${vuesParam}`;

    const res = await fetch(url);
    const data = await res.json();

    if (!data || data.error) {
      setShowNoQuestion(true);
      return;
    }

    questionsVuesRef.current.add(data.id);

    const newQuestion = {
      ...data,
      theme_background: theme.background,
      theme_couleur: theme.color,
      theme_logo: theme.logo,
    };

    setQuestion(newQuestion);
    setScreen("question");

    if (gameCode) {
      socket.emit("question_selected", { 
        gameCode, 
        question: newQuestion,
        // ✅ Récupération du nom robuste (props OU session du navigateur)
        playerName: joueurNom || sessionStorage.getItem('playerNickname') || sessionStorage.getItem('nickname') || "Joueur"
      });
    }
  };

  return (
    <>
      {screen === "choice" && (
        <QuestionChoice
          theme={theme}
          onSelectLevel={startQuestion}
          onBack={handleBack}
          carteId={carteId}
          partieId={partieId}
        />
      )}
      {screen === "question" && question && (
        <QuestionRouter
          question={question}
          onBack={goChoice}
          onBackToChoice={goBackToChoice}
          gameCode={gameCode}
          joueurId={joueurId}
          onTimeUp={() => goChoice(0)}
        />
      )}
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

      {showNoQuestion && (
        <NoQuestionLeft onClose={() => setShowNoQuestion(false)} />
      )}
    </>
  );
}