import React, { useState, useEffect } from 'react';
import '../../styles/Board/ActionFeedback.css';

export default function ActionFeedback({ playerName, steps, playerColor, onComplete }) {
  const [phase, setPhase] = useState('enter'); // 'enter' -> 'float' -> 'exit'

  useEffect(() => {
    // Brief entry phase
    const enterTimer = setTimeout(() => setPhase('float'), 100);
    
    // Float and display
    const exitTimer = setTimeout(() => setPhase('exit'), 2000);
    
    // Remove from DOM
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

  return (
    <div className={`action-feedback action-feedback--${phase}`} style={{ borderColor: bgColor }}>
      <div className="action-feedback__content">
        <p className="action-feedback__player">{playerName}</p>
        <p className="action-feedback__steps">
          <span className="action-feedback__plus">+</span>{steps}
        </p>
      </div>
      <div className="action-feedback__icon" style={{ backgroundColor: bgColor }}>✅</div>
    </div>
  );
}
