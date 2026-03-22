import React, { useEffect, useRef } from "react";
import { socket } from "../../socket";
import "../../styles/Question/ResultScreen.css";

export default function ResultScreen({ isCorrect, niveau, onContinue, gameCode, joueurId }) {
  const scoreSent = useRef(false);

  // On prend directement la valeur de "niveau" (qui contient le nombre de pas exact, ex: -2, 0, ou 3)
  const steps = niveau;
  
  // Pour l'UI, on considère que > 0 c'est "correct", sinon c'est un échec ou un recul
  const isPositive = steps > 0;

  useEffect(() => {
    // ✅ CORRECTION : On a enlevé "steps !== 0". 
    // L'événement est maintenant envoyé pour TOUTES les réponses (bonnes, fausses, reculs)
    if (gameCode && joueurId && !scoreSent.current) {
      scoreSent.current = true;
      socket.emit("update_score", { gameCode, joueurId, points: steps });
      
      const playerName = sessionStorage.getItem('playerNickname') || 'Joueur';
      const playerColor = sessionStorage.getItem('playerColor') || '#3498db';
      
      const colorMap = {
        '#2ecc71': 'vert',
        '#3498db': 'bleu',
        '#cf022b': 'rouge',
        '#f1c40f': 'jaune',
        '#8b1d82': 'violet',
      };
      const colorName = colorMap[playerColor] || 'bleu';
      
      // C'est cet événement qui déclenche la notification sur le plateau
      socket.emit("player_answered", {
        gameCode,
        joueurId,
        isCorrect: isPositive,
        steps: steps, // On envoie 0 quand c'est faux
        playerName: playerName,
        playerColor: colorName,
        timestamp: Date.now()
      });
    }

    // Retour automatique après 3 secondes en renvoyant le nombre de pas
    const timer = setTimeout(() => onContinue(steps), 3000);
    return () => clearTimeout(timer);
  }, [steps, gameCode, joueurId, onContinue, isPositive]);

  // Gestion du texte des points affiché à l'écran
  let pointsText = "+0 case";
  if (steps > 0) pointsText = `+${steps} case${steps > 1 ? "s" : ""}`;
  else if (steps < 0) pointsText = `${steps} case${steps < -1 ? "s" : ""}`;

  // Gestion du titre (Bonne réponse, Mauvaise réponse, ou Recul)
  let titleLabel = "Oups...";
  if (steps > 0) titleLabel = "Bonne réponse !";
  else if (steps < 0) titleLabel = "Aïe, recul !";
  else titleLabel = "Mauvaise réponse !";

  return (
    <div className="result-screen">
      <div className="result-bg" />
      <div className="result-content">
        <div className={`result-icon ${isPositive ? "result-icon--correct" : "result-icon--wrong"}`}>
          {isPositive ? "✅" : (steps < 0 ? "📉" : "❌")}
        </div>
        <div className={`result-label ${isPositive ? "result-label--correct" : "result-label--wrong"}`}>
          {titleLabel}
        </div>
        <div className="result-points">
          {pointsText}
        </div>
      </div>
    </div>
  );
}