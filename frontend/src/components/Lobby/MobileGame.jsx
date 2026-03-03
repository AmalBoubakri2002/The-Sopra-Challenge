import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { socket } from '../../socket';
import Plateau from '../Board/Plateau'; 
import GameFlow from '../Question/GameFlow'; 

const MobileGame = () => {
  const { gameCode } = useParams();

  const [viewMode, setViewMode] = useState('board');

  // ✅ Données envoyées par le serveur pour ouvrir GameFlow
  const [forcedCarteId, setForcedCarteId] = useState(null);
  const [forcedTheme, setForcedTheme] = useState(null);

  useEffect(() => {
    socket.on('open_gameflow', (data) => {
      if (!data?.ok) {
        alert(data?.message || "Impossible d'ouvrir la question.");
        return;
      }
      setForcedCarteId(data.carteId);
      setForcedTheme(data.theme);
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

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: '#FFFFFF', // Fond blanc pour l'unité visuelle
        overflow: 'hidden',
        position: 'fixed',
        inset: 0,
      }}
    >
      {viewMode === 'board' && (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
          }}
        >
          {/* Header simple et collé en haut */}
          <header
            style={{
              padding: '10px 15px',
              color: '#999',
              fontSize: '12px',
              background: '#fff',
              borderBottom: '1px solid #eee',
              flexShrink: 0,
            }}
          >
            Room:{' '}
            <span style={{ color: '#4D1D82', fontWeight: 'bold' }}>
              {gameCode}
            </span>
          </header>

          <main
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-start', // Aligne le plateau directement sous le code
              alignItems: 'center',
              padding: '0',
              overflowY: 'auto',
              overflowX: 'hidden',
            }}
          >
            <div
              style={{
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
              }}
            >
              <Plateau isMobileView={true} />

              {/* petit espace en bas */}
              <div style={{ height: '50px' }} />
            </div>
          </main>
        </div>
      )}

      {viewMode === 'question' && (
        <div style={{ flex: 1, width: '100%', height: '100%' }}>
          <GameFlow forcedCarteId={forcedCarteId} forcedTheme={forcedTheme} />
        </div>
      )}
    </div>
  );
};

export default MobileGame;