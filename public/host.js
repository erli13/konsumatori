const socket = io();

const setupScreen = document.getElementById("setup-screen");
const lobbyScreen = document.getElementById("lobby-screen");
const gameScreen = document.getElementById("game-screen");
const leaderboardScreen = document.getElementById("leaderboard-screen");

const createBtn = document.getElementById("create-btn");
const startBtn = document.getElementById("start-btn");
const nextBtn = document.getElementById("next-btn");

const roomPinDisplay = document.getElementById("room-pin");
const playersList = document.getElementById("players-list");
const playerCountDisplay = document.getElementById("player-count");
const scenarioText = document.getElementById("scenario-text");
const scenarioNumber = document.getElementById("scenario-number");
const votesCastDisplay = document.getElementById("votes-cast");
const totalPlayersDisplay = document.getElementById("total-players");

let currentPin = "";
let playersState = {}; // Mban pikët për çdo lojtar: { id: { name: 'Erli', p: 50, b: 50, i: 50 } }
let totalPlayers = 0;
let currentScenarioIndex = 0;
let votesThisRound = 0;

// PASTE YOUR SCENARIOS ARRAY HERE
const scenarios = [
  {
    text: "Një faqe kërkon t'u shesë të dhënat tuaja palëve të treta në këmbim të një uljeje prej 20%.",
    choice1: { text: "Prano uljen", p: -20, b: +15, i: 0 },
    choice2: { text: "Refuzo", p: +10, b: -10, i: 0 },
  },
  {
    text: "Keni porositur një produkt të dëmtuar. Dyqani refuzon t'ju kthejë paratë.",
    choice1: { text: "Lëre me kaq", p: 0, b: -20, i: -15 },
    choice2: {
      text: "Cito ligjin për Mbrojtjen e Konsumatorit",
      p: 0,
      b: +15,
      i: +20,
    },
  },
  {
    text: "Një aplikacion i ri kërkon leje për të përdorur kamerën dhe mikrofonin, edhe pse është thjesht një lojë shahu.",
    choice1: { text: "Jepi lejet", p: -25, b: 0, i: -5 },
    choice2: { text: "Blloko lejet", p: +15, b: 0, i: +5 },
  },
  {
    text: "Shoh një faqe në Instagram që shet produkte shumë lirë, por nuk ka 'Reviews' dhe faqja është e re.",
    choice1: { text: "Bli produktin", p: -10, b: -25, i: -10 },
    choice2: { text: "Raporto faqen", p: 0, b: 0, i: +15 },
  },
];

// Funksioni për të përzier situatat (Nga kodi yt origjinal)
function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}

createBtn.addEventListener("click", () => {
  socket.emit("createRoom");
});

socket.on("roomCreated", (pin) => {
  currentPin = pin;
  setupScreen.classList.add("hidden");
  lobbyScreen.classList.remove("hidden");
  roomPinDisplay.innerText = pin;

  // Fshi QR code-in e vjetër nëse ka
  document.getElementById("qrcode").innerHTML = "";

  // Krijo linkun e saktë (funksionon edhe në localhost, edhe online)
  const playerUrl = window.location.origin;

  // Gjenero QR Code-in
  new QRCode(document.getElementById("qrcode"), {
    text: playerUrl,
    width: 150,
    height: 150,
    colorDark: "#000000",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H,
  });
});

// Kur futet një lojtar i ri
socket.on("playerJoined", (player) => {
  totalPlayers++;
  playerCountDisplay.innerText = totalPlayers;

  // Regjistrojmë lojtarin me pikët e tij fillestare
  playersState[player.id] = { name: player.name, p: 50, b: 50, i: 50 };

  const li = document.createElement("li");
  li.innerText = player.name;
  li.classList.add("fade-in");
  playersList.appendChild(li);

  if (totalPlayers > 0) {
    startBtn.classList.remove("hidden");
  }
});

// FILLIMI I LOJËS
startBtn.addEventListener("click", () => {
  shuffleArray(scenarios);
  lobbyScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");
  totalPlayersDisplay.innerText = totalPlayers;

  loadScenario();
});

