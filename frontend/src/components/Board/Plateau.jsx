// src/components/Board/Plateau.jsx
import React, { useState, useEffect } from "react";
import { useParams, useLocation } from "react-router-dom";
import { socket } from "../../socket";
import Board from "./Board";

// ✅ Import du composant pour afficher la question chez l'animateur
import AnimatorQuestionDisplay from "../Question/AnimatorQuestionDisplay";
import TipsMenu from "../Game/TipsMenu";
import RollAnimation from "../Game/RollAnimation";

export default function Plateau({ isMobileView = false }) {
  const params = useParams();
  const gameCode = params.gameCode;
  const location = useLocation();

  const formatPlayers = (list) => {
    return list.map(p => ({ ...p, color_type: p.color }));
  };

  const [teams, setTeams] = useState(
    location.state?.players ? formatPlayers(location.state.players) : []
  );
  const [showTipsMenu, setShowTipsMenu] = useState(location.state?.showTips || false);
  const [showRollAnimation, setShowRollAnimation] = useState(false);
  const [currentRollPlayer, setCurrentRollPlayer] = useState(null);

  useEffect(() => {
    if (teams.length === 0 && gameCode) {
      socket.emit('get_initial_players', gameCode);
    }
    
    socket.on("update_positions", (updatedPlayers) => {
      setTeams(formatPlayers(updatedPlayers));
    });

    socket.on("game_started", (data) => {
      // Show tips menu if indicated in the event
      if (data.showTips) {
        setShowTipsMenu(true);
      }
    });

    socket.on("player_rolling", (data) => {
      console.log("player_rolling data:", data);
      setCurrentRollPlayer(data);
      setShowRollAnimation(true);
    });

    socket.on("starting_sequence_complete", () => {
      setShowRollAnimation(false);
      setCurrentRollPlayer(null);
    });

    return () => {
      socket.off("update_positions");
      socket.off("game_started");
      socket.off("player_rolling");
      socket.off("starting_sequence_complete");
    };
  }, [gameCode, teams.length]);

  const handleMovePlayer = (joueurId, steps) => {
    socket.emit("move_player", { gameCode, joueurId, steps });
  };

  const handleAskQuestion = (playerId) => {
    socket.emit('open_question_for_player', { gameCode, playerId });
  };

  const containerStyle = {
    position: isMobileView ? "relative" : "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: isMobileView ? "100%" : "100vh",
    background: isMobileView ? "transparent" : "#F5F5F5",
    margin: 0,
    padding: isMobileView ? "0" : "20px",
    boxSizing: "border-box",
    overflow: isMobileView ? "hidden" : "auto",
    zIndex: isMobileView ? 1 : 9999,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: isMobileView ? "center" : "flex-start"
  };

  return (
    <div style={containerStyle}>
      {showTipsMenu && (
        <TipsMenu onComplete={() => setShowTipsMenu(false)} />
      )}

      {showRollAnimation && currentRollPlayer && (
      <RollAnimation 
        playerName={currentRollPlayer.playerName}
        playerColor={currentRollPlayer.playerColor}
        finalValue={currentRollPlayer.steps}
        onComplete={() => setShowRollAnimation(false)}
      />
)}

      {!isMobileView && (
        <div style={{ position: "absolute", top: 15, left: 20, color: "#999", fontSize: "12px" }}>
          Room: <span style={{color: "#4D1D82", fontWeight: "bold"}}>{gameCode}</span>
        </div>
      )}
      
      {teams.length > 0 ? (
       <div style={{ 
          width: "100%",
          height: isMobileView ? "100%" : "auto",
          maxWidth: isMobileView ? "none" : "1100px",
          marginTop: isMobileView ? "0" : "20px"
        }}>
          
          <Board teams={teams} showDebug={false} isMobileView={isMobileView} />

          {/* ✅ Affichage de la question UNIQUEMENT pour l'animateur */}
          {!isMobileView && <AnimatorQuestionDisplay gameCode={gameCode} />}

          {/* Contrôles Animateur : Uniquement si pas mobile */}
          {!isMobileView && (
            <div style={{
                marginTop: "30px",
                padding: "20px",
                background: "white",
                borderRadius: "15px",
                boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
                marginBottom: "40px"
            }}>
              <h3 style={{textAlign: "center", marginBottom: "20px", color: "#333"}}>🎮 Contrôles Animateur</h3>
              <div style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
                {teams.map(p => (
                  <div key={p.joueurId} style={{ border: "1px solid #eee", padding: "10px", borderRadius: "10px", textAlign: "center", minWidth: "150px" }}>
                    <strong style={{display:"block", marginBottom:"8px"}}>{p.name}</strong>
                    <div style={{ display: "flex", gap: "5px" }}>
                        <button onClick={() => handleMovePlayer(p.joueurId, 1)} style={{ flex: 1, padding: "8px", background: "#4CAF50", color: "white", border: "none", borderRadius: "5px", cursor: "pointer" }}>+1</button>
                        <button onClick={() => handleAskQuestion(p.id)} style={{ flex: 1, padding: "8px", background: "#2196F3", color: "white", border: "none", borderRadius: "5px", cursor: "pointer" }}>❓</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div style={{ textAlign: "center", marginTop: "100px", color: "#888" }}>
          {isMobileView ? "Chargement du plateau..." : "Attente des joueurs..."}
        </div>
      )}
    </div>
  );
}