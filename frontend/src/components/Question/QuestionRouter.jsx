import React from "react";
import MCQQuestion from "./MCQQuestion";
import BoostQuestion from "./BoostQuestion";
import TFQuestion from "./TFQuestion";
import OpenQuestion from "./OpenQuestion";

export default function QuestionRouter({ question, onBack, onBackToChoice, onTimeUp, gameCode, joueurId, isSpectator, activePlayerName }) {
  if (question.type === "QCM")
    return <MCQQuestion question={question} onBack={onBack} onBackToChoice={onBackToChoice} onTimeUp={onTimeUp} gameCode={gameCode} joueurId={joueurId} isSpectator={isSpectator} activePlayerName={activePlayerName} />;

  if (question.type === "Boost")
    return <BoostQuestion question={question} onBack={onBack} onBackToChoice={onBackToChoice} onTimeUp={onTimeUp} gameCode={gameCode} joueurId={joueurId} isSpectator={isSpectator} activePlayerName={activePlayerName} />;

  if (question.type === "VF")
    return <TFQuestion question={question} onBack={onBack} onBackToChoice={onBackToChoice} onTimeUp={onTimeUp} gameCode={gameCode} joueurId={joueurId} isSpectator={isSpectator} activePlayerName={activePlayerName} />;

  if (question.type === "ouverte")
    return <OpenQuestion question={question} onBack={onBack} onBackToChoice={onBackToChoice} onTimeUp={onTimeUp} gameCode={gameCode} joueurId={joueurId} isSpectator={isSpectator} activePlayerName={activePlayerName} />;

  return null;
}
