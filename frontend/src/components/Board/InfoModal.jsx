import React from "react";

const THEMES = [
  {
    couleur: "#ef7d00",
    nom: "Recrutement",
    emoji: "💼",
    description: "Questions sur les processus de recrutement, les métiers et les parcours chez SSG.",
  },
  {
    couleur: "#cf022b",
    nom: "Bien-être et RSE",
    emoji: "🌱",
    description: "Questions sur la qualité de vie au travail, la responsabilité sociale et environnementale.",
  },
  {
    couleur: "#4D1D82",
    nom: "Évolutions et Formations",
    emoji: "📈",
    description: "Questions sur les parcours de carrière, les formations disponibles et la montée en compétences.",
  },
  {
    couleur: "#8b1d82",
    nom: "Histoire de SSG",
    emoji: "🏛️",
    description: "Questions sur l'histoire, les valeurs et les grandes étapes de SSG.",
  },
  {
    couleur: "#DEA619",
    nom: "L'intégration : Onboarding",
    emoji: "🤝",
    description: "Questions sur l'accueil des nouveaux collaborateurs et le parcours d'intégration.",
  },
  {
    couleur: "#3A3A3A",
    nom: "Boost",
    emoji: "⚡",
    description: "Cases spéciales ! Une question ouverte évaluée par l'animateur — bonne réponse = avance bonus.",
  },
];

