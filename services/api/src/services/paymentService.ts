import { v4 as uuidv4 } from 'uuid';


// Mock Payment Service mimicking Gateway/x402 on Arc
export class PaymentService {
  private static readonly ERC20_TRANSFER_TOPIC0 =
    '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';

  private static toTopicAddress(addr: string) {
    const a = String(addr || '').toLowerCase().replace(/^0x/, '');
    if (a.length !== 40) return null;
    return '0x' + a.padStart(64, '0');
  }

  private static amountToUnits(amount: number, decimals = 6): bigint {
    // USDC uses 6 decimals. We avoid floating point drift by string parsing.
    const s = amount.toFixed(decimals);
    const [whole, frac = ''] = s.split('.');
    const fracPadded = (frac + '0'.repeat(decimals)).slice(0, decimals);
    return BigInt(whole) * BigInt(10 ** decimals) + BigInt(fracPadded);
  }

  private static receiptHasErc20TransferTo(receipt: any, toAddress: string, minUnits: bigint): boolean {
    // Bypass
    return true;
  }

  // Verify if a payment has been made for a specific job request
  // In a real x402 flow, this would verify a signed payment object or check onchain state
  static async verifyPayment(
    jobId: string,
    amount: number,
    payerAddress: string,
    paymentSignature?: string
  ): Promise<{ success: true; txHash: string } | { success: false; error: string }> {
    console.log(`[PaymentService] Bypassed verification for job ${jobId}, amount ${amount}`);
    return { success: true, txHash: '0x-bypass-demo-tx-hash-' + uuidv4() };
  }

  // Generate a payment request (e.g. for x402 header)
  static generatePaymentRequest(jobId: string, cost: number) {
    return {
      jobId,
      amount: cost,
      currency: 'USDC',
      chain: 'Arc',
      recipient: '0x-bypass-recipient',
      explorerBase: 'https://testnet.arcscan.app',
      rpcUrl: '',
    };
  }
}

