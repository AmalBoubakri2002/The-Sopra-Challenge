import React, { useState, useEffect } from "react";
import { socket } from "../../socket"; // Ajuste le chemin si besoin

export default function AnimatorQuestionDisplay({ gameCode }) {
  const [currentQuestionData, setCurrentQuestionData] = useState(null);

  useEffect(() => {
    if (!gameCode) return;

    // Écoute des événements socket
    const handleQuestionSelected = (data) => {
      setCurrentQuestionData(data);
    };

    const handleQuestionClosed = () => {
      setCurrentQuestionData(null);
    };

    socket.on("question_selected", handleQuestionSelected);
    socket.on("question_closed", handleQuestionClosed);

    return () => {
      socket.off("question_selected", handleQuestionSelected);
      socket.off("question_closed", handleQuestionClosed);
    };
  }, [gameCode]);

  // Si aucune question n'est en cours, on n'affiche rien
  if (!currentQuestionData) return null;

  const { question } = currentQuestionData;

  return (
    <div style={{
      marginTop: "20px",
      padding: "20px",
      background: question.theme_couleur || "#4D1D82",
      color: "white",
      borderRadius: "15px",
      boxShadow: "0 10px 30px rgba(0,0,0,0.15)",
      animation: "fadeIn 0.3s ease-in-out"
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
        <h3 style={{ margin: 0 }}>En cours : Question du joueur</h3>
        <button 
          onClick={() => setCurrentQuestionData(null)}
          style={{ background: "transparent", color: "white", border: "1px solid white", padding: "5px 10px", borderRadius: "5px", cursor: "pointer" }}
        >
          Fermer
        </button>
      </div>
      <div style={{ background: "rgba(255,255,255,0.1)", padding: "15px", borderRadius: "10px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
          {question.niveau && (
            <span style={{ fontWeight: "bold", background: "white", color: "black", padding: "2px 8px", borderRadius: "10px", fontSize: "14px" }}>
              Niveau {question.niveau}
            </span>
          )}
          <span style={{ fontStyle: "italic" }}>
            {question.type}
          </span>
        </div>
        
        {/* Texte de la question */}
        <p style={{ fontSize: "20px", fontWeight: "bold", margin: "10px 0" }}>
          {question.texte}
        </p>

        {/* Affichage des options de réponse (S'adapte aux QCM et Boost) */}
        <div style={{ margin: "15px 0", paddingLeft: "10px", borderLeft: "3px solid white" }}>
          {question.choix_A && <div><strong>A)</strong> {question.choix_A}</div>}
          {question.choix_B && <div><strong>B)</strong> {question.choix_B}</div>}
          {question.choix_C && <div><strong>C)</strong> {question.choix_C}</div>}
          {question.choix_D && <div><strong>D)</strong> {question.choix_D}</div>}
        </div>

        {/* Bonne réponse attendue */}
        {question.reponse && (
          <p style={{ marginTop: "15px", padding: "10px", background: "rgba(0,0,0,0.3)", borderRadius: "8px" }}>
            <strong>✅ Réponse attendue :</strong> {question.reponse}
          </p>
        )}
      </div>
    </div>
  );
}