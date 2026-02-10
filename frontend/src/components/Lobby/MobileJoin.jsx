import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { socket } from '../../socket';
import PawnSelection from './PawnSelection';
import "../../styles/Lobby/MobileJoin.css";

const MobileJoin = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [takenColors, setTakenColors] = useState([]);
  const [takenNicknames, setTakenNicknames] = useState([]); // Liste des noms pris

  const [formData, setFormData] = useState({
    gameCode: '',
    nickname: '',
    avatarColor: ''
  });

  useEffect(() => {
    const codeFromUrl = searchParams.get('code');
    if (codeFromUrl) {
      setFormData(prev => ({ ...prev, gameCode: codeFromUrl }));
      setStep(2);
      socket.emit('check_room_availability', codeFromUrl);
    }

    // ÉCOUTEURS
    socket.on('join_success', () => setStep(3));
    
    socket.on('error_message', (msg) => alert("Erreur : " + msg));

    // Réception infos initiales
    socket.on('room_info_update', (data) => {
        if (data.takenColors) setTakenColors(data.takenColors);
        if (data.takenNicknames) setTakenNicknames(data.takenNicknames);
    });
    
    // Réception mises à jour temps réel
    socket.on('room_taken_update', (data) => {
        if (data.takenColors) setTakenColors(data.takenColors);
        if (data.takenNicknames) setTakenNicknames(data.takenNicknames);
    });

    // Fallback ancien event (au cas où)
    socket.on('room_taken_colors_update', (colors) => setTakenColors(colors));

    socket.on('game_started', (data) => {
      navigate(`/mobile/game/${data.gameCode}`, {
        state: {
          gameCode: data.gameCode,
          nickname: formData.nickname,
          avatarColor: formData.avatarColor
        }
      });
    });

    return () => {
      socket.off('join_success');
      socket.off('error_message');
      socket.off('game_started');
      socket.off('room_info_update');
      socket.off('room_taken_update');
      socket.off('room_taken_colors_update');
    };
  }, [searchParams, navigate, formData.nickname, formData.avatarColor]);

  const handleEnterCode = () => {
    if (formData.gameCode.length >= 4) {
      setStep(2);
      socket.emit('check_room_availability', formData.gameCode);
    } else {
      alert("Le code est trop court.");
    }
  };

  const handleJoinGame = () => {
    if (isNicknameTaken) {
        alert("Ce pseudo est déjà pris, choisis-en un autre !");
        return;
    }
    
    if (formData.nickname && formData.avatarColor) {
      socket.emit('join_room', {
        gameCode: formData.gameCode,
        nickname: formData.nickname,
        avatarColor: formData.avatarColor
      });
    }
  };

  // Vérification pseudo localement
  const isNicknameTaken = takenNicknames.some(
    name => name.toLowerCase() === formData.nickname.trim().toLowerCase()
  );

  return (
    <div className="mobile-container">
      <div className="decor sunburst-top-right"></div>
      <div className="decor spikes-bottom-left"></div>
      <div className="decor triangle-top-left"></div>
      <div className="decor center-triangle"></div>

      <header className="mobile-header">
        <h1>THE SOPRA CHALLENGE</h1>
      </header>

      {/* ÉTAPE 1 */}
      {step === 1 && (
        <div className="step-box fade-in">
          <label className="input-label">CODE DE LA PARTIE</label>
          <input
            type="text"
            className="game-input pill-shape"
            placeholder="EX: 3DGT4H"
            value={formData.gameCode}
            onChange={(e) => setFormData({...formData, gameCode: e.target.value.toUpperCase()})}
          />
          <button className="action-btn" onClick={handleEnterCode}>VALIDER</button>
        </div>
      )}

      {/* ÉTAPE 2 */}
      {step === 2 && (
        <div className="step-box fade-in" style={{ width: '100%', height: '100%' }}>
          
          <PawnSelection
            playerName={formData.nickname || "JOUEUR"}
            selectedColor={formData.avatarColor}
            onSelect={(color) => setFormData({...formData, avatarColor: color})}
            takenColors={takenColors}
          />

          <div style={{ marginTop: '20px', width: '100%', maxWidth: '300px', zIndex: 20 }}>
             <input
                type="text"
                className="game-input pill-shape"
                placeholder="TON PSEUDO"
                maxLength={12}
                value={formData.nickname}
                onChange={(e) => setFormData({...formData, nickname: e.target.value})}
                style={{ 
                    textAlign: 'center', 
                    // Bordure rouge si pris
                    border: isNicknameTaken ? '4px solid red' : '2px solid #000',
                    color: isNicknameTaken ? 'red' : 'black'
                }}
              />
              {isNicknameTaken && (
                  <div style={{ color: 'white', fontWeight: 'bold', backgroundColor: 'red', padding: '5px', borderRadius: '5px', marginBottom: '10px' }}>
                      PSEUDO DÉJÀ PRIS
                  </div>
              )}
          </div>

          <button
            className="action-btn join-btn"
            onClick={handleJoinGame}
            disabled={!formData.nickname || !formData.avatarColor || isNicknameTaken}
            style={{ 
                position: 'relative', 
                zIndex: 20, 
                marginTop: '15px',
                opacity: (!formData.nickname || !formData.avatarColor || isNicknameTaken) ? 0.5 : 1
            }}
          >
            C'EST PARTI !
          </button>
        </div>
      )}

      {/* ÉTAPE 3 */}
      {step === 3 && (
        <div className="step-box fade-in" style={{ textAlign: "center", color: "white" }}>
            <h2 style={{ fontSize: "2rem", textTransform: "uppercase" }}>Bienvenue {formData.nickname} !</h2>
            <p style={{ fontSize: "1.2rem", marginBottom: "30px" }}>Connecté à la salle <strong>{formData.gameCode}</strong>.</p>
            <div className="loading-spinner"></div>
            <p>En attente de l'animateur...</p>
            <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
        </div>
      )}
    </div>
  );
};

export default MobileJoin;