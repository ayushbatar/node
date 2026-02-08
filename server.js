import * as wa from "./server/whatsapp.js";
import fs from "fs";
import * as dbs from "./server/database/index.js";
import dotenv from "dotenv";
dotenv.config();
import * as lib from "./server/lib/index.js";
global.log = lib.log;


/**
 * EXPRESS FOR ROUTING
 */
import express from "express";
const app = express();
import http from "http";
const server = http.createServer(app);

/**
 * CORS CONFIGURATION
 */
import cors from "cors";
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    // Get allowed origins from environment or allow all in development
    const allowedOrigins = [
      process.env.APP_URL || "http://localhost:8000",
      process.env.LARAVEL_URL || "http://localhost:8000",
      "http://localhost",
      "http://localhost:8000",
      "http://localhost:3000",
      "http://127.0.0.1",
      "http://127.0.0.1:8000",
    ];
    
    // In production, be more restrictive
    if (process.env.NODE_ENV === "production") {
      if (allowedOrigins.indexOf(origin) === -1) {
        callback(null, true); // Allow in production but log
        console.log("CORS request from:", origin);
      } else {
        callback(null, true);
      }
    } else {
      callback(null, true); // Allow all in development
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

/**
 * SOCKET.IO
 */
import { Server } from "socket.io";
const io = new Server(server, {
  pingInterval: 25000,
  pingTimeout: 10000,
  cors: corsOptions,
  transports: ["websocket", "polling"],
});

const port = process.env.PORT_NODE;

// Apply CORS middleware
app.use(cors(corsOptions));

// Handle preflight requests
app.options("*", cors(corsOptions));

app.get("/", (req, res) => {
  return res.redirect("/home");
});
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  res.set("Access-Control-Allow-Origin", req.headers.origin || "*");
  res.set("Access-Control-Allow-Credentials", "true");
  req.io = io;
  next();
});

import bodyParser from "body-parser";


app.use(
  bodyParser.urlencoded({
    extended: false,
    limit: "50mb",
    parameterLimit: 100000,
  })
);

app.use(bodyParser.json());
app.use(express.static("src/public"));
import router from "./server/router/index.js"

app.use(router);

io.on("connection", (socket) => {
  console.log("A user connected");

  socket.on("StartConnection", (data) => {
    wa.connectToWhatsApp(data, io);
  });

  socket.on("ConnectViaCode", (data) => {
    wa.connectToWhatsApp(data, io, true);
  });

  socket.on("LogoutDevice", (device) => {
    wa.deleteCredentials(device, io);
  });

  socket.on("disconnect", () => {
    console.log("A user disconnected");
  });
});

server.listen(port, () => {
  console.log(`Server running and listening on port: ${port}`);
});
