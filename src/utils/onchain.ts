import fs from "fs";
import { Connection, Keypair } from "@solana/web3.js";

export const rpcConnection = new Connection(
  "https://api.mainnet-beta.solana.com"
);

const secret = JSON.parse(
  fs.readFileSync("/home/nachopiris/.config/solana/id.json", "utf8")
);
export const keypair = Keypair.fromSecretKey(Uint8Array.from(secret));
