
const express = require("express");
const dotenv = require("dotenv");
const http = require("http");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const path = require("path");

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const postRoutes = require("./routes/postRoutes");
const messageRoutes = require("./routes/messageRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

const Conversation = require("./models/Conversation");
const Message = require("./models/Message");
const Notification = require("./models/Notification");

dotenv.config();

const app = express();

// =====================================
// 1. CORS CONFIGURATION
// =====================================

const corsOptions = {
  origin: process.env.CORS_ORIGIN || "http://localhost:3000",
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  credentials: true,
  allowedHeaders: ["Content-Type", "Authorization"]
};

app.use(cors(corsOptions));

// Handle JSON requests
app.use(express.json());

// =====================================
// 2. CREATE HTTP SERVER
// =====================================

const httpServer = http.createServer(app);

// =====================================
// 3. SOCKET.IO CONFIGURATION
// =====================================

const io = new Server(httpServer, {
  cors: {
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

app.set("io", io);

// =====================================
// 4. BASIC API ROUTE
// =====================================

app.get("/", (req, res) => {
  res.send("API is running...");
});

// =====================================
// 5. STATIC FILES
// =====================================

app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

// =====================================
// 6. API ROUTES
// =====================================

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/notifications", notificationRoutes);

// =====================================
// 7. ONLINE USERS
// =====================================

const onlineUsers = new Map();

// =====================================
// 8. SOCKET AUTHENTICATION
// =====================================

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Authentication required"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    socket.userId = decoded.id;

    return next();

  } catch (error) {
    return next(new Error("Authentication failed"));
  }
});

// =====================================
// 9. SOCKET CONNECTION
// =====================================

io.on("connection", (socket) => {

  onlineUsers.set(socket.userId, socket.id);

  socket.join(socket.userId);

  io.emit("presence:update", {
    userId: socket.userId,
    online: true
  });

  // Typing event
  socket.on("typing", ({ conversationId, recipientId }) => {

    const recipientSocketId = recipientId
      ? onlineUsers.get(recipientId)
      : null;

    if (recipientSocketId) {
      io.to(recipientSocketId).emit("typing", {
        conversationId,
        userId: socket.userId,
        typing: true
      });
    }
  });

  // Stop typing event
  socket.on("stop_typing", ({ conversationId, recipientId }) => {

    const recipientSocketId = recipientId
      ? onlineUsers.get(recipientId)
      : null;

    if (recipientSocketId) {
      io.to(recipientSocketId).emit("typing", {
        conversationId,
        userId: socket.userId,
        typing: false
      });
    }
  });

  // Send message
  socket.on("message:send", async ({ conversationId, content }) => {

    try {

      const text = typeof content === "string"
        ? content.trim()
        : "";

      if (!text || text.length > 2000) {
        socket.emit("message:error", {
          message: "Enter 1 to 2000 characters"
        });
        return;
      }

      const conversation = await Conversation.findOne({
        _id: conversationId,
        participants: socket.userId
      });

      if (!conversation) {
        socket.emit("message:error", {
          message: "Conversation not found"
        });
        return;
      }

      const message = await Message.create({
        conversation: conversation._id,
        sender: socket.userId,
        content: text,
        deliveredAt: new Date()
      });

      await message.populate(
        "sender",
        "username profilePicture"
      );

      conversation.latestMessage = message._id;
      conversation.latestMessageAt = new Date();

      await conversation.save();

      // Create notifications
      for (const participantId of conversation.participants) {

        if (participantId.toString() !== socket.userId) {

          const notification = await Notification.create({
            recipient: participantId,
            sender: socket.userId,
            type: "message",
            conversation: conversation._id
          });

          await notification.populate(
            "sender",
            "username profilePicture"
          );

          const recipientSocketId = onlineUsers.get(
            participantId.toString()
          );

          if (recipientSocketId) {
            io.to(recipientSocketId).emit(
              "notification:new",
              notification
            );
          }
        }
      }

      // Send message to conversation participants
      conversation.participants.forEach((participantId) => {

        const socketId = onlineUsers.get(
          participantId.toString()
        );

        if (socketId) {
          io.to(socketId).emit("message:new", message);
        }
      });

    } catch (error) {

      console.error("Message sending error:", error);

      socket.emit("message:error", {
        message: "Unable to send message"
      });
    }
  });

  // Disconnect
  socket.on("disconnect", () => {

    onlineUsers.delete(socket.userId);

    io.emit("presence:update", {
      userId: socket.userId,
      online: false
    });
  });

});

// =====================================
// 10. 404 HANDLER
// =====================================

app.use((req, res) => {
  res.status(404).json({
    message: "Route not found"
  });
});

// =====================================
// 11. ERROR HANDLER
// =====================================

app.use((error, req, res, next) => {

  console.error("Server error:", error);

  if (res.headersSent) {
    return next(error);
  }

  const statusCode = error.statusCode || 500;

  res.status(statusCode).json({
    message: statusCode === 500
      ? "Internal server error"
      : error.message
  });
});


// =====================================
// 12. SERVER CONFIGURATION
// =====================================

const PORT = process.env.PORT || 5000;

// Render requires binding to 0.0.0.0
const HOST = "0.0.0.0";

// =====================================
// 13. CONNECT DATABASE AND START SERVER
// =====================================

const startServer = async () => {
  try {
    await connectDB();

    console.log("MongoDB connected successfully");

    httpServer.listen(PORT, HOST, () => {
      console.log("================================");
      console.log("SocialBook Backend Started");
      console.log(`Listening on ${HOST}:${PORT}`);
      console.log("Socket.IO enabled");
      console.log("================================");
    });

    httpServer.on("error", (error) => {
      console.error("HTTP Server Error:", error);
      process.exit(1);
    });

  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
