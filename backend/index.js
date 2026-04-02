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

function assignUniqueStartingSteps(playerCount) {
  const shuffled = [1, 2, 3, 4, 5].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, playerCount);
}

// Helper function to automatically open question for a player in auto flow
function openQuestionForPlayerAuto(gameCode, playerId, joueurId) {
  const room = rooms[gameCode];
  if (!room) return;
  
  room.isQuestionInProgress = true;
  
  const player = room.players.find(p => p.id === playerId);
  if (!player) return;
  
  const caseNum = player.currentCell;

  
  if (!caseNum || caseNum <= 0) {
    
    room.isQuestionInProgress = false;
    
    moveToNextPlayerAuto(gameCode);
    return;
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
      // Move to next player on error
      room.isQuestionInProgress = false;
      moveToNextPlayerAuto(gameCode);
      return;
    }
    
    const r = rows[0];

    // Check if it's a Boost card (theme_id = 6)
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
          room.isQuestionInProgress = false; 
          moveToNextPlayerAuto(gameCode);
          return;
        }
        
        const questionsRestantes = countRows[0].total;

        if (questionsRestantes === 0) {
          // Plus de questions Boost -> tous les joueurs sur la case avancent d'1
          console.log(`[Boost epuise] Partie ${room.partieId} — case ${caseNum} skippee pour tous les joueurs sur cette case`);
          room.isQuestionInProgress = false;
          io.to(gameCode).emit('open_gameflow', {
            activePlayerSocketId: playerId,
            activePlayerName: player.name,
            ok: false,
            reason: 'BOOST_EXHAUSTED',
            message: 'Plus de questions Boost disponibles, la case est zappee !',
            gameCode,
            caseNum,
          });
          setTimeout(() => {
            advancePlayersOnCell(gameCode, caseNum, 'BOOST_EXHAUSTED');
          }, 500);
          return;
        }

        // Open the question normally
        io.to(gameCode).emit('open_gameflow', {
          ok: true,
          gameCode,
          joueurId,
          caseNum: r.case_num,
          carteId: r.carte_id,
          partieId: room.partieId,
          isAutoFlow: true,
          activePlayerSocketId: playerId,
          activePlayerName: player.name,
          theme: {
            id: r.theme_id,
            name: r.theme_nom,
            subtitle: r.carte_titre,
            color: r.theme_couleur,
            logo: r.theme_logo
          }
        });
      });
    } else {
      // Carte normale — vérifier qu'il reste des questions avant d'ouvrir
      const sqlCheckNormal = `
        SELECT COUNT(*) AS total FROM Question q
        WHERE q.carte_id = ?
          AND q.id NOT IN (
            SELECT question_id FROM question_posee WHERE partie_id = ?
          )
      `;
      db.query(sqlCheckNormal, [r.carte_id, room.partieId], (err2, countRows) => {
        if (err2 || !countRows) {
          // En cas d'erreur DB, on ouvre quand même la carte normalement
          io.to(gameCode).emit('open_gameflow', {
            ok: true,
            gameCode,
            joueurId,
            caseNum: r.case_num,
            carteId: r.carte_id,
            partieId: room.partieId,
            isAutoFlow: true,
            activePlayerSocketId: playerId,
            activePlayerName: player.name,
            theme: {
              id: r.theme_id,
              name: r.theme_nom,
              subtitle: r.carte_titre,
              color: r.theme_couleur,
              logo: r.theme_logo
            }
          });
          return;
        }

        const questionsRestantes = countRows[0].total;

        if (questionsRestantes === 0) {
          // Plus de questions sur cette carte → tous les joueurs de la case avancent d'1
          console.log(`[Carte épuisée] Partie ${room.partieId} — case ${caseNum} (carte ${r.carte_id}) épuisée`);
          room.isQuestionInProgress = false;
          io.to(gameCode).emit('open_gameflow', {
            ok: false,
            reason: 'CARTE_EXHAUSTED',
            message: `Plus de questions disponibles sur cette carte, la case est zappée !`,
            gameCode,
            caseNum,
            activePlayerSocketId: playerId,
            activePlayerName: player.name,
          });
          setTimeout(() => {
            advancePlayersOnCell(gameCode, caseNum, 'CARTE_EXHAUSTED');
          }, 500);
          return;
        }

        // Il reste des questions → ouverture normale
        io.to(gameCode).emit('open_gameflow', {
          ok: true,
          gameCode,
          joueurId,
          caseNum: r.case_num,
          carteId: r.carte_id,
          partieId: room.partieId,
          isAutoFlow: true,
          activePlayerSocketId: playerId,
          activePlayerName: player.name,
          theme: {
            id: r.theme_id,
            name: r.theme_nom,
            subtitle: r.carte_titre,
            color: r.theme_couleur,
            logo: r.theme_logo
          }
        });
      });
    }
  });
}

