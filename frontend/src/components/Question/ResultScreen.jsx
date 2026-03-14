import React, { useEffect, useRef } from "react";
import { socket } from "../../socket";
import "../../styles/Question/ResultScreen.css";

export default function ResultScreen({ isCorrect, niveau, onContinue, gameCode, joueurId }) {
  const scoreSent = useRef(false);

  // ✅ "steps" remplacé par "niveau" partout (bug de ton collègue)
  const steps = isCorrect ? niveau : 0;

  useEffect(() => {
    // ✅ Envoi du score via socket si bonne réponse
    if (isCorrect && gameCode && joueurId && !scoreSent.current) {
      scoreSent.current = true;
      socket.emit("update_score", { gameCode, joueurId, points: niveau });
      
      // ✅ Emit action for visual feedback on all clients
      // Get player name and color from sessionStorage (set during join)
      const playerName = sessionStorage.getItem('playerNickname') || 'Joueur';
      const playerColor = sessionStorage.getItem('playerColor') || '#3498db';
      
      // Map hex color to color name for CSS
      const colorMap = {
        '#2ecc71': 'vert',
        '#3498db': 'bleu',
        '#cf022b': 'rouge',
        '#f1c40f': 'jaune',
        '#8b1d82': 'violet',
      };
      const colorName = colorMap[playerColor] || 'bleu';
      
      socket.emit("player_answered", {
        gameCode,
        joueurId,
        isCorrect: true,
        steps: niveau,
        playerName: playerName,
        playerColor: colorName,
        timestamp: Date.now()
      });
    }

    // ✅ Retour automatique après 3 secondes
    const timer = setTimeout(() => onContinue(isCorrect ? niveau : 0), 3000);
    return () => clearTimeout(timer);
  }, [isCorrect, niveau, gameCode, joueurId, onContinue]); // ✅ Deps correctes

  // Gestion du texte des points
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