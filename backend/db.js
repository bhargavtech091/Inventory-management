// db.js - helper to open DB if needed (not required by server.js but provided)
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, 'inventory.db');
const db = new sqlite3.Database(dbPath);
module.exports = db;
