import React from "react";
import MCQQuestion from "./MCQQuestion";
import BoostQuestion from "./BoostQuestion";
import TFQuestion from "./TFQuestion";
import OpenQuestion from "./OpenQuestion";

export default function QuestionRouter({ question, onBack, onBackToChoice, onTimeUp, gameCode, joueurId }) {
  if (question.type === "QCM")
    return <MCQQuestion question={question} onBack={onBack} onBackToChoice={onBackToChoice} onTimeUp={onTimeUp} gameCode={gameCode} joueurId={joueurId} />;

  if (question.type === "Boost")
    return <BoostQuestion question={question} onBack={onBack} onBackToChoice={onBackToChoice} onTimeUp={onTimeUp} gameCode={gameCode} joueurId={joueurId} />;

  if (question.type === "VF")
    return <TFQuestion question={question} onBack={onBack} onBackToChoice={onBackToChoice} onTimeUp={onTimeUp} gameCode={gameCode} joueurId={joueurId} />;

  if (question.type === "ouverte")
    return <OpenQuestion question={question} onBack={onBack} onBackToChoice={onBackToChoice} onTimeUp={onTimeUp} gameCode={gameCode} joueurId={joueurId} />;

  return null;
}
