const express = require("express");
const path = require("path");
const { Server } = require("socket.io");
const { createServer } = require("http");
const cors = require("cors");

const app = express();

const httpServer = createServer(app);

// Configuracion de CORS para Express
app.use(cors({
  origin: "*",
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type"]
}));

const io = new Server(httpServer, {
  path: "/real-time",
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(express.json());
app.use("/app1", express.static(path.join(__dirname, "app1")));
app.use("/app2", express.static(path.join(__dirname, "app2")));

// Estado del juego
let gameState = {
  players: [],
  currentGame: null,
  gameHistory: []
};

// Rutas
app.get("/game-state", (req, res) => {
  res.send(gameState);
});

app.post("/join-game", (req, res) => {
  const { playerName } = req.body;
  
  if (gameState.players.length < 2) {
    const player = {
      id: Date.now(),
      name: playerName,
      choice: null,
      score: 0
    };
    
    gameState.players.push(player);
    
    // El jugador se unio al monitor
    io.emit("player-joined", {
      player: player,
      playersCount: gameState.players.length
    });
    
    res.send({ 
      success: true, 
      playerId: player.id,
      message: gameState.players.length === 2 ? "Game ready!" : "Waiting for another player..." 
    });
  } else {
    res.send({ success: false, message: "Game is full" });
  }
});

app.post("/make-choice", (req, res) => {
  const { playerId, choice } = req.body;
  
  const player = gameState.players.find(p => p.id == playerId);
  if (player) {
    player.choice = choice;
    
    // Eleccion
    io.emit("choice-made", {
      playerName: player.name,
      hasChoice: true
    });
    
    // Chequear si los jugadores hicieron su su eleccion
    const allPlayersReady = gameState.players.length === 2 && 
                            gameState.players.every(p => p.choice !== null);
    
    if (allPlayersReady) {
      // Quien gano
      const result = calculateWinner();
      gameState.currentGame = result;
      gameState.gameHistory.push(result);
      
      // Resultados
      if (result.winner) {
        const winnerPlayer = gameState.players.find(p => p.name === result.winner);
        if (winnerPlayer) {
          winnerPlayer.score++;
        }
      }
      
      // Resultados del juego 
      io.emit("game-result", result);
      
      // Decisiones siguiente ronda
      setTimeout(() => {
        gameState.players.forEach(p => p.choice = null);
        gameState.currentGame = null;
        io.emit("new-round", { players: gameState.players });
      }, 3000);
    }
    
    res.send({ success: true });
  } else {
    res.send({ success: false, message: "Player not found" });
  }
});

app.post("/reset-game", (req, res) => {
  gameState = {
    players: [],
    currentGame: null,
    gameHistory: []
  };
  
  io.emit("game-reset");
  res.send({ message: "Game reset successful" });
});

function calculateWinner() {
  const [player1, player2] = gameState.players;
  const choice1 = player1.choice;
  const choice2 = player2.choice;
  
  let winner = null;
  let result = "tie";
  
  if (choice1 === choice2) {
    result = "tie";
  } else if (
    (choice1 === "rock" && choice2 === "scissors") ||
    (choice1 === "paper" && choice2 === "rock") ||
    (choice1 === "scissors" && choice2 === "paper")
  ) {
    winner = player1.name;
    result = "win";
  } else {
    winner = player2.name;
    result = "win";
  }
  
  return {
    player1: { name: player1.name, choice: choice1 },
    player2: { name: player2.name, choice: choice2 },
    winner: winner,
    result: result,
    timestamp: new Date()
  };
}

httpServer.listen(5050, () =>
  console.log(`Server running at http://localhost:${5050}`)
);