import React, { useEffect, useRef } from "react";
import { socket } from "../../socket";
import "../../styles/Question/ResultScreen.css";

export default function ResultScreen({ isCorrect, niveau, onContinue, gameCode, joueurId }) {
  const scoreSent = useRef(false);

  useEffect(() => {
    if (isCorrect && gameCode && joueurId && !scoreSent.current) {
      scoreSent.current = true;
      socket.emit('update_score', { gameCode, joueurId, points: niveau });
    }
    const timer = setTimeout(() => onContinue(isCorrect ? niveau : 0), 3000);
    return () => clearTimeout(timer);
  }, [steps, onContinue]);

  // Gestion du texte des points (+x, +0, ou négatif)
  let pointsText = "+0 case";
  if (steps > 0) pointsText = `+${steps} case${steps > 1 ? "s" : ""}`;
  else if (steps < 0) pointsText = `${steps} case${steps < -1 ? "s" : ""}`;

  return (
    <div className="result-screen">
      <div className="result-bg" />
      <div className="result-content">
        <div className={`result-icon ${isCorrect ? "result-icon--correct" : "result-icon--wrong"}`}>
          {isCorrect ? "✅" : "❌"}
        </div>
        <div className={`result-label ${isCorrect ? "result-label--correct" : "result-label--wrong"}`}>
          {isCorrect ? "Bonne réponse !" : "Mauvaise réponse !"}
        </div>
        <div className="result-points">
          {pointsText}
        </div>
      </div>
    </div>
  );
}