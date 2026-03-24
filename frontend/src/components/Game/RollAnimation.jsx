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
        setDiceValue(Math.floor(Math.random() * 5) + 1);
        lastUpdateTime = timeElapsed;
      }
    }, 50);

    return () => clearInterval(interval);
  }, []); // Only run once on mount

  return (
    <div className={`roll-animation-overlay ${phase === 'fading' ? 'roll-complete' : ''}`}>
      <div className="roll-animation-content">
        <div className="roll-player-info">
          <h2 className="roll-player-name">{playerName}</h2>
          <p className="roll-label">lance le dé...</p>
        </div>

        <div className="roll-dice-container">
          <div
            className={`roll-dice roll-dice-${diceValue} ${phase === 'rolling' ? 'rolling' : 'stopped'}`}
          >
            <div className="dice-dot dot-1"></div>
            <div className="dice-dot dot-2"></div>
            <div className="dice-dot dot-3"></div>
            <div className="dice-dot dot-4"></div>
            <div className="dice-dot dot-5"></div>
            <div className="dice-dot dot-6"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RollAnimation;