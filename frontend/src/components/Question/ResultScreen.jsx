import React, { useEffect } from "react";
import "../../styles/Question/ResultScreen.css";

export default function ResultScreen({ steps, onContinue }) {
  // On considère que c'est une "Bonne réponse" si on gagne plus de 0 case
  const isCorrect = steps > 0;

  useEffect(() => {
    const timer = setTimeout(() => onContinue(steps), 3000);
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