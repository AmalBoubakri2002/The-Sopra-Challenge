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
  password: 'root', // Vérifiez votre mot de passe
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

io.on('connection', (socket) => {
  console.log(`Nouvelle connexion : ${socket.id}`);

  // --- GESTION DE LA SALLE ---

  socket.on('create_room', (data) => {
    const roomCode = generateRoomCode();
    // On crée la partie en BDD
    const sql = `INSERT INTO Partie (animateur_id, contexte_id) VALUES (?, ?)`;
    db.query(sql, [1, 1], (err, result) => {
      if (err) return socket.emit('error_message', "Erreur création partie");
      
      // On stocke l'ID de la partie pour lier les joueurs plus tard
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

  // Vérifier disponibilités (Couleurs et Pseudos)
  socket.on('check_room_availability', (gameCode) => {
    const room = rooms[gameCode];
    if (room) {
      const takenColors = room.players.map(p => p.rawColor);
      const takenNicknames = room.players.map(p => p.name);
      socket.emit('room_info_update', { takenColors, takenNicknames });
    }
  });

  socket.on('join_room', (data) => {
    const { gameCode, nickname, avatarColor } = data;
    const room = rooms[gameCode];
    
    if (!room) return socket.emit('error_message', "Salle inexistante");

    // 1. Vérification Couleur
    const isColorTaken = room.players.some(p => p.rawColor === avatarColor);
    if (isColorTaken) return socket.emit('error_message', "Ce pion est déjà pris !");

    // 2. Vérification Pseudo (insensible à la casse)
    const isNameTaken = room.players.some(
      p => p.name.trim().toLowerCase() === nickname.trim().toLowerCase()
    );
    if (isNameTaken) return socket.emit('error_message', "Ce pseudo est déjà utilisé !");

    // 3. Insertion Joueur
    const insertJoueurSql = `INSERT INTO Joueur (nom, score, position) VALUES (?, 0, 0)`;
    
    db.query(insertJoueurSql, [nickname], (err, result) => {
      if (err) {
        console.error(err);
        return socket.emit('error_message', "Erreur création joueur");
      }
      
      const joueurId = result.insertId;
      const partieId = room.partieId;

      // Mapping couleur CSS -> BDD
      const colorMap = { 
        '#2ecc71': "vert", 
        '#3498db': "bleu", 
        '#cf022b': "rouge", 
        '#f1c40f': "jaune", 
        '#8b1d82': "violet" 
      };
      const colorName = colorMap[avatarColor] || "vert";

      // 4. ✅ INSERTION DANS LA TABLE DE LIAISON (JOUEUR_PARTIE)
      const insertLinkSql = `INSERT INTO joueur_partie (joueur_id, partie_id, couleur) VALUES (?, ?, ?)`;
      
      db.query(insertLinkSql, [joueurId, partieId, colorName], (errLink) => {
        if (errLink) {
            console.error("Erreur liaison joueur-partie:", errLink);
            // On continue quand même en mémoire pour ne pas bloquer le jeu
        } else {
            console.log(`Lien BDD OK : Joueur ${joueurId} -> Partie ${partieId}`);
        }

        // Mise à jour RAM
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

        // Mises à jour clients
        io.to(gameCode).emit('update_player_list', room.players);
        
        // Broadcast des nouvelles indisponibilités
        const takenColors = room.players.map(p => p.rawColor);
        const takenNicknames = room.players.map(p => p.name);
        io.to(gameCode).emit('room_taken_update', { takenColors, takenNicknames });

        socket.emit('join_success', { gameCode });
      });
    });
  });

  socket.on('start_game', (roomId) => {
    const room = rooms[roomId];
    if (room && room.hostId === socket.id) {
      room.status = 'playing';
      io.to(roomId).emit('game_started', { gameCode: roomId, players: room.players });
    }
  });

  // --- LOGIQUE JEU ---
  socket.on("move_player", ({ gameCode, joueurId, steps }) => {
    const room = rooms[gameCode];
    if (!room) return;
    const player = room.players.find(p => p.joueurId === joueurId);
    if (!player) return;

    player.currentCell = Math.min(player.currentCell + steps, 31);
    io.to(gameCode).emit("update_positions", room.players);
  });

  socket.on('disconnect', () => {
    console.log(`Déconnexion : ${socket.id}`);
  });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Serveur lancé sur http://localhost:${port} 🚀`);
});