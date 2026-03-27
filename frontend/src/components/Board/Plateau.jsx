// src/components/Board/Plateau.jsx
import React, { useState, useEffect } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { socket } from "../../socket";
import Board from "./Board";
import AnimatorQuestionDisplay from "../Question/AnimatorQuestionDisplay";
import RollAnimation from "../Game/RollAnimation";
import ActionFeedback from "./ActionFeedback";
import GameEnd from "../Game/GameEnd";
import InfoModal from "./InfoModal";

export default function Plateau({ isMobileView = false }) {
  const params = useParams();
  const gameCode = params.gameCode;
  const location = useLocation();
  const navigate = useNavigate();

  const managerId = location.state?.managerId || Number(sessionStorage.getItem('managerId'));
  const managerName = location.state?.managerName || sessionStorage.getItem('managerName');

  const [confirmEnd, setConfirmEnd] = useState(false);
  const [ranking, setRanking] = useState(null);
  const [showInfo, setShowInfo] = useState(false);

  const handleEndGame = () => {
    if (!confirmEnd) {
      setConfirmEnd(true);
      return;
    }
    socket.emit('end_game', gameCode);
  };

  // ✅ Toggle pause handler
  const handleTogglePause = () => {
    socket.emit('toggle_pause', { gameCode });
  };

  const handleCloseEnd = () => {
    setRanking(null);
    navigate('/create', { replace: true, state: { managerId, managerName } });
  };

  const handleNewGame = () => {
    setRanking(null);
    navigate('/create', { replace: true, state: { managerId, managerName } });
  };

  useEffect(() => {
    if (isMobileView) return;

    socket.on('game_finished', (rankingData) => {
      setRanking(rankingData);
    });

    socket.on('game_ended', () => {
      setRanking(prev => {
        if (!prev) navigate('/create', { replace: true, state: { managerId, managerName } });
        return prev;
      });
    });

    // ✅ Listen to pause status changes
    socket.on('pause_status_changed', (data) => {
      setIsPaused(data.isPaused);
    });

    return () => {
      socket.off('game_finished');
      socket.off('game_ended');
      socket.off('pause_status_changed');
    };
  }, [navigate, managerId, managerName, isMobileView]);

  const formatPlayers = (list) => {
    return list.map(p => ({ ...p, color_type: p.color }));
  };

  const [teams, setTeams] = useState(
    location.state?.players ? formatPlayers(location.state.players) : []
  );
  const [showRollAnimation, setShowRollAnimation] = useState(false);
  const [isPaused, setIsPaused] = useState(false); // ✅ Pause state
  const [currentRollPlayer, setCurrentRollPlayer] = useState(null);
  const [actionFeedbacks, setActionFeedbacks] = useState([]);

  useEffect(() => {
    if (teams.length === 0 && gameCode) {
      socket.emit('get_initial_players', gameCode);
    }

    socket.on("update_positions", (updatedPlayers) => {
      setTeams(formatPlayers(updatedPlayers));
    });

    socket.on("player_rolling", (data) => {
      setCurrentRollPlayer(data);
      setShowRollAnimation(true);
    });

    socket.on("starting_sequence_complete", () => {
      setShowRollAnimation(false);
      setCurrentRollPlayer(null);
    });

    socket.on("player_answered", (data) => {
      // ✅ MODIFICATION : On a supprimé la condition "if (data.steps !== 0)"
      // L'icone apparaîtra donc pour +X, -X, et aussi pour 0.
      const feedbackId = `${data.joueurId}-${data.timestamp || Date.now()}`;
      setActionFeedbacks(prev => [...prev, {
        id: feedbackId,
        playerName: data.playerName,
        steps: data.steps,
        playerColor: data.playerColor
      }]);
    });

    return () => {
      socket.off("update_positions");
      socket.off("player_rolling");
      socket.off("starting_sequence_complete");
      socket.off("player_answered");
    };
  }, [gameCode, teams]);

  const containerStyle = {
    position: isMobileView ? "relative" : "fixed",
    top: 0, left: 0,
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

  if (!isMobileView && ranking) {
    return (
      <GameEnd
        ranking={ranking}
        isAnimator={true}
        onClose={handleCloseEnd}
        onNewGame={handleNewGame}
      />
    );
  }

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
          Room: <span style={{ color: "#4D1D82", fontWeight: "bold" }}>{gameCode}</span>
        </div>
      )}

      {!isMobileView && (
        <>
          <div style={{
            position: "fixed", top: "clamp(6px, 1.2vh, 16px)", right: "clamp(8px, 1.5vw, 20px)",
            zIndex: 99999,
            display: "flex", flexDirection: "column", alignItems: "flex-end",
            gap: "clamp(3px, 0.5vh, 6px)"
          }}>
            <div style={{ display: "flex", gap: "clamp(4px, 0.6vw, 8px)", alignItems: "center" }}>
              {confirmEnd && (
                <button
                  onClick={() => setConfirmEnd(false)}
                  style={{
                    padding: "clamp(4px, 0.7vh, 10px) clamp(8px, 1.2vw, 18px)",
                    fontSize: "clamp(0.55rem, 1.1vw, 0.85rem)",
                    fontWeight: "bold",
                    background: "#95a5a6", color: "white", border: "none",
                    borderRadius: "clamp(4px, 0.5vw, 8px)",
                    cursor: "pointer", boxShadow: "0 3px 8px rgba(0,0,0,0.2)",
                    whiteSpace: "nowrap"
                  }}
                >
                  Annuler
                </button>
              )}
              <button
                onClick={handleEndGame}
                style={{
                  padding: "clamp(4px, 0.7vh, 10px) clamp(8px, 1.4vw, 22px)",
                  fontSize: "clamp(0.55rem, 1.1vw, 0.9rem)",
                  fontWeight: "bold",
                  background: confirmEnd ? "#c0392b" : "#e74c3c",
                  color: "white", border: "none",
                  borderRadius: "clamp(4px, 0.5vw, 8px)",
                  cursor: "pointer", boxShadow: "0 4px 12px rgba(0,0,0,0.25)",
                  transition: "background 0.2s", whiteSpace: "nowrap"
                }}
              >
                {confirmEnd ? "⚠️ Confirmer ?" : "🏁 Terminer la partie"}
              </button>
            </div>

            {/* Pause/Resume Button */}
            <button
              onClick={handleTogglePause}
              style={{
                padding: "clamp(4px, 0.7vh, 10px) clamp(8px, 1.2vw, 18px)",
                fontSize: "clamp(0.55rem, 1.1vw, 0.9rem)",
                fontWeight: "bold",
                background: isPaused ? "#27ae60" : "#f39c12",
                color: "white", border: "none",
                borderRadius: "clamp(4px, 0.5vw, 8px)",
                cursor: "pointer", boxShadow: "0 4px 12px rgba(0,0,0,0.25)",
                transition: "background 0.2s", whiteSpace: "nowrap"
              }}
            >
              {isPaused ? "▶️ Reprendre" : "⏸️ Pause"}
            </button>

            {/* Info Button */}
            <button
              onClick={() => setShowInfo(true)}
              style={{
                width: "clamp(22px, 2.2vw, 32px)",
                height: "clamp(22px, 2.2vw, 32px)",
                borderRadius: "50%",
                background: "white",
                border: "2px solid #1e1e1e",
                boxShadow: "3px 3px 0 #1e1e1e",
                fontSize: "clamp(10px, 1.1vw, 16px)",
                cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0
              }}
            >
              ℹ️
            </button>
          </div>
        </>
      )}

      {showInfo && <InfoModal onClose={() => setShowInfo(false)} />}

      {teams.length > 0 ? (
        <div style={{
          width: "100%",
          height: isMobileView ? "100%" : "auto",
          maxWidth: isMobileView ? "none" : "1100px",
          marginTop: isMobileView ? "0" : "20px"
        }}>
          <Board teams={teams} showDebug={false} isMobileView={isMobileView} />
          {!isMobileView && <AnimatorQuestionDisplay gameCode={gameCode} />}
        </div>
      ) : (
        <div style={{ textAlign: "center", marginTop: "100px", color: "#888" }}>
          {isMobileView ? "Chargement du plateau..." : "Attente des joueurs..."}
        </div>
      )}
    </div>
  );
}