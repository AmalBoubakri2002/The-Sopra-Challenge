const express = require('express');
const router = express.Router();

let db;
const setDB = (database) => { db = database; };

router.get('/case/:num', (req, res) => {
  try {
    const sql = `
      SELECT 
        cp.num,
        c.id,
        c.titre AS carte_titre,
        t.id AS theme_id,
        t.nom AS theme_nom,
        t.couleur AS theme_couleur,
        t.logo AS theme_logo
      FROM case_plateau cp
      JOIN cartes c ON cp.cartes_id = c.id
      JOIN theme t ON cp.theme_id = t.id
      WHERE cp.num = ?
    `;

    db.query(sql, [req.params.num], (err, results) => {
      try {
        if (err) return res.status(500).json({ error: 'Erreur serveur', details: err });
        if (!results || results.length === 0) return res.status(404).json({ error: "Case introuvable" });
        res.json(results[0]);
      } catch (innerErr) {
        console.error('[GET /cartes/case/:num] Erreur interne :', innerErr);
        res.status(500).json({ error: 'Erreur interne.' });
      }
    });
  } catch (err) {
    console.error('[GET /cartes/case/:num] Erreur inattendue :', err);
    res.status(500).json({ error: 'Erreur serveur inattendue.' });
  }
});

router.get('/random', (req, res) => {
  try {
    const sql = `
      SELECT
        c.id,
        c.titre AS carte_titre,
        t.id AS theme_id,
        t.nom AS theme_nom,
        t.couleur AS theme_couleur,
        t.logo AS theme_logo
      FROM Cartes c
      JOIN Theme t ON c.id_theme = t.id
      ORDER BY RAND()
      LIMIT 1
    `;

    db.query(sql, (err, results) => {
      try {
        if (err) return res.status(500).json({ error: 'Erreur serveur', details: err });
        if (!results || results.length === 0) return res.status(404).json({ error: "Aucune carte trouvée" });
        res.json(results[0]);
      } catch (innerErr) {
        console.error('[GET /cartes/random] Erreur interne :', innerErr);
        res.status(500).json({ error: 'Erreur interne.' });
      }
    });
  } catch (err) {
    console.error('[GET /cartes/random] Erreur inattendue :', err);
    res.status(500).json({ error: 'Erreur serveur inattendue.' });
  }
});

// GET /cartes/:id
router.get('/:id', (req, res) => {
  try {
    const sql = `
      SELECT
        c.id,
        c.titre AS carte_titre,
        t.nom AS theme_nom,
        t.couleur AS theme_couleur
      FROM Cartes c
      JOIN Theme t ON c.id_theme = t.id
      WHERE c.id = ?
    `;
    db.query(sql, [req.params.id], (err, results) => {
      try {
        if (err) return res.status(500).json({ error: 'Erreur serveur', details: err });
        if (!results || results.length === 0) return res.status(404).json({ error: "Carte non trouvée" });
        res.json(results[0]);
      } catch (innerErr) {
        console.error('[GET /cartes/:id] Erreur interne :', innerErr);
        res.status(500).json({ error: 'Erreur interne.' });
      }
    });
  } catch (err) {
    console.error('[GET /cartes/:id] Erreur inattendue :', err);
    res.status(500).json({ error: 'Erreur serveur inattendue.' });
  }
});

module.exports = { router, setDB };
