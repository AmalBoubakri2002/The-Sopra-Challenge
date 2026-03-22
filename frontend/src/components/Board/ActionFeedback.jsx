// src/components/Board/ActionFeedback.jsx
import React, { useState, useEffect } from 'react';
import '../../styles/Board/ActionFeedback.css';

export default function ActionFeedback({ playerName, steps, playerColor, onComplete }) {
  const [phase, setPhase] = useState('enter'); 

  useEffect(() => {
    const enterTimer = setTimeout(() => setPhase('float'), 100);
    const exitTimer = setTimeout(() => setPhase('exit'), 2000);
    const completeTimer = setTimeout(() => {
      onComplete?.();
    }, 2800);

    return () => {
      clearTimeout(enterTimer);
      clearTimeout(exitTimer);
      clearTimeout(completeTimer);
    };
  }, [onComplete]);

  const colorMap = {
    'vert': '#2ecc71',
    'bleu': '#3498db',
    'rouge': '#cf022b',
    'jaune': '#f1c40f',
    'violet': '#8b1d82',
  };

  const bgColor = colorMap[playerColor] || '#3498db';
  
  // ✅ MODIFICATION DE LA LOGIQUE D'AFFICHAGE (Gère 3 états)
  let displaySteps;
  let feedbackIcon;
  let mainStatusColor; // Couleur pour le texte et la bordure de l'icone

  if (steps > 0) {
    // Cas Correct / Avance
    displaySteps = `+${steps}`;
    feedbackIcon = '✅';
    mainStatusColor = '#2ecc71'; // Vert succès
  } else if (steps < 0) {
    // Cas Boost négatif / Recul
    displaySteps = `${steps}`;
    feedbackIcon = '📉';
    mainStatusColor = '#e74c3c'; // Rouge recul
  } else {
    // ✅ NOUVEAU CAS : Cas Mauvaise réponse / Reste sur place (0 point)
    displaySteps = '0';
    feedbackIcon = '❌'; // Icone d'échec
    mainStatusColor = '#e74c3c'; // Rouge échec (ou gris #757575 si tu préfères)
  }

  return (
    <div className={`action-feedback action-feedback--${phase}`} style={{ borderColor: mainStatusColor }}>
      <div className="action-feedback__content">
        <p className="action-feedback__player">{playerName}</p>
        <p className="action-feedback__steps" style={{ color: mainStatusColor, fontWeight: "bold" }}>
          {displaySteps}
        </p>
      </div>
      <div className="action-feedback__icon" style={{ backgroundColor: mainStatusColor }}>
        {feedbackIcon}
      </div>
    </div>
  );
}