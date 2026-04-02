const bcrypt = require('bcrypt');
const mysql = require('mysql2');

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'root',
  database: 'sopra_challenge'
});

const identifiant = 'nouveau-manager'; // ← change ici
const mdp = 'mot-de-passe'; // ← change ici

// On récupère d'abord le max id existant
db.query('SELECT MAX(id) AS maxId FROM manager', (err, rows) => {
  if (err) { console.error('Erreur :', err); db.end(); return; }

  const nextId = (rows[0].maxId || 0) + 1;

  bcrypt.hash(mdp, 10).then((hash) => {
    db.query(
      'INSERT INTO manager (id, identifiant, mdp) VALUES (?, ?, ?)',
      [nextId, identifiant, hash],
      (err, result) => {
        if (err) console.error('Erreur :', err);
        else console.log(`Manager "${identifiant}" créé avec id : ${nextId}`);
        db.end();
      }
    );
  });
});