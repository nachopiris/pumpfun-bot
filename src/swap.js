const {
  PublicKey,
  sendAndConfirmTransaction,
  Transaction,
  ComputeBudgetProgram,
} = require("@solana/web3.js")
const { keypair, rpcConnection, getPriorityFees } = require("./utils/onchain.js")
const pump = require("@pump-fun/pump-sdk");
const BN = require("bn.js");

// Initialize SDK
const onlineSdk = new pump.OnlinePumpSdk(rpcConnection);
const sdk = new pump.PumpSdk();

async function buy(mint, amountSol) {
  const priorityFees = await getPriorityFees()
  const global = await onlineSdk.fetchGlobal();
  const { bondingCurveAccountInfo, bondingCurve, associatedUserAccountInfo } =
    await onlineSdk.fetchBuyState(new PublicKey(mint), keypair.publicKey);

  const amount = new BN(amountSol * 10 ** 9)

  const instructions = await sdk.buyInstructions({
    global,
    bondingCurveAccountInfo,
    bondingCurve,
    associatedUserAccountInfo,
    mint: new PublicKey(mint),
    user: keypair.publicKey,
    solAmount: amount,
    amount: pump.getBuyTokenAmountFromSolAmount({
      global,
      bondingCurve,
      amount,
      feeConfig: null,
      mintSupply: null,
    }),
    slippage: 20,
  });

  const priorityInstruction = ComputeBudgetProgram.setComputeUnitPrice({ microLamports: priorityFees.recommended });

  const tx = new Transaction().add(priorityInstruction).add(...instructions);

  const txId = await sendAndConfirmTransaction(rpcConnection, tx, [keypair]);

  return txId;
}

async function sell(mint, amountToken) {
  const global = await onlineSdk.fetchGlobal();
  const { bondingCurveAccountInfo, bondingCurve, associatedUserAccountInfo } =
    await onlineSdk.fetchSellState(new PublicKey(mint), keypair.publicKey);

  const amount = new BN(amountToken)

  const instructions = await sdk.sellInstructions({
    global,
    bondingCurveAccountInfo,
    bondingCurve,
    associatedUserAccountInfo,
    mint: new PublicKey(mint),
    user: keypair.publicKey,
    amount,
    solAmount: pump.getSellSolAmountFromTokenAmount({
      global,
      bondingCurve,
      amount,
      feeConfig: null,
      mintSupply: null,
    }),
    slippage: 10000,
  });

  const tx = new Transaction().add(...instructions);

  const txId = await sendAndConfirmTransaction(rpcConnection, tx, [keypair]);

  return txId;
}

module.exports = { buy, sell }
