type JsonRpcResponse<T> = {
  jsonrpc: '2.0';
  id: number;
  result?: T;
  error?: { code: number; message: string; data?: unknown };
};

export class ArcRpcService {
  static rpcUrl() {
    return process.env.ARC_RPC_URL || 'https://rpc.testnet.arc.network';
  }

  static explorerBase() {
    return process.env.ARC_EXPLORER_BASE || 'https://testnet.arcscan.app';
  }

  private static async call<T>(method: string, params: unknown[] = []): Promise<T> {
    const res = await fetch(this.rpcUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    });
    const json = (await res.json()) as JsonRpcResponse<T>;
    if (json.error) throw new Error(json.error.message || `RPC error ${json.error.code}`);
    return json.result as T;
  }

  static async health() {
    const chainIdHex = await this.call<string>('eth_chainId');
    const blockNumberHex = await this.call<string>('eth_blockNumber');
    return { chainIdHex, blockNumberHex };
  }

  static async getReceipt(txHash: string) {
    return this.call<any>('eth_getTransactionReceipt', [txHash]);
  }

  static async getTx(txHash: string) {
    return this.call<any>('eth_getTransactionByHash', [txHash]);
  }

  static explorerTxUrl(txHash: string) {
    return `${this.explorerBase()}/tx/${txHash}`;
  }
}

