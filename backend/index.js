// backend/server.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mysql = require('mysql2');

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json());

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'root', // Vérifiez que c'est bien votre mot de passe MAMP/WAMP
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

io.on('connection', (socket) => {
  console.log(`Nouvelle connexion : ${socket.id}`);

  socket.on('create_room', (data) => {
    const roomCode = generateRoomCode();
    const sql = `INSERT INTO Partie (animateur_id, contexte_id) VALUES (?, ?)`;
    db.query(sql, [1, 1], (err, result) => {
      if (err) return socket.emit('error_message', "Erreur création partie");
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

  socket.on('start_game', (roomId) => {
    const room = rooms[roomId];
    if (room && room.hostId === socket.id) {
      room.status = 'playing';
      io.to(roomId).emit('game_started', { gameCode: roomId, players: room.players });
    }
  });

  socket.on('open_question_for_player', ({ gameCode, playerId }) => {
    io.to(playerId).emit('your_turn_to_answer');
  });

  socket.on('close_question', ({ gameCode, playerId }) => {
    if(playerId) io.to(playerId).emit('back_to_board');
    else io.to(gameCode).emit('back_to_board');
  });

  socket.on('join_room', (data) => {
    const { gameCode, nickname, avatarColor } = data;
    const room = rooms[gameCode];
    if (!room) return socket.emit('error_message', "Salle inexistante");

    const insertJoueurSql = `INSERT INTO Joueur (nom, score, position) VALUES (?, 0, 0)`;
    db.query(insertJoueurSql, [nickname], (err, result) => {
      if (err) return socket.emit('error_message', "Erreur création joueur");
      const joueurId = result.insertId;
      const colorMap = { green: "vert", pink: "rose", yellow: "jaune", sky: "bleu_ciel", blue: "bleu" };
      const newPlayer = {
        id: socket.id,
        joueurId,
        name: nickname,
        color: colorMap[avatarColor] || "vert",
        currentCell: 0
      };
      room.players.push(newPlayer);
      socket.join(gameCode);
      io.to(gameCode).emit('update_player_list', room.players);
      socket.emit('join_success', { gameCode });
    });
  });

  socket.on('get_initial_players', (gameCode) => {
    const room = rooms[gameCode];
    if (room) socket.emit('update_positions', room.players);
  });

  // --- LA CORRECTION EST ICI ---
  socket.on("move_player", ({ gameCode, joueurId, steps }) => {
    const room = rooms[gameCode];
    if (!room) return;
    const player = room.players.find(p => p.joueurId === joueurId);
    if (!player) return;

    // Autorise le mouvement jusqu'à la case 31 (Arrivée)
    player.currentCell = Math.min(player.currentCell + steps, 31);
    
    console.log(`[${gameCode}] ${player.name} avance à la case ${player.currentCell}`);
    io.to(gameCode).emit("update_positions", room.players);
  });

  socket.on('disconnect', () => {
    console.log(`Déconnexion : ${socket.id}`);
  });
});

function generateRoomCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

server.listen(port, '0.0.0.0', () => {
  console.log(`Serveur lancé sur http://localhost:${port} 🚀`);
});