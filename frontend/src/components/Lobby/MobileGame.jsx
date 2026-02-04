// src/components/Game/MobileGame.jsx
import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { socket } from '../../socket';
import Plateau from '../Board/Plateau'; 
import GameFlow from '../Question/GameFlow'; 

const MobileGame = () => {
  const { gameCode } = useParams();
  const [viewMode, setViewMode] = useState('board');

  useEffect(() => {
    socket.on('your_turn_to_answer', () => setViewMode('question'));
    socket.on('back_to_board', () => setViewMode('board'));

    return () => {
      socket.off('your_turn_to_answer');
      socket.off('back_to_board');
    };
  }, []);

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
          overflow: 'auto', // Active le scroll horizontal et vertical
          WebkitOverflowScrolling: 'touch',
        }}>
          
          {/* ZONE SCROLLABLE : 200% de largeur pour permettre le centrage du plateau */}
          <div style={{
              width: '90%', 
              minHeight: '100%',
              display: 'flex',
              flexDirection: 'column',
              position: 'relative'
          }}>
              
              {/* 1. BADGE ROOM : Aligné au bord gauche du scroll */}
              <div style={{ 
                padding: '20px 0 10px 20px', 
                color: "#999", 
                fontSize: "12px",
                textAlign: 'left'
              }}>
                Room: <span style={{color: "#4D1D82", fontWeight: "bold"}}>{gameCode}</span>
              </div>

              {/* 2. ZONE PLATEAU : Centrée par rapport aux 200% */}
              <div style={{ 
                flex: 1,
                display: 'flex',
                justifyContent: 'center', // FORCE LE PLATEAU AU CENTRE
                alignItems: 'flex-start',
                width: '110%'
              }}>
                {/* On limite la largeur du plateau pour qu'il ne s'étale pas trop */}
                <div style={{ width: '100%', maxWidth: '1000px', padding: '0 50px' }}>
                  <Plateau isMobileView={true} />
                </div>
              </div>

              {/* Espace vide pour le confort de scroll en bas */}
              <div style={{ height: '100px' }}></div>
          </div>
        </div>
      )}

      {viewMode === 'question' && (
        <div style={{ flex: 1, width: '100%', height: '100%' }}>
          <GameFlow />
        </div>
      )}
    </div>
  );
};

export default MobileGame;