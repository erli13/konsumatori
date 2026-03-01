const socket = io();

const joinScreen = document.getElementById("join-screen");
const waitingScreen = document.getElementById("waiting-screen");
const gameScreen = document.getElementById("game-screen");
const votedScreen = document.getElementById("voted-screen");
const playerStats = document.getElementById("player-stats");

const pinInput = document.getElementById("pin-input");
const nameInput = document.getElementById("name-input");
const joinBtn = document.getElementById("join-btn");
const errorMsg = document.getElementById("error-msg");

const choice1Btn = document.getElementById("choice1-btn");
const choice2Btn = document.getElementById("choice2-btn");
const voteTitle = document.getElementById("vote-title");

let currentPin = "";

joinBtn.addEventListener("click", () => {
  const pin = pinInput.value.trim();
  const nickname = nameInput.value.trim();
  if (pin && nickname) {
    currentPin = pin;
    socket.emit("joinRoom", { pin, nickname });
  } else {
    errorMsg.innerText = "Të lutem plotëso të dyja fushat!";
  }
});

socket.on("joinedSuccessfully", () => {
  joinScreen.classList.add("hidden");
  waitingScreen.classList.remove("hidden");
  errorMsg.innerText = "";
});

socket.on("errorMsg", (msg) => {
  errorMsg.innerText = msg;
});

socket.on("newScenario", (choices) => {
  waitingScreen.classList.add("hidden");
  votedScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");
  playerStats.classList.remove("hidden"); // Show the stats!

  choice1Btn.innerText = choices.choice1;
  choice2Btn.innerText = choices.choice2;
});

function castVote(choiceIndex) {
  socket.emit("submitVote", { pin: currentPin, choiceIndex: choiceIndex });
  gameScreen.classList.add("hidden");

  // Show a neutral screen while waiting for the server to say if it was good/bad
  votedScreen.classList.remove("hidden");
  votedScreen.style.backgroundColor = "transparent";
  voteTitle.innerText = "Duke llogaritur...";
  voteTitle.style.color = "white";
}

choice1Btn.addEventListener("click", () => castVote(1));
choice2Btn.addEventListener("click", () => castVote(2));

// NEW: Receive the result from the Host and turn the screen Green or Red
socket.on("voteResult", (data) => {
  // Update live stats
  document.getElementById("p-val").innerText = data.newStats.p;
  document.getElementById("b-val").innerText = data.newStats.b;
  document.getElementById("i-val").innerText = data.newStats.i;

  // Apply Kahoot style coloring
  if (data.isGood) {
    votedScreen.style.backgroundColor = "rgba(46, 204, 113, 0.2)"; // Green tint
    voteTitle.innerText = "Zgjedhje e Mirë! ✔️";
    voteTitle.style.color = "#2ecc71";
  } else {
    votedScreen.style.backgroundColor = "rgba(231, 76, 60, 0.2)"; // Red tint
    voteTitle.innerText = "Kujdes! ❌";
    voteTitle.style.color = "#e74c3c";
  }
});
