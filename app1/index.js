const socket = io("http://localhost:5050", { path: "/real-time" });

// Pantallas
const screen1 = document.getElementById("screen1");
const screen2 = document.getElementById("screen2");
const screen3 = document.getElementById("screen3");
const screen4 = document.getElementById("screen4");

// elementos
const playerNameInput = document.getElementById("player-name");
const joinBtn = document.getElementById("join-btn");
const joinMessage = document.getElementById("join-message");
const currentPlayerSpan = document.getElementById("current-player");
const choiceButtons = document.querySelectorAll(".choice-btn");
const choiceMessage = document.getElementById("choice-message");
const currentScore = document.getElementById("current-score");
const resultTitle = document.getElementById("result-title");
const resultDetails = document.getElementById("result-details");
const countdown = document.getElementById("countdown");

// Estado del juego
let playerId = null;
let playerName = null;
let playerScore = 0;

// Estado inicial
showScreen(1);

// event listeners
joinBtn.addEventListener("click", joinGame);
choiceButtons.forEach(btn => {
    btn.addEventListener("click", () => makeChoice(btn.dataset.choice));
});

// eventos socket 
socket.on("game-result", (result) => {
    showGameResult(result);
    updateScore(result);
});

socket.on("new-round", (data) => {
    showScreen(3);
    choiceMessage.textContent = "";
    enableChoiceButtons();
});

socket.on("game-reset", () => {
    location.reload();
});

// funciones
function showScreen(screenNumber) {
    [screen1, screen2, screen3, screen4].forEach(screen => {
        screen.style.display = "none";
    });
    
    document.getElementById(`screen${screenNumber}`).style.display = "block";
}

async function joinGame() {
    const name = playerNameInput.value.trim();
    
    if (!name) {
        joinMessage.textContent = "Please enter your name";
        return;
    }
    
    try {
        const response = await fetch("http://localhost:5050/join-game", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ playerName: name })
        });
        
        const data = await response.json();
        
        if (data.success) {
            playerId = data.playerId;
            playerName = name;
            currentPlayerSpan.textContent = name;
            
            if (data.message === "Game ready!") {
                showScreen(3);
            } else {
                showScreen(2);
                // Escucha cuando el juego esté listo
                socket.on("player-joined", (joinData) => {
                    if (joinData.playersCount === 2) {
                        showScreen(3);
                    }
                });
            }
        } else {
            joinMessage.textContent = data.message;
        }
    } catch (error) {
        joinMessage.textContent = "Error connecting to game";
        console.error("Error:", error);
    }
}

async function makeChoice(choice) {
    try {
        const response = await fetch("http://localhost:5050/make-choice", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ 
                playerId: playerId,
                choice: choice 
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            choiceMessage.textContent = `You chose ${choice}! Waiting for other player...`;
            disableChoiceButtons();
        }
    } catch (error) {
        console.error("Error making choice:", error);
    }
}

function showGameResult(result) {
    showScreen(4);
    
    const isWinner = result.winner === playerName;
    const isTie = result.result === "tie";
    
    if (isTie) {
        resultTitle.textContent = "It's a Tie! 🤝";
    } else if (isWinner) {
        resultTitle.textContent = "You Win! 🎉";
    } else {
        resultTitle.textContent = "You Lose! 😢";
    }
    
    resultDetails.innerHTML = `
        <div class="battle-result">
            <div class="player-result">
                <p><strong>${result.player1.name}:</strong> ${getChoiceEmoji(result.player1.choice)}</p>
            </div>
            <div class="vs">VS</div>
            <div class="player-result">
                <p><strong>${result.player2.name}:</strong> ${getChoiceEmoji(result.player2.choice)}</p>
            </div>
        </div>
    `;
    
    // cuenta regresiva para la siguiente ronda
    let count = 3;
    const countdownInterval = setInterval(() => {
        count--;
        countdown.textContent = count;
        if (count <= 0) {
            clearInterval(countdownInterval);
            countdown.textContent = "3";
        }
    }, 1000);
}

function updateScore(result) {
    if (result.winner === playerName) {
        playerScore++;
        currentScore.textContent = playerScore;
    }
}

function getChoiceEmoji(choice) {
    const emojis = {
        rock: "🪨 Rock",
        paper: "📄 Paper",
        scissors: "✂️ Scissors"
    };
    return emojis[choice] || choice;
}

function disableChoiceButtons() {
    choiceButtons.forEach(btn => btn.disabled = true);
}

function enableChoiceButtons() {
    choiceButtons.forEach(btn => btn.disabled = false);
}