function loadScenario() {
  // Fsheh butonin e tjetrës dhe reseto votat
  nextBtn.classList.add("hidden");
  votesThisRound = 0;
  votesCastDisplay.innerText = votesThisRound;

  const currentScenario = scenarios[currentScenarioIndex];
  scenarioNumber.innerText = `Situata ${currentScenarioIndex + 1} nga ${scenarios.length}`;

  // Animo tekstin (Nga kodi yt origjinal)
  scenarioText.classList.remove("fade-in");
  void scenarioText.offsetWidth;
  scenarioText.classList.add("fade-in");
  scenarioText.innerText = currentScenario.text;

  // Kërkoi serverit t'u dërgojë butonat lojtarëve
  socket.emit("sendScenario", {
    pin: currentPin,
    choices: {
      choice1: currentScenario.choice1.text,
      choice2: currentScenario.choice2.text,
    },
  });
}

// Kur një lojtar voton
socket.on("playerVoted", (data) => {
  const { playerId, choiceIndex } = data;
  const currentScenario = scenarios[currentScenarioIndex];
  const choiceObj =
    choiceIndex === 1 ? currentScenario.choice1 : currentScenario.choice2;

  let pState = playersState[playerId];
  pState.p += choiceObj.p;
  pState.b += choiceObj.b;
  pState.i += choiceObj.i;

  // Sigurohemi që s'kalojnë limitet
  if (pState.p > 100) pState.p = 100;
  if (pState.b > 100) pState.b = 100;
  if (pState.i > 100) pState.i = 100;
  if (pState.p < 0) pState.p = 0;
  if (pState.b < 0) pState.b = 0;
  if (pState.i < 0) pState.i = 0;

  // Llogarisim nëse ishte zgjedhje "E Mirë" (Jeshile) ose "E Keqe" (E Kuqe)
  const netChange = choiceObj.p + choiceObj.b + choiceObj.i;
  const isGood = netChange >= 0;

  // I dërgojmë lojtarit rezultatin e tij specifik
  socket.emit("sendVoteResult", {
    playerId: playerId,
    isGood: isGood,
    newStats: { p: pState.p, b: pState.b, i: pState.i },
  });

  votesThisRound++;
  votesCastDisplay.innerText = votesThisRound;

  if (votesThisRound >= totalPlayers) {
    nextBtn.classList.remove("hidden");
  }
});

nextBtn.addEventListener("click", () => {
  currentScenarioIndex++;
  if (currentScenarioIndex >= scenarios.length) {
    showLeaderboard();
  } else {
    loadScenario();
  }
});

// UPDATED: Show detailed stats for everyone
function showLeaderboard() {
  gameScreen.classList.add("hidden");
  leaderboardScreen.classList.remove("hidden");

  const list = document.getElementById("leaderboard-list");

  let sortedPlayers = Object.values(playersState).map((p) => {
    return {
      name: p.name,
      p: p.p,
      b: p.b,
      i: p.i,
      totalScore: p.p + p.b + p.i, // Just used for sorting who is #1
    };
  });

  sortedPlayers.sort((a, b) => b.totalScore - a.totalScore);

  sortedPlayers.forEach((p, index) => {
    const li = document.createElement("li");
    li.style.marginBottom = "15px";
    li.style.padding = "20px";
    li.style.background = "rgba(0,0,0,0.4)";
    li.style.borderRadius = "10px";
    li.style.textAlign = "left";

    // This creates a nice row for each player showing all 3 stats individually
    li.innerHTML = `
            <div style="font-size: 24px; font-weight: bold; margin-bottom: 15px; color: #00d2ff;">
                #${index + 1} ${p.name}
            </div>
            <div style="display: flex; justify-content: space-around; font-size: 16px; background: rgba(0,0,0,0.2); padding: 10px; border-radius: 8px;">
                <span>Privatësia: <strong style="color: ${p.p > 30 ? "#2ecc71" : "#e74c3c"}">${p.p}</strong></span>
                <span>Buxheti: <strong style="color: ${p.b > 30 ? "#2ecc71" : "#e74c3c"}">${p.b}</strong></span>
                <span>Ndikimi: <strong style="color: ${p.i > 30 ? "#2ecc71" : "#e74c3c"}">${p.i}</strong></span>
            </div>
        `;
    list.appendChild(li);
  });
}
