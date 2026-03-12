import React, { useEffect } from "react";
import "../../styles/Question/NoQuestionLeft.css";

export default function NoQuestionLeft({ onClose, message = "Toutes les questions de ce niveau ont déjà été posées." }) {
  // Auto-fermeture après 3 secondes
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="noq-toast">
      <span className="noq-toast-icon">🃏</span>
      <div className="noq-toast-text">
        <strong>Cartes épuisées !</strong>
        <span>{message}</span>
      </div>
      <button className="noq-toast-close" onClick={onClose}>✕</button>
    </div>
  );
}
