import React, { useEffect, useRef, useState } from "react";
import "../../styles/Question/QuestionScreen.css";

export default function BoostQuestion({ question, onBack, onTimeUp }) {
  const [timeLeft, setTimeLeft] = useState(60);
  const intervalRef = useRef(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setTimeLeft((t) => t - 1);
    }, 1000);

    return () => clearInterval(intervalRef.current);
  }, []);

  useEffect(() => {
    if (timeLeft <= 0) {
      clearInterval(intervalRef.current);
      onTimeUp?.();
    }
  }, [timeLeft, onTimeUp]);

  const formatTime = (t) => `00:${String(Math.max(0, t)).padStart(2, "0")}`;

  return (
    <div className="qs-screen">

      <div
        className="qs-bg"
        style={{
          backgroundImage: question?.theme_background
            ? `url(${question.theme_background})`
            : "none",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundColor: question?.theme_couleur || "#000",
        }}
      />

      <div className="qs-timer">{formatTime(timeLeft)}</div>

      <div className="qs-content">

        <div className="qs-toprow">
          <div className="qs-level">BOOST</div>
        </div>

        <div className="qs-question" style={{ fontSize: "26px", textAlign: "center" }}>
          {question.texte}
        </div>

        <button className="qs-back" onClick={onBack}>
          Retour
        </button>

      </div>
    </div>
  );
}