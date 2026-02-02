const express = require("express");
const bodyParser = require("body-parser");
const mongoose = require("mongoose");
const http = require("http");
const socketIO = require("socket.io");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
    credentials: true
  }
});
const PORT = process.env.PORT || 3000;

/* ======================
   MongoDB Setup
====================== */
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/whatsapp_bot";
mongoose.connect(MONGODB_URI);

const userSchema = new mongoose.Schema({
  phone: String,
  name: String,
  role: String,
  step: String,
  menu: String,
  animal: String,
  breed: String,
  pregnant: String,
  product: String,
  vetName: String,
  vetPhone: String,
  vetAddress: String,
  vetReason: String,
  vetImage: String,
  vetAudio: String,
  tempVetImage: String,
  tempVetAudio: String,
  listPage: Number,
  vetVisibleRequestIds: [String],
  canApproveDirectly: Boolean,
  pendingVetRequestId: String,
  favoriteVets: [String], // Array of favorite vet phone numbers (for farmers)
  totalConsultations: { type: Number, default: 0 }, // For vets analytics
  totalEarnings: { type: Number, default: 0 }, // For vets analytics
  createdAt: { type: Date, default: Date.now }
});

const requestSchema = new mongoose.Schema({
  type: String,
  requestId: String,
  userToken: String,
  name: String,
  phone: String,
  animal: String,
  breed: String,
  pregnant: String,
  product: String,
  address: String,
  reason: String,
  imageUrl: String,
  audioUrl: String,
  createdAt: { type: Date, default: Date.now }
});

const approvedRequestSchema = new mongoose.Schema({
  requestId: String,
  farmerPhone: String,
  farmerName: String,
  farmerAddress: String,
  problem: String,
  imageUrl: String,
  audioUrl: String,
  approverPhone: String,
  approverName: String,
  approverRole: String,
  approvedAt: Date,
  chatActive: Boolean,
  paymentVerified: Boolean,
  awaitingPayment: Boolean,
  awaitingScreenshot: Boolean,
  paymentAttempt: Number,
  paymentScreenshot: String,
  chatMessages: [{
    senderPhone: String,
    senderName: String,
    senderRole: String,
    recipientPhone: String,
    messageText: String,
    mediaUrl: String,
    mediaType: String,
    timestamp: Date
  }]
});

const messageSchema = new mongoose.Schema({
  from: String,
  to: String,
  message: String,
  mediaUrl: String,
  mediaType: String,
  timestamp: { type: Date, default: Date.now }
});

const User = mongoose.model("web_users", userSchema);
const Request = mongoose.model("requestdetails", requestSchema);
const ApprovedRequest = mongoose.model("approvedrequest", approvedRequestSchema);
const Message = mongoose.model("messages", messageSchema);

app.use(bodyParser.json());
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});

/* ======================
   Media Directory Setup
====================== */
const mediaDir = path.join(__dirname, 'media');
const imagesDir = path.join(mediaDir, 'images');
const audioDir = path.join(mediaDir, 'audio');
const videosDir = path.join(mediaDir, 'videos');

[mediaDir, imagesDir, audioDir, videosDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

app.use('/media', express.static(mediaDir));

/* ======================
   Multer Configuration
====================== */
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let folder;
    if (file.mimetype.startsWith('image/')) folder = imagesDir;
    else if (file.mimetype.startsWith('audio/')) folder = audioDir;
    else if (file.mimetype.startsWith('video/')) folder = videosDir;
    else folder = mediaDir;
    cb(null, folder);
  },
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname);
    const filename = `${Date.now()}_${Math.random().toString(36).substring(7)}${extension}`;
    cb(null, filename);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 100 * 1024 * 1024 }
});

/* ======================
   Constants
====================== */
const ROLES = {
  FARMER: "Farmer",
  VETERINARIAN: "Veterinarian"
};

const MENU_STATES = {
  FARMER_HOME: "farmer_home",
  VET_NAME: "vet_name",
  VET_PHONE: "vet_phone",
  VET_ADDRESS: "vet_address",
  VET_REASON: "vet_reason",
  VET_IMAGE: "vet_image",
  VET_IMAGE_CONFIRM: "vet_image_confirm",
  VET_AUDIO: "vet_audio",
  VET_AUDIO_CONFIRM: "vet_audio_confirm",
  VET_HOME: "vet_home",
  LIST_VET: "list_vet"
};

