import React, { useEffect, useState } from "react";
import "../../styles/Question/BoostQuestion.css";

export default function BoostQuestion({ question, onBack }) {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const revealTimer = setTimeout(() => setRevealed(true), 800);
    return () => clearTimeout(revealTimer);
  }, []);

  return (
    <div className="boost-screen">

      <div
  className="boost-bg"
  style={{
    backgroundImage: question?.theme_background
      ? `url(${question.theme_background})`
      : "none",
  }}
/>

      {/* Logo */}
      {question?.theme_logo && (
        <div className="boost-logo">
          <img src={question.theme_logo} alt="logo thème" />
        </div>
      )}

      <div className="boost-content">

        {/* Badge CARTE BOOST centré au dessus */}
        <div className="boost-badge-wrapper">
          <div className="boost-badge-line" />
          <div className="boost-badge">
            <span>⚡</span>
            <span className="boost-badge-text">CARTE BOOST</span>
            <span>⚡</span>
          </div>
          <div className="boost-badge-line boost-badge-line--right" />
        </div>

        {/* Question */}
        <div className={`boost-question-card ${revealed ? "boost-question-card--revealed" : ""}`}>
          <p className="boost-question-text">{question?.texte}</p>
          <p className="boost-animator-note">🎙 L'animateur évalue et valide la réponse</p>
        </div>

        

      </div>
    </div>
  );
}