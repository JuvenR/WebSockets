const express = require("express");
const cors = require("cors");
const app = express();
const server = require("http").createServer(app);

const io = require("socket.io")(server, {
  cors: { origin: "*" }
});

app.use(cors());

// socket.id -> username
const users = new Map();

// Mensajes en memoria
// { id, username, message, reactionsByUser: { [username]: emoji } }
const messages = [];

io.on("connection", socket => {
  console.log("Nuevo usuario conectado:", socket.id);

  // ========== REGISTRAR USERNAME ==========
  socket.on("set-username", username => {
    if (!username) return;
    users.set(socket.id, username);
    io.emit("user-list", [...users.values()]);
  });

  // ========== MENSAJE ==========
  socket.on("chat-message", data => {
    if (!data || !data.username || !data.message) return;

    const id =
      Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);

    const msg = {
      id,
      username: data.username,
      message: data.message,
      reactionsByUser: {}
    };

    messages.push(msg);

    // Mandamos array vacío de reacciones al inicio
    io.emit("chat-message", {
      id: msg.id,
      username: msg.username,
      message: msg.message,
      reactions: []
    });
  });

  // ========== TYPING ==========
  socket.on("typing", username => {
    if (!username) return;
    socket.broadcast.emit("typing", username);
  });

  // ========== REACCIONES ==========
  // Cada usuario solo puede tener UNA reacción por mensaje
  socket.on("reaction", ({ id, reaction, username }) => {
    if (!id || !reaction || !username) return;

    const msg = messages.find(m => m.id === id);
    if (!msg) return;

    // Si el usuario ya tiene ESTA reacción, la quitamos (toggle)
    if (msg.reactionsByUser[username] === reaction) {
      delete msg.reactionsByUser[username];
    } else {
      // Si tenía otra distinta, la reemplazamos
      msg.reactionsByUser[username] = reaction;
    }

    const reactionsArr = Object.values(msg.reactionsByUser);

    io.emit("reaction-update", {
      id: msg.id,
      reactions: reactionsArr
    });
  });

  // ========== DESCONEXIÓN ==========
  socket.on("disconnect", () => {
    const username = users.get(socket.id);
    users.delete(socket.id);
    io.emit("user-list", [...users.values()]);
    console.log(`Usuario desconectado: ${username || socket.id}`);
  });
});

server.listen(3000, () => {
  console.log("Servidor WebSocket corriendo en http://localhost:3000");
});
