import React, { useEffect } from "react";
import "../../styles/Question/NoQuestionLeft.css";

export default function NoQuestionLeft({ onClose }) {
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
        <strong>Question épuisées !</strong>
        <span>La question de ce niveau a déjà été posée.</span>
      </div>
      <button className="noq-toast-close" onClick={onClose}>✕</button>
    </div>
  );
}