// Helper : avance TOUS les joueurs présents sur une case donnée d'une case (+1)
// reason : "BOOST_EXHAUSTED" | "CARTE_EXHAUSTED"
function advancePlayersOnCell(gameCode, cellNum, reason) {
  const room = rooms[gameCode];
  if (!room) return;

  const playersOnCell = room.players.filter(p => p.currentCell === cellNum);
  if (playersOnCell.length === 0) {
    moveToNextPlayerAuto(gameCode);
    return;
  }

  let finished = false;

  playersOnCell.forEach(p => {
    p.currentCell = Math.max(0, Math.min(p.currentCell + 1, 31));

    // Sauvegarder la nouvelle position en BDD
    const sql = `UPDATE joueur_partie SET position = ? WHERE joueur_id = ? AND partie_id = ?`;
    db.query(sql, [p.currentCell, p.joueurId, room.partieId], (err) => {
      if (err) console.error(`Erreur update position (${reason}):`, err);
    });

    if (p.currentCell >= 31) finished = true;
  });

  io.to(gameCode).emit('update_positions', room.players);

  if (finished) {
    const ranking = [...room.players].sort((a, b) => b.currentCell - a.currentCell);
    io.to(gameCode).emit('game_finished', ranking);
    room.status = 'finished';
    room.gamePhase = null;
    return;
  }

// ✅ FIX : on rejoue le joueur ACTIF sur sa nouvelle case
  const activePlayerJoueurId = room.turnOrder[room.currentTurnIndex];
  const activePlayer = room.players.find(p => p.joueurId === activePlayerJoueurId);

  if (activePlayer) {
    setTimeout(() => {
      openQuestionForPlayerAuto(gameCode, activePlayer.id, activePlayerJoueurId);
    }, 1000);
  } else {
    setTimeout(() => {
      moveToNextPlayerAuto(gameCode);
    }, 1000);
  }
}