export default function InfoModal({ onClose }) {
  return (
    <>
      <style>{`
        .info-overlay {
          position: fixed;
          inset: 0;
          z-index: 999999;
          background: rgba(0,0,0,0.75);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          animation: info-fadein 0.25s ease;
        }
        @keyframes info-fadein {
          from { opacity: 0; }
          to   { opacity: 1; }
        }

        .info-card {
          background: #fff;
          border: 4px solid #1e1e1e;
          border-radius: 18px;
          box-shadow: 8px 8px 0 #1e1e1e;
          width: min(96vw, 540px);
          max-height: 90vh;
          overflow-y: auto;
          scrollbar-width: none;
          animation: info-pop 0.3s cubic-bezier(0.34,1.56,0.64,1);
          font-family: 'Segoe UI', sans-serif;
        }
        .info-card::-webkit-scrollbar { display: none; }

        @keyframes info-pop {
          from { transform: scale(0.8); opacity: 0; }
          to   { transform: scale(1);   opacity: 1; }
        }

        .info-header {
          background: #4D1D82;
          color: white;
          padding: 20px 24px 16px;
          border-radius: 13px 13px 0 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .info-header-title {
          font-size: clamp(16px, 4vw, 22px);
          font-weight: 900;
          letter-spacing: -0.3px;
        }

        .info-header-sub {
          font-size: clamp(11px, 2.5vw, 13px);
          opacity: 0.8;
          margin-top: 2px;
        }

        .info-close {
          background: rgba(255,255,255,0.15);
          border: 2px solid rgba(255,255,255,0.4);
          border-radius: 50%;
          width: 36px; height: 36px;
          color: white;
          font-size: 18px;
          cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
          transition: background 0.15s;
        }
        .info-close:hover { background: rgba(255,255,255,0.3); }

        .info-body { padding: 20px 24px 24px; }

        .info-rules {
          background: #f8f5ff;
          border: 2px solid #4D1D82;
          border-radius: 12px;
          padding: 14px 16px;
          margin-bottom: 20px;
        }

        .info-rules-title {
          font-size: 13px;
          font-weight: 900;
          color: #4D1D82;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 10px;
        }

        .info-rules ul {
          margin: 0;
          padding-left: 18px;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .info-rules li {
          font-size: clamp(12px, 2.8vw, 14px);
          color: #333;
          line-height: 1.45;
        }

        .info-themes-title {
          font-size: 13px;
          font-weight: 900;
          color: #1e1e1e;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 12px;
        }

        .info-themes {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .info-theme-row {
          display: flex;
          align-items: center;
          gap: 12px;
          background: #fafafa;
          border: 2px solid #e5e5e5;
          border-radius: 10px;
          padding: 10px 12px;
          transition: border-color 0.15s;
        }

        .info-theme-dot {
          width: 36px; height: 36px;
          border-radius: 8px;
          border: 3px solid rgba(0,0,0,0.15);
          display: flex; align-items: center; justify-content: center;
          font-size: 18px;
          flex-shrink: 0;
        }

        .info-theme-text { flex: 1; min-width: 0; }

        .info-theme-name {
          font-size: clamp(13px, 3vw, 15px);
          font-weight: 800;
          color: #1e1e1e;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .info-theme-desc {
          font-size: clamp(11px, 2.5vw, 12px);
          color: #666;
          line-height: 1.4;
          margin-top: 2px;
        }

        .info-levels {
          margin-top: 20px;
          background: #fffbf0;
          border: 2px solid #DEA619;
          border-radius: 12px;
          padding: 14px 16px;
        }

        .info-levels-title {
          font-size: 13px;
          font-weight: 900;
          color: #b8860b;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 10px;
        }

        .info-levels-row {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .info-level-badge {
          width: 36px; height: 36px;
          border-radius: 8px;
          background: white;
          border: 3px solid #1e1e1e;
          box-shadow: 3px 3px 0 #1e1e1e;
          display: flex; align-items: center; justify-content: center;
          font-size: 16px;
          font-weight: 900;
          color: #1e1e1e;
        }

        .info-levels-desc {
          font-size: clamp(11px, 2.5vw, 13px);
          color: #555;
          margin-top: 8px;
          line-height: 1.4;
        }
      `}</style>

      <div className="info-overlay" onClick={onClose}>
        <div className="info-card" onClick={e => e.stopPropagation()}>

          {/* Header */}
          <div className="info-header">
            <div>
              <div className="info-header-title">🎲 Comment jouer ?</div>
              <div className="info-header-sub">Règles et code couleur des thèmes</div>
            </div>
            <button className="info-close" onClick={onClose}>✕</button>
          </div>

          <div className="info-body">

            {/* Règles */}
            <div className="info-rules">
              <div className="info-rules-title">📋 Règles du jeu</div>
              <ul>
                <li>À ton tour, tu reçois automatiquement une question liée à la case sur laquelle tu te trouves.</li>
                <li>Choisis un niveau de difficulté (1 à 5) — plus c'est difficile, plus tu avances loin !</li>
                <li>Réponds avant la fin du chrono (30 secondes).</li>
                <li>Bonne réponse → tu avances du nombre de cases égal au niveau choisi.</li>
                <li>Mauvaise réponse ou temps écoulé → tu restes sur place.</li>
                <li>Le premier joueur à atteindre la case finale gagne !</li>
              </ul>
            </div>

            {/* Code couleur */}
            <div className="info-themes-title">🎨 Code couleur des thèmes</div>
            <div className="info-themes">
              {THEMES.map((t) => (
                <div
                  key={t.nom}
                  className="info-theme-row"
                  style={{ borderColor: t.couleur + "55" }}
                >
                  <div
                    className="info-theme-dot"
                    style={{ background: t.couleur }}
                  >
                    {t.emoji}
                  </div>
                  <div className="info-theme-text">
                    <div className="info-theme-name" style={{ color: t.couleur === "#DEA619" ? "#b8860b" : t.couleur }}>
                      {t.nom}
                    </div>
                    <div className="info-theme-desc">{t.description}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Niveaux */}
            <div className="info-levels">
              <div className="info-levels-title">⭐ Niveaux de difficulté</div>
              <div className="info-levels-row">
                {[1,2,3,4,5].map(n => (
                  <div key={n} className="info-level-badge">{n}</div>
                ))}
              </div>
              <div className="info-levels-desc">
                Le niveau correspond aussi au <strong>nombre de cases</strong> dont tu avances en cas de bonne réponse. Niveau 5 = risque élevé, gain maximal !
              </div>
            </div>

          </div>
        </div>
      </div>
    </>
  );
}
