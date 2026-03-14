const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mysql = require('mysql2');

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'root',
  database: 'sopra_challenge'
});

db.connect((err) => {
  if (err) console.error('Erreur connexion BD :', err);
  else console.log('Connecté à MySQL !');
});

const questionsRoute = require('./routes/questions');
questionsRoute.setDB(db);
app.use('/questions', questionsRoute.router);

const cartesRoute = require('./routes/cartes');
cartesRoute.setDB(db);
app.use('/cartes', cartesRoute.router);

const contexteRoute = require('./routes/contexte');
contexteRoute.setDB(db);
app.use('/contexte', contexteRoute.router);

const managerRoute = require('./routes/manager');
managerRoute.setDB(db);
app.use('/manager', managerRoute.router);

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

const rooms = {};

function generateRoomCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// Returns a shuffled array of unique steps [1–6], one per player
function assignUniqueStartingSteps(playerCount) {
  const shuffled = [1, 2, 3, 4, 5, 6].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, playerCount);
}

io.on('connection', (socket) => {

  console.log(`Nouvelle connexion : ${socket.id}`);

  // CREATION SALLE
  socket.on('create_room', (data) => {
    const roomCode = generateRoomCode();
    const contexteId = data.contexteId;
    const managerId = data.managerId;

    console.log(`[create_room] managerId=${managerId} contexteId=${contexteId} maxPlayers=${data.maxPlayers}`);

    if (!managerId || !contexteId) {
      return socket.emit('error_message', 'Données manquantes pour créer la partie (managerId ou contexteId absent).');
    }

    const sql = `INSERT INTO partie (manager_id, contexte_id) VALUES (?, ?)`;

    db.query(sql, [managerId, contexteId], (err, result) => {
      if (err) {
        console.error(err);
        return socket.emit('error_message', "Erreur création partie");
      }

      rooms[roomCode] = {
        partieId: result.insertId,
        contexteId,
        players: [],
        maxPlayers: data.maxPlayers,
        status: 'waiting',
        hostId: socket.id
      };

      socket.join(roomCode);
      socket.emit('room_created', { roomId: roomCode, contexteId });
    });
  });

  // VERIFIER DISPONIBILITÉS (Permet de griser les pions)
  socket.on('check_room_availability', (gameCode) => {
    const room = rooms[gameCode];
    if (room) {
      socket.join(gameCode);
      const takenColors = room.players.map(p => p.rawColor);
      const takenNicknames = room.players.map(p => p.name);
      socket.emit('room_info_update', { takenColors, takenNicknames });
    }
  });

  // REJOINDRE SALLE
  socket.on('join_room', (data) => {
    const { gameCode, nickname, avatarColor } = data;
    const room = rooms[gameCode];

    if (!room) return socket.emit('error_message', "Salle inexistante");
    if (room.players.length >= room.maxPlayers) return socket.emit('error_message', "La partie est pleine");

    const isColorTaken = room.players.some(p => p.rawColor.toLowerCase() === avatarColor.toLowerCase());
    if (isColorTaken) return socket.emit('error_message', "Ce pion est déjà pris");

    const isNameTaken = room.players.some(p => p.name.trim().toLowerCase() === nickname.trim().toLowerCase());
    if (isNameTaken) return socket.emit('error_message', "Pseudo déjà utilisé");

    const colorMap = {
      '#2ecc71': "vert", '#3498db': "bleu", '#cf022b': "rouge", '#f1c40f': "jaune", '#8b1d82': "violet"
    };
    const colorName = colorMap[avatarColor.toLowerCase()] || "vert"; 

    const sqlUser = `INSERT INTO utilisateur (nom) VALUES (?)`;
    db.query(sqlUser, [nickname], (err, userResult) => {
      if (err) return socket.emit('error_message', "Erreur création utilisateur");

      const userId = userResult.insertId;
      const sqlJoueur = `INSERT INTO joueur (id, nom) VALUES (?, ?)`;

      db.query(sqlJoueur, [userId, nickname], (err2) => {
        if (err2) return socket.emit('error_message', "Erreur création joueur");

        const joueurId = userId;
        const partieId = room.partieId;

        const sqlLink = `
          INSERT INTO joueur_partie
          (joueur_id, partie_id, couleur, score, position)
          VALUES (?, ?, ?, 0, 0)
        `;

        db.query(sqlLink, [joueurId, partieId, colorName], (err3) => {
          if (err3) console.error("Erreur liaison joueur-partie:", err3);

          const newPlayer = {
            id: socket.id, joueurId: userId, name: nickname, color: colorName, rawColor: avatarColor, currentCell: 0
          };

          room.players.push(newPlayer);
          socket.join(gameCode);

          io.to(gameCode).emit('update_player_list', room.players);

          const takenColors = room.players.map(p => p.rawColor);
          const takenNicknames = room.players.map(p => p.name);
          io.to(gameCode).emit('room_taken_update', { takenColors, takenNicknames });

          socket.emit('join_success', { gameCode });
        });
      });
    });
  });

  // START GAME
  socket.on('start_game', (roomId) => {
    const room = rooms[roomId];
    if (!room || room.hostId !== socket.id) return;

    room.status = 'playing';

    // 1. Reset all players to cell 0
    room.players.forEach((player) => {
      player.currentCell = 0;
    });

    // Emit initial game started event
    io.to(roomId).emit('game_started', {
      gameCode: roomId,
      players: room.players
    });

    io.to(roomId).emit('update_positions', room.players);

    // Start the game flow after tips timeout
    setTimeout(() => {
      // Generate random permutation of 1-6
      const startingSteps = assignUniqueStartingSteps(room.players.length);

      // Create roll sequence data
      const rollSequence = room.players.map((player, index) => ({
        id: player.id,
        joueurId: player.joueurId,
        name: player.name,
        color: player.color,
        steps: startingSteps[index]
      }));

      // Execute roll sequence sequentially (wait for each player to complete before next)
      function executeRollSequence(playerIndex) {
        if (playerIndex >= rollSequence.length) {
          // All players have finished rolling and moving
          io.to(roomId).emit('starting_sequence_complete', {
            players: room.players
          });
          return;
        }

        const rollData = rollSequence[playerIndex];

        // Tell everyone to show this player's roll animation
        io.to(roomId).emit('player_rolling', {
          playerId: rollData.id,
          playerName: rollData.name,
          playerColor: rollData.color,
          steps: rollData.steps
        });

        // Wait for roll animation to complete (2500ms roll + 500ms delay)
        setTimeout(() => {
          const player = room.players.find(p => p.joueurId === rollData.joueurId);
          if (player) {
            // Move pawn step by step
            let currentStep = 0;
            const steps = rollData.steps;

            const stepInterval = setInterval(() => {
              currentStep++;
              player.currentCell += 1;

              // Emit position update for smooth step animation
              io.to(roomId).emit('update_positions', room.players);

              if (currentStep >= steps) {
                clearInterval(stepInterval);

                // This player is done, move to next player
                setTimeout(() => {
                  executeRollSequence(playerIndex + 1);
                }, 800); // Small delay before next player rolls
              }
            }, 600); // 600ms per step for smooth animation
          } else {
            // Skip to next player if not found
            setTimeout(() => {
              executeRollSequence(playerIndex + 1);
            }, 500);
          }
        }, 5500); // Wait for roll animation to slow down and land (3500ms) + display result (2000ms)
      }

      // Start the sequential roll sequence
      executeRollSequence(0);
    }, 1500); // Delay 1.5 seconds before starting the first player's roll
  });

  // DEPLACEMENT
  socket.on("move_player", ({ gameCode, joueurId, steps }) => {
    const room = rooms[gameCode];
    if (!room) return;

    const player = room.players.find(p => p.joueurId === joueurId);
    if (!player) return;

    // Add delay before starting animation so result screen is visible (500ms)
    setTimeout(() => {
      let currentStep = 0;
      const totalSteps = steps;

      const stepInterval = setInterval(() => {
        currentStep++;
        player.currentCell = Math.max(0, Math.min(player.currentCell + 1, 31));

        // Emit position update for smooth step animation
        io.to(gameCode).emit("update_positions", room.players);

        if (currentStep >= totalSteps) {
          clearInterval(stepInterval);

          // After movement animation completes, check for game end
          if (player.currentCell >= 31) {
            const ranking = [...room.players].sort((a, b) => b.currentCell - a.currentCell);
            io.to(gameCode).emit("game_finished", ranking);
          }

          // Update database with final position
          const sql = `UPDATE joueur_partie SET position = ? WHERE joueur_id = ? AND partie_id = ?`;
          db.query(sql, [player.currentCell, joueurId, room.partieId], (err) => {
            if (err) console.error("Erreur update position:", err);
          });
        }
      }, 600); // 600ms per step for smooth animation
    }, 500); // Wait 500ms before starting animation
  });

  // MISE À JOUR DU SCORE
  socket.on('update_score', ({ gameCode, joueurId, points }) => {
    const room = rooms[gameCode];
    if (!room) return;

    const player = room.players.find(p => p.joueurId === joueurId);
    if (player) {
      player.score = (player.score || 0) + points;
    }

    const sql = `UPDATE joueur_partie SET score = score + ? WHERE joueur_id = ? AND partie_id = ?`;
    db.query(sql, [points, joueurId, room.partieId], (err) => {
      if (err) console.error("Erreur update score:", err);
    });

    io.to(gameCode).emit('update_positions', room.players);
  });

  socket.on('open_question_for_player', ({ gameCode, playerId }) => {
    const room = rooms[gameCode];
    if (!room) return socket.emit('error_message', "Salle introuvable");
    const player = room.players.find(p => p.id === playerId);
    if (!player) return socket.emit('error_message', "Joueur introuvable");
    const caseNum = player.currentCell;

    if (!caseNum || caseNum <= 0) {
      return io.to(playerId).emit('open_gameflow', { ok: false, message: "Pas de question sur la case départ.", reason: "START_CELL", gameCode });
    }

    const sql = `
      SELECT cp.num AS case_num, cp.cartes_id AS carte_id, cp.theme_id AS theme_id,
             c.titre AS carte_titre, t.nom AS theme_nom, t.couleur AS theme_couleur, t.logo AS theme_logo
      FROM case_plateau cp
      JOIN cartes c ON cp.cartes_id = c.id
      JOIN theme t ON cp.theme_id = t.id
      WHERE cp.num = ? LIMIT 1`;

    db.query(sql, [caseNum], (err, rows) => {
      if (err || !rows || rows.length === 0) {
        return io.to(playerId).emit('open_gameflow', { ok: false, message: "Erreur/Pas de question", gameCode });
      }
      const r = rows[0];

      // ✅ Si c'est une carte Boost (theme_id = 6), vérifier qu'il reste des questions disponibles
      if (r.theme_id === 6) {
        const sqlCheck = `
          SELECT COUNT(*) AS total FROM Question q
          WHERE q.carte_id = ?
            AND q.id NOT IN (
              SELECT question_id FROM question_posee WHERE partie_id = ?
            )
        `;
        db.query(sqlCheck, [r.carte_id, room.partieId], (err2, countRows) => {
          if (err2 || !countRows) {
            return io.to(playerId).emit('open_gameflow', { ok: false, message: "Erreur vérification Boost", gameCode });
          }
          const questionsRestantes = countRows[0].total;

          if (questionsRestantes === 0) {
            // ✅ Plus de questions Boost disponibles → on saute la case, le joueur avance de 1
            console.log(`[Boost épuisé] Partie ${room.partieId} — case ${caseNum} skippée pour joueur ${player.joueurId}`);
            return io.to(playerId).emit('open_gameflow', {
              ok: false,
              reason: "BOOST_EXHAUSTED",
              message: "Plus de questions Boost disponibles, la case est zappée !",
              gameCode
            });
          }

          // ✅ Il reste des questions → on ouvre normalement
          io.to(playerId).emit('open_gameflow', {
            ok: true, gameCode, joueurId: player.joueurId, caseNum: r.case_num, carteId: r.carte_id,
            partieId: room.partieId,
            theme: { id: r.theme_id, name: r.theme_nom, subtitle: r.carte_titre, color: r.theme_couleur, logo: r.theme_logo }
          });
        });
      } else {
        // Carte normale → on ouvre directement
        io.to(playerId).emit('open_gameflow', {
          ok: true, gameCode, joueurId: player.joueurId, caseNum: r.case_num, carteId: r.carte_id,
          partieId: room.partieId,
          theme: { id: r.theme_id, name: r.theme_nom, subtitle: r.carte_titre, color: r.theme_couleur, logo: r.theme_logo }
        });
      }
    });
  });

  socket.on('close_question', ({ gameCode, playerId }) => {
    if(playerId) io.to(playerId).emit('back_to_board');
    else io.to(gameCode).emit('back_to_board');
  });

  socket.on('question_selected', (data) => {
    io.to(data.gameCode).emit('question_selected', data);
  });

  socket.on('question_closed', (data) => {
    if(data && data.gameCode) {
      io.to(data.gameCode).emit('question_closed');
    }
  });

  socket.on('animateur_evalue_boost', (data) => {
    if(data && data.gameCode) {
      io.to(data.gameCode).emit('boost_evaluated', data);
    }
  });

  socket.on('player_submitted_answer', (data) => {
    if(data && data.gameCode) {
      io.to(data.gameCode).emit('player_submitted_answer', data);
    }
  });

  socket.on('get_initial_players', (gameCode) => {
    const room = rooms[gameCode];
    if (room) socket.emit('update_positions', room.players);
  });

  // FIN DE PARTIE — l'animateur termine la partie en cours
  socket.on('end_game', (gameCode) => {
    const room = rooms[gameCode];
    if (!room) return socket.emit('error_message', 'Salle introuvable');

    const sql = `UPDATE partie SET etat = 'termine' WHERE id = ?`;
    db.query(sql, [room.partieId], (err) => {
      if (err) console.error('Erreur end_game:', err);
      else console.log(`[end_game] Partie ${room.partieId} terminée`);
    });

    room.status = 'termine';
    io.to(gameCode).emit('game_ended', { gameCode });
    delete rooms[gameCode];
  });

  // ANNULATION — l'animateur annule avant le lancement
  socket.on('cancel_game', (gameCode) => {
    const room = rooms[gameCode];
    if (!room) return socket.emit('error_message', 'Salle introuvable');

    const sql = `UPDATE partie SET etat = 'annule' WHERE id = ?`;
    db.query(sql, [room.partieId], (err) => {
      if (err) console.error('Erreur cancel_game:', err);
      else console.log(`[cancel_game] Partie ${room.partieId} annulée`);
    });

    room.status = 'annule';
    io.to(gameCode).emit('game_cancelled', { gameCode });
    delete rooms[gameCode];
  });

  socket.on('disconnect', () => { console.log(`Déconnexion : ${socket.id}`); });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Serveur lancé sur http://localhost:${port} 🚀`);
});