const socket = io("http://localhost:3000");

let username = "";

// ========== LOGIN ==========
document.getElementById("save").onclick = () => {
  username = document.getElementById("username").value.trim();
  if (!username) return;

  socket.emit("set-username", username);
  document.getElementById("login-box").classList.add("hidden");
  document.getElementById("chat-box").classList.remove("hidden");
};

// ========== ENVIAR MENSAJES ==========
document.getElementById("send").onclick = sendMessage;

document.getElementById("msg").addEventListener("keyup", e => {
  if (e.key === "Enter") sendMessage();
  if (username) {
    socket.emit("typing", username);
  }
});

function sendMessage() {
  const text = document.getElementById("msg").value.trim();
  if (!text || !username) return;

  socket.emit("chat-message", { username, message: text });
  document.getElementById("msg").value = "";
}

// ========== RECIBIR MENSAJES ==========
socket.on("chat-message", data => {
  addMessage(data.id, data.username, data.message, data.reactions || []);
});

function addMessage(id, user, text, reactions = []) {
  const box = document.getElementById("messages");

  const div = document.createElement("div");
  div.classList.add("message");
  div.dataset.id = id;

  div.innerHTML = `
        <div class="user">${user}</div>
        <div class="text">${text}</div>
        <div class="reactions">
            ${reactions.map(r => `<span>${r}</span>`).join("")}
        </div>
        <div class="reaction-btn">+</div>
    `;

  box.appendChild(div);
  box.scrollTop = box.scrollHeight;

  const btn = div.querySelector(".reaction-btn");
  btn.onclick = e => {
    openReactions(id, e.target);
  };
}

// ========== POPUP DE EMOJIS ==========
function openReactions(id, btnElement) {
  const modal = document.getElementById("emoji-modal");

  const rect = btnElement.getBoundingClientRect();
  modal.style.top = rect.top - 50 + "px";
  modal.style.left = rect.left + "px";

  modal.classList.remove("hidden");

  modal.querySelectorAll(".emoji").forEach(emoji => {
    emoji.onclick = () => {
      if (!username) return;
      socket.emit("reaction", {
        id,
        reaction: emoji.innerText,
        username
      });
      modal.classList.add("hidden");
    };
  });
}

// cerrar popup al click fuera
document.addEventListener("click", e => {
  const modal = document.getElementById("emoji-modal");
  if (!modal.contains(e.target) && !e.target.classList.contains("reaction-btn")) {
    modal.classList.add("hidden");
  }
});

// ========== TYPING INDICATOR ==========
socket.on("typing", user => {
  const t = document.getElementById("typing");
  t.innerText = `${user} está escribiendo...`;

  setTimeout(() => {
    if (t.innerText === `${user} está escribiendo...`) {
      t.innerText = "";
    }
  }, 1500);
});

// ========== USUARIOS ONLINE ==========
socket.on("user-list", list => {
  const ul = document.getElementById("online");
  ul.innerHTML = "";

  list.forEach(u => {
    const li = document.createElement("li");
    li.innerText = u;
    ul.appendChild(li);
  });
});

// ========== ACTUALIZAR REACCIONES ==========
socket.on("reaction-update", data => {
  const msgReactions = document.querySelector(
    `[data-id="${data.id}"] .reactions`
  );
  if (!msgReactions) return;

  msgReactions.innerHTML = data.reactions
    .map(r => `<span>${r}</span>`)
    .join("");
});
