import React, { useEffect, useRef, useState } from "react";
import { socket } from "../../socket";
import { useParams } from "react-router-dom";
import "../../styles/Question/QuestionScreen.css";

export default function MCQQuestion({ question, onBack, gameCode: gameCodeProp, joueurId, isSpectator = false, activePlayerName = null }) {
  const { gameCode: gameCodeParam } = useParams();
  const gameCode = gameCodeProp || gameCodeParam;

  const [timeLeft, setTimeLeft] = useState(30);
  const [selected, setSelected] = useState(null);
  const [spectatorChoice, setSpectatorChoice] = useState(null); // choix vu par spectateurs
  const intervalRef = useRef(null);
  const startTime = useRef(Date.now());

  const options = Array.isArray(question.options) ? question.options : [];
  const letters = ["A", "B", "C", "D", "E"];

  useEffect(() => {
    intervalRef.current = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearInterval(intervalRef.current);
  }, []);

  useEffect(() => {
    if (timeLeft <= 0) {
      clearInterval(intervalRef.current);
      if (!isSpectator && selected === null) {
        onBack(0, { reponseDonnee: null, tempsRep: "00:00:30" });
      }
    }
  }, [timeLeft, selected]);

  // Spectateur : écoute le choix du joueur actif
  useEffect(() => {
    if (!isSpectator) return;
    const handleChoice = (data) => {
      setSpectatorChoice(data.choiceIndex);
    };
    socket.on("player_choice_made", handleChoice);
    return () => socket.off("player_choice_made", handleChoice);
  }, [isSpectator]);

  const formatTime = (t) => `00:${String(Math.max(0, t)).padStart(2, "0")}`;

  const choose = (i) => {
    if (selected !== null || isSpectator) return;
    setSelected(i);
    clearInterval(intervalRef.current);

    // Broadcast le choix aux spectateurs
    if (gameCode) {
      socket.emit("player_choice_made", { gameCode, choiceIndex: i, choiceText: options[i] });
    }

    const correct = options[i] === question.reponse;
    const secondes = Math.round((Date.now() - startTime.current) / 1000);
    const mm = String(Math.floor(secondes / 60)).padStart(2, "0");
    const ss = String(secondes % 60).padStart(2, "0");
    const tempsRep = `00:${mm}:${ss}`;
    setTimeout(() => onBack(correct ? question.niveau : 0, { reponseDonnee: options[i], tempsRep }), 600);
  };

  const visibleChoice = isSpectator ? spectatorChoice : selected;

  return (
    <div className="qs-screen">
      <div className="qs-bg" style={{
        backgroundImage: question?.theme_background ? `url(${question.theme_background})` : "none",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundColor: question?.theme_couleur || "#000",
      }} />
      {question?.theme_logo && (
        <div className="theme-logo">
          <img src={question.theme_logo} alt="logo" />
        </div>
      )}

      {/* Indicateur spectateur */}
      {isSpectator && (
        <div style={{
          position: "fixed", top: 40, left: 0, right: 0, textAlign: "center",
          zIndex: 9999, pointerEvents: "none",
        }}>
          {visibleChoice !== null ? (
            <div style={{
              display: "inline-block", padding: "6px 16px",
              background: "rgba(0,0,0,0.6)", borderRadius: "20px",
              color: "#FFD700", fontSize: "13px", fontWeight: "bold",
            }}>
              ✅ {activePlayerName || "Le joueur"} a choisi : {letters[visibleChoice]}. {options[visibleChoice]}
            </div>
          ) : (
            <div style={{
              display: "inline-block", padding: "6px 16px",
              background: "rgba(0,0,0,0.6)", borderRadius: "20px",
              color: "rgba(255,255,255,0.7)", fontSize: "13px",
            }}>
              ⏳ {activePlayerName || "Le joueur"} réfléchit…
            </div>
          )}
        </div>
      )}

      <div className="qs-timer">{formatTime(timeLeft)}</div>
      <div className="qs-content">
        <div className="qs-toprow">
          <div className="qs-level">{question.niveau}</div>
          <div className="qs-question">{question.texte}</div>
        </div>
        <div className="qs-answers">
          {options.map((opt, i) => (
            <button
              key={i}
              className={`qs-answer ${visibleChoice === i ? "qs-answer--selected" : ""}`}
              onClick={() => choose(i)}
              disabled={isSpectator}
              style={isSpectator ? { cursor: "default", opacity: visibleChoice !== null && visibleChoice !== i ? 0.5 : 1 } : {}}
            >
              <span className="qs-letter">{letters[i]}.</span>
              <span className="qs-text">{opt}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
