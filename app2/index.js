const socket = io("http://localhost:5050", { path: "/real-time" });

// Pantallas
const screen1 = document.getElementById("screen1");
const screen2 = document.getElementById("screen2");
const screen3 = document.getElementById("screen3");

// Elementos pantalla 1
const playersCount = document.getElementById("players-count");
const playersList = document.getElementById("players-list");
const statusMessage = document.getElementById("status-message");

// Elementos pantalla 2
const player1Name = document.getElementById("player1-name");
const player2Name = document.getElementById("player2-name");
const player1Score = document.getElementById("player1-score");
const player2Score = document.getElementById("player2-score");
const player1Status = document.getElementById("player1-status");
const player2Status = document.getElementById("player2-status");

// Elementos pantalla 3
const roundWinner = document.getElementById("round-winner");
const resultPlayer1Name = document.getElementById("result-player1-name");
const resultPlayer2Name = document.getElementById("result-player2-name");
const resultPlayer1Choice = document.getElementById("result-player1-choice");
const resultPlayer2Choice = document.getElementById("result-player2-choice");
const finalPlayer1Name = document.getElementById("final-player1-name");
const finalPlayer2Name = document.getElementById("final-player2-name");
const finalPlayer1Score = document.getElementById("final-player1-score");
const finalPlayer2Score = document.getElementById("final-player2-score");
const resultCountdown = document.getElementById("result-countdown");

// Elementos en comun
const historyList = document.getElementById("history-list");

// Botones
const resetButtons = document.querySelectorAll("[id^='reset-game-btn']");
const getStateBtn = document.getElementById("get-state-btn");

// Estado del juego
let currentGameState = {
    players: [],
    currentGame: null,
    gameHistory: []
};

// Estado inicial
showScreen(1);
getGameState();

// event listeners
resetButtons.forEach(btn => {
    btn.addEventListener("click", resetGame);
});

getStateBtn.addEventListener("click", getGameState);

// eventos socket 
socket.on("player-joined", (data) => {
    updatePlayersDisplay(data);
    
    if (data.playersCount === 2) {
        statusMessage.textContent = "All players ready! Game can begin.";
        showScreen(2);
        setupGameScreen();
    }
});

socket.on("choice-made", (data) => {
    updatePlayerStatus(data.playerName, "Choice made! ✓");
});

socket.on("game-result", (result) => {
    currentGameState.currentGame = result;
    currentGameState.gameHistory.push(result);
    
    // Actualizar resultados de jugadores
    const player1 = currentGameState.players.find(p => p.name === result.player1.name);
    const player2 = currentGameState.players.find(p => p.name === result.player2.name);
    
    if (result.winner === player1.name) {
        player1.score++;
    } else if (result.winner === player2.name) {
        player2.score++;
    }
    
    showGameResult(result);
    updateGameHistory();
});

socket.on("new-round", (data) => {
    currentGameState.players = data.players;
    showScreen(2);
    setupGameScreen();
    resetPlayerStatuses();
});

socket.on("game-reset", () => {
    location.reload();
});

// funciones
function showScreen(screenNumber) {
    [screen1, screen2, screen3].forEach(screen => {
        screen.style.display = "none";
    });
    
    document.getElementById(`screen${screenNumber}`).style.display = "block";
}

async function getGameState() {
    try {
        const response = await fetch("http://localhost:5050/game-state");
        const data = await response.json();
        currentGameState = data;
        
        updateDisplay();
    } catch (error) {
        console.error("Error getting game state:", error);
    }
}

function updateDisplay() {
    const playerCount = currentGameState.players.length;
    playersCount.textContent = playerCount;
    
    if (playerCount === 0) {
        playersList.innerHTML = "<p>No players connected</p>";
        statusMessage.textContent = "Waiting for players to join...";
        showScreen(1);
    } else if (playerCount === 1) {
        playersList.innerHTML = `<p>• ${currentGameState.players[0].name}</p>`;
        statusMessage.textContent = "Waiting for one more player...";
        showScreen(1);
    } else if (playerCount === 2) {
        playersList.innerHTML = `
            <p>• ${currentGameState.players[0].name}</p>
            <p>• ${currentGameState.players[1].name}</p>
        `;
        statusMessage.textContent = "All players ready! Game in progress.";
        
        if (currentGameState.currentGame) {
            showGameResult(currentGameState.currentGame);
        } else {
            showScreen(2);
            setupGameScreen();
        }
    }
    
    updateGameHistory();
}