const PAYMENT_AMOUNT = 30;
const UPI_ID = "farmer@upi";

/* ======================
   Socket.IO
====================== */
const onlineUsers = {};

io.on("connection", (socket) => {
  console.log("🔌 New socket connection:", socket.id);

  socket.on("join", (phone) => {
    console.log("👤 User joined:", phone);
    onlineUsers[phone] = socket.id;
    socket.phone = phone;
    io.emit("userOnline", phone);
  });

  socket.on("notification", (data) => {
    if (onlineUsers[data.to]) {
      io.to(onlineUsers[data.to]).emit("notification", data);
    }
  });

  socket.on("disconnect", () => {
    console.log("❌ User disconnected:", socket.phone);
    if (socket.phone) {
      delete onlineUsers[socket.phone];
      io.emit("userOffline", socket.phone);
    }
  });
});

/* ======================
   Helper Functions
====================== */
function generateToken(prefix) {
  return prefix + "-" + Math.random().toString(36).substring(2, 8).toUpperCase();
}

async function notifyUsers(type, data) {
  const users = await User.find({ step: "completed" });

  for (const user of users) {
    let shouldNotify = false;

    if (type === "cattle" && (user.role === ROLES.TRADER || user.role === ROLES.BROKER)) {
      shouldNotify = true;
    } else if (type === "veterinarian" && user.role === ROLES.VETERINARIAN) {
      shouldNotify = true;
      await User.updateOne(
        { phone: user.phone },
        {
          $set: {
            canApproveDirectly: true,
            pendingVetRequestId: data.requestId
          }
        }
      );
    }

    if (shouldNotify && onlineUsers[user.phone]) {
      io.to(onlineUsers[user.phone]).emit("notification", {
        type,
        data,
        message: `New ${type} request from ${data.name}`
      });
    }
  }
}

/* ======================
   API-ONLY MODE
====================== */
app.get("/", (req, res) => {
  res.json({ status: "ok", message: "Backend API running" });
});
/* ======================
   API ENDPOINTS
====================== */
app.get("/check", async (req, res) => {
  const user = await User.findOne({ phone: req.query.phone });
  res.json({
    exists: !!user,
    completed: user?.step === 'completed'
  });
});

app.post("/login", async (req, res) => {
  const phone = req.body.phone;
  let user = await User.findOne({ phone });

  if (!user) {
    await User.create({ phone, step: "ask_name" });
    return res.json({ needsRegistration: true });
  }

  res.json({
    needsRegistration: user.step !== 'completed',
    user
  });
});

app.post("/register/name", async (req, res) => {
  const { phone, name } = req.body;
  await User.updateOne({ phone }, { $set: { name, step: "ask_role" } }, { upsert: true });
  res.json({ success: true });
});

app.post("/register/role", async (req, res) => {
  const { phone, role } = req.body;
  await User.updateOne({ phone }, { $set: { role, step: "completed" } });
  res.json({ success: true });
});

app.get("/me", async (req, res) => {
  const phone = req.query.phone;
  if (!phone) return res.json({ loggedIn: false });

  const user = await User.findOne({ phone });
  if (!user) return res.json({ loggedIn: false });

  res.json({
    loggedIn: true,
    phone: user.phone,
    name: user.name,
    role: user.role,
    step: user.step
  });
});

