const express = require("express");
const path = require("path"); // Add this at the very top with your other requires
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

// Rruga për Lojtarët (Root URL: domain.com) yes
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "player.html"));
});

// Rruga për Hostin (Host URL: domain.com/host)
app.get("/host", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "host.html"));
});

const rooms = {};

io.on("connection", (socket) => {
  console.log("Një përdorues u lidh:", socket.id);

  // 1. Krijimi i dhomës (E pandryshuar)
  socket.on("createRoom", () => {
    const roomPin = Math.floor(1000 + Math.random() * 9000).toString();
    rooms[roomPin] = { host: socket.id, players: [] };
    socket.join(roomPin);
    socket.emit("roomCreated", roomPin);
  });

  // 2. Lojtari hyn në dhomë (E përditësuar për të dërguar ID-në e lojtarit)
  socket.on("joinRoom", (data) => {
    const { pin, nickname } = data;
    if (rooms[pin]) {
      socket.join(pin);
      rooms[pin].players.push({ id: socket.id, name: nickname });
      socket.emit("joinedSuccessfully");
      // Tani i dërgojmë Host-it edhe ID-në sekrete të lojtarit për t'i llogaritur pikët
      io.to(rooms[pin].host).emit("playerJoined", {
        id: socket.id,
        name: nickname,
      });
    } else {
      socket.emit("errorMsg", "Kodi i dhomës është i gabuar!");
    }
  });

  // --- RREGULLAT E REJA PËR LOJËN --- //

  // 3. Host-i dërgon pyetjen e re te lojtarët
  socket.on("sendScenario", (data) => {
    // data ka PIN-in e dhomës dhe tekstet e zgjedhjeve
    io.to(data.pin).emit("newScenario", data.choices);
  });

  // 4. Lojtari voton nga telefoni
  socket.on("submitVote", (data) => {
    const room = rooms[data.pin];
    if (room) {
      // Ia kalojmë votën vetëm ekranit të Host-it
      io.to(room.host).emit("playerVoted", {
        playerId: socket.id,
        choiceIndex: data.choiceIndex,
      });
    }
  });

  socket.on("disconnect", () => {
    console.log("Përdoruesi u shkëput:", socket.id);
  });

  // 5. Host-i i kthen përgjigje një lojtari specifik nëse zgjedhja ishte e mirë/keqe
  socket.on("sendVoteResult", (data) => {
    io.to(data.playerId).emit("voteResult", data);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Serveri po punon! Hap http://localhost:${PORT} në browser.`);
});
