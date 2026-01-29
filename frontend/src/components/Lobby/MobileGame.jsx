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
        <>
          {/* Conteneur principal avec Scroll Autonome */}
          <div style={{ 
            flex: 1, 
            overflowY: 'auto', // Scroll vertical si le contenu est long
            overflowX: 'hidden',
            WebkitOverflowScrolling: 'touch',
            padding: '10px'
          }}>
            
            {/* Wrapper de Plateau : S'adapte à la largeur de l'écran */}
            <div style={{
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center'
            }}>
                {/* On force le plateau à prendre 100% de la largeur mobile sans scale fixe */}
                <div style={{ 
                  width: '100%', 
                  maxWidth: '500px', // Largeur max pour garder la lisibilité sur mobile
                  margin: '0 auto'
                }}>
                  <Plateau isMobileView={true} />
                </div>

                {/* Espace vide pour que le footer ne cache pas le bas du plateau */}
                <div style={{ height: '100px' }}></div>
            </div>
          </div>
          
          {/* Footer fixe en bas */}
          <div style={{
              position: 'fixed',
              bottom: 0,
              width: '100%',
              background: 'linear-gradient(135deg, #4D1D82 0%, #2a0a4d 100%)',
              color: 'white',
              padding: '15px 0',
              textAlign: 'center',
              boxShadow: '0 -10px 25px rgba(0,0,0,0.15)',
              borderTop: '3px solid #ef7d00',
              zIndex: 1000
          }}>
              <strong style={{ fontSize: '1rem' }}>SOPRA CHALLENGE</strong>
              <div style={{ fontSize: '0.8rem', opacity: 0.9 }}>Session : {gameCode}</div>
          </div>
        </>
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