app.post("/upload-media", upload.single('file'), async (req, res) => {
  try {
    const file = req.file;
    if (!file) return res.json({ success: false });

    let type = 'images';
    if (file.mimetype.startsWith('audio/')) type = 'audio';
    else if (file.mimetype.startsWith('video/')) type = 'videos';

    const mediaUrl = `/media/${type}/${file.filename}`;
    res.json({ success: true, mediaUrl });
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
});


app.post("/request/veterinarian", async (req, res) => {
  const { phone, name: vetName, phone: vetPhone, address, reason, imageUrl, audioUrl } = req.body;
  const user = await User.findOne({ phone });
  if (!user) {
    return res.status(404).json({ success: false, message: "User not found" });
  }
  const requestId = generateToken("REQ");

  const request = {
    type: "veterinarian",
    requestId,
    userToken: user.phone,
    name: vetName || user.name,
    phone: vetPhone || user.phone,
    address,
    reason,
    imageUrl,
    audioUrl
  };

  await Request.create(request);
  await notifyUsers("veterinarian", request);

  res.json({ success: true, requestId });
});

// Get all approved veterinarian requests
app.get("/approved-requests", async (req, res) => {
  try {
    const approvedRequests = await ApprovedRequest.find({}, 'requestId');
    res.json(approvedRequests);
  } catch (error) {
    console.error('Error fetching approved requests:', error);
    res.status(500).json({ error: 'Failed to fetch approved requests' });
  }
});

app.get("/list/:type", async (req, res) => {
  const { type } = req.params;
  const page = parseInt(req.query.page) || 0;
  const limit = 5;
  const skip = page * limit;

  // Build search filter
  let filter = { type };

  // Search by phone, name, or requestId
  if (req.query.search) {
    const searchRegex = new RegExp(req.query.search, 'i');
    filter.$or = [
      { phone: searchRegex },
      { name: searchRegex },
      { requestId: searchRegex }
    ];
  }

  // Date range filter
  if (req.query.startDate || req.query.endDate) {
    filter.createdAt = {};
    if (req.query.startDate) {
      filter.createdAt.$gte = new Date(req.query.startDate);
    }
    if (req.query.endDate) {
      filter.createdAt.$lte = new Date(req.query.endDate + 'T23:59:59.999Z');
    }
  }

  const total = await Request.countDocuments(filter);
  let records = await Request.find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  if (type === "veterinarian") {
    for (const r of records) {
      const approved = await ApprovedRequest.exists({ requestId: r.requestId });
      r.approved = !!approved;
    }
  }

  res.json({
    records,
    hasMore: (skip + records.length) < total,
    total,
    page
  });
});

app.post("/approve-vet", async (req, res) => {
  const { phone, requestId } = req.body;

  const request = await Request.findOne({ requestId, type: "veterinarian" });
  if (!request) {
    return res.json({ success: false, message: "Request not found" });
  }

  const existing = await ApprovedRequest.findOne({ requestId });
  if (existing) {
    return res.json({ success: false, message: "Already approved" });
  }

  const approver = await User.findOne({ phone });

  const approval = {
    requestId,
    farmerPhone: request.phone,
    farmerName: request.name,
    farmerAddress: request.address,
    problem: request.reason,
    imageUrl: request.imageUrl,
    audioUrl: request.audioUrl,
    approverPhone: phone,
    approverName: approver.name,
    approverRole: approver.role,
    approvedAt: new Date(),
    chatActive: false,
    paymentVerified: false,
    awaitingPayment: true,
    awaitingScreenshot: false,
    paymentAttempt: 1,
    chatMessages: []
  };

  await ApprovedRequest.create(approval);

  // Notify farmer about payment
  if (onlineUsers[request.phone]) {
    io.to(onlineUsers[request.phone]).emit('notification', {
      type: 'payment_request',
      requestId: requestId,
      message: `Your vet request has been approved by ${approver.name}! Please upload payment screenshot of ₹${PAYMENT_AMOUNT}`,
      data: {
        requestId: requestId,
        vetName: approver.name
      }
    });
  }

  res.json({ success: true });
});

app.get("/payment-status", async (req, res) => {
  const { requestId } = req.query;
  const approval = await ApprovedRequest.findOne({ requestId });

  if (!approval) {
    return res.json({ success: false });
  }

  res.json({
    success: true,
    farmerName: approval.farmerName,
    vetName: approval.approverName,
    awaitingPayment: approval.awaitingPayment,
    awaitingScreenshot: approval.awaitingScreenshot,
    paymentScreenshot: approval.paymentScreenshot,
    paymentVerified: approval.paymentVerified,
    paymentAttempt: approval.paymentAttempt || 1
  });
});

app.get("/farmer-pending-payments", async (req, res) => {
  const { phone } = req.query;

  const pending = await ApprovedRequest.findOne({
    farmerPhone: phone,
    paymentVerified: false,
    awaitingPayment: true
  });

  if (pending) {
    res.json({
      hasPending: true,
      requestId: pending.requestId,
      approverName: pending.approverName
    });
  } else {
    res.json({ hasPending: false });
  }
});

app.get("/vet-pending-verifications", async (req, res) => {
  const { phone } = req.query;

  const pending = await ApprovedRequest.find({
    approverPhone: phone,
    paymentVerified: false,
    $or: [
      { awaitingScreenshot: true },
      { awaitingPayment: true }
    ]
  });

  res.json({ pending });
});

app.post("/upload-payment", upload.single('file'), async (req, res) => {
  const requestId = req.body.requestId;
  const farmerPhone = req.body.farmerPhone;
  const file = req.file;

  if (!file) return res.json({ success: false, message: "No file uploaded" });

  const mediaUrl = `/media/images/${file.filename}`;

  await ApprovedRequest.updateOne(
    { requestId },
    {
      $set: {
        paymentScreenshot: mediaUrl,
        awaitingPayment: false,
        awaitingScreenshot: true
      }
    }
  );

  // Notify vet
  const approval = await ApprovedRequest.findOne({ requestId });
  if (approval && onlineUsers[approval.approverPhone]) {
    io.to(onlineUsers[approval.approverPhone]).emit('notification', {
      type: 'payment_screenshot',
      requestId: requestId,
      message: `${approval.farmerName} uploaded payment screenshot`,
      data: {
        requestId: requestId,
        farmerName: approval.farmerName
      }
    });
  }

  res.json({ success: true, mediaUrl });
});

app.post("/verify-payment", async (req, res) => {
  const { requestId, approve } = req.body;
  const approval = await ApprovedRequest.findOne({ requestId });

  if (!approval) {
    return res.json({ success: false, message: "Request not found" });
  }

  if (approve) {
    await ApprovedRequest.updateOne(
      { requestId },
      {
        $set: {
          paymentVerified: true,
          awaitingScreenshot: false,
          awaitingPayment: false,
          chatActive: true
        }
      }
    );

    // Notify farmer
    if (onlineUsers[approval.farmerPhone]) {
      io.to(onlineUsers[approval.farmerPhone]).emit('notification', {
        type: 'chat_active',
        requestId: requestId,
        message: `Payment verified! Chat with ${approval.approverName} is now active.`,
        data: { requestId }
      });
    }

    // Notify vet
    if (onlineUsers[approval.approverPhone]) {
      io.to(onlineUsers[approval.approverPhone]).emit('notification', {
        type: 'chat_active',
        requestId: requestId,
        message: `Payment verified. You can now chat with ${approval.farmerName}`,
        data: { requestId }
      });
    }

    // Update vet analytics
    await User.updateOne(
      { phone: approval.approverPhone },
      {
        $inc: {
          totalConsultations: 1,
          totalEarnings: PAYMENT_AMOUNT
        }
      }
    );

    res.json({ success: true });
  } else {
    // Reject payment
    const newAttempt = (approval.paymentAttempt || 1) + 1;

    if (newAttempt > 3) {
      await ApprovedRequest.deleteOne({ requestId });

      // Notify farmer of rejection
      if (onlineUsers[approval.farmerPhone]) {
        io.to(onlineUsers[approval.farmerPhone]).emit('notification', {
          type: 'payment_rejected',
          message: 'Payment verification failed. Maximum attempts reached.',
          data: {}
        });
      }

      res.json({ success: false, message: 'Max attempts reached' });
    } else {
      await ApprovedRequest.updateOne(
        { requestId },
        {
          $set: {
            awaitingPayment: true,
            awaitingScreenshot: false,
            paymentAttempt: newAttempt,
            paymentScreenshot: null
          }
        }
      );

      // Notify farmer to retry
      if (onlineUsers[approval.farmerPhone]) {
        io.to(onlineUsers[approval.farmerPhone]).emit('notification', {
          type: 'payment_request',
          requestId: requestId,
          message: `Payment verification failed. Please upload a clear screenshot. Attempt ${newAttempt} of 3`,
          data: { requestId }
        });
      }

      res.json({ success: true, retry: true });
    }
  }
});

// FIXED: Chat data endpoint with userPhone parameter
app.get("/chat-data", async (req, res) => {
  const { requestId, userPhone } = req.query;
  const approval = await ApprovedRequest.findOne({ requestId });

  if (!approval) {
    return res.json({ success: false });
  }

  // Determine other person based on current user
  const otherPersonName = userPhone === approval.farmerPhone
    ? approval.approverName
    : approval.farmerName;

  const otherPersonPhone = userPhone === approval.farmerPhone
    ? approval.approverPhone
    : approval.farmerPhone;

  res.json({
    success: true,
    requestId,
    farmerPhone: approval.farmerPhone,
    farmerName: approval.farmerName,
    approverPhone: approval.approverPhone,
    approverName: approval.approverName,
    problem: approval.problem,
    otherPersonName,
    otherPersonPhone,
    chatActive: approval.chatActive || false
  });
});

// Recent chats for a user (to restore after refresh)
app.get("/recent-chats", async (req, res) => {
  const { phone } = req.query;
  if (!phone) return res.status(400).json({ success: false, message: "phone is required" });

  const approvals = await ApprovedRequest.find({
    paymentVerified: true,
    $or: [{ farmerPhone: phone }, { approverPhone: phone }]
  })
    .select(
      "requestId farmerPhone farmerName approverPhone approverName problem approvedAt chatActive endedAt chatMessages"
    )
    .slice("chatMessages", -1);

  const chats = approvals
    .map((a) => {
      const last = a.chatMessages?.[0] || null; // because of slice(-1)
      const isFarmer = a.farmerPhone === phone;
      const updatedAt = last?.timestamp || a.approvedAt || new Date(0);

      return {
        requestId: a.requestId,
        otherPersonName: isFarmer ? a.approverName : a.farmerName,
        otherPersonPhone: isFarmer ? a.approverPhone : a.farmerPhone,
        problem: a.problem,
        chatActive: !!a.chatActive,
        endedAt: a.endedAt || null,
        updatedAt,
        lastMessage: last
          ? {
            senderName: last.senderName,
            senderRole: last.senderRole,
            messageText: last.messageText,
            mediaType: last.mediaType,
            mediaUrl: last.mediaUrl,
            timestamp: last.timestamp
          }
          : null
      };
    })
    .sort((x, y) => new Date(y.updatedAt).getTime() - new Date(x.updatedAt).getTime());

  res.json({ success: true, chats });
});

app.get("/chat-messages", async (req, res) => {
  const { requestId } = req.query;
  const approval = await ApprovedRequest.findOne({ requestId });

  if (!approval) {
    return res.status(404).json({ success: false, messages: [] });
  }

  res.json({ success: true, messages: approval.chatMessages || [] });
});

app.post("/send-chat-message", async (req, res) => {
  const { requestId, senderPhone, messageText, mediaUrl, mediaType } = req.body;

  const approval = await ApprovedRequest.findOne({ requestId });
  const sender = await User.findOne({ phone: senderPhone });

  if (!approval) {
    return res.status(404).json({ success: false, message: "Chat not found" });
  }
  if (!sender) {
    return res.status(404).json({ success: false, message: "Sender not found" });
  }

  // Check if chat is still active
  if (!approval.chatActive) {
    return res.status(403).json({ success: false, message: "Chat has been ended" });
  }

  const recipientPhone = senderPhone === approval.farmerPhone
    ? approval.approverPhone
    : approval.farmerPhone;

  const chatMessage = {
    senderPhone,
    senderName: sender.name,
    senderRole: sender.role,
    recipientPhone,
    messageText,
    mediaUrl,
    mediaType,
    timestamp: new Date()
  };

  await ApprovedRequest.updateOne(
    { requestId },
    { $push: { chatMessages: chatMessage } }
  );

  // Notify recipient via socket
  if (onlineUsers[recipientPhone]) {
    io.to(onlineUsers[recipientPhone]).emit('chat_message', {
      requestId,
      message: chatMessage
    });
  }
});

// Get favorite vets for a farmer
app.get("/favorite-vets", async (req, res) => {
  const { phone } = req.query;
  const user = await User.findOne({ phone });

  if (!user) {
    return res.json({ success: false, favorites: [] });
  }

  const favoritePhones = user.favoriteVets || [];
  if (favoritePhones.length === 0) {
    return res.json({ success: true, favorites: [] });
  }

  // Fetch details for each favorite vet
  const vets = await User.find({ phone: { $in: favoritePhones } });

  const favorites = vets.map(vet => ({
    phone: vet.phone,
    name: vet.name,
    totalConsultations: vet.totalConsultations,
    totalEarnings: vet.totalEarnings
  }));

  res.json({ success: true, favorites });
});

app.post("/remove-favorite", async (req, res) => {
  const { farmerPhone, vetPhone } = req.body;

  await User.updateOne(
    { phone: farmerPhone },
    { $pull: { favoriteVets: vetPhone } }
  );

  res.json({ success: true });
});

app.get("/vet-analytics", async (req, res) => {
  const { phone } = req.query;
  const user = await User.findOne({ phone });

  if (!user) {
    return res.json({ success: false });
  }

  res.json({
    success: true,
    totalConsultations: user.totalConsultations || 0,
    totalEarnings: user.totalEarnings || 0
  });
});


app.post("/end-chat", async (req, res) => {
  const { requestId } = req.body;

  // Get chat details before ending
  const approval = await ApprovedRequest.findOne({ requestId });

  if (!approval) {
    return res.json({ success: false, message: "Chat not found" });
  }

  await ApprovedRequest.updateOne(
    { requestId },
    {
      $set: {
        chatActive: false,
        endedAt: new Date(),
        chatMessages: [] // Clear all chat history
      }
    }
  );

  // Notify both farmer and vet that chat has ended
  if (onlineUsers[approval.farmerPhone]) {
    io.to(onlineUsers[approval.farmerPhone]).emit('chat_ended', {
      requestId: requestId,
      message: 'Chat has been ended'
    });
  }

  if (onlineUsers[approval.approverPhone]) {
    io.to(onlineUsers[approval.approverPhone]).emit('chat_ended', {
      requestId: requestId,
      message: 'Chat has been ended'
    });
  }

  res.json({ success: true });
});

/* ======================
   Favorite Vets Endpoints
====================== */
app.post("/add-favorite", async (req, res) => {
  const { farmerPhone, vetPhone } = req.body;

  const farmer = await User.findOne({ phone: farmerPhone });
  if (!farmer || farmer.role !== "Farmer") {
    return res.status(404).json({ success: false, message: "Farmer not found" });
  }

  const vet = await User.findOne({ phone: vetPhone, role: "Veterinarian" });
  if (!vet) {
    return res.status(404).json({ success: false, message: "Veterinarian not found" });
  }

  // Add to favorites if not already there
  if (!farmer.favoriteVets || !farmer.favoriteVets.includes(vetPhone)) {
    await User.updateOne(
      { phone: farmerPhone },
      { $addToSet: { favoriteVets: vetPhone } }
    );
  }

  res.json({ success: true, message: "Added to favorites" });
});

app.post("/remove-favorite", async (req, res) => {
  const { farmerPhone, vetPhone } = req.body;

  await User.updateOne(
    { phone: farmerPhone },
    { $pull: { favoriteVets: vetPhone } }
  );

  res.json({ success: true, message: "Removed from favorites" });
});

app.get("/favorite-vets", async (req, res) => {
  const { phone } = req.query;

  const farmer = await User.findOne({ phone });
  if (!farmer || !farmer.favoriteVets) {
    return res.json({ success: true, favorites: [] });
  }

  // Get details of favorite vets
  const favoriteVets = await User.find({
    phone: { $in: farmer.favoriteVets },
    role: "Veterinarian"
  }).select("phone name totalConsultations totalEarnings");

  res.json({ success: true, favorites: favoriteVets });
});

/* ======================
   Analytics Endpoint
====================== */
app.get("/vet-analytics", async (req, res) => {
  const { phone } = req.query;

  const vet = await User.findOne({ phone, role: "Veterinarian" });
  if (!vet) {
    return res.status(404).json({ success: false, message: "Veterinarian not found" });
  }

  res.json({
    success: true,
    totalConsultations: vet.totalConsultations || 0,
    totalEarnings: vet.totalEarnings || 0,
    name: vet.name
  });
});

/* ======================
   Start Server
====================== */
server.listen(PORT, () => {
  console.log(`🚀 Complete Web Chat System running on http://localhost:${PORT}`);
  console.log(`📁 Media directory: ${mediaDir}`);
  console.log(`💰 Payment amount: ₹${PAYMENT_AMOUNT}`);
  console.log(`💬 Socket.IO ready for real-time notifications and chat`);
});
