const { db } = require("../db.js")

const insertToken = db.prepare(
  "INSERT INTO tokens (mint, market_activity, buy_quote) VALUES (?, ?, ?)"
);

const updateToken = db.prepare(
  "UPDATE tokens SET sell_quote = ? WHERE mint = ?"
);

module.exports = { insertToken, updateToken }
