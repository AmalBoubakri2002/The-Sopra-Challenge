const express = require('express');
const router = express.Router();

let db;
const setDB = (database) => { db = database; };

router.get('/cartes/:id', (req, res) => {
  const sql = `
    SELECT c.id, t.id AS theme_id, c.titre AS carte_titre,
           t.nom AS theme_nom, t.couleur AS theme_couleur, t.logo AS theme_logo
    FROM Cartes c 
    JOIN Theme t ON c.id_theme = t.id
    WHERE c.id = ?
  `;
  db.query(sql, [req.params.id], (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results[0]);
  });
});

// Question aléatoire — exclut les questions déjà posées en DB et en mémoire frontend
router.get('/random', (req, res) => {
  const { carteId, niveau, type, partieId, excludeIds } = req.query;

  // IDs à exclure envoyés par le frontend (questions vues mais pas encore en DB)
  const excludeFromFrontend = excludeIds
    ? excludeIds.split(",").map(Number).filter(Boolean)
    : [];

  let sql;
  let params;

  if (partieId) {
    sql = `
      SELECT q.id, q.texte, q.type, q.niveau, q.reponse, q.options,
             c.titre AS carte_titre, t.nom AS theme_nom, t.couleur AS theme_couleur
      FROM Question q
      JOIN Cartes c ON q.carte_id = c.id
      JOIN Theme t ON c.id_theme = t.id
      WHERE q.carte_id = ?
        AND q.niveau = ?
        AND q.type = ?
        AND q.id NOT IN (SELECT question_id FROM question_posee WHERE partie_id = ?)
        ${excludeFromFrontend.length > 0 ? `AND q.id NOT IN (${excludeFromFrontend.map(() => "?").join(",")})` : ""}
      ORDER BY RAND()
      LIMIT 1
    `;
    params = [carteId, niveau, type, partieId, ...excludeFromFrontend];
  } else {
    sql = `
      SELECT q.id, q.texte, q.type, q.niveau, q.reponse, q.options,
             c.titre AS carte_titre, t.nom AS theme_nom, t.couleur AS theme_couleur
      FROM Question q
      JOIN Cartes c ON q.carte_id = c.id
      JOIN Theme t ON c.id_theme = t.id
      WHERE q.carte_id = ?
        AND q.niveau = ?
        AND q.type = ?
        ${excludeFromFrontend.length > 0 ? `AND q.id NOT IN (${excludeFromFrontend.map(() => "?").join(",")})` : ""}
      ORDER BY RAND()
      LIMIT 1
    `;
    params = [carteId, niveau, type, ...excludeFromFrontend];
  }

  db.query(sql, params, (err, results) => {
    if (err) return res.status(500).json(err);
    if (results.length === 0) return res.status(404).json({ error: "Aucune question trouvée" });
    res.json(results[0]);
  });
});

router.get('/types', (req, res) => {
  const { carteId, niveau } = req.query;
  const sql = `SELECT DISTINCT type FROM Question WHERE carte_id = ? AND niveau = ?`;
  db.query(sql, [carteId, niveau], (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results.map(r => r.type));
  });
});

// INSERT complet avec toutes les colonnes remplies
router.post('/posee', (req, res) => {
  const { partieId, joueurId, questionId, reponseDonnee, tempsRep, tour } = req.body;

  if (!partieId || !questionId) {
    return res.status(400).json({ error: "partieId et questionId sont requis" });
  }

  const sql = `
    INSERT INTO question_posee (joueur_id, partie_id, question_id, reponseDonnee, tempsRep, tour)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  db.query(sql, [joueurId ?? null, partieId, questionId, reponseDonnee ?? null, tempsRep ?? null, tour ?? null], (err, result) => {
    if (err) {
      console.error("Erreur insert question_posee:", err);
      return res.status(500).json(err);
    }
    res.json({ id: result.insertId });
  });
});

module.exports = { router, setDB };