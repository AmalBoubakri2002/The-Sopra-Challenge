const express = require('express');
const router = express.Router();

let db;
const setDB = (database) => { db = database; };

// POST /manager/login — identification de l'animateur
router.post('/login', (req, res) => {
  const { identifiant, mdp } = req.body;

  if (!identifiant || !mdp) {
    return res.status(400).json({ error: 'Identifiant et mot de passe requis.' });
  }

  const sql = `SELECT id, identifiant FROM manager WHERE identifiant = ? AND mdp = ? LIMIT 1`;

  db.query(sql, [identifiant.trim(), mdp], (err, results) => {
    if (err) return res.status(500).json({ error: 'Erreur serveur', details: err });

    if (results.length === 0) {
      return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect.' });
    }

    res.json({ id: results[0].id, identifiant: results[0].identifiant });
  });
});

module.exports = { router, setDB };