import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { socket } from '../../socket';
import Plateau from '../Board/Plateau';
import GameFlow from '../Question/GameFlow';
import GameEnd from '../Game/GameEnd';
import NoQuestionLeft from '../Question/Noquestionleft';
import ActionFeedback from '../Board/ActionFeedback';
import InfoModal from '../Board/InfoModal';

const SPECTATOR_RESULT_DISPLAY_MS = 3200; // temps d'affichage du résultat pour le spectateur

const MobileGame = () => {
  const { gameCode } = useParams();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState('board');
  const [ranking, setRanking] = useState(null);

  // --- Données commune ---
  const [isSpectator, setIsSpectator] = useState(false);
  const [activePlayerName, setActivePlayerName] = useState(null);
  const [currentTurnPlayerName, setCurrentTurnPlayerName] = useState(null);

  // --- Joueur actif ---
  const [forcedCarteId, setForcedCarteId] = useState(null);
  const [joueurId, setJoueurId] = useState(null);
  const [partieId, setPartieId] = useState(null);

  // --- Spectateur ---
  const [spectatorInitTheme, setSpectatorInitTheme] = useState(null);
  const [spectatorInitCarteId, setSpectatorInitCarteId] = useState(null);
  const [spectatorInitPartieId, setSpectatorInitPartieId] = useState(null);
  const [spectatorIsBoost, setSpectatorIsBoost] = useState(false);

  // Clé pour forcer le remontage complet de GameFlow à chaque nouveau tour
  const [gameFlowKey, setGameFlowKey] = useState(0);

  const [boostExhausted, setBoostExhausted] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [tour, setTour] = useState(1);
  const [actionFeedbacks, setActionFeedbacks] = useState([]);
  const [questionPending, setQuestionPending] = useState(false);

  // Ref pour tracker si le spectateur est en train de voir un résultat
  const spectatorShowingResultRef = useRef(false);
  const spectatorResultTimerRef = useRef(null);
  const isSpectatorRef = useRef(false); // miroir de isSpectator pour les callbacks async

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

  const returnToBoard = () => {
    setViewMode('board');
    setIsSpectator(false);
    setActivePlayerName(null);
    setCurrentTurnPlayerName(null);
    setQuestionPending(false);
    setForcedCarteId(null);
    setSpectatorInitTheme(null);
    setSpectatorInitCarteId(null);
    setJoueurId(null);
    setPartieId(null);
    spectatorShowingResultRef.current = false;
    isSpectatorRef.current = false;
  };

  useEffect(() => {
    // 📩 Nouveau tour — reçu par TOUS
    socket.on('open_gameflow', (data) => {
      if (!data?.ok) {
        if (data?.reason === "BOOST_EXHAUSTED") {
          setBoostExhausted(true);
          socket.emit('move_player', { gameCode, joueurId: data.joueurId || joueurId, steps: 1 });
        }
        return;
      }

      // Annuler tout timer résultat spectateur en cours (nouveau tour qui arrive)
      if (spectatorResultTimerRef.current) {
        clearTimeout(spectatorResultTimerRef.current);
        spectatorResultTimerRef.current = null;
      }
      spectatorShowingResultRef.current = false;

      const isActivePlayer = socket.id === data.activePlayerSocketId;

      // Forcer remontage complet de GameFlow → repart de zéro
      setGameFlowKey(k => k + 1);
      setIsSpectator(!isActivePlayer);
      isSpectatorRef.current = !isActivePlayer;
      setQuestionPending(true);

      const myName = sessionStorage.getItem('playerNickname') || sessionStorage.getItem('nickname') || '';
      const name = isActivePlayer ? myName : (data.activePlayerName || null);
      setActivePlayerName(name);
      setCurrentTurnPlayerName(name);

      if (isActivePlayer) {
        setForcedCarteId(data.caseNum);
        setJoueurId(data.joueurId);
        setPartieId(data.partieId);
        setSpectatorInitTheme(null);
        setSpectatorInitCarteId(null);
        setSpectatorInitPartieId(null);
        setSpectatorIsBoost(false);
      } else {
        // Spectateur : données directement depuis open_gameflow
        setSpectatorInitTheme(data.theme);
        setSpectatorInitCarteId(data.carteId);
        setSpectatorInitPartieId(data.partieId);
        setSpectatorIsBoost(data.theme?.id === 6);
        setJoueurId(data.joueurId);
        setPartieId(data.partieId);
        setForcedCarteId(null);
      }

      setViewMode('question');
    });

    // 📊 player_answered : spectateur va voir le résultat pendant 3s
    socket.on('player_answered', (data) => {
      // Feedback plateau
      if (data.steps > 0) {
        const feedbackId = `${data.joueurId}-${data.timestamp}`;
        setActionFeedbacks(prev => [...prev, {
          id: feedbackId,
          playerName: data.playerName,
          steps: data.steps,
          playerColor: data.playerColor
        }]);
      }

      // Si c'est le spectateur → programmer retour plateau après affichage résultat
      if (isSpectatorRef.current) {
        spectatorShowingResultRef.current = true;
        spectatorResultTimerRef.current = setTimeout(() => {
          spectatorShowingResultRef.current = false;
          spectatorResultTimerRef.current = null;
          returnToBoard();
        }, SPECTATOR_RESULT_DISPLAY_MS);
      }
    });

    // 🔙 back_to_board : émis par le serveur quand le joueur actif a fini
    socket.on('back_to_board', () => {
      if (spectatorShowingResultRef.current) {
        // Spectateur en train de voir le résultat → on laisse son timer finir
        return;
      }
      // Joueur actif ou spectateur sans résultat à afficher → retour immédiat
      if (spectatorResultTimerRef.current) {
        clearTimeout(spectatorResultTimerRef.current);
        spectatorResultTimerRef.current = null;
      }
      returnToBoard();
    });

    // 🏁 Fin de partie
    socket.on('game_finished', (rankingData) => {
      if (spectatorResultTimerRef.current) {
        clearTimeout(spectatorResultTimerRef.current);
        spectatorResultTimerRef.current = null;
      }
      setRanking(rankingData);
      setViewMode('end');
    });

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
      if (spectatorResultTimerRef.current) {
        clearTimeout(spectatorResultTimerRef.current);
      }
    };
  }, [gameCode, navigate, joueurId]);

  // Joueur actif finit → move + retour plateau
  const handleAnswered = (steps) => {
    const currentJoueurId = joueurId;
    if (currentJoueurId) {
      setTimeout(() => {
        socket.emit('move_player', { gameCode, joueurId: currentJoueurId, steps });
      }, 600);
    }

    setTimeout(() => {
      returnToBoard();
      setTour(t => t + 1);
    }, steps !== 0 ? 1500 : 1200);
  };

  // 🏆 Fin
  if (viewMode === 'end') {
    return <GameEnd ranking={ranking} isAnimator={false} />;
  }

  // ❓ Question (joueur actif ou spectateur)
  if (viewMode === 'question') {
    return (
      <div style={{
        position: 'fixed', inset: 0,
        width: '100vw', height: '100dvh',
        background: '#1a0533', overflow: 'hidden',
      }}>
        <GameFlow
          key={gameFlowKey}
          // Joueur actif
          forcedCarteId={isSpectator ? null : forcedCarteId}
          onAnswered={isSpectator ? undefined : handleAnswered}
          onBack={() => returnToBoard()}
          joueurId={isSpectator ? null : joueurId}
          joueurNom={!isSpectator ? (sessionStorage.getItem('playerNickname') || '') : undefined}
          partieId={isSpectator ? null : partieId}
          tour={tour}
          // Spectateur
          isSpectator={isSpectator}
          spectatorInitTheme={isSpectator ? spectatorInitTheme : null}
          spectatorInitCarteId={isSpectator ? spectatorInitCarteId : null}
          spectatorInitPartieId={isSpectator ? spectatorInitPartieId : null}
          spectatorIsBoost={isSpectator ? spectatorIsBoost : false}
          // Commun
          activePlayerName={activePlayerName}
        />
      </div>
    );
  }

  // 🎮 Plateau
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

          {currentTurnPlayerName && (
            <div style={{
              position: 'fixed', top: '8px', left: '50%',
              transform: 'translateX(-50%)', zIndex: 9999,
              background: 'rgba(77,29,130,0.92)', color: 'white',
              padding: '5px 14px', borderRadius: '20px',
              fontSize: '12px', fontWeight: 'bold',
              whiteSpace: 'nowrap',
              boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
              pointerEvents: 'none',
            }}>
              🎯 Tour de : {currentTurnPlayerName}
            </div>
          )}

          <button
            onClick={() => setShowInfo(true)}
            style={{
              position: 'fixed', top: '8px', right: '10px',
              width: '32px', height: '32px', borderRadius: '50%',
              background: 'white', border: '2px solid #1e1e1e',
              boxShadow: '3px 3px 0 #1e1e1e', fontSize: '16px',
              cursor: 'pointer', display: 'flex',
              alignItems: 'center', justifyContent: 'center',
              zIndex: 99999, color: '#1e1e1e',
            }}
          >
            ℹ️
          </button>

          {questionPending && (
            <button
              onClick={() => setViewMode('question')}
              style={{
                position: 'fixed', top: '36px', left: '30px',
                width: '56px', height: '56px', borderRadius: '50%',
                background: '#4D1D82', border: '4px solid #1e1e1e',
                boxShadow: '5px 5px 0 #1e1e1e', fontSize: '26px',
                cursor: 'pointer', display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                zIndex: 99999, color: 'white',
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
