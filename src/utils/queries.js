const { db } = require("../db.js")

const insertToken = db.prepare(
  "INSERT INTO tokens (mint, market_activity) VALUES (?, ?)"
);

module.exports = { insertToken }
