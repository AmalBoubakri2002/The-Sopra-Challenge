// src/components/Board/Plateau.jsx
import React, { useState, useEffect } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { socket } from "../../socket";
import Board from "./Board";
import AnimatorQuestionDisplay from "../Question/AnimatorQuestionDisplay";
import RollAnimation from "../Game/RollAnimation";
import ActionFeedback from "./ActionFeedback";

export default function Plateau({ isMobileView = false }) {
  const params = useParams();
  const gameCode = params.gameCode;
  const location = useLocation();
  const navigate = useNavigate();

  const managerId = location.state?.managerId || Number(sessionStorage.getItem('managerId'));
  const managerName = location.state?.managerName || sessionStorage.getItem('managerName');

  const [confirmEnd, setConfirmEnd] = useState(false);

  const handleEndGame = () => {
    if (!confirmEnd) {
      setConfirmEnd(true);
      return;
    }
    socket.emit('end_game', gameCode);
  };

  useEffect(() => {
    if (isMobileView) return; // Le redirect joueur est géré par MobileGame
    socket.on('game_ended', () => {
      navigate('/create', { replace: true, state: { managerId, managerName } });
    });
    return () => socket.off('game_ended');
  }, [navigate, managerId, managerName, isMobileView]);

  const formatPlayers = (list) => {
    return list.map(p => ({ ...p, color_type: p.color }));
  };

  const [teams, setTeams] = useState(
    location.state?.players ? formatPlayers(location.state.players) : []
  );
  const [showRollAnimation, setShowRollAnimation] = useState(false);
  const [currentRollPlayer, setCurrentRollPlayer] = useState(null);
  const [actionFeedbacks, setActionFeedbacks] = useState([]); // Track active feedback notifications

  useEffect(() => {
    if (teams.length === 0 && gameCode) {
      socket.emit('get_initial_players', gameCode);
    }
    
    socket.on("update_positions", (updatedPlayers) => {
      setTeams(formatPlayers(updatedPlayers));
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

    // ✅ Listen for player answer feedback
    socket.on("player_answered", (data) => {
      if (data.steps > 0) {
        const feedbackId = `${data.joueurId}-${data.timestamp}`;
        setActionFeedbacks(prev => [...prev, {
          id: feedbackId,
          playerName: data.playerName,
          steps: data.steps,
          playerColor: data.playerColor
        }]);
      }
    });

    return () => {
      socket.off("update_positions");
      socket.off("player_rolling");
      socket.off("starting_sequence_complete");
      socket.off("player_answered");
    };
  }, [gameCode, teams]);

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
      {showRollAnimation && currentRollPlayer && (
      <RollAnimation 
        playerName={currentRollPlayer.playerName}
        playerColor={currentRollPlayer.playerColor}
        finalValue={currentRollPlayer.steps}
        onComplete={() => setShowRollAnimation(false)}
      />
)}

      {/* ✅ Action Feedback Notifications */}
      {actionFeedbacks.map((feedback) => (
        <ActionFeedback
          key={feedback.id}
          playerName={feedback.playerName}
          steps={feedback.steps}
          playerColor={feedback.playerColor}
          onComplete={() => {
            setActionFeedbacks(prev => prev.filter(f => f.id !== feedback.id));
          }}
        />
      ))}

      {!isMobileView && (
        <div style={{ position: "absolute", top: 15, left: 20, color: "#999", fontSize: "12px" }}>
          Room: <span style={{color: "#4D1D82", fontWeight: "bold"}}>{gameCode}</span>
        </div>
      )}

      {/* ── Bouton Terminer — fixé en haut à droite ── */}
      {!isMobileView && (
        <div style={{
          position: "fixed",
          top: 16,
          right: 20,
          zIndex: 99999,
          display: "flex",
          gap: "8px",
          alignItems: "center"
        }}>
          {confirmEnd && (
            <button
              onClick={() => setConfirmEnd(false)}
              style={{
                padding: "10px 18px",
                fontSize: "0.85rem",
                fontWeight: "bold",
                background: "#95a5a6",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                boxShadow: "0 3px 8px rgba(0,0,0,0.2)"
              }}
            >
              Annuler
            </button>
          )}
          <button
            onClick={handleEndGame}
            style={{
              padding: "10px 22px",
              fontSize: "0.9rem",
              fontWeight: "bold",
              background: confirmEnd ? "#c0392b" : "#e74c3c",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              boxShadow: "0 4px 12px rgba(0,0,0,0.25)",
              transition: "background 0.2s",
              whiteSpace: "nowrap"
            }}
          >
            {confirmEnd ? "⚠️ Confirmer ?" : "🏁 Terminer la partie"}
          </button>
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