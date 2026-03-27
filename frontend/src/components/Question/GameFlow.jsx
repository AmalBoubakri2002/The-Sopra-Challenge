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

export default function GameFlow({
  // --- Joueur actif ---
  forcedCarteId = null,       // caseNum (numéro de case) pour fetch la carte
  forcedTheme = null,
  onAnswered,
  onBack,
  onScreenChange,   // callback(screenName) pour notifier le parent
  joueurId,
  joueurNom,
  partieId,
  tour = 1,
  // --- Commun ---
  isSpectator = false,
  activePlayerName = null,
  // --- Spectateur : données initiales déjà connues au montage ---
  spectatorInitTheme = null,  // theme déjà reçu via open_gameflow
  spectatorInitCarteId = null, // carteId déjà reçu via open_gameflow
  spectatorInitPartieId = null,
  spectatorIsBoost = false,   // true si theme_id === 6
}) {
  const [screen, setScreen] = useState(null);

  // Notifie le parent à chaque changement d'écran
  const changeScreen = (s) => {
    setScreen(s);
    if (onScreenChange) onScreenChange(s);
  };
  const [question, setQuestion] = useState(null);
  const [carteId, setCarteId] = useState(null);
  const [theme, setTheme] = useState(null);
  const [resultSteps, setResultSteps] = useState(0);
  const [showNoQuestion, setShowNoQuestion] = useState(false);

  const questionsVuesRef = useRef(new Set());
  const { gameCode } = useParams();

  // ─── RÉINITIALISATION à chaque nouveau tour ───────────────────────────────
  // Quand forcedCarteId change (nouveau tour joueur actif) ou quand le spectateur
  // reçoit de nouvelles données initiales, on repart de zéro
  useEffect(() => {
    changeScreen(null);
    setQuestion(null);
    setCarteId(null);
    setTheme(null);
    setResultSteps(0);
    questionsVuesRef.current = new Set();
  }, [forcedCarteId, spectatorInitCarteId]);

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
        tour,
      }),
    }).catch((err) => console.error("Erreur POST question_posee:", err));
  };

  // ─── SPECTATEUR : initialisation immédiate depuis les données open_gameflow ──
  useEffect(() => {
    if (!isSpectator) return;
    if (!spectatorInitTheme || !spectatorInitCarteId) return;

    const builtTheme = {
      ...spectatorInitTheme,
      background: THEME_BACKGROUNDS[spectatorInitTheme.id] || null,
    };
    setTheme(builtTheme);
    setCarteId(spectatorInitCarteId);

    if (spectatorIsBoost) {
      // Pour Boost, on attend question_selected
      // (le joueur actif va émettre question_selected juste après)
      changeScreen("waiting_question");
    } else {
      changeScreen("choice");
    }
  }, [spectatorInitCarteId, spectatorInitTheme]);

  // ─── JOUEUR ACTIF : chargement de la carte ───────────────────────────────
  useEffect(() => {
    if (!forcedCarteId || isSpectator) return;

    fetch(`${API_URL}/cartes/case/${forcedCarteId}`)
      .then((res) => res.json())
      .then((data) => {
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
            .then((r) => r.json())
            .then((q) => {
              questionsVuesRef.current.add(q.id);
              const boostQuestion = {
                ...q,
                theme_background: THEME_BACKGROUNDS[data.theme_id] || null,
                theme_couleur: data.theme_couleur || "#000",
                theme_logo: data.theme_logo || null,
              };
              setQuestion(boostQuestion);
              changeScreen("question");
              if (gameCode) {
                socket.emit("question_selected", {
                  gameCode,
                  question: boostQuestion,
                  playerName: joueurNom || sessionStorage.getItem("playerNickname") || "Joueur",
                });
              }
            })
            .catch((err) => console.error("Erreur question BOOST:", err));
        } else {
          if (gameCode) {
            socket.emit("carte_revealed", {
              gameCode,
              theme: builtTheme,
              carteId: data.id,
              partieId,
              activePlayerName: joueurNom || sessionStorage.getItem("playerNickname") || "Joueur",
            });
          }
          changeScreen("choice");
        }
      })
      .catch((err) => console.error("Erreur fetch carte:", err));
  }, [forcedCarteId]);

  // ─── SPECTATEUR : écoute question_selected ───────────────────────────────
  useEffect(() => {
    if (!isSpectator) return;

    const handleQuestionSelected = (data) => {
      const q = data.question;
      // S'assurer que le thème/background est présent
      const enriched = {
        ...q,
        theme_background: q.theme_background || (theme ? theme.background : null),
        theme_couleur: q.theme_couleur || (theme ? theme.color : "#000"),
        theme_logo: q.theme_logo || (theme ? theme.logo : null),
      };
      setQuestion(enriched);
      changeScreen("question");
    };

    socket.on("question_selected", handleQuestionSelected);
    return () => socket.off("question_selected", handleQuestionSelected);
  }, [isSpectator, theme]);

  // ─── SPECTATEUR : écoute player_answered pour afficher le résultat ────────
  useEffect(() => {
    if (!isSpectator) return;

    const handlePlayerAnswered = (data) => {
      setResultSteps(data.steps);
      changeScreen("result");
    };

    socket.on("player_answered", handlePlayerAnswered);
    return () => socket.off("player_answered", handlePlayerAnswered);
  }, [isSpectator]);

  // ─── JOUEUR ACTIF + SPECTATEUR : Boost évalué par animateur ───────────────
  useEffect(() => {
    const handleBoostEvaluated = (data) => {
      if (gameCode && !isSpectator)
        socket.emit("question_closed", { gameCode });
      setResultSteps(data.steps);
      changeScreen("result");

      if (!isSpectator && question) {
        sauvegarderQuestion({
          questionId: question.id,
          reponseDonnee: data.answer ?? null,
          tempsRep: data.tempsRep ?? null,
        });
      }
    };

    socket.on("boost_evaluated", handleBoostEvaluated);
    return () => socket.off("boost_evaluated", handleBoostEvaluated);
  }, [gameCode, question, partieId, joueurId, isSpectator]);

  // ─── CHARGEMENT (écran intermédiaire) ─────────────────────────────────────
  if (!screen || screen === "waiting_question") {
    const bgColor = theme ? theme.color : "#1a0533";
    const bgImg = theme ? theme.background : null;
    return (
      <div style={{
        position: "fixed", inset: 0,
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        background: bgColor,
        backgroundImage: bgImg ? `url(${bgImg})` : undefined,
        backgroundSize: "cover",
        backgroundPosition: "center",
        color: "#fff", fontFamily: "sans-serif", fontSize: "16px",
      }}>
        {isSpectator && (
          <div style={{
            position: "fixed", bottom: 0, left: 0, right: 0,
            background: "rgba(0,0,0,0.5)", color: "white",
            textAlign: "center", padding: "8px",
            fontSize: "13px", fontWeight: "bold", zIndex: 9999,
          }}>
            Mode spectateur{activePlayerName ? ` : ${activePlayerName} joue` : ""}
          </div>
        )}
        {isSpectator && theme ? (
          // Spectateur voit la carte pendant que le joueur choisit le niveau
          <div style={{ textAlign: "center", padding: "24px" }}>
            {theme.logo && (
              <img src={theme.logo} alt="logo" style={{ width: 60, marginBottom: 16 }} />
            )}
            <div style={{
              background: "white", color: "#1a0533",
              padding: "12px 28px", borderRadius: "12px",
              fontSize: "20px", fontWeight: "bold", marginBottom: "12px",
              border: "3px solid #1a0533",
            }}>
              {theme.name}
            </div>
            <div style={{ fontSize: "16px", fontWeight: "bold", color: "white", marginBottom: "24px" }}>
              {theme.subtitle}
            </div>
            <div style={{
              background: "rgba(0,0,0,0.4)", padding: "10px 20px",
              borderRadius: "20px", fontSize: "14px", color: "rgba(255,255,255,0.8)",
            }}>
              ⏳ {activePlayerName || "Le joueur"} choisit son niveau…
            </div>
          </div>
        ) : (
          <div>Chargement…</div>
        )}
      </div>
    );
  }

  // ─── HANDLERS (joueur actif) ──────────────────────────────────────────────
  const goChoice = (steps = 0, reponseData = {}) => {
    const stepsToMove = typeof steps === "number" ? steps : 0;
    if (gameCode) socket.emit("question_closed", { gameCode });
    setResultSteps(stepsToMove);
    changeScreen("result");

    if (question) {
      sauvegarderQuestion({
        questionId: question.id,
        reponseDonnee: reponseData.reponseDonnee ?? null,
        tempsRep: reponseData.tempsRep ?? null,
      });
    }
  };

  const handleFinishResult = () => {
    if (isSpectator) return; // spectateur géré via back_to_board dans MobileGame
    if (onAnswered) {
      onAnswered(resultSteps);
    } else {
      changeScreen("choice");
      setQuestion(null);
    }
  };

  const handleBack = () => {
    if (isSpectator) return;
    if (gameCode) socket.emit("question_closed", { gameCode });
    if (onBack) onBack();
  };

  const goBackToChoice = () => {
    if (isSpectator) return;
    if (gameCode) socket.emit("question_closed", { gameCode });
    setQuestion(null);
    changeScreen("choice");
  };

  const startQuestion = async (level) => {
    if (isSpectator) return;

    if (gameCode) {
      socket.emit("level_selected", {
        gameCode,
        level,
        playerName: joueurNom || sessionStorage.getItem("playerNickname") || "Joueur",
      });
    }

    const typesRes = await fetch(
      `${API_URL}/questions/types?carteId=${carteId}&niveau=${level}`
    );
    const types = await typesRes.json();

    if (types.length === 0) {
      setShowNoQuestion(true);
      return;
    }

    const type = types[Math.floor(Math.random() * types.length)];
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
    changeScreen("question");

    if (gameCode) {
      socket.emit("question_selected", {
        gameCode,
        question: newQuestion,
        playerName: joueurNom || sessionStorage.getItem("playerNickname") || "Joueur",
      });
    }
  };

  // ─── RENDU ─────────────────────────────────────────────────────────────────
  return (
    <>
      {/* Bandeau spectateur */}
      {isSpectator && (
        <div style={{
          position: "fixed", bottom: 0, left: 0, right: 0,
          background: "rgba(0,0,0,0.55)", color: "white",
          textAlign: "center", padding: "6px 0",
          fontSize: "13px", fontWeight: "bold",
          zIndex: 9999, pointerEvents: "none",
          letterSpacing: "0.04em",
        }}>
        Mode spectateur{activePlayerName ? ` : ${activePlayerName} joue` : ""}
        </div>
      )}

      {/* Choix de niveau */}
      {screen === "choice" && theme && carteId && (
        <QuestionChoice
          theme={theme}
          onSelectLevel={startQuestion}
          onBack={handleBack}
          carteId={carteId}
          partieId={partieId || spectatorInitPartieId}
          disabled={isSpectator}
          activePlayerName={activePlayerName}
        />
      )}

      {/* Question */}
      {screen === "question" && question && (
        <QuestionRouter
          question={question}
          onBack={goChoice}
          onBackToChoice={goBackToChoice}
          gameCode={gameCode}
          joueurId={joueurId}
          onTimeUp={() => goChoice(0)}
          isSpectator={isSpectator}
          activePlayerName={activePlayerName}
        />
      )}

      {/* Résultat */}
      {screen === "result" && (
        <ResultScreen
          isCorrect={resultSteps > 0}
          niveau={resultSteps}
          onContinue={handleFinishResult}
          gameCode={gameCode}
          joueurId={joueurId}
          isSpectator={isSpectator}
          activePlayerName={activePlayerName}
        />
      )}

      {screen === "timeup" && <TimeUp onRestart={() => goChoice(0)} />}

      {showNoQuestion && (
        <NoQuestionLeft onClose={() => setShowNoQuestion(false)} />
      )}
    </>
  );
}