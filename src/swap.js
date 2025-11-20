const {
  PublicKey,
  sendAndConfirmTransaction,
  Transaction,
  VersionedTransaction,
} = require("@solana/web3.js")
const { keypair, rpcConnection, getPriorityFees } = require("./utils/onchain.js")
const pump = require("@pump-fun/pump-sdk");
const BN = require("bn.js");
const { fetchWithRetry } = require("./utils/fetch.js");

// Initialize SDK
const onlineSdk = new pump.OnlinePumpSdk(rpcConnection);
const sdk = new pump.PumpSdk();

async function buy(mint, amountSol) {
  const global = await onlineSdk.fetchGlobal();
  const { bondingCurveAccountInfo, bondingCurve, associatedUserAccountInfo } =
    await onlineSdk.fetchBuyState(new PublicKey(mint), keypair.publicKey);

  const amount = new BN(amountSol * 10 ** 9)

  const quoteResponse = await fetchWithRetry(`https://lite-api.jup.ag/swap/v1/quote?slippageBps=5000&outputMint=${mint}&inputMint=So11111111111111111111111111111111111111112&amount=${amount.toString()}`)

  let txId = ""

  try {
    const instructions = await sdk.buyInstructions({
      global,
      bondingCurveAccountInfo,
      bondingCurve,
      associatedUserAccountInfo,
      mint: new PublicKey(mint),
      user: keypair.publicKey,
      solAmount: amount,
      amount: new BN(quoteResponse.outAmount),
      slippage: 20,
    });

    const tx = new Transaction().add(...instructions);

    txId = await sendAndConfirmTransaction(rpcConnection, tx, [keypair]);
  } catch {
    const swapResponse = await fetch("https://lite-api.jup.ag/swap/v1/swap", { headers: { 'Content-Type': 'application/json' }, method: "POST", body: JSON.stringify({ userPublicKey: keypair.publicKey.toBase58(), quoteResponse }) })
    const { swapTransaction } = await swapResponse.json();

    const swapTx = VersionedTransaction.deserialize(
      Buffer.from(swapTransaction, "base64")
    );

    swapTx.sign([keypair]);

    txId = await rpcConnection.sendRawTransaction(swapTx.serialize());
  }

  return { txId, quoteResponse };
}

async function sell(mint, amountToken) {
  const quoteResponse = await fetchWithRetry(`https://lite-api.jup.ag/swap/v1/quote?slippageBps=5000&inputMint=${mint}&outputMint=So11111111111111111111111111111111111111112&amount=${amountToken}`)

  const swapResponse = await fetch("https://lite-api.jup.ag/swap/v1/swap", { headers: { 'Content-Type': 'application/json' }, method: "POST", body: JSON.stringify({ userPublicKey: keypair.publicKey.toBase58(), quoteResponse }) })
  const { swapTransaction } = await swapResponse.json();

  const swapTx = VersionedTransaction.deserialize(
    Buffer.from(swapTransaction, "base64")
  );

  swapTx.sign([keypair]);

  const txId = await rpcConnection.sendRawTransaction(swapTx.serialize());

  return { txId, quoteResponse };
}

module.exports = { buy, sell }
