import React, { useEffect, useState } from 'react';
import '../../styles/Game/RollAnimation.css';

const RollAnimation = ({ playerName, playerColor, finalValue, onComplete, rollDuration = 3000 }) => {
  const [diceValue, setDiceValue] = useState(finalValue || 1);
  const [phase, setPhase] = useState('rolling'); // 'rolling' | 'stopped' | 'fading'

  useEffect(() => {
    let timeElapsed = 0;
    let lastUpdateTime = 0;

    const interval = setInterval(() => {
      timeElapsed += 50;
      const progressRatio = timeElapsed / rollDuration;

      if (progressRatio >= 1) {
        clearInterval(interval);
        // Show the real final value passed from server
        setDiceValue(finalValue);
        setPhase('stopped'); // Show result clearly

        // Hold result visible for 2.5s, then fade out
        setTimeout(() => {
          setPhase('fading');
          // After fade animation (0.8s), notify parent
          setTimeout(() => {
            onComplete?.(finalValue);
          }, 800);
        }, 2500);
        return;
      }

      // Ease-out: starts fast, slows down
      const easeOut = 1 - Math.pow(1 - progressRatio, 3);
      const updateInterval = 50 + easeOut * 450;

      if (timeElapsed - lastUpdateTime > updateInterval) {
        setDiceValue(Math.floor(Math.random() * 6) + 1);
        lastUpdateTime = timeElapsed;
      }
    }, 50);

    return () => clearInterval(interval);
  }, []); // Only run once on mount

  const colorMap = {
    'vert': '#2ecc71',
    'bleu': '#3498db',
    'rouge': '#cf022b',
    'jaune': '#f1c40f',
    'violet': '#8b1d82',
  };

  const bgColor = colorMap[playerColor] || '#3498db';

  return (
    <div className={`roll-animation-overlay ${phase === 'fading' ? 'roll-complete' : ''}`}>
      <div className="roll-animation-content">
        <div className="roll-player-info">
          <h2 className="roll-player-name">{playerName}</h2>
          <p className="roll-label">lance le dé...</p>
        </div>

        <div className="roll-dice-container">
          <div
            className={`roll-dice ${phase === 'rolling' ? 'rolling' : 'stopped'}`}
            style={{ backgroundColor: bgColor }}
          >
            <span className="dice-number">{diceValue}</span>
          </div>
        </div>

        {phase !== 'rolling' && (
        <div className="roll-result">
          <p className="result-text">
            Résultat : <span className="result-value">{finalValue ?? diceValue}</span>
          </p>
          {(finalValue ?? diceValue) === 6 && <p className="roll-lucky">Excellent !</p>}
          {(finalValue ?? diceValue) <= 2 && <p className="roll-unlucky">Coup dur...</p>}
        </div>
      )}
      </div>
    </div>
  );
};

export default RollAnimation;