const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt");
const { userStore } = require("../utils/storage");

// SIGNUP
router.post("/signup", async (req, res) => {
  const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (!username || username.length < 3) {
    return res.status(400).json({ message: "Username must be at least 3 characters." });
  }
  if (!password || password.length < 4) {
    return res.status(400).json({ message: "Password must be at least 4 characters." });
  }

  try {
    const existingUser = await userStore.findByUsername(username);
    if (existingUser) {
      return res.status(400).json({ message: "Username already exists." });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await userStore.create({ username, password: hashedPassword });

    res.status(201).json({
      message: "Account created successfully.",
      user: { id: newUser._id, username: newUser.username },
    });
  } catch (err) {
    res.status(500).json({ message: "Error creating user", error: err.message });
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required." });
  }

  try {
    const user = await userStore.findByUsername(username);
    if (!user) {
      return res.status(401).json({ message: "Invalid username or password." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid username or password." });
    }

    res.status(200).json({
      message: "Login successful.",
      user: { id: user._id, username: user.username },
    });
  } catch (err) {
    res.status(500).json({ message: "Error logging in", error: err.message });
  }
});

module.exports = router;
