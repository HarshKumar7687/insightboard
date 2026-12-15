const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const mongoose = require("mongoose");
const Dataset = require("../models/Dataset");
const User = require("../models/User");

const DATA_DIR = path.join(__dirname, "..", "data");
const DATASETS_FILE = path.join(DATA_DIR, "datasets.json");
const USERS_FILE = path.join(DATA_DIR, "users.json");

const isMongoReady = () => mongoose.connection.readyState === 1;

const ensureJsonFile = (filePath) => {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, "[]", "utf8");
  }
};

const readJsonList = (filePath) => {
  ensureJsonFile(filePath);
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeJsonList = (filePath, list) => {
  ensureJsonFile(filePath);
  fs.writeFileSync(filePath, JSON.stringify(list, null, 2), "utf8");
};

const datasetStore = {
  async list() {
    if (isMongoReady()) {
      return Dataset.find().sort({ _id: 1 });
    }
    return readJsonList(DATASETS_FILE);
  },

  async create({ name, columns, rowCount, data }) {
    if (isMongoReady()) {
      const doc = new Dataset({ name, columns, rowCount, data });
      return doc.save();
    }
    const list = readJsonList(DATASETS_FILE);
    const now = new Date().toISOString();
    const record = {
      _id: crypto.randomUUID(),
      name,
      columns,
      rowCount,
      data,
      createdAt: now,
      updatedAt: now,
    };
    list.push(record);
    writeJsonList(DATASETS_FILE, list);
    return record;
  },

  async findById(id) {
    if (isMongoReady()) {
      return Dataset.findById(id);
    }
    const list = readJsonList(DATASETS_FILE);
    return list.find((item) => item._id === id) || null;
  },

  async deleteById(id) {
    if (isMongoReady()) {
      return Dataset.findByIdAndDelete(id);
    }
    const list = readJsonList(DATASETS_FILE);
    const idx = list.findIndex((item) => item._id === id);
    if (idx === -1) return null;
    const [removed] = list.splice(idx, 1);
    writeJsonList(DATASETS_FILE, list);
    return removed;
  },
};

const userStore = {
  async findByUsername(username) {
    if (isMongoReady()) {
      return User.findOne({ username });
    }
    const list = readJsonList(USERS_FILE);
    return list.find((u) => u.username === username) || null;
  },

  async create({ username, password }) {
    if (isMongoReady()) {
      const user = new User({ username, password });
      return user.save();
    }
    const list = readJsonList(USERS_FILE);
    const user = {
      _id: crypto.randomUUID(),
      username,
      password,
      createdAt: new Date().toISOString(),
    };
    list.push(user);
    writeJsonList(USERS_FILE, list);
    return user;
  },
};

module.exports = {
  isMongoReady,
  datasetStore,
  userStore,
};
