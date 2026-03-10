import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { socket } from '../../socket';
import "../../styles/Lobby/CreateGame.css";

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const CreateGame = () => {
  const navigate = useNavigate();

  // Manager identifié à l'étape précédente — lu depuis sessionStorage (résiste au refresh)
  const managerId = Number(sessionStorage.getItem('managerId'));
  const managerName = sessionStorage.getItem('managerName');

  // Redirection vers le login si l'animateur arrive sans s'être identifié
  useEffect(() => {
    if (!managerId) {
      navigate('/', { replace: true });
    }
  }, [managerId, navigate]);

  // Nombre de joueurs
  const [playerCount, setPlayerCount] = useState(4);
  const minPlayers = 2;
  const maxPlayers = 5;

  // Formulaire contexte
  const [contexteNom, setContexteNom] = useState('');
  const [contexteLieu, setContexteLieu] = useState('');
  const [contexteDesc, setContexteDesc] = useState('');
  const [contexteError, setContexteError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async () => {
    setContexteError('');

    if (!contexteNom.trim()) {
      setContexteError('Le nom du contexte est obligatoire.');
      return;
    }

    if (!contexteLieu.trim()) {
      setContexteError('Le lieu du contexte est obligatoire.');
      return;
    }

    setSubmitting(true);

    try {
      // 1️⃣ Créer le contexte en base via l'API REST
      const res = await fetch(`${API_URL}/contexte`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nom: contexteNom.trim(),
          lieu: contexteLieu.trim(),
          description: contexteDesc.trim()
        })
      });

      if (!res.ok) {
        const err = await res.json();
        setContexteError(err.error || 'Erreur lors de la création du contexte.');
        setSubmitting(false);
        return;
      }

      const contexte = await res.json();

      // 2️⃣ Créer la salle avec l'id du contexte et du manager
      socket.emit('create_room', {
        maxPlayers: playerCount,
        contexteId: contexte.id,
        managerId: managerId
      });

    } catch {
      setContexteError('Impossible de contacter le serveur.');
      setSubmitting(false);
    }
  };

  useEffect(() => {
    const onRoomCreated = (data) => {
      navigate('/lobby', {
        state: {
          roomId: data.roomId,
          maxPlayers: playerCount,
          contexteId: data.contexteId,
          managerId: managerId,
          managerName: managerName
        }
      });
    };

    socket.on('room_created', onRoomCreated);
    return () => { socket.off('room_created', onRoomCreated); };
  }, [navigate, playerCount, managerId, managerName]);

  const increase = () => { if (playerCount < maxPlayers) setPlayerCount(p => p + 1); };
  const decrease = () => { if (playerCount > minPlayers) setPlayerCount(p => p - 1); };

  return (
    <div className="create-container">
      <div className="corner-decoration top-left"></div>
      <div className="corner-decoration bottom-right"></div>

      <h1 className="main-title">THE SOPRA CHALLENGE</h1>

      {managerName && (
        <div className="manager-badge">
          👤 Animateur : <strong>{managerName}</strong>
        </div>
      )}

      {/* ── Formulaire contexte ── */}
      <div className="contexte-form">
        <p className="contexte-form__title">CONTEXTE DE LA PARTIE</p>

        <div className="contexte-form__fields">
          <div className="contexte-field">
            <label className="contexte-field__label">
              Nom <span className="required">*</span>
            </label>
            <input
              className="contexte-field__input"
              type="text"
              placeholder="ex : Recrutement Sopra 2025"
              value={contexteNom}
              onChange={e => setContexteNom(e.target.value)}
              maxLength={100}
            />
          </div>

          <div className="contexte-field">
            <label className="contexte-field__label">
              Lieu <span className="required">*</span>
            </label>
            <input
              className="contexte-field__input"
              type="text"
              placeholder="ex : Siège Lyon"
              value={contexteLieu}
              onChange={e => setContexteLieu(e.target.value)}
              maxLength={100}
            />
          </div>

          <div className="contexte-field contexte-field--full">
            <label className="contexte-field__label">Description</label>
            <textarea
              className="contexte-field__input contexte-field__textarea"
              placeholder="ex : Journée d'intégration pour les nouvelles recrues…"
              value={contexteDesc}
              onChange={e => setContexteDesc(e.target.value)}
              maxLength={300}
              rows={2}
            />
          </div>
        </div>

        {contexteError && <p className="contexte-form__error">{contexteError}</p>}
      </div>

      {/* ── Bouton + Sélecteur joueurs ── */}
      <div className="configuration-area">

        <div className="action-side">
          <button
            onClick={handleCreate}
            className="create-btn"
            disabled={submitting || !contexteNom.trim() || !contexteLieu.trim()}
          >
            {submitting ? 'CRÉATION…' : 'CRÉER UNE PARTIE'}
          </button>
        </div>

        <div className="selector-side">
          <div className="number-wheel">
            <div className="number-faded" onClick={decrease} role="button" tabIndex={0}>
              {playerCount > minPlayers ? playerCount - 1 : '\u00A0'}
            </div>
            <div className="number-selected">{playerCount}</div>
            <div className="number-faded" onClick={increase} role="button" tabIndex={0}>
              {playerCount < maxPlayers ? playerCount + 1 : '\u00A0'}
            </div>
          </div>
          <span className="label-players">JOUEURS</span>
        </div>

      </div>
    </div>
  );
};

export default CreateGame;
