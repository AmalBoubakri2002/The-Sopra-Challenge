import React, { useEffect, useRef, useState } from "react";
import "../../styles/Question/QuestionScreen.css";

export default function TFQuestion({ question, onBack, gameCode, joueurId }) {
  const [timeLeft, setTimeLeft] = useState(30);
  const [selected, setSelected] = useState(null);
  const intervalRef = useRef(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearInterval(intervalRef.current);
  }, []);

  useEffect(() => {
    if (timeLeft <= 0) {
      clearInterval(intervalRef.current);
      if (selected === null) {
        onBack(0); // ✅ GameFlow gère le ResultScreen
      }
    }
  }, [timeLeft, selected]);

  const formatTime = (t) => `00:${String(Math.max(0, t)).padStart(2, "0")}`;

  const choose = (val) => {
    if (selected !== null) return;
    setSelected(val);
    clearInterval(intervalRef.current);
    const rep = question.reponse ? question.reponse.trim().toLowerCase() : "";
    const correct = (val === true && rep === "vrai") || (val === false && rep === "faux");
    setTimeout(() => onBack(correct ? question.niveau : 0), 600);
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
        <div className="qs-answers qs-answers--tf">
          <button
            className={`qs-answer ${selected === true ? "qs-answer--selected" : ""}`}
            onClick={() => choose(true)}
          >
            <span className="qs-text">VRAI</span>
          </button>
          <button
            className={`qs-answer ${selected === false ? "qs-answer--selected" : ""}`}
            onClick={() => choose(false)}
          >
            <span className="qs-text">FAUX</span>
          </button>
        </div>
      </div>
    </div>
  );
}