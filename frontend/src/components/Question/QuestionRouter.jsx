import React from "react";
import MCQQuestion from "./MCQQuestion";
import BoostQuestion from "./BoostQuestion";
import TFQuestion from "./TFQuestion";
import OpenQuestion from "./OpenQuestion";
// Ligne 1 : ajout dans les props
export default function QuestionRouter({ question, onBack, onTimeUp, gameCode, joueurId }) {

// Ligne 2 : ajout sur chaque composant
  if (question.type === "QCM")
    return <MCQQuestion question={question} onBack={onBack} onTimeUp={onTimeUp} gameCode={gameCode} joueurId={joueurId} />;

  if (question.type === "Boost")
    return <BoostQuestion question={question} onBack={onBack} onTimeUp={onTimeUp} gameCode={gameCode} joueurId={joueurId} />;

  if (question.type === "VF")
    return <TFQuestion question={question} onBack={onBack} onTimeUp={onTimeUp} gameCode={gameCode} joueurId={joueurId} />;

  if (question.type === "ouverte")
    return <OpenQuestion question={question} onBack={onBack} onTimeUp={onTimeUp} gameCode={gameCode} joueurId={joueurId} />;

  return null;
}

