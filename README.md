Cristina Jauregui Bravo
A00405663
# Investigacion

## 1. ¿Cómo contar el número de clientes conectados y notificarle a todos el número de clientes conectados a todos?

## Server (Node.js)
import http from "http";
import { Server } from "socket.io";

const httpServer = http.createServer();
const io = new Server(httpServer, { cors: { origin: "*" } });

function broadcastCount() {
  // número de sockets en el namespace por defecto
  const count = io.of("/").sockets.size;
  io.emit("online-count", count); // se lo manda a todos
}

io.on("connection", (socket) => {
  broadcastCount(); // al conectar, actualiza

  socket.on("disconnect", () => {
    broadcastCount(); // al desconectar, actualiza
  });
});

httpServer.listen(3000);

## Client (browser)
<script src="https://cdn.socket.io/4.7.2/socket.io.min.js"></script>
<script>
  const socket = io("http://localhost:3000");
  socket.on("online-count", (n) => {
    console.log("Conectados:", n);
    // Actualiza tu UI aquí
  });
</script>


## 2. ¿Cómo identificar a cada cliente que se une con un id único?
## Socket.IO ya te da un socket.id único por conexión.
## Si además quieres un ID lógico de usuario (persistente entre reconexiones), envíalo en el auth (o query) del handshake y guárdalo en socket.data.

## Server
io.on("connection", (socket) => {
  const socketId = socket.id; // único por conexión
  const userId = socket.handshake.auth?.userId || socket.handshake.query?.userId;

  if (userId) {
    socket.data.userId = userId;          // lo guardas en la conexión
    socket.join(`user:${userId}`);         // sala personal del usuario
  }

  console.log({ socketId, userId });
});

## Client
const socket = io("http://localhost:3000", {
  auth: { userId: "sagrico-123" }, // tu ID lógico de usuario
});


## 3. ¿Cómo emitir eventos para un sólo cliente de todos los conectados?

## A) Por socketId (directo a un socket específico)
// server
function enviarSoloASocket(socketId, event, payload) {
  io.to(socketId).emit(event, payload);
}

// ejemplo de uso (desde algún handler):
io.on("connection", (socket) => {
  socket.on("ping-a-alguien", ({ toSocketId, data }) => {
    io.to(toSocketId).emit("pong-privado", { from: socket.id, ...data });
  });
});

## B) Por sala personal del usuario (estable y elegante)
Asigna una sala por usuario (ej: user:USER_ID) y emite a esa sala:
// server
io.on("connection", (socket) => {
  const userId = socket.handshake.auth?.userId;
  if (userId) socket.join(`user:${userId}`);
});

function emitirAUsuario(userId, event, payload) {
  io.to(`user:${userId}`).emit(event, payload);
}

## 4. ¿Cómo identificar cuando un usuario se desconectó?

## Server
io.on("connection", (socket) => {
  socket.on("disconnect", (reason) => {
    console.log(`Socket ${socket.id} se desconectó: ${reason}`);
    const userId = socket.data.userId;
    // Si quieres saber si el usuario "ya no tiene" conexiones activas:
    if (userId) {
      const room = io.sockets.adapter.rooms.get(`user:${userId}`);
      const sigueConectado = room && room.size > 0;
      if (!sigueConectado) {
        console.log(`Usuario ${userId} quedó totalmente offline`);
        // Aquí puedes disparar lógica de "usuario offline"
      }
    }
    // Y actualizas conteo global si quieres:
    const count = io.of("/").sockets.size;
    io.emit("online-count", count);
  });
});

## Client
socket.on("disconnect", (reason) => {
  console.log("Me desconecté:", reason);
});



