import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import { socket } from '../../socket';
import "../../styles/Lobby/GameLobby.css";

const GameLobby = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const maxPlayers = location.state?.maxPlayers || 4;
  const roomId = location.state?.roomId || "----";
  const managerId = location.state?.managerId || Number(sessionStorage.getItem('managerId'));
  const managerName = location.state?.managerName || sessionStorage.getItem('managerName');

  const joinUrl = `${window.location.protocol}//${window.location.hostname}:5173/join`;
  const qrValue = `${joinUrl}?code=${roomId}`;

  const [players, setPlayers] = useState([]);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const PLAYERS_PER_PAGE = 5;
  const [currentPage, setCurrentPage] = useState(0);

  const colorStyles = {
    vert: '#2ecc71',
    bleu: '#3498db',
    rouge: '#cf022b',
    jaune: '#f1c40f',
    violet: '#8b1d82'
  };

  const handleCancelGame = () => {
    if (!confirmCancel) {
      setConfirmCancel(true);
      return;
    }
    socket.emit('cancel_game', roomId);
  };

  useEffect(() => {
    socket.on('update_player_list', (updatedPlayers) => {
      setPlayers(updatedPlayers);
    });

    socket.on('game_started', (data) => {
      navigate(`/plateau/${data.gameCode}`, { state: { players: data.players, managerId, managerName } });
    });

    socket.on('game_cancelled', () => {
      navigate('/create', { replace: true, state: { managerId, managerName } });
    });

    return () => {
      socket.off('update_player_list');
      socket.off('game_started');
      socket.off('game_cancelled');
    };
  }, [navigate, managerId, managerName]);

  // ✅ Nouvelle condition : le lobby est plein uniquement si on a atteint maxPlayers
  const isLobbyFull = players.length === maxPlayers;

  const handleStartGame = () => {
    if (isLobbyFull) {
      socket.emit('start_game', roomId); 
    } else {
      alert(`Il faut que les ${maxPlayers} joueurs soient connectés pour lancer la partie !`);
    }
  };

  const currentPlayers = players.slice(
    currentPage * PLAYERS_PER_PAGE,
    (currentPage + 1) * PLAYERS_PER_PAGE
  );

  const slotsOnThisPage = Math.min(PLAYERS_PER_PAGE, maxPlayers - (currentPage * PLAYERS_PER_PAGE));
  const emptySlotsCount = Math.max(0, slotsOnThisPage - currentPlayers.length);

  return (
    <div className="lobby-container">
      <div className="corner-decoration top-left"></div>
      <div className="corner-decoration bottom-right"></div>

      <header className="lobby-header">
        <h1>THE SOPRA CHALLENGE</h1>
      </header>

      <div className="lobby-card">
        <h2 className="room-title">ROOM #{roomId}</h2>

        <div className="lobby-grid">
          {/* COLONNE GAUCHE : Codes */}
          <div className="info-column">
            <div className="info-block">
              <span className="info-label">CODE</span>
              <div className="code-box">{roomId}</div>
            </div>

            <div className="info-block">
              <span className="info-label">QR CODE</span>
              <div className="qr-wrapper">
                <QRCodeCanvas
                  value={qrValue}
                  size={180}
                  level={"H"}
                  bgColor={"#ffffff"}
                  fgColor={"#000000"}
                  includeMargin={true}
                />
              </div>
            </div>
          </div>

          {/* COLONNE DROITE : Liste des joueurs */}
          <div className="players-column">
            <div className="players-header">
              <span>JOUEURS CONNECTÉS</span>
              <span className="counter">{players.length}/{maxPlayers}</span>
            </div>
            
            <div className="players-list">
                {currentPlayers.map((player, index) => (
                  <div key={`${player.id}-${index}`} className="player-row">
                    <span className="player-number">
                      Joueur {currentPage * PLAYERS_PER_PAGE + index + 1}
                    </span>
                    
                    {/* ✅ 2. Utilisation du dictionnaire ici */}
                    <strong
                        className="player-name"
                        style={{ 
                            color: colorStyles[player.color] || '#ef7d00' // Fallback orange si inconnu
                        }}
                    >
                      {player.name}
                    </strong>
                  </div>
                ))}

              {/* Places vides */}
              {[...Array(emptySlotsCount)].map((_, i) => (
                <div key={`empty-${i}`} className="player-row empty">
                  <span className="player-number">
                    Joueur {players.length + i + 1}
                  </span>
                  <span className="dots">En attente...</span>
                </div>
              ))}
            </div>

             <div style={{ marginTop: "20px", display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
                <button
                    onClick={handleStartGame}
                    style={{
                        padding: "15px 40px",
                        fontSize: "1.2rem",
                        fontWeight: "bold",
                        color: "white",
                        background: isLobbyFull ? "#E91E63" : "#ccc",
                        border: "none",
                        borderRadius: "50px",
                        cursor: isLobbyFull ? "pointer" : "not-allowed",
                        boxShadow: "0 4px 10px rgba(0,0,0,0.3)"
                    }}
                    disabled={!isLobbyFull}
                >
                  LANCER LA PARTIE 🚀
                </button>

                {/* Bouton annuler la partie */}
                <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                  <button
                    onClick={handleCancelGame}
                    style={{
                      padding: "10px 28px",
                      fontSize: "0.9rem",
                      fontWeight: "bold",
                      color: "white",
                      background: confirmCancel ? "#c0392b" : "#e74c3c",
                      border: "none",
                      borderRadius: "50px",
                      cursor: "pointer",
                      boxShadow: "0 3px 8px rgba(0,0,0,0.2)"
                    }}
                  >
                    {confirmCancel ? "⚠️ Confirmer l'annulation ?" : "❌ Annuler la partie"}
                  </button>
                  {confirmCancel && (
                    <button
                      onClick={() => setConfirmCancel(false)}
                      style={{
                        padding: "10px 20px",
                        fontSize: "0.9rem",
                        fontWeight: "bold",
                        background: "#95a5a6",
                        color: "white",
                        border: "none",
                        borderRadius: "50px",
                        cursor: "pointer"
                      }}
                    >
                      Retour
                    </button>
                  )}
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GameLobby;