const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');

let db;
const setDB = (database) => { db = database; };

// POST /manager/login — identification de l'animateur
router.post('/login', async (req, res) => {
  try {
    const { identifiant, mdp } = req.body;

    if (!identifiant || !mdp) {
      return res.status(400).json({ error: 'Identifiant et mot de passe requis.' });
    }

    // On récupère le manager par identifiant uniquement (pas le mdp en clair)
    const sql = `SELECT id, identifiant, mdp FROM manager WHERE identifiant = ? LIMIT 1`;

    db.query(sql, [identifiant.trim()], async (err, results) => {
      try {
        if (err) return res.status(500).json({ error: 'Erreur serveur', details: err });

        if (results.length === 0) {
          return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect.' });
        }

        const manager = results[0];

        // Comparaison du mot de passe avec le hash bcrypt stocké en BDD
        const isValid = await bcrypt.compare(mdp, manager.mdp);

        if (!isValid) {
          return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect.' });
        }

        res.json({ id: manager.id, identifiant: manager.identifiant });
      } catch (innerErr) {
        console.error('[/manager/login] Erreur bcrypt compare :', innerErr);
        res.status(500).json({ error: 'Erreur interne lors de la vérification du mot de passe.' });
      }
    });
  } catch (err) {
    console.error('[/manager/login] Erreur inattendue :', err);
    res.status(500).json({ error: 'Erreur serveur inattendue.' });
  }
});

// POST /manager/hash-passwords — route utilitaire (à appeler UNE SEULE FOIS)
// Permet de hasher tous les mots de passe en clair déjà présents en BDD
// ⚠️  À supprimer ou protéger après utilisation !
router.post('/hash-passwords', async (req, res) => {
  try {
    db.query('SELECT id, mdp FROM manager', async (err, rows) => {
      try {
        if (err) return res.status(500).json({ error: 'Erreur lecture managers', details: err });

        const updates = rows.map((row) => {
          return new Promise(async (resolve, reject) => {
            try {
              // Si le mdp est déjà un hash bcrypt, on ne le re-hash pas
              if (row.mdp && row.mdp.startsWith('$2b$')) {
                return resolve({ id: row.id, status: 'already_hashed' });
              }
              const hash = await bcrypt.hash(row.mdp, 10);
              db.query('UPDATE manager SET mdp = ? WHERE id = ?', [hash, row.id], (err2) => {
                if (err2) return reject(err2);
                resolve({ id: row.id, status: 'hashed' });
              });
            } catch (e) {
              reject(e);
            }
          });
        });

        const results = await Promise.all(updates);
        res.json({ message: 'Mots de passe hashés avec succès.', results });
      } catch (innerErr) {
        console.error('[/manager/hash-passwords] Erreur interne :', innerErr);
        res.status(500).json({ error: 'Erreur lors du hashage.' });
      }
    });
  } catch (err) {
    console.error('[/manager/hash-passwords] Erreur inattendue :', err);
    res.status(500).json({ error: 'Erreur serveur inattendue.' });
  }
});

module.exports = { router, setDB };
