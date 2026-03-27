// src/components/Board/Board.jsx
import React from "react";
import "../../styles/Board/Board.css";
import boardSvg from "../../assets/plateau.svg";
import { boardCells } from "./boardCells";

import pionVert from "../../assets/Joueur_1.png";
import pionBleuCiel from "../../assets/Joueur_2.png";
import pionRose from "../../assets/Joueur_3.png";
import pionJaune from "../../assets/Joueur_4.png";
import pionBleu from "../../assets/Joueur_5.png";

const PLAYER_ASSETS = {
  vert:   pionVert,
  bleu:   pionBleuCiel,
  rouge:  pionRose,
  jaune:  pionJaune,
  violet: pionBleu,
};

export default function Board({ teams, onCellClick, showDebug = false, isMobileView = false }) {
  
  const getPositionOffset = (playerId, cellId) => {
    const playersOnCell = teams.filter(t => t.currentCell === cellId);
    const index = playersOnCell.findIndex(t => t.id === playerId);
    return {
      x: (index % 3) * 15, 
      y: Math.floor(index / 3) * 15 
    };
  };

  return (
  <div className={`board-wrap ${isMobileView ? "board-wrap-mobile" : ""}`}>
    <div className={`board-stage ${isMobileView ? "board-stage-mobile" : ""}`}>
      <img className={`board-img ${isMobileView ? "board-img-mobile" : ""}`} src={boardSvg} alt="Plateau" />

      {boardCells.map((cell) => (
        <button
          key={cell.id}
          className={`board-cell ${showDebug ? "board-cell--debug" : ""}`}
          style={{
            left: `${cell.x}%`,
            top: `${cell.y}%`,
            width: `${cell.w}%`,
            height: `${cell.h}%`,
          }}
          onClick={() => onCellClick?.(cell.id)}
        >
          {showDebug && <span className="debug-id">{cell.id}</span>}
        </button>
      ))}

      {teams.map((player) => {
        const cellPos = boardCells.find(c => c.id === player.currentCell);
        if (!cellPos) return null;

        const offset = getPositionOffset(player.id, player.currentCell);

        return (
          <div
            key={player.id}
            className="pawn"
            style={{
              left: `${cellPos.x}%`,
              top: `${cellPos.y}%`,
              transform: `translate(${offset.x}px, ${offset.y - 30}px)`,
              transition: "all 0.5s ease-in-out"
            }}
          >
            <img
              src={PLAYER_ASSETS[player.color_type] || pionVert}
              className="pawn-img"
              alt={player.name}
            />
            <span className="pawn-label">{player.name}</span>
          </div>
        );
      })}
    </div>
  </div>
);
}