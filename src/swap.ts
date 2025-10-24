import {
  PublicKey,
  sendAndConfirmTransaction,
  Transaction,
} from "@solana/web3.js";
import { keypair, rpcConnection } from "./utils/onchain.js";
import pkg from "@pump-fun/pump-sdk";

// Initialize SDK
const onlineSdk = new pkg.OnlinePumpSdk(rpcConnection);
const sdk = new pkg.PumpSdk();

export async function buy(mint: string, amountSol: string) {
  const global = await onlineSdk.fetchGlobal();
  const { bondingCurveAccountInfo, bondingCurve, associatedUserAccountInfo } =
    await onlineSdk.fetchBuyState(new PublicKey(mint), keypair.publicKey);

  const instructions = await sdk.buyInstructions({
    global,
    bondingCurveAccountInfo,
    bondingCurve,
    associatedUserAccountInfo,
    mint: new PublicKey(mint),
    user: keypair.publicKey,
    solAmount: BigInt(amountSol),
    amount: pkg.getBuyTokenAmountFromSolAmount({
      global,
      bondingCurve,
      amount: BigInt(amountSol),
      feeConfig: null,
      mintSupply: null,
    }),
    slippage: 10,
  });

  const tx = new Transaction().add(...instructions);

  const txId = await sendAndConfirmTransaction(rpcConnection, tx, [keypair]);

  return txId;
}
