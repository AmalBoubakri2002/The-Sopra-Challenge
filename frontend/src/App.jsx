// src/App.jsx
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import BoardEditor from "./components/Board/BoardEditor";

// Import des composants
import Login from "./components/Lobby/Login";
import Board from "./components/Board/Board";
import Plateau from "./components/Board/Plateau";
import CreateGame from "./components/Lobby/CreateGame";
import GameLobby from "./components/Lobby/GameLobby";
import GameFlow from "./components/Question/GameFlow";
import MobileJoin from './components/Lobby/MobileJoin';
import MobileGame from './components/Lobby/MobileGame';


function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          {/* ── Animateur : Login en point d'entrée ── */}
          <Route path="/" element={<Login />} />
          <Route path="/create" element={<CreateGame />} />
          <Route path="/lobby" element={<GameLobby />} />

          {/* ── Joueur : Connexion mobile ── */}
          <Route path="/join" element={<MobileJoin />} />

          {/* ── Joueur : Le jeu unifié (Plateau <-> Question) ── */}
          <Route path="/mobile/game/:gameCode" element={<MobileGame />} />

          {/* ── Animateur : Le Plateau Géant ── */}
          <Route path="/plateau/:gameCode" element={<Plateau />} />

          {/* ── Route de test questions ── */}
          <Route path="/question" element={<GameFlow />} />

          <Route path="/editor" element={<BoardEditor />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
