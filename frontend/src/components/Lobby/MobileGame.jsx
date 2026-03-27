import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { socket } from '../../socket';
import Plateau from '../Board/Plateau';
import GameFlow from '../Question/GameFlow';
import GameEnd from '../Game/GameEnd';
import NoQuestionLeft from '../Question/Noquestionleft';
import ActionFeedback from '../Board/ActionFeedback';
import InfoModal from '../Board/InfoModal';

const SPECTATOR_RESULT_DISPLAY_MS = 3200;

const MobileGame = () => {
  const { gameCode } = useParams();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState('board'); // 'board' | 'question' | 'end'
  const [ranking, setRanking] = useState(null);

  // --- Données communes ---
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

  // Clé pour forcer le remontage complet de GameFlow à chaque NOUVEAU tour
  // (ne change PAS lors d'un simple aller-retour plateau ↔ question)
  const [gameFlowKey, setGameFlowKey] = useState(0);

  // Écran courant dans GameFlow : null | 'choice' | 'question' | 'result' | 'waiting_question'
  const [gameFlowScreen, setGameFlowScreen] = useState(null);

  // true dès qu'un tour est en cours (GameFlow doit rester monté)
  const [tourEnCours, setTourEnCours] = useState(false);

  const [boostExhausted, setBoostExhausted] = useState(false);
  const [exhaustedReason, setExhaustedReason] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [tour, setTour] = useState(1);
  const [actionFeedbacks, setActionFeedbacks] = useState([]);

  const spectatorShowingResultRef = useRef(false);
  const spectatorResultTimerRef = useRef(null);
  const isSpectatorRef = useRef(false);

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

  // Retour DEFINITIF au plateau : efface tout l'état du tour
  const returnToBoard = () => {
    setViewMode('board');
    setTourEnCours(false);
    setIsSpectator(false);
    setActivePlayerName(null);
    setCurrentTurnPlayerName(null);
    setForcedCarteId(null);
    setSpectatorInitTheme(null);
    setSpectatorInitCarteId(null);
    setJoueurId(null);
    setPartieId(null);
    setGameFlowScreen(null);
    spectatorShowingResultRef.current = false;
    isSpectatorRef.current = false;
  };

  // Basculer vers le plateau SANS effacer les données du tour
  // → GameFlow reste monté, peut reprendre là où il en était
  const goToBoard = () => setViewMode('board');

  // Basculer vers la vue question SANS remonter GameFlow
  const goToQuestion = () => setViewMode('question');

  useEffect(() => {
    // 📩 Nouveau tour — reçu par TOUS
    socket.on('open_gameflow', (data) => {
      if (!data?.ok) {
        if (data?.reason === 'BOOST_EXHAUSTED') {
          setBoostExhausted(true);
          socket.emit('move_player', { gameCode, joueurId: data.joueurId || joueurId, steps: 1 });
        }
        return;
      }

      // Annuler timer résultat spectateur en cours
      if (spectatorResultTimerRef.current) {
        clearTimeout(spectatorResultTimerRef.current);
        spectatorResultTimerRef.current = null;
      }
      spectatorShowingResultRef.current = false;

      const isActivePlayer = socket.id === data.activePlayerSocketId;

      // Nouveau tour → on force le remontage de GameFlow avec une nouvelle clé
      setGameFlowKey(k => k + 1);
      setIsSpectator(!isActivePlayer);
      isSpectatorRef.current = !isActivePlayer;
      setTourEnCours(true); // tour actif pour tout le monde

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

    // 📊 player_answered
    socket.on('player_answered', (data) => {
      if (data.steps > 0) {
        const feedbackId = `${data.joueurId}-${data.timestamp}`;
        setActionFeedbacks(prev => [...prev, {
          id: feedbackId,
          playerName: data.playerName,
          steps: data.steps,
          playerColor: data.playerColor,
        }]);
      }

      if (isSpectatorRef.current) {
        spectatorShowingResultRef.current = true;
        spectatorResultTimerRef.current = setTimeout(() => {
          spectatorShowingResultRef.current = false;
          spectatorResultTimerRef.current = null;
          returnToBoard();
        }, SPECTATOR_RESULT_DISPLAY_MS);
      }
    });

    // ⏸️ Pause / Reprise
    socket.on('pause_status_changed', (data) => {
      setIsPaused(data.isPaused);
    });

    // 🔙 back_to_board
    socket.on('back_to_board', () => {
      if (spectatorShowingResultRef.current) return;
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
      socket.off('pause_status_changed');
      if (spectatorResultTimerRef.current) clearTimeout(spectatorResultTimerRef.current);
    };
  }, [gameCode, navigate, joueurId]);

  // Joueur actif finit → move + retour plateau définitif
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

  // Bouton de navigation pendant un tour :
  // - Sur le PLATEAU : bouton ▶ violet toujours visible (pour revenir à la carte/question)
  // - Sur la vue QUESTION, écran CHOICE uniquement : bouton ↩ blanc (pour voir le plateau)
  //   → n'apparaît PAS sur la question ni le résultat
  const showBackOnQuestion = viewMode === 'question' && gameFlowScreen === 'choice';
  const toggleButton = tourEnCours ? (
    viewMode === 'board' ? (
      // Plateau → bouton ▶ pour revoir la carte/question
      <button
        onClick={goToQuestion}
        style={{
          position: 'fixed', top: '36px', left: '10px',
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
    ) : showBackOnQuestion ? (
      // Choix de niveau → bouton ↩ pour voir le plateau
      <button
        onClick={goToBoard}
        style={{
          position: 'fixed', top: '10px', left: '10px',
          width: '46px', height: '46px', borderRadius: '50%',
          background: 'white', border: '3px solid #1e1e1e',
          boxShadow: '4px 4px 0 #1e1e1e', fontSize: '22px',
          cursor: 'pointer', display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          zIndex: 99999, color: '#1e1e1e',
        }}
      >
        ↩
      </button>
    ) : null
  ) : null;

  return (
    <div
      style={{
        position: 'fixed', inset: 0,
        width: '100vw', height: '100dvh',
        overflow: 'hidden',
      }}
    >
      {/* ───── VUE QUESTION (GameFlow) ───── */}
      {/* Rendu via display pour ne JAMAIS démonter GameFlow en cours de tour */}
      {tourEnCours && (
        <div
          style={{
            position: 'fixed', inset: 0,
            width: '100vw', height: '100dvh',
            background: '#1a0533', overflow: 'hidden',
            display: viewMode === 'question' ? 'block' : 'none',
            zIndex: viewMode === 'question' ? 10 : -1,
          }}
        >
          <GameFlow
            key={gameFlowKey}
            // Joueur actif
            forcedCarteId={isSpectator ? null : forcedCarteId}
            onAnswered={isSpectator ? undefined : handleAnswered}
            onBack={goToBoard}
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
            onScreenChange={setGameFlowScreen}
          />
          {/* Bouton "Voir le plateau" visible sur la vue question pour tous */}
          {toggleButton}
        </div>
      )}

      {/* ───── VUE PLATEAU ───── */}
      <div
        className="mobile-game-screen"
        style={{
          position: 'fixed', inset: 0,
          width: '100vw', height: '100dvh',
          background: '#fff', overflow: 'hidden',
          display: viewMode === 'board' ? 'block' : 'none',
          zIndex: viewMode === 'board' ? 10 : -1,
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

            {/* Bouton "Retour question" sur le plateau — visible pour TOUS si tour en cours */}
            {toggleButton}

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

      {/* ⏸️ OVERLAY PAUSE — visible par tous, couvre plateau ET vue question */}
      {isPaused && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 999999,
          background: 'rgba(0, 0, 0, 0.72)',
          backdropFilter: 'blur(4px)',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          gap: 'clamp(12px, 3vh, 24px)',
          pointerEvents: 'none',
        }}>
          <div style={{
            fontSize: 'clamp(3.5rem, 18vw, 7rem)',
            lineHeight: 1,
            animation: 'mobilePausePulse 1.8s ease-in-out infinite',
          }}>⏸️</div>
          <div style={{
            fontSize: 'clamp(1.6rem, 7vw, 3rem)',
            fontWeight: 900,
            color: 'white',
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            textShadow: '0 4px 20px rgba(0,0,0,0.7)',
            textAlign: 'center',
          }}>Jeu en pause</div>
          <div style={{
            fontSize: 'clamp(0.75rem, 3vw, 1rem)',
            color: 'rgba(255,255,255,0.55)',
            fontWeight: 600,
            letterSpacing: '0.05em',
            textAlign: 'center',
            padding: '0 24px',
          }}>En attente de l'animateur…</div>
          <style>{`
            @keyframes mobilePausePulse {
              0%, 100% { transform: scale(1);    opacity: 1; }
              50%       { transform: scale(1.1);  opacity: 0.7; }
            }
          `}</style>
        </div>
      )}
    </div>
  );
};

export default MobileGame;