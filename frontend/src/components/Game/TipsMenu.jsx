import React, { useEffect, useState } from 'react';
import '../../styles/Game/TipsMenu.css';

const TipsMenu = ({ onComplete }) => {
  const [isVisible, setIsVisible] = useState(true);
  const [countdown, setCountdown] = useState(10);

  useEffect(() => {
    const countdownInterval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(countdownInterval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    const timer = setTimeout(() => {
      setIsVisible(false);
      // Give time for fade animation to complete
      setTimeout(() => {
        onComplete?.();
      }, 1000);
    }, 10000); // Show for 10 seconds

    return () => {
      clearTimeout(timer);
      clearInterval(countdownInterval);
    };
  }, [onComplete]);

  return (
    <div className={`tips-menu-overlay ${isVisible ? 'tips-menu-visible' : 'tips-menu-hidden'}`}>
      <div className="tips-menu-content">
        <div className="tips-header">
          <h1>BIENVENUE!</h1>
          <p className="tips-subtitle">Guide de jeu</p>
        </div>

        <div className="tips-grid">
          <div className="tips-item">
            <div className="tips-icon">🎲</div>
            <h3>Lancer les dés</h3>
            <p>Chaque joueur lance un dé pour déterminer ses cases</p>
          </div>

          <div className="tips-item">
            <div className="tips-icon">🚀</div>
            <h3>Avancer</h3>
            <p>Votre pion avance du nombre indiqué</p>
          </div>

          <div className="tips-item">
            <div className="tips-icon">❓</div>
            <h3>Répondre</h3>
            <p>Répondez aux questions pour progresser</p>
          </div>

          <div className="tips-item">
            <div className="tips-icon">🏆</div>
            <h3>Gagner</h3>
            <p>Soyez le premier à la fin!</p>
          </div>
        </div>

        <div className="tips-footer">
          <p>Jeu commence dans <span className="countdown">{countdown}</span>s...</p>
        </div>
      </div>
    </div>
  );
};

export default TipsMenu;
