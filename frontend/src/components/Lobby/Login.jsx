import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../../styles/Lobby/Login.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const Login = () => {
  const navigate = useNavigate();

  const [identifiant, setIdentifiant] = useState('');
  const [mdp, setMdp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError('');

    if (!identifiant.trim() || !mdp) {
      setError('Veuillez remplir tous les champs.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/manager/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifiant: identifiant.trim(), mdp })
      });

      const data = await res.json();
      console.log('[Login] status:', res.status, 'data:', data);

      if (!res.ok) {
        setError(data.error || 'Erreur de connexion.');
        setLoading(false);
        return;
      }

      // Stocker le manager en session pour qu'il survive à la navigation
      sessionStorage.setItem('managerId', data.id);
      sessionStorage.setItem('managerName', data.identifiant);

      navigate('/create', {
        state: { managerId: data.id, managerName: data.identifiant }
      });

    } catch {
      setError('Impossible de contacter le serveur.');
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleLogin();
  };

  return (
    <div className="login-container">
      <div className="corner-decoration top-left"></div>
      <div className="corner-decoration bottom-right"></div>

      <div className="login-card">
        <h1 className="login-title">THE SOPRA CHALLENGE</h1>
        <p className="login-subtitle">ESPACE ANIMATEUR</p>

        <div className="login-fields">
          <div className="login-field">
            <label className="login-field__label">Identifiant</label>
            <input
              className="login-field__input"
              type="text"
              placeholder="Votre identifiant"
              value={identifiant}
              onChange={e => setIdentifiant(e.target.value)}
              onKeyDown={handleKeyDown}
              autoFocus
            />
          </div>

          <div className="login-field">
            <label className="login-field__label">Mot de passe</label>
            <input
              className="login-field__input"
              type="password"
              placeholder="••••••••"
              value={mdp}
              onChange={e => setMdp(e.target.value)}
              onKeyDown={handleKeyDown}
            />
          </div>
        </div>

        {error && <p className="login-error">{error}</p>}

        <button
          className="login-btn"
          onClick={handleLogin}
          disabled={loading || !identifiant.trim() || !mdp}
        >
          {loading ? 'CONNEXION…' : 'SE CONNECTER'}
        </button>
      </div>
    </div>
  );
};

export default Login;
