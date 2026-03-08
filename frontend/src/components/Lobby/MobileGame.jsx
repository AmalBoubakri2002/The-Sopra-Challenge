import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { socket } from '../../socket';
import Plateau from '../Board/Plateau'; 
import GameFlow from '../Question/GameFlow'; 

const MobileGame = () => {
  const { gameCode } = useParams();
  const [viewMode, setViewMode] = useState('board');
  const [forcedCarteId, setForcedCarteId] = useState(null);
  const [forcedTheme, setForcedTheme] = useState(null);
  const [joueurId, setJoueurId] = useState(null); // ← ajout

  useEffect(() => {
    socket.on('open_gameflow', (data) => {
      if (!data?.ok) {
        alert(data?.message || "Impossible d'ouvrir la question.");
        return;
      }
      setForcedCarteId(data.caseNum);
      setForcedTheme(data.theme);
      setJoueurId(data.joueurId); // ← ajout
      setViewMode('question');
    });

    socket.on('back_to_board', () => {
      setViewMode('board');
      setForcedCarteId(null);
      setForcedTheme(null);
    });

    return () => {
      socket.off('open_gameflow');
      socket.off('back_to_board');
    };
  }, []);

  // ← fonction qui reçoit les cases et émet move_player
  const handleAnswered = (steps) => {
    if (steps > 0) {
      socket.emit("move_player", { gameCode, joueurId, steps });
    }
    setViewMode('board');
    setForcedCarteId(null);
    setForcedTheme(null);
  };

  return (
    <div style={{ 
      width: '100vw', 
      height: '100vh', 
      display: 'flex',
      flexDirection: 'column',
      background: '#F5F5F5',
      overflow: 'hidden' 
    }}>
      
      {viewMode === 'board' && (
        <div style={{ 
          flex: 1, 
          overflow: 'auto',
          WebkitOverflowScrolling: 'touch',
        }}>
          <div style={{
            width: '90%', 
            minHeight: '100%',
            display: 'flex',
            flexDirection: 'column',
            position: 'relative'
          }}>
            <div style={{ 
              padding: '20px 0 10px 20px', 
              color: "#999", 
              fontSize: "12px",
              textAlign: 'left'
            }}>
              Room: <span style={{color: "#4D1D82", fontWeight: "bold"}}>{gameCode}</span>
            </div>

            <div style={{ 
              flex: 1,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'flex-start',
              width: '110%'
            }}>
              <div style={{ width: '100%', maxWidth: '1000px', padding: '0 50px' }}>
                <Plateau isMobileView={true} />
              </div>
            </div>

            <div style={{ height: '100px' }}></div>
          </div>
        </div>
      )}

      {viewMode === 'question' && (
        <div style={{ flex: 1, width: '100%', height: '100%' }}>
          <GameFlow 
            forcedCarteId={forcedCarteId} 
            forcedTheme={forcedTheme}
            onAnswered={handleAnswered} // ← ajout
          />
        </div>
      )}
    </div>
  );
};

export default MobileGame;