function updatePlayersDisplay(data) {
    playersCount.textContent = data.playersCount;
    
    if (data.playersCount === 1) {
        playersList.innerHTML = `<p>• ${data.player.name}</p>`;
        statusMessage.textContent = "Waiting for one more player...";
    }
}

function setupGameScreen() {
    if (currentGameState.players.length >= 2) {
        player1Name.textContent = currentGameState.players[0].name;
        player2Name.textContent = currentGameState.players[1].name;
        player1Score.textContent = currentGameState.players[0].score;
        player2Score.textContent = currentGameState.players[1].score;
        
        resetPlayerStatuses();
    }
}

function resetPlayerStatuses() {
    player1Status.textContent = "Waiting for choice...";
    player2Status.textContent = "Waiting for choice...";
    player1Status.className = "choice-status";
    player2Status.className = "choice-status";
}

function updatePlayerStatus(playerName, status) {
    if (currentGameState.players[0] && currentGameState.players[0].name === playerName) {
        player1Status.textContent = status;
        player1Status.className = "choice-status made";
    } else if (currentGameState.players[1] && currentGameState.players[1].name === playerName) {
        player2Status.textContent = status;
        player2Status.className = "choice-status made";
    }
}

function showGameResult(result) {
    showScreen(3);
    
    // Jugador
    if (result.result === "tie") {
        roundWinner.textContent = "It's a Tie! 🤝";
    } else {
        roundWinner.textContent = `${result.winner} Wins! 🎉`;
    }
    
    // Nombres y decisiones 
    resultPlayer1Name.textContent = result.player1.name;
    resultPlayer2Name.textContent = result.player2.name;
    resultPlayer1Choice.innerHTML = getChoiceDisplay(result.player1.choice);
    resultPlayer2Choice.innerHTML = getChoiceDisplay(result.player2.choice);
    
    // Resultados finales
    const player1 = currentGameState.players.find(p => p.name === result.player1.name);
    const player2 = currentGameState.players.find(p => p.name === result.player2.name);
    
    finalPlayer1Name.textContent = result.player1.name;
    finalPlayer2Name.textContent = result.player2.name;
    finalPlayer1Score.textContent = player1 ? player1.score : 0;
    finalPlayer2Score.textContent = player2 ? player2.score : 0;
    
    // Cuanta regresiva
    let count = 3;
    const countdownInterval = setInterval(() => {
        count--;
        resultCountdown.textContent = count;
        if (count <= 0) {
            clearInterval(countdownInterval);
            resultCountdown.textContent = "3";
        }
    }, 1000);
}

function getChoiceDisplay(choice) {
    const displays = {
        rock: "<span class='choice-emoji'>🪨</span><br>Rock",
        paper: "<span class='choice-emoji'>📄</span><br>Paper", 
        scissors: "<span class='choice-emoji'>✂️</span><br>Scissors"
    };
    return displays[choice] || choice;
}

function updateGameHistory() {
    if (currentGameState.gameHistory.length === 0) {
        historyList.innerHTML = "<p>No games played yet</p>";
        return;
    }
    
    const historyHTML = currentGameState.gameHistory
        .slice(-5) // Muestra ultimos 5 juegos
        .reverse() // Lo más reciente primero
        .map((game, index) => {
            const time = new Date(game.timestamp).toLocaleTimeString();
            const result = game.result === "tie" ? "Tie" : `${game.winner} won`;
            return `
                <div class="history-item">
                    <span class="history-time">${time}</span> - 
                    ${game.player1.name} (${getChoiceEmoji(game.player1.choice)}) vs 
                    ${game.player2.name} (${getChoiceEmoji(game.player2.choice)}) - 
                    <strong>${result}</strong>
                </div>
            `;
        })
        .join("");
        
    historyList.innerHTML = historyHTML;
}

function getChoiceEmoji(choice) {
    const emojis = {
        rock: "🪨",
        paper: "📄",
        scissors: "✂️"
    };
    return emojis[choice] || choice;
}

async function resetGame() {
    try {
        const response = await fetch("http://localhost:5050/reset-game", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            }
        });
        
        const data = await response.json();
        console.log(data.message);
        
        // Restablecer el estado local
        currentGameState = {
            players: [],
            currentGame: null,
            gameHistory: []
        };
        
        // Restablecer la pantalla
        showScreen(1);
        updateDisplay();
        
    } catch (error) {
        console.error("Error resetting game:", error);
    }
}