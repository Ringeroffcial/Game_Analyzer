import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";
import UserRouter from "../routers/UserRouter.js";

dotenv.config();

const PORT = process.env.PORT || 5000;
const app = express();

app.use(express.json());
app.use(cors()); // optional for REST API

// Use routes
app.use("/api", UserRouter);

// Create HTTP server for Socket.IO
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173"], // allow your frontend origin
    methods: ["GET", "POST"],
  },
});

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // Example: send initial matches
  socket.emit("matchesData", [
    { match_id: 1, home_team: "Team A", away_team: "Team B", home_score: 0, away_score: 0, status: "live", events: [] },
  ]);

  // Example: live score update after 5s
  setTimeout(() => {
    socket.emit("scoreUpdate", { match_id: 1, home_score: 1, away_score: 0 });
  }, 5000);

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});