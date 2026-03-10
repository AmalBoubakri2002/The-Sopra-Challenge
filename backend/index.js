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
    const sql = `INSERT INTO partie (manager_id, contexte_id) VALUES (?, ?)`;

    db.query(sql, [1, 1], (err, result) => {
      if (err) {
        console.error(err);
        return socket.emit('error_message', "Erreur création partie");
      }

      rooms[roomCode] = {
        partieId: result.insertId,
        players: [],
        maxPlayers: data.maxPlayers,
        status: 'waiting',
        hostId: socket.id
      };

      socket.join(roomCode);
      socket.emit('room_created', { roomId: roomCode });
    });
  });

  // VERIFIER DISPONIBILITÉS (Permet de griser les pions)
  socket.on('check_room_availability', (gameCode) => {
    const room = rooms[gameCode];
    if (room) {
      // TRÈS IMPORTANT : On fait rejoindre la salle au socket pour qu'il reçoive les
      // mises à jour 'room_taken_update' en temps réel pendant qu'il choisit son pion !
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

    if (!room)
      return socket.emit('error_message', "Salle inexistante");

    if (room.players.length >= room.maxPlayers)
      return socket.emit('error_message', "La partie est pleine");

    // Vérification en minuscules pour la sécurité
    const isColorTaken = room.players.some(p => p.rawColor.toLowerCase() === avatarColor.toLowerCase());

    if (isColorTaken)
      return socket.emit('error_message', "Ce pion est déjà pris");

    const isNameTaken = room.players.some(
      p => p.name.trim().toLowerCase() === nickname.trim().toLowerCase()
    );

    if (isNameTaken)
      return socket.emit('error_message', "Pseudo déjà utilisé");

    // COULEUR
    const colorMap = {
      '#2ecc71': "vert",
      '#3498db': "bleu",
      '#cf022b': "rouge",
      '#f1c40f': "jaune",
      '#8b1d82': "violet"
    };

    const colorName = colorMap[avatarColor.toLowerCase()] || "vert"; // Gère la casse

    // 1️⃣ INSERT UTILISATEUR
    const sqlUser = `INSERT INTO utilisateur (nom) VALUES (?)`;

    db.query(sqlUser, [nickname], (err, userResult) => {
      if (err) {
        console.error(err);
        return socket.emit('error_message', "Erreur création utilisateur");
      }

      const userId = userResult.insertId;

      // 2️⃣ INSERT JOUEUR
      const sqlJoueur = `INSERT INTO joueur (id, nom) VALUES (?, ?)`;

      db.query(sqlJoueur, [userId, nickname], (err2) => {
        if (err2) {
          console.error(err2);
          return socket.emit('error_message', "Erreur création joueur");
        }

        const joueurId = userId;
        const partieId = room.partieId;

        // 3️⃣ INSERT JOUEUR_PARTIE
        const sqlLink = `
          INSERT INTO joueur_partie
          (joueur_id, partie_id, couleur, score, position)
          VALUES (?, ?, ?, 0, 0)
        `;

        db.query(sqlLink, [joueurId, partieId, colorName], (err3) => {
          if (err3) console.error("Erreur liaison joueur-partie:", err3);

          const newPlayer = {
            id: socket.id,
            joueurId,
            name: nickname,
            color: colorName,
            rawColor: avatarColor,
            currentCell: 0
          };

          room.players.push(newPlayer);
          socket.join(gameCode);

          io.to(gameCode).emit('update_player_list', room.players);

          // Broadcast pour griser le pion sur les écrans des AUTRES joueurs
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

    // Emit initial game started event with tips menu trigger
    io.to(roomId).emit('game_started', {
      gameCode: roomId,
      players: room.players,
      showTips: true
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
    }, 11500); // Wait for tips to show (10s) + fade out (1.5s)
  });

  // DEPLACEMENT
  socket.on("move_player", ({ gameCode, joueurId, steps }) => {
    const room = rooms[gameCode];
    if (!room) return;
    const player = room.players.find(p => p.joueurId === joueurId);
    if (!player) return;
    player.currentCell = Math.min(player.currentCell + steps, 31);
    io.to(gameCode).emit("update_positions", room.players);
  });

  socket.on('open_question_for_player', ({ gameCode, playerId }) => {
    const room = rooms[gameCode];
    if (!room) return socket.emit('error_message', "Salle introuvable");
    const player = room.players.find(p => p.id === playerId);
    if (!player) return socket.emit('error_message', "Joueur introuvable");
    const caseNum = player.currentCell;

    if (!caseNum || caseNum <= 0) {
      return io.to(playerId).emit('open_gameflow', {
        ok: false, message: "Pas de question sur la case départ.", reason: "START_CELL", gameCode
      });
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
      io.to(playerId).emit('open_gameflow', {
        ok: true, gameCode, joueurId: player.joueurId, caseNum: r.case_num, carteId: r.carte_id,
        theme: { id: r.theme_id, name: r.theme_nom, subtitle: r.carte_titre, color: r.theme_couleur, logo: r.theme_logo }
      });
    });
  });

  socket.on('close_question', ({ gameCode, playerId }) => {
    if(playerId) io.to(playerId).emit('back_to_board');
    else io.to(gameCode).emit('back_to_board');
  });

  // ✅ NOUVEAU : Relais de la question sélectionnée vers l'animateur
  socket.on('question_selected', (data) => {
    io.to(data.gameCode).emit('question_selected', data);
  });

  // ✅ NOUVEAU : Relais de la fermeture de la question vers l'animateur
  socket.on('question_closed', (data) => {
    if(data && data.gameCode) {
      io.to(data.gameCode).emit('question_closed');
    }
  });

  socket.on('get_initial_players', (gameCode) => {
    const room = rooms[gameCode];
    if (room) socket.emit('update_positions', room.players);
  });

  socket.on('disconnect', () => { console.log(`Déconnexion : ${socket.id}`); });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Serveur lancé sur http://localhost:${port} 🚀`);
});