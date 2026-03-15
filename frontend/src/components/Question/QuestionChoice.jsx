import React, { useEffect, useState } from "react";
import "../../styles/Question/QuestionChoice.css";
import { API_URL } from "../../config";

export default function QuestionChoice({ theme, onSelectLevel, onBack, carteId, partieId }) {
  const levels = [1, 2, 3, 4, 5];
  const themeColor = theme?.color || theme?.theme_couleur || theme?.couleur || "#000";

  const [exhaustedLevels, setExhaustedLevels] = useState(new Set());
  const [toastLevel, setToastLevel] = useState(null);

  useEffect(() => {
    if (!carteId) return;

    Promise.all(
      levels.map(async (level) => {
        try {
          // 1. Récupérer les types disponibles pour ce niveau
          const typesRes = await fetch(
            `${API_URL}/questions/types?carteId=${carteId}&niveau=${level}`
          );
          const types = await typesRes.json();

          // Pas de types du tout → niveau inexistant, on le grise
          if (!Array.isArray(types) || types.length === 0) return level;

          // 2. Vérifier s'il reste au moins une question pour n'importe quel type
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

          // Si aucun type n'a de question restante → niveau épuisé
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

  // Masquer le toast après 3s
  useEffect(() => {
    if (toastLevel === null) return;
    const t = setTimeout(() => setToastLevel(null), 3000);
    return () => clearTimeout(t);
  }, [toastLevel]);

  const handleLevelClick = (level) => {
    if (exhaustedLevels.has(level)) {
      setToastLevel(level);
      return;
    }
    onSelectLevel(level);
  };

  return (
    <div className="choice-screen">
      <div className="qs-bg" style={{ "--theme-bg": `url(${theme.background})` }} />

      <button className="back-circle" onClick={onBack}>↩</button>

      <div className="choice-container">
        <h2 className="theme-title">{theme?.name || "Choisis un niveau"}</h2>
        <h3 className="theme-subtitle">{theme?.subtitle || ""}</h3>
        <div className="levels-grid">
          {levels.map((level) => {
            const isExhausted = exhaustedLevels.has(level);
            return (
              <button
                key={level}
                className={`level-card${isExhausted ? " level-card--exhausted" : ""}`}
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