// Helper function to move to the next player in the automatic flow
function moveToNextPlayerAuto(gameCode) {
  const room = rooms[gameCode];
  if (!room || !room.turnOrder) return;

  // ✅ If game is paused, don't proceed to next player
  if (room.isPaused) {
    return;
  }

  // Move to next player in the turn order
  room.currentTurnIndex = (room.currentTurnIndex + 1) % room.turnOrder.length;
  const nextPlayerJoueurId = room.turnOrder[room.currentTurnIndex];
  const nextPlayer = room.players.find(p => p.joueurId === nextPlayerJoueurId);

  if (nextPlayer) {
    // Auto-open question for next player after a short delay
    setTimeout(() => {
      openQuestionForPlayerAuto(gameCode, nextPlayer.id, nextPlayerJoueurId);
    }, 800); // Wait for animations to settle
  }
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
    room.isPaused = false; 
    room.isQuestionInProgress = false;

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
          
          // CREATE TURN ORDER based on dice rolls (smallest first)
          const turnOrder = rollSequence
            .map((rollData, index) => ({
              ...rollData,
              steps: rollData.steps
            }))
            .sort((a, b) => a.steps - b.steps) // Sort by dice roll (smallest first)
            .map(rollData => rollData.joueurId);
          
          // Set up automatic game flow
          room.turnOrder = turnOrder;
          room.currentTurnIndex = 0;
          room.gamePhase = 'auto_flow'; // Mark game as in automatic flow
          
          io.to(roomId).emit('starting_sequence_complete', {
            players: room.players,
            turnOrder: turnOrder
          });
          
          // Automatically ask the first player a question after a short delay
          setTimeout(() => {
            const firstPlayerJoueurId = turnOrder[0];
            const firstPlayer = room.players.find(p => p.joueurId === firstPlayerJoueurId);
            if (firstPlayer) {
              openQuestionForPlayerAuto(roomId, firstPlayer.id, firstPlayerJoueurId);
            }
          }, 1000); // 1 second delay before first question
          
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

  // DEPLACEMENT (CORRIGÉ POUR GÉRER LE RECUL)
  socket.on("move_player", ({ gameCode, joueurId, steps }) => {
    const room = rooms[gameCode];
    if (!room) return;

    const player = room.players.find(p => p.joueurId === joueurId);
    if (!player) return;

    // ✅ Mark question as finished since the answer is being processed
    room.isQuestionInProgress = false;

    // Si steps = 0 (mauvaise réponse ou timeout), on passe direct au suivant
    if (steps === 0) {
      if (room.gamePhase === 'auto_flow' && room.turnOrder) {
        setTimeout(() => {
          moveToNextPlayerAuto(gameCode);
        }, 500);
      }
      return;
    }

    // Délai avant animation
    setTimeout(() => {
      let currentStep = 0;
      
      // On gère la direction (+1 ou -1) et le nombre total d'étapes (en absolu)
      const totalSteps = Math.abs(steps);
      const direction = steps > 0 ? 1 : -1;

      const stepInterval = setInterval(() => {
        currentStep++;
        
        // On applique la direction (+ ou -) et on bloque à 0 ou 31
        player.currentCell = Math.max(0, Math.min(player.currentCell + direction, 31));

        // Met à jour la position sur le frontend
        io.to(gameCode).emit("update_positions", room.players);

        // On arrête si on a fini les étapes OU si on recule contre le mur (case 0)
        if (currentStep >= totalSteps || (direction === -1 && player.currentCell === 0)) {
          clearInterval(stepInterval);

          // Vérifie la victoire
          if (player.currentCell >= 31) {
            const ranking = [...room.players].sort((a, b) => b.currentCell - a.currentCell);
            io.to(gameCode).emit("game_finished", ranking);
            room.status = 'finished';
            room.gamePhase = null;
            return;
          }

          // Passage au joueur suivant
          if (room.gamePhase === 'auto_flow' && room.turnOrder) {
            setTimeout(() => {
              moveToNextPlayerAuto(gameCode);
            }, 1000);
          }

          // Sauvegarde en BDD
          const sql = `UPDATE joueur_partie SET position = ? WHERE joueur_id = ? AND partie_id = ?`;
          db.query(sql, [player.currentCell, joueurId, room.partieId], (err) => {
            if (err) console.error("Erreur update position:", err);
          });
        }
      }, 600); // 600ms par pas
    }, 500); 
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
    
    // Check if auto flow is running - cannot request manual questions during auto flow
    if (room.gamePhase === 'auto_flow') {
      return socket.emit('error_message', "Le jeu est en mode automatique. Les questions sont gérées automatiquement.");
    }
    
    const player = room.players.find(p => p.id === playerId);
    if (!player) return socket.emit('error_message', "Joueur introuvable");
    const caseNum = player.currentCell;

    if (!caseNum || caseNum <= 0) {
      return io.to(gameCode).emit('open_gameflow', {
        ok: false,
        message: "Pas de question sur la case départ.",
        reason: "START_CELL",
        gameCode,
        activePlayerSocketId: playerId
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
        return io.to(gameCode).emit('open_gameflow', {
          ok: false,
          message: "Erreur/Pas de question",
          gameCode,
          activePlayerSocketId: playerId
        });
      }
      const r = rows[0];

      // Si c'est une carte Boost (theme_id = 6), vérifier qu'il reste des questions disponibles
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
            return io.to(gameCode).emit('open_gameflow', {
              ok: false,
              message: "Erreur vérification Boost",
              gameCode,
              activePlayerSocketId: playerId
            });
          }
          const questionsRestantes = countRows[0].total;

          if (questionsRestantes === 0) {
            // Plus de questions Boost disponibles → on saute la case, le joueur avance de 1
            console.log(`[Boost épuisé] Partie ${room.partieId} — case ${caseNum} skippée pour joueur ${player.joueurId}`);
            io.to(gameCode).emit('open_gameflow', {
              activePlayerSocketId: playerId,
              activePlayerName: player.name,
              ok: false,
              reason: "BOOST_EXHAUSTED",
              message: "Plus de questions Boost disponibles, la case est zappée !",
              gameCode
            });
          }

          // Il reste des questions → on ouvre normalement
         io.to(gameCode).emit('open_gameflow', {
            activePlayerSocketId: playerId,
            activePlayerName: player.name,
            ok: true, gameCode, joueurId: player.joueurId, caseNum: r.case_num, carteId: r.carte_id,
            partieId: room.partieId,
            theme: { id: r.theme_id, name: r.theme_nom, subtitle: r.carte_titre, color: r.theme_couleur, logo: r.theme_logo }
          });
        });
      } else {
        // Carte normale → on ouvre directement
        io.to(gameCode).emit('open_gameflow', {
          ok: true,
          gameCode,
          joueurId: player.joueurId,
          caseNum: r.case_num,
          carteId: r.carte_id,
          partieId: room.partieId,
          activePlayerSocketId: playerId,
          activePlayerName: player.name,
          theme: {
            id: r.theme_id,
            name: r.theme_nom,
            subtitle: r.carte_titre,
            color: r.theme_couleur,
            logo: r.theme_logo
          }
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

  // Broadcast quand le joueur actif choisit un niveau
  socket.on('level_selected', (data) => {
    if (data && data.gameCode) {
      io.to(data.gameCode).emit('level_selected', data);
    }
  });

  // Broadcast quand le joueur actif clique une réponse (pour que spectateurs voient)
  socket.on('player_choice_made', (data) => {
    if (data && data.gameCode) {
      io.to(data.gameCode).emit('player_choice_made', data);
    }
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

  // Broadcast player answer feedback to all clients for visual feedback
  socket.on('player_answered', (data) => {
    if(data && data.gameCode) {
      io.to(data.gameCode).emit('player_answered', data);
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

    // Émettre le classement final à tous (joueurs + animateur)
    const ranking = [...room.players].sort((a, b) => b.currentCell - a.currentCell);
    io.to(gameCode).emit('game_finished', ranking);

    room.status = 'termine';
    room.gamePhase = null;

    // Petit délai pour laisser l'écran de fin s'afficher avant la redirection animateur
    setTimeout(() => {
      io.to(gameCode).emit('game_ended', { gameCode });
      delete rooms[gameCode];
    }, 500);
  });
  socket.on('carte_revealed', (data) => {
  io.to(data.gameCode).emit('carte_revealed', data);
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

  // ✅ PAUSE/RESUME TOGGLE
  socket.on('toggle_pause', ({ gameCode }) => {
    const room = rooms[gameCode];
    if (!room) return;

    // Toggle pause state
    room.isPaused = !room.isPaused;

    // Broadcast pause status to all clients
    io.to(gameCode).emit('pause_status_changed', {
      isPaused: room.isPaused,
      isQuestionInProgress: room.isQuestionInProgress
    });

    console.log(`[toggle_pause] Partie ${room.partieId} - isPaused: ${room.isPaused}`);

    // If resuming and no question is in progress, continue to next player
    if (!room.isPaused && !room.isQuestionInProgress && room.gamePhase === 'auto_flow') {
      setTimeout(() => {
        moveToNextPlayerAuto(gameCode);
      }, 500);
    }
  });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Serveur lancé sur http://localhost:${port} `);
});