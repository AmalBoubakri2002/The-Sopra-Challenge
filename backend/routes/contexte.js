const express = require('express');
const router = express.Router();

let db;
const setDB = (database) => { db = database; };

// GET /contexte — liste tous les contextes
router.get('/', (req, res) => {
  try {
    const sql = `SELECT id, nom, lieu, description FROM contexte_partie ORDER BY id`;
    db.query(sql, (err, results) => {
      try {
        if (err) return res.status(500).json({ error: 'Erreur serveur', details: err });
        res.json(results);
      } catch (innerErr) {
        console.error('[GET /contexte] Erreur interne :', innerErr);
        res.status(500).json({ error: 'Erreur interne.' });
      }
    });
  } catch (err) {
    console.error('[GET /contexte] Erreur inattendue :', err);
    res.status(500).json({ error: 'Erreur serveur inattendue.' });
  }
});

// POST /contexte — l'animateur crée un nouveau contexte avant de lancer la partie
router.post('/', (req, res) => {
  try {
    const { nom, lieu, description } = req.body;

    if (!nom || nom.trim() === '') {
      return res.status(400).json({ error: 'Le nom du contexte est obligatoire.' });
    }

    if (!lieu || lieu.trim() === '') {
      return res.status(400).json({ error: 'Le lieu du contexte est obligatoire.' });
    }

    const sql = `INSERT INTO contexte_partie (nom, lieu, description) VALUES (?, ?, ?)`;
    db.query(
      sql,
      [nom.trim(), lieu.trim(), description?.trim() || null],
      (err, result) => {
        try {
          if (err) return res.status(500).json({ error: 'Erreur création contexte', details: err });
          res.status(201).json({
            id: result.insertId,
            nom: nom.trim(),
            lieu: lieu?.trim() || null,
            description: description?.trim() || null
          });
        } catch (innerErr) {
          console.error('[POST /contexte] Erreur interne :', innerErr);
          res.status(500).json({ error: 'Erreur interne.' });
        }
      }
    );
  } catch (err) {
    console.error('[POST /contexte] Erreur inattendue :', err);
    res.status(500).json({ error: 'Erreur serveur inattendue.' });
  }
});

// GET /contexte/:id
router.get('/:id', (req, res) => {
  try {
    const sql = `SELECT id, nom, lieu, description FROM contexte_partie WHERE id = ?`;
    db.query(sql, [req.params.id], (err, results) => {
      try {
        if (err) return res.status(500).json({ error: 'Erreur serveur', details: err });
        if (!results || results.length === 0) return res.status(404).json({ error: 'Contexte introuvable' });
        res.json(results[0]);
      } catch (innerErr) {
        console.error('[GET /contexte/:id] Erreur interne :', innerErr);
        res.status(500).json({ error: 'Erreur interne.' });
      }
    });
  } catch (err) {
    console.error('[GET /contexte/:id] Erreur inattendue :', err);
    res.status(500).json({ error: 'Erreur serveur inattendue.' });
  }
});

module.exports = { router, setDB };
