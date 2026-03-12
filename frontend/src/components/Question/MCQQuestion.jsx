import React, { useEffect, useRef, useState } from "react";
import "../../styles/Question/QuestionScreen.css";

export default function MCQQuestion({ question, onBack, gameCode, joueurId }) {
  const [timeLeft, setTimeLeft] = useState(30);
  const [selected, setSelected] = useState(null);
  const intervalRef = useRef(null);
  const startTime = useRef(Date.now()); // ✅ pour calculer tempsRep

  const options = Array.isArray(question.options) ? question.options : [];
  const letters = ["A", "B", "C", "D", "E"];

  useEffect(() => {
    intervalRef.current = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearInterval(intervalRef.current);
  }, []);

  useEffect(() => {
    if (timeLeft <= 0) {
      clearInterval(intervalRef.current);
      if (selected === null) {
        onBack(0, { reponseDonnee: null, tempsRep: "00:00:30" });
      }
    }
  }, [timeLeft, selected]);

  const formatTime = (t) => `00:${String(Math.max(0, t)).padStart(2, "0")}`;

  const choose = (i) => {
    if (selected !== null) return;
    setSelected(i);
    clearInterval(intervalRef.current);
    const correct = options[i] === question.reponse;
    const secondes = Math.round((Date.now() - startTime.current) / 1000);
    const mm = String(Math.floor(secondes / 60)).padStart(2, "0");
    const ss = String(secondes % 60).padStart(2, "0");
    const tempsRep = `00:${mm}:${ss}`;
    setTimeout(() => onBack(correct ? question.niveau : 0, { reponseDonnee: options[i], tempsRep }), 600);
  };

  return (
    <div className="qs-screen">
      <div className="qs-bg" style={{
        backgroundImage: question?.theme_background ? `url(${question.theme_background})` : "none",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundColor: question?.theme_couleur || "#000",
      }} />
      {question?.theme_logo && (
        <div className="theme-logo">
          <img src={question.theme_logo} alt="logo" />
        </div>
      )}
      <div className="qs-timer">{formatTime(timeLeft)}</div>
      <div className="qs-content">
        <div className="qs-toprow">
          <div className="qs-level">{question.niveau}</div>
          <div className="qs-question">{question.texte}</div>
        </div>
        <div className="qs-answers">
          {options.map((opt, i) => (
            <button
              key={i}
              className={`qs-answer ${selected === i ? "qs-answer--selected" : ""}`}
              onClick={() => choose(i)}
            >
              <span className="qs-letter">{letters[i]}.</span>
              <span className="qs-text">{opt}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
