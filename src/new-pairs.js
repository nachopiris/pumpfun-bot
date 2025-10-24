const WebSocket = require("ws")
const { Queue } = require("bullmq")
const { logger } = require("./utils/logger.js")

const queue = new Queue("token-analysis", {
  connection: { host: "localhost", port: 6379 },
});

function listenNewPairs() {
  const ws = new WebSocket("wss://pumpportal.fun/api/data");

  ws.on("open", () => {
    const payload = { method: "subscribeNewToken" };
    ws.send(JSON.stringify(payload));
    logger.info("📡 Listening for new tokens...");
  });

  ws.on("message", (data) => {
    const msg = JSON.parse(data.toString());
    if (!msg.mint) return;
    queue.add(msg.mint, { date: Date.now() }, { delay: 50000 });
  });

  ws.on("error", (err) => {
    logger.error("WebSocket error:", err);
  });

  ws.on("close", () => {
    logger.warn("⚠️ WebSocket closed. Reconnecting in 5s...");
    setTimeout(listenNewPairs, 5000);
  });
}

module.exports = { listenNewPairs }
