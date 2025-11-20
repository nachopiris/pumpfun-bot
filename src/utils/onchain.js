const fs = require("fs")
const { Connection, Keypair } = require("@solana/web3.js")

const rpcConnection = new Connection(
  "https://thrumming-neat-valley.solana-mainnet.quiknode.pro/27e733a057e0b8974de460a9417cd75f850c72bd/", "confirmed"
);

const secret = JSON.parse(
  fs.readFileSync("/home/nachopiris/.config/solana/id.json", "utf8")
);
const keypair = Keypair.fromSecretKey(Uint8Array.from(secret));

async function getPriorityFees() {
  const priorityFeesRes = await fetch("https://thrumming-neat-valley.solana-mainnet.quiknode.pro/27e733a057e0b8974de460a9417cd75f850c72bd/", {
    headers: {
      "Content-Type": "application/json"
    },
    method: "POST",
    redirect: "follow",
    body: JSON.stringify({
      "jsonrpc": "2.0",
      "id": 1,
      "method": "qn_estimatePriorityFees",
      "params": {
        "last_n_blocks": 100,
        "account": "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P",
        "api_version": 2
      }
    })
  })

  const priorityFees = await priorityFeesRes.json()

  return priorityFees.result
}

module.exports = { keypair, rpcConnection, getPriorityFees }
