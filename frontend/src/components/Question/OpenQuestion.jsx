import React, { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { socket } from "../../socket";
import "../../styles/Question/QuestionScreen.css";

export default function OpenQuestion({ question, onBack, onTimeUp, isSpectator = false, activePlayerName = null }) {
  const { gameCode } = useParams();
  const [timeLeft, setTimeLeft] = useState(90);
  const [text, setText] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [spectatorSubmitted, setSpectatorSubmitted] = useState(false);
  const intervalRef = useRef(null);
  const startTime = useRef(Date.now());

  useEffect(() => {
    intervalRef.current = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearInterval(intervalRef.current);
  }, []);

  useEffect(() => {
    if (timeLeft <= 0 && !isSubmitted && !isSpectator) {
      clearInterval(intervalRef.current);
      if (text.trim().length === 0) {
        onTimeUp?.();
      } else {
        submit();
      }
    }
  }, [timeLeft, text, onTimeUp, isSubmitted]);

  // Spectateur : écoute quand le joueur actif soumet sa réponse
  useEffect(() => {
  if (!isSpectator) return;

  const handleSubmitted = () => {
    setSpectatorSubmitted(true);

    // 🛑 STOP le timer chez les spectateurs
    clearInterval(intervalRef.current);
  };

  socket.on("player_submitted_answer", handleSubmitted);

  return () => socket.off("player_submitted_answer", handleSubmitted);
}, [isSpectator]);

  const formatTime = (t) => {
    const minutes = Math.floor(Math.max(0, t) / 60);
    const seconds = Math.max(0, t) % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  };

  const submit = () => {
    if (isSpectator) return;
    if (text.trim().length === 0) return;
    clearInterval(intervalRef.current);
    setIsSubmitted(true);
    const secondes = Math.round((Date.now() - startTime.current) / 1000);
    const mm = String(Math.floor(secondes / 60)).padStart(2, "0");
    const ss = String(secondes % 60).padStart(2, "0");
    const tempsRep = `00:${mm}:${ss}`;

    if (gameCode) {
      socket.emit("player_submitted_answer", {
        gameCode,
        answer: text,
        tempsRep,
      });
    }
  };

  const showSubmitted = isSubmitted || spectatorSubmitted;

  return (
    <div className="qs-screen">
      <div
        className="qs-bg"
        style={{
          backgroundImage: question?.theme_background ? `url(${question.theme_background})` : "none",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundColor: question?.theme_couleur || "#000",
        }}
      />
      {question?.theme_logo && (
        <div className="theme-logo">
          <img src={question.theme_logo} alt="logo" />
        </div>
      )}

      {/* Indicateur spectateur */}
      {isSpectator && !showSubmitted && (
        <div style={{
          position: "fixed", top: 40, left: 0, right: 0, textAlign: "center",
          zIndex: 9999, pointerEvents: "none",
        }}>
          <div></div>
        </div>
      )}

      <div className="qs-timer">{formatTime(timeLeft)}</div>

      <div className="qs-content">
        <div className="qs-toprow">
          <div className="qs-level">{question.niveau}</div>
          <div className="qs-question">{question.texte}</div>
        </div>

        {showSubmitted ? (
          <div style={{ textAlign: "center", marginTop: "40px", padding: "20px", background: "rgba(0,0,0,0.4)", borderRadius: "10px", color: "white" }}>
            <h3 style={{ marginBottom: "10px" }}>
              {isSpectator
                ? ` ${activePlayerName || "Le joueur"} a envoyé sa réponse !`
                : "Réponse envoyée ! "}
            </h3>
            <p style={{ fontSize: "16px" }}>
              {isSpectator
                ? "L'animateur est en train de lire la réponse sur le plateau…"
                : "L'animateur est en train de lire ta réponse sur le plateau..."}
            </p>
          </div>
        ) : (
          <>
            <div className="qs-open">
              <textarea
                className="qs-input"
                placeholder={isSpectator ? "Le joueur tape sa réponse…" : "Tape ta réponse ici..."}
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={5}
                disabled={isSpectator}
                style={isSpectator ? { cursor: "not-allowed", opacity: 0.6 } : {}}
              />
            </div>
            {!isSpectator && (
              <div className="qs-footer">
                <button className="qs-validate" onClick={submit} disabled={text.trim().length === 0}>
                  Valider
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
