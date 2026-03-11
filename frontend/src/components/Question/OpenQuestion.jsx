import React, { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { socket } from "../../socket";
import "../../styles/Question/QuestionScreen.css";

export default function OpenQuestion({ question, onBack, onTimeUp }) {
  const { gameCode } = useParams(); // ✅ Récupération du gameCode
  const [timeLeft, setTimeLeft] = useState(30);
  const [text, setText] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false); // ✅ Savoir si le joueur a validé
  const intervalRef = useRef(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearInterval(intervalRef.current);
  }, []);

  useEffect(() => {
    if (timeLeft <= 0 && !isSubmitted) {
      clearInterval(intervalRef.current);
      if (text.trim().length === 0) {
        onTimeUp?.();
      } else {
        submit(); // S'il a écrit quelque chose mais que le temps est écoulé, on envoie quand même
      }
    }
  }, [timeLeft, text, onTimeUp, isSubmitted]);

  const formatTime = (t) => `00:${String(Math.max(0, t)).padStart(2, "0")}`;

  const submit = () => {
    if (text.trim().length === 0) return;
    clearInterval(intervalRef.current);
    setIsSubmitted(true);
    
    // ✅ On envoie la réponse tapée à l'animateur
    if (gameCode) {
      socket.emit("player_submitted_answer", { gameCode, answer: text });
    }
  };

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
      <div className="qs-timer">{formatTime(timeLeft)}</div>

      <div className="qs-content">
        <div className="qs-toprow">
          <div className="qs-level">{question.niveau}</div>
          <div className="qs-question">{question.texte}</div>
        </div>

        {/* ✅ Si soumis, on affiche un message d'attente. Sinon, on affiche le champ texte. */}
        {isSubmitted ? (
          <div style={{ textAlign: "center", marginTop: "40px", padding: "20px", background: "rgba(0,0,0,0.4)", borderRadius: "10px", color: "white" }}>
            <h3 style={{ marginBottom: "10px" }}>Réponse envoyée ! 🚀</h3>
            <p style={{ fontSize: "16px" }}>L'animateur est en train de lire ta réponse sur le plateau...</p>
          </div>
        ) : (
          <>
            <div className="qs-open">
              <textarea
                className="qs-input"
                placeholder="Tape ta réponse ici..."
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={5}
              />
            </div>

            <div className="qs-footer">
              <button className="qs-validate" onClick={submit} disabled={text.trim().length === 0}>
                Valider
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}