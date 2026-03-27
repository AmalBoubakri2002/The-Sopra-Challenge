import React, { useState, useEffect } from "react";
import { socket } from "../../socket"; 

export default function AnimatorQuestionDisplay({ gameCode }) {
  const [currentQuestionData, setCurrentQuestionData] = useState(null);
  const [playerAnswer, setPlayerAnswer] = useState(null);
  const [isMinimized, setIsMinimized] = useState(false); // ✅ Nouvel état pour gérer la réduction

  useEffect(() => {
    if (!gameCode) return;

    const handleQuestionSelected = (data) => {
      setCurrentQuestionData(data);
      setPlayerAnswer(null);
      setIsMinimized(false); // ✅ On affiche la fenêtre en grand à chaque nouvelle question
    };

    const handlePlayerAnswer = (data) => {
      setPlayerAnswer(data.answer);
    };

    socket.on("question_selected", handleQuestionSelected);
    socket.on("player_submitted_answer", handlePlayerAnswer);

    return () => {
      socket.off("question_selected", handleQuestionSelected);
      socket.off("player_submitted_answer", handlePlayerAnswer);
    };
  }, [gameCode]);

  if (!currentQuestionData) return null;

  // ✅ Si la fenêtre est réduite, on affiche un bouton flottant pour la rouvrir
  if (isMinimized) {
    return (
      <button 
        onClick={() => setIsMinimized(false)}
        style={{
          position: "fixed",
          bottom: "clamp(12px, 2vh, 30px)",
          right: "clamp(12px, 2vw, 30px)",
          zIndex: 10000,
          background: "#4D1D82", color: "white",
          padding: "clamp(6px, 1vh, 15px) clamp(10px, 1.5vw, 25px)",
          borderRadius: "clamp(6px, 0.7vw, 10px)",
          border: "2px solid white", cursor: "pointer",
          fontWeight: "bold", boxShadow: "0 10px 20px rgba(0,0,0,0.5)",
          fontSize: "clamp(0.6rem, 1.2vw, 1rem)",
          animation: "fadeIn 0.3s",
          whiteSpace: "nowrap",
          maxWidth: "clamp(160px, 30vw, 400px)",
          overflow: "hidden", textOverflow: "ellipsis"
        }}
      >
        Rouvrir la question {currentQuestionData.playerName ? `de ${currentQuestionData.playerName}` : ""}
      </button>
    );
  }

  const { question, playerName } = currentQuestionData; // ✅ Récupération du nom du joueur
  const options = Array.isArray(question.options) ? question.options : [];
  const letters = ["A", "B", "C", "D", "E"];

  let parsedBoostOptions = null;
  if (question.type === "Boost") {
    try {
      const source = question.options;
      if (typeof source === "string" && source.trim().startsWith("{")) {
        parsedBoostOptions = JSON.parse(source);
      } else if (typeof source === "object" && source !== null && !Array.isArray(source)) {
        parsedBoostOptions = source;
      }
    } catch (err) {
      console.error("Erreur parsing Boost options", err);
    }
  }

  const handleBoostEvaluation = (steps) => {
    socket.emit("animateur_evalue_boost", { gameCode, steps });
    setCurrentQuestionData(null); 
  };

  const isReponseJSON = typeof question.reponse === 'string' && question.reponse.trim().startsWith('{') && question.reponse.trim().endsWith('}');

  return (
    <div style={{
      position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh",
      backgroundColor: "rgba(0, 0, 0, 0.7)", zIndex: 10000, 
      display: "flex", justifyContent: "center", alignItems: "center"
    }}>
      
      <div style={{
        width: "90%", maxWidth: "600px", maxHeight: "90vh", overflowY: "auto",
        padding: "20px", background: question.theme_couleur || "#4D1D82",
        color: "white", borderRadius: "15px", boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
        animation: "fadeIn 0.3s ease-in-out"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
          {/* ✅ Affichage dynamique du nom du joueur */}
          <h3 style={{ margin: 0 }}>En cours : Question {playerName ? `de ${playerName}` : "du joueur"}</h3>
          
          <button 
            onClick={() => setIsMinimized(true)} // ✅ On réduit au lieu de mettre à null
            style={{ background: "transparent", color: "white", border: "1px solid white", padding: "5px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold" }}
          >
            ➖ Réduire
          </button>
        </div>
        
        <div style={{ background: "rgba(255,255,255,0.1)", padding: "20px", borderRadius: "10px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "15px" }}>
            {question.niveau && (
              <span style={{ fontWeight: "bold", background: "white", color: "black", padding: "4px 10px", borderRadius: "10px", fontSize: "14px" }}>
                Niveau {question.niveau}
              </span>
            )}
            <span style={{ fontStyle: "italic", fontWeight: "bold" }}>
              {question.type}
            </span>
          </div>
          
          <p style={{ fontSize: "22px", fontWeight: "bold", margin: "10px 0 20px 0", lineHeight: "1.4", whiteSpace: "pre-wrap" }}>
            {question.texte}
          </p>

          {question.type !== "Boost" && question.type !== "ouverte" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "20px" }}>
              {options.length > 0 && options.map((opt, i) => (
                <div key={i} style={{ background: "rgba(0,0,0,0.2)", padding: "10px 15px", borderRadius: "8px" }}>
                  <strong>{letters[i]})</strong> {opt}
                </div>
              ))}
              {question.type === "VF" && options.length === 0 && (
                <div style={{ display: "flex", gap: "10px" }}>
                  <div style={{ flex: 1, background: "rgba(0,0,0,0.2)", padding: "10px 15px", borderRadius: "8px", textAlign: "center" }}><strong>Vrai</strong></div>
                  <div style={{ flex: 1, background: "rgba(0,0,0,0.2)", padding: "10px 15px", borderRadius: "8px", textAlign: "center" }}><strong>Faux</strong></div>
                </div>
              )}
            </div>
          )}

          {question.reponse && !isReponseJSON && (
            <div style={{ marginTop: "15px", padding: "15px", background: "#4CAF50", color: "white", borderRadius: "8px", border: "2px solid #2E7D32" }}>
              <strong style={{ fontSize: "14px", textTransform: "uppercase" }}>✅ Réponse attendue :</strong>
              <div style={{ fontSize: "18px", marginTop: "10px", fontWeight: "bold", whiteSpace: "pre-wrap", lineHeight: "1.5" }}>
                {question.reponse}
              </div>
            </div>
          )}

          {question.type === "ouverte" && (
            <div style={{ marginTop: "20px", borderTop: "2px dashed rgba(255,255,255,0.3)", paddingTop: "15px" }}>
              {playerAnswer ? (
                <div style={{ background: "rgba(255, 255, 255, 0.2)", padding: "15px", borderRadius: "10px", marginBottom: "15px", borderLeft: "4px solid #FFD700" }}>
                  <strong style={{ color: "#FFD700", fontSize: "14px", textTransform: "uppercase" }}>🗣 Réponse du joueur :</strong>
                  <p style={{ fontSize: "18px", fontStyle: "italic", margin: "10px 0 0 0", lineHeight: "1.4" }}>
                    "{playerAnswer}"
                  </p>
                </div>
              ) : (
                <div style={{ fontStyle: "italic", opacity: 0.8, marginBottom: "15px", textAlign: "center", padding: "10px" }}>
                  ⏳ En attente de la réponse tapée par le joueur...
                </div>
              )}

              <div style={{ display: "flex", gap: "10px", marginTop: "15px" }}>
                <button 
                  onClick={() => handleBoostEvaluation(question.niveau)} 
                  style={{ flex: 1, background: "#4CAF50", color: "white", padding: "12px", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer", fontSize: "16px" }}
                >
                  ✅ Valider (+{question.niveau} cases)
                </button>
                <button 
                  onClick={() => handleBoostEvaluation(0)} 
                  style={{ flex: 1, background: "#F44336", color: "white", padding: "12px", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer", fontSize: "16px" }}
                >
                  ❌ Refuser (0 case)
                </button>
              </div>
            </div>
          )}

          {question.type === "Boost" && parsedBoostOptions && (
            <div style={{ marginTop: "20px", borderTop: "2px dashed rgba(255,255,255,0.3)", paddingTop: "15px" }}>
              <strong style={{ display: "block", marginBottom: "15px", color: "#FFD700", fontSize: "16px" }}>
                ⚡ Cliquez sur un bouton pour faire avancer/reculer le joueur :
              </strong>
              
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {Object.entries(parsedBoostOptions).map(([label, pointsStr], idx) => {
                  const points = parseInt(pointsStr, 10);
                  const isPositive = points > 0;
                  return (
                    <button
                      key={idx}
                      onClick={() => handleBoostEvaluation(points)}
                      style={{
                        background: isPositive ? "#4CAF50" : (points < 0 ? "#F44336" : "#757575"), color: "white", border: "none",
                        padding: "12px 15px", borderRadius: "8px", cursor: "pointer", fontSize: "16px",
                        fontWeight: "bold", display: "flex", justifyContent: "space-between"
                      }}
                    >
                      <span>{label}</span>
                      <span>{points > 0 ? `+${points}` : points} case(s)</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}