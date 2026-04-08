const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB connection error:", err));

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true }
});

const activitySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true },
  category: { type: String, enum: ["food", "transport", "energy"], required: true },
  co2Value: { type: Number, required: true },
  date: { type: Date, default: Date.now }
});

const User = mongoose.model("User", userSchema);
const Activity = mongoose.model("Activity", activitySchema);

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid token" });
  }
}

app.post("/api/register", async (req, res) => {
  try {
    const { username, email, password } = req.body;

    const existingUser = await User.findOne({
      $or: [{ email }, { username }]
    });

    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      username,
      email,
      password: hashedPassword
    });

    await newUser.save();

    res.status(201).json({ message: "Registration successful" });
  } catch (error) {
    res.status(500).json({ message: "Server error during registration" });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { userId: user._id, username: user.username, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Server error during login" });
  }
});

app.post("/api/activities", authMiddleware, async (req, res) => {
  try {
    const { name, category, co2Value } = req.body;

    const activity = new Activity({
      userId: req.user.userId,
      name,
      category,
      co2Value
    });

    await activity.save();
    res.status(201).json(activity);
  } catch (error) {
    res.status(500).json({ message: "Error saving activity" });
  }
});

app.get("/api/activities", authMiddleware, async (req, res) => {
  try {
    const activities = await Activity.find({ userId: req.user.userId }).sort({ date: -1 });
    res.json(activities);
  } catch (error) {
    res.status(500).json({ message: "Error fetching activities" });
  }
});

app.get("/api/dashboard", authMiddleware, async (req, res) => {
  try {
    const userActivities = await Activity.find({ userId: req.user.userId });

    const totalEmissions = userActivities.reduce((sum, item) => sum + item.co2Value, 0);

    const categoryTotals = {
      food: 0,
      transport: 0,
      energy: 0
    };

    userActivities.forEach(activity => {
      categoryTotals[activity.category] += activity.co2Value;
    });

    let highestCategory = "none";
    let highestValue = 0;

    for (const category in categoryTotals) {
      if (categoryTotals[category] > highestValue) {
        highestValue = categoryTotals[category];
        highestCategory = category;
      }
    }

    const allActivities = await Activity.find();
    const totalAll = allActivities.reduce((sum, item) => sum + item.co2Value, 0);
    const communityAverage = allActivities.length > 0
      ? totalAll / allActivities.length
      : 0;

    const now = new Date();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(now.getDate() - 7);

    const weeklyActivities = userActivities.filter(
      activity => new Date(activity.date) >= sevenDaysAgo
    );

    const weeklyTotal = weeklyActivities.reduce((sum, item) => sum + item.co2Value, 0);

    const uniqueDays = new Set(
      weeklyActivities.map(activity => new Date(activity.date).toDateString())
    );

    const streak = uniqueDays.size;

    res.json({
      totalEmissions,
      categoryTotals,
      highestCategory,
      communityAverage,
      weeklyTotal,
      streak,
      logs: userActivities
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching dashboard data" });
  }
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(process.env.PORT, () => {
  console.log(`Server running on port ${process.env.PORT}`);
});