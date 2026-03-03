import React from "react";
import "../../styles/Question/QuestionChoice.css";

export default function QuestionChoice({ theme, onSelectLevel }) {
  const levels = [1, 2, 3, 4, 5];
  const themeColor = theme?.color || theme?.theme_couleur || theme?.couleur || "#000";


  return (
    <div className="choice-screen">
      <div
  className="qs-bg"
  style={{
    backgroundImage: question?.theme_background
      ? `url(${question.theme_background})`
      : "none",
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundColor: question?.theme_couleur || "#000",
  }}
/>

      <div className="choice-container">
        <h2 className="theme-title">
          {theme?.name || "Choisis un niveau"}
        </h2>

        <h3 className="theme-subtitle">
          {theme?.subtitle || ""}
        </h3>

        <div className="levels-grid">
          {levels.map((level) => (
            <button
              key={level}
              className="level-card"
              style={{ borderColor: themeColor }}
              onClick={() => onSelectLevel(level)}
            >
              {level}
            </button>
          ))}
        </div>
      </div>
      {theme?.logo && (
        <div className="theme-logo">
          <img src={theme.logo} alt={`Logo ${theme.name}`} />
        </div>
      )}

    </div>
  );
}
