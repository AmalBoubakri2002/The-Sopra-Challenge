import React, { useEffect, useRef } from "react";
import { socket } from "../../socket";
import "../../styles/Question/ResultScreen.css";

export default function ResultScreen({ isCorrect, niveau, onContinue, gameCode, joueurId, isSpectator = false, activePlayerName = null }) {
  const scoreSent = useRef(false);

  const steps = niveau;
  const isPositive = steps > 0;

  useEffect(() => {
    // Le spectateur ne met pas à jour le score ni n'émet d'événements
    if (!isSpectator && gameCode && joueurId && !scoreSent.current) {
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

      socket.emit("player_answered", {
        gameCode,
        joueurId,
        isCorrect: isPositive,
        steps: steps,
        playerName: playerName,
        playerColor: colorName,
        timestamp: Date.now()
      });
    }

    // Retour automatique après 3 secondes
    // Spectateur : attend back_to_board géré par MobileGame
    // Joueur actif : appelle onContinue
    const timer = setTimeout(() => {
      if (!isSpectator) {
        onContinue(steps);
      }
      // Pour le spectateur, le retour est géré via 'back_to_board' dans MobileGame
    }, 3000);
    return () => clearTimeout(timer);
  }, [steps, gameCode, joueurId, isPositive, isSpectator]);

  let pointsText = "+0 case";
  if (steps > 0) pointsText = `+${steps} case${steps > 1 ? "s" : ""}`;
  else if (steps < 0) pointsText = `${steps} case${steps < -1 ? "s" : ""}`;

  let titleLabel = "Oups...";
  if (steps > 0) titleLabel = "Bonne réponse !";
  else if (steps < 0) titleLabel = "Aïe, recul !";
  else titleLabel = "Mauvaise réponse !";

  return (
    <div className="result-screen">
      <div className="result-bg" />
      <div className="result-content">
        {/* Nom du joueur actif visible par tous */}
        {activePlayerName && (
          <div style={{
            fontSize: "clamp(0.7rem, 2.5vw, 0.9rem)",
            color: "rgba(255,255,255,0.7)",
            marginBottom: "clamp(4px, 1vh, 8px)",
            fontWeight: "bold",
            letterSpacing: "0.05em",
          }}>
            {isSpectator ? `${activePlayerName}` : "Toi"}
          </div>
        )}

        <div className={`result-icon ${isPositive ? "result-icon--correct" : "result-icon--wrong"}`}>
          {isPositive ? "✅" : (steps < 0 ? "📉" : "❌")}
        </div>
        <div className={`result-label ${isPositive ? "result-label--correct" : "result-label--wrong"}`}>
          {titleLabel}
        </div>
        <div className="result-points">
          {pointsText}
        </div>

        {isSpectator && (
          <div style={{
            marginTop: "clamp(8px, 2vh, 16px)",
            fontSize: "clamp(0.6rem, 2vw, 0.75rem)",
            color: "rgba(255,255,255,0.5)",
          }}>
            Retour au plateau dans quelques instants…
          </div>
        )}
      </div>
    </div>
  );
}
