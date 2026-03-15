import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { socket } from '../../socket';
import Plateau from '../Board/Plateau';
import GameFlow from '../Question/GameFlow';
import GameEnd from '../Game/GameEnd';
import NoQuestionLeft from '../Question/Noquestionleft';
import ActionFeedback from '../Board/ActionFeedback';
import InfoModal from '../Board/InfoModal';

const MobileGame = () => {
  const { gameCode } = useParams();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState('board');
  const [ranking, setRanking] = useState(null);

  const [forcedCarteId, setForcedCarteId] = useState(null);
  const [forcedTheme, setForcedTheme] = useState(null);
  const [joueurId, setJoueurId] = useState(null);
  const [partieId, setPartieId] = useState(null);
  const [boostExhausted, setBoostExhausted] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [tour, setTour] = useState(1);
  const [actionFeedbacks, setActionFeedbacks] = useState([]);

  // true = une question est en attente de réponse (bouton ▶ visible)
  const [questionPending, setQuestionPending] = useState(false);

  const getLandscape = () => window.matchMedia('(orientation: landscape)').matches;
  const [isLandscape, setIsLandscape] = useState(getLandscape());

  useEffect(() => {
    const media = window.matchMedia('(orientation: landscape)');
    const handleOrientationChange = (e) => setIsLandscape(e.matches);
    setIsLandscape(media.matches);
    if (media.addEventListener) {
      media.addEventListener('change', handleOrientationChange);
    } else {
      media.addListener(handleOrientationChange);
    }
    return () => {
      if (media.removeEventListener) {
        media.removeEventListener('change', handleOrientationChange);
      } else {
        media.removeListener(handleOrientationChange);
      }
    };
  }, []);

  useEffect(() => {
    // 📩 Ouvrir question
    socket.on('open_gameflow', (data) => {
      if (!data?.ok) {
        if (data?.reason === "BOOST_EXHAUSTED") {
          setBoostExhausted(true);
          socket.emit('move_player', { gameCode, joueurId: data.joueurId || joueurId, steps: 1 });
        }
        return;
      }
      setForcedCarteId(data.caseNum);
      setForcedTheme(data.theme);
      setJoueurId(data.joueurId);
      setPartieId(data.partieId);
      setQuestionPending(true); // ✅ question en attente
      setViewMode('question');
    });

    // 🔙 retour plateau
    socket.on('back_to_board', () => {
      setViewMode('board');
    });

    // 🏁 FIN DE PARTIE
    socket.on('game_finished', (rankingData) => {
      setRanking(rankingData);
      setViewMode('end');
    });

    // Feedback réponse joueur
    socket.on('player_answered', (data) => {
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

    // Redirection quand l'animateur termine ou annule
    socket.on('game_ended', () => {
      setViewMode(prev => {
        if (prev === 'end') return prev;
        navigate('/join', { replace: true });
        return prev;
      });
    });

    return () => {
      socket.off('open_gameflow');
      socket.off('back_to_board');
      socket.off('game_finished');
      socket.off('game_ended');
      socket.off('player_answered');
    };
  }, [gameCode, navigate, joueurId]);

  const handleAnswered = (steps) => {
    if (joueurId) {
      setTimeout(() => {
        socket.emit('move_player', { gameCode, joueurId, steps });
      }, 600);
    } else {
      setTimeout(() => {
        socket.emit('move_player', { gameCode, joueurId: null, steps: 0 });
      }, 600);
    }

    setTimeout(() => {
      setViewMode('board');
      setForcedCarteId(null);
      setForcedTheme(null);
      setJoueurId(null);
      setPartieId(null);
      setQuestionPending(false); // ✅ question terminée, bouton ▶ disparaît
      setTour(t => t + 1);
    }, steps !== 0 ? 1500 : 1200);
  };

  // 🏆 écran de fin
  if (viewMode === 'end') {
    return <GameEnd ranking={ranking} isAnimator={false} />;
  }

  // ❓ écran question
  if (viewMode === 'question') {
    return (
      <div style={{
        position: 'fixed', inset: 0,
        width: '100vw', height: '100dvh',
        background: '#fff', overflow: 'hidden',
      }}>
        <GameFlow
          forcedCarteId={forcedCarteId}
          forcedTheme={forcedTheme}
          onAnswered={handleAnswered}
          onBack={() => setViewMode('board')} // ↩ dans QuestionChoice → retour plateau
          joueurId={joueurId}
          partieId={partieId}
          tour={tour}
        />
      </div>
    );
  }

  // 🎮 plateau
  return (
    <div
      className="mobile-game-screen"
      style={{
        position: 'fixed', inset: 0,
        width: '100vw', height: '100dvh',
        background: '#fff', overflow: 'hidden',
      }}
    >
      {!isLandscape ? (
        <div
          className="rotate-phone-message"
          style={{
            width: '100%', height: '100%',
            display: 'flex', flexDirection: 'column',
            justifyContent: 'center', alignItems: 'center',
            textAlign: 'center', padding: '24px',
            boxSizing: 'border-box', color: '#4D1D82', fontFamily: 'sans-serif',
          }}
        >
          <div style={{ fontSize: '54px', marginBottom: '16px' }}>📱↻</div>
          <h2 style={{ margin: 0, fontSize: '22px' }}>Tournez votre téléphone</h2>
          <p style={{ marginTop: '10px', color: '#666', fontSize: '15px' }}>
            Le plateau est optimisé pour l'affichage en mode paysage.
          </p>
          <div style={{ marginTop: '16px', fontSize: '12px', color: '#999' }}>
            Room: <strong style={{ color: '#4D1D82' }}>{gameCode}</strong>
          </div>
        </div>
      ) : (
        <div
          className="mobile-board-landscape"
          style={{
            position: 'relative', width: '100vw', height: '100dvh',
            overflow: 'hidden', background: '#fff',
          }}
        >
          <div style={{
            position: 'absolute', top: '8px', left: '10px', zIndex: 20,
            fontSize: '12px', color: '#999',
            background: 'rgba(255,255,255,0.92)',
            padding: '4px 8px', borderRadius: '8px',
          }}>
            Room: <strong style={{ color: '#4D1D82' }}>{gameCode}</strong>
          </div>

          {/* ℹ️ Bouton info — toujours visible */}
          <button
            onClick={() => setShowInfo(true)}
            style={{
              position: 'fixed',
              top: '8px', right: '10px',
              width: '32px', height: '32px',
              borderRadius: '50%',
              background: 'white',
              border: '2px solid #1e1e1e',
              boxShadow: '3px 3px 0 #1e1e1e',
              fontSize: '16px',
              cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              zIndex: 99999,
              transition: 'transform 0.15s',
              color: '#1e1e1e',
            }}
          >
            ℹ️
          </button>

          {/* ▶ Bouton retour à la question — visible uniquement si une question est en attente */}
          {questionPending && (
            <button
              onClick={() => setViewMode('question')}
              style={{
                position: 'fixed',
                top: '36px', left: '30px',
                width: '56px', height: '56px',
                borderRadius: '50%',
                background: '#4D1D82',
                border: '4px solid #1e1e1e',
                boxShadow: '5px 5px 0 #1e1e1e',
                fontSize: '26px',
                cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                zIndex: 99999,
                transition: 'transform 0.15s',
                color: 'white',
              }}
            >
              ▶
            </button>
          )}

          <div style={{
            width: '100%', height: '100%',
            display: 'flex', justifyContent: 'center', alignItems: 'center',
            overflow: 'hidden',
          }}>
            <Plateau isMobileView={true} />
          </div>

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

          {showInfo && <InfoModal onClose={() => setShowInfo(false)} />}

          {boostExhausted && (
            <NoQuestionLeft onClose={() => setBoostExhausted(false)} />
          )}
        </div>
      )}
    </div>
  );
};

export default MobileGame;
