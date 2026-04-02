const express = require('express');
const router = express.Router();

let db;
const setDB = (database) => { db = database; };

router.get('/cartes/:id', (req, res) => {
  try {
    const sql = `
      SELECT c.id, t.id AS theme_id, c.titre AS carte_titre,
             t.nom AS theme_nom, t.couleur AS theme_couleur, t.logo AS theme_logo
      FROM Cartes c 
      JOIN Theme t ON c.id_theme = t.id
      WHERE c.id = ?
    `;
    db.query(sql, [req.params.id], (err, results) => {
      try {
        if (err) return res.status(500).json({ error: 'Erreur serveur', details: err });
        if (!results || results.length === 0) return res.status(404).json({ error: 'Carte introuvable' });
        res.json(results[0]);
      } catch (innerErr) {
        console.error('[GET /questions/cartes/:id] Erreur interne :', innerErr);
        res.status(500).json({ error: 'Erreur interne.' });
      }
    });
  } catch (err) {
    console.error('[GET /questions/cartes/:id] Erreur inattendue :', err);
    res.status(500).json({ error: 'Erreur serveur inattendue.' });
  }
});

// Question aléatoire — exclut les questions déjà posées en DB et en mémoire frontend
router.get('/random', (req, res) => {
  try {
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
      try {
        if (err) return res.status(500).json({ error: 'Erreur serveur', details: err });
        if (!results || results.length === 0) return res.status(404).json({ error: "Aucune question trouvée" });
        res.json(results[0]);
      } catch (innerErr) {
        console.error('[GET /questions/random] Erreur interne :', innerErr);
        res.status(500).json({ error: 'Erreur interne.' });
      }
    });
  } catch (err) {
    console.error('[GET /questions/random] Erreur inattendue :', err);
    res.status(500).json({ error: 'Erreur serveur inattendue.' });
  }
});

router.get('/types', (req, res) => {
  try {
    const { carteId, niveau } = req.query;
    const sql = `SELECT DISTINCT type FROM Question WHERE carte_id = ? AND niveau = ?`;
    db.query(sql, [carteId, niveau], (err, results) => {
      try {
        if (err) return res.status(500).json({ error: 'Erreur serveur', details: err });
        res.json(results.map(r => r.type));
      } catch (innerErr) {
        console.error('[GET /questions/types] Erreur interne :', innerErr);
        res.status(500).json({ error: 'Erreur interne.' });
      }
    });
  } catch (err) {
    console.error('[GET /questions/types] Erreur inattendue :', err);
    res.status(500).json({ error: 'Erreur serveur inattendue.' });
  }
});

// INSERT complet avec toutes les colonnes remplies
router.post('/posee', (req, res) => {
  try {
    const { partieId, joueurId, questionId, reponseDonnee, tempsRep, tour } = req.body;

    if (!partieId || !questionId) {
      return res.status(400).json({ error: "partieId et questionId sont requis" });
    }

    const sql = `
      INSERT INTO question_posee (joueur_id, partie_id, question_id, reponseDonnee, tempsRep, tour)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    db.query(sql, [joueurId ?? null, partieId, questionId, reponseDonnee ?? null, tempsRep ?? null, tour ?? null], (err, result) => {
      try {
        if (err) {
          console.error("Erreur insert question_posee:", err);
          return res.status(500).json({ error: 'Erreur serveur', details: err });
        }
        res.json({ id: result.insertId });
      } catch (innerErr) {
        console.error('[POST /questions/posee] Erreur interne :', innerErr);
        res.status(500).json({ error: 'Erreur interne.' });
      }
    });
  } catch (err) {
    console.error('[POST /questions/posee] Erreur inattendue :', err);
    res.status(500).json({ error: 'Erreur serveur inattendue.' });
  }
});

module.exports = { router, setDB };
