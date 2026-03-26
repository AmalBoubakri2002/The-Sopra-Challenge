import React, { useEffect, useState } from "react";
import "../../styles/Question/QuestionChoice.css";
import { API_URL } from "../../config";

export default function QuestionChoice({ theme, onSelectLevel, onBack, carteId, partieId, disabled = false, activePlayerName = null }) {
  const levels = [1, 2, 3, 4, 5];
  const themeColor = theme?.color || theme?.theme_couleur || theme?.couleur || "#000";

  const [exhaustedLevels, setExhaustedLevels] = useState(new Set());
  const [toastLevel, setToastLevel] = useState(null);
  const [highlightedLevel, setHighlightedLevel] = useState(null); // niveau que le joueur actif a choisi

  useEffect(() => {
    if (!carteId) return;

    Promise.all(
      levels.map(async (level) => {
        try {
          const typesRes = await fetch(
            `${API_URL}/questions/types?carteId=${carteId}&niveau=${level}`
          );
          const types = await typesRes.json();

          if (!Array.isArray(types) || types.length === 0) return level;

          const checks = await Promise.all(
            types.map(async (type) => {
              let url = `${API_URL}/questions/random?carteId=${carteId}&niveau=${level}&type=${type}`;
              if (partieId) url += `&partieId=${partieId}`;
              const res = await fetch(url);
              if (res.status === 404) return false;
              const data = await res.json();
              return !(!data || data.error);
            })
          );

          const hasAny = checks.some(Boolean);
          return hasAny ? null : level;
        } catch {
          return null;
        }
      })
    ).then((results) => {
      setExhaustedLevels(new Set(results.filter(Boolean)));
    });
  }, [carteId, partieId]);

  useEffect(() => {
    if (toastLevel === null) return;
    const t = setTimeout(() => setToastLevel(null), 3000);
    return () => clearTimeout(t);
  }, [toastLevel]);

  const handleLevelClick = (level) => {
    if (disabled) return;
    if (exhaustedLevels.has(level)) {
      setToastLevel(level);
      return;
    }
    onSelectLevel(level);
  };

  return (
    <div className="choice-screen">
      <div className="qs-bg" style={{ "--theme-bg": `url(${theme.background})` }} />

      {!disabled && <button className="back-circle" onClick={onBack}>↩</button>}

      <div className="choice-container">
        <h2 className="theme-title">{theme?.name || "Choisis un niveau"}</h2>
        <h3 className="theme-subtitle">{theme?.subtitle || ""}</h3>
        <div className="levels-grid">
          {levels.map((level) => {
            const isExhausted = exhaustedLevels.has(level);
            const isHighlighted = highlightedLevel === level;
            return (
              <button
                key={level}
                className={`level-card${isExhausted ? " level-card--exhausted" : ""}${isHighlighted ? " level-card--chosen" : ""}`}
                style={isExhausted ? {} : { borderColor: themeColor }}
                onClick={() => handleLevelClick(level)}
                title={isExhausted ? "Toutes les questions de ce niveau ont déjà été posées" : undefined}
              >
                {isExhausted ? (
                  <>
                    <span className="level-card__num">{level}</span>
                    <span className="level-card__lock">🔒</span>
                  </>
                ) : (
                  level
                )}
              </button>
            );
          })}
        </div>

        {/* Bandeau spectateur */}
        {disabled && (
          <div style={{
            marginTop: "24px",
            padding: "12px 20px",
            background: "rgba(0,0,0,0.5)",
            borderRadius: "12px",
            color: "rgba(255,255,255,0.8)",
            fontSize: "14px",
            textAlign: "center",
            backdropFilter: "blur(4px)",
          }}>
            👀 {activePlayerName ? `${activePlayerName} choisit son niveau…` : "Le joueur choisit son niveau…"}
          </div>
        )}
      </div>

      {theme?.logo && (
        <div className="theme-logo">
          <img src={theme.logo} alt={`Logo ${theme.name}`} />
        </div>
      )}

      {toastLevel !== null && (
        <div className="noq-toast noq-toast--choice">
          <span className="noq-toast-icon">🃏</span>
          <div className="noq-toast-text">
            <strong>Niveau {toastLevel} épuisé !</strong>
            <span>Toutes les questions de ce niveau ont déjà été posées.</span>
          </div>
          <button className="noq-toast-close" onClick={() => setToastLevel(null)}>✕</button>
        </div>
      )}
    </div>
  );
}
