import React, { useEffect } from "react";
import "../../styles/Question/ResultScreen.css";

export default function ResultScreen({ isCorrect, niveau, onContinue }) {
  useEffect(() => {
    const timer = setTimeout(() => onContinue(isCorrect ? niveau : 0), 3000);
    return () => clearTimeout(timer);
  }, []);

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
          {isCorrect ? `+${niveau} case${niveau > 1 ? "s" : ""}` : "+0 case"}
        </div>
      </div>
    </div>
  );
}