import crypto from 'node:crypto';

type CircleError = {
  code?: string;
  message?: string;
};

type CirclePublicKeyResponse = { data?: { publicKey?: string } };

export class CircleWalletsService {
  private static baseUrl() {
    return process.env.CIRCLE_BASE_URL || 'https://api.circle.com';
  }

  private static apiKey() {
    return process.env.CIRCLE_API_KEY || '';
  }

  private static entitySecretHex() {
    return process.env.CIRCLE_ENTITY_SECRET || '';
  }

  private static async request<T>(
    method: 'GET' | 'POST',
    path: string,
    opts: { userToken?: string; body?: unknown; query?: Record<string, string | undefined> } = {}
  ): Promise<T> {
    if (!this.apiKey()) {
      throw new Error('Missing CIRCLE_API_KEY');
    }

    const url = new URL(`${this.baseUrl()}${path}`);
    for (const [k, v] of Object.entries(opts.query ?? {})) {
      if (typeof v === 'string' && v.length) url.searchParams.set(k, v);
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey()}`,
      Accept: 'application/json',
    };
    if (opts.userToken) headers['X-User-Token'] = opts.userToken;
    if (method !== 'GET') headers['Content-Type'] = 'application/json';

    const res = await fetch(url.toString(), {
      method,
      headers,
      body: method === 'GET' ? undefined : JSON.stringify(opts.body ?? {}),
    });

    const text = await res.text();
    const json = text ? (JSON.parse(text) as any) : {};
    if (!res.ok) {
      const err: CircleError = json?.error ?? json ?? {};
      const message = err?.message || `Circle ${method} ${path} failed (${res.status})`;
      const out = new Error(message);
      (out as any).status = res.status;
      throw out;
    }
    return json as T;
  }

  static uuid() {
    return crypto.randomUUID();
  }

  // =========
  // Developer-controlled helpers (sponsored test payer)
  // =========

  private static async getEntityPublicKeyPem(): Promise<string> {
    const json = await this.request<CirclePublicKeyResponse>('GET', '/v1/w3s/config/entity/publicKey');
    const pem = json?.data?.publicKey;
    if (!pem) throw new Error('Circle did not return entity publicKey');
    return pem;
  }

  private static encryptEntitySecretToCiphertextBase64(publicKeyPem: string): string {
    const secretHex = this.entitySecretHex();
    if (!secretHex || !/^[0-9a-fA-F]{64}$/.test(secretHex)) {
      throw new Error('Missing/invalid CIRCLE_ENTITY_SECRET (expected 64 hex chars)');
    }

    // OAEP is randomized, so ciphertext will be unique per request as required by Circle.
    const encrypted = crypto.publicEncrypt(
      {
        key: publicKeyPem,
        padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
        oaepHash: 'sha256',
      },
      Buffer.from(secretHex, 'hex')
    );
    return encrypted.toString('base64');
  }

  static async getDeveloperWalletsWithBalances(input: {
    blockchain: string;
    address?: string;
    walletSetId?: string;
    refId?: string;
  }) {
    return this.request<any>('GET', '/v1/w3s/developer/wallets/balances', {
      query: {
        blockchain: input.blockchain,
        address: input.address,
        walletSetId: input.walletSetId,
        refId: input.refId,
        pageSize: '10',
      },
    });
  }

  static async createDeveloperTransfer(input: {
    walletId: string;
    blockchain: string;
    destinationAddress: string;
    amount: string;
    tokenId: string;
    feeLevel?: 'LOW' | 'MEDIUM' | 'HIGH';
    refId?: string;
  }) {
    const publicKeyPem = await this.getEntityPublicKeyPem();
    const entitySecretCiphertext = this.encryptEntitySecretToCiphertextBase64(publicKeyPem);

    return this.request<any>('POST', '/v1/w3s/developer/transactions/transfer', {
      body: {
        idempotencyKey: this.uuid(),
        blockchain: input.blockchain,
        walletId: input.walletId,
        destinationAddress: input.destinationAddress,
        amounts: [input.amount],
        tokenId: input.tokenId,
        feeLevel: input.feeLevel ?? 'MEDIUM',
        refId: input.refId,
        entitySecretCiphertext,
      },
    });
  }

  static async getTransactionById(id: string) {
    return this.request<any>('GET', `/v1/w3s/transactions/${encodeURIComponent(id)}`);
  }

  // Users (PIN auth flow helpers)
  static async createUser(userId: string) {
    return this.request<any>('POST', '/v1/w3s/users', {
      body: { userId },
    });
  }

  static async createUserToken(userId: string) {
    return this.request<any>('POST', '/v1/w3s/users/token', {
      body: { userId },
    });
  }

  // Social / Email auth helpers (device tokens)
  static async createDeviceTokenSocial(deviceId: string) {
    return this.request<any>('POST', '/v1/w3s/users/social/token', {
      body: { idempotencyKey: this.uuid(), deviceId },
    });
  }

  static async createDeviceTokenEmail(deviceId: string, email: string) {
    return this.request<any>('POST', '/v1/w3s/users/email/token', {
      body: { idempotencyKey: this.uuid(), deviceId, email },
    });
  }

  // Wallets
  static async listWallets(userToken: string, blockchain?: string) {
    return this.request<any>('GET', '/v1/w3s/wallets', {
      userToken,
      query: {
        pageSize: '50',
        order: 'DESC',
        blockchain,
      },
    });
  }

  // User initialization (required once after social/email login)
  // Creates an INITIALIZE challenge which sets up PIN + recovery and can also create wallets.
  static async createUserInitializeChallenge(
    userToken: string,
    blockchains: string[],
    accountType: 'EOA' | 'SCA' = 'EOA'
  ) {
    return this.request<any>('POST', '/v1/w3s/user/initialize', {
      userToken,
      body: {
        idempotencyKey: this.uuid(),
        blockchains,
        accountType,
      },
    });
  }

  static async createWalletChallenge(userToken: string, blockchain: string, accountType: 'EOA' | 'SCA' = 'EOA') {
    return this.request<any>('POST', '/v1/w3s/user/wallets', {
      userToken,
      body: {
        idempotencyKey: this.uuid(),
        blockchains: [blockchain],
        accountType,
      },
    });
  }

  static async listWalletBalances(userToken: string, walletId: string) {
    return this.request<any>('GET', `/v1/w3s/wallets/${encodeURIComponent(walletId)}/balances`, {
      userToken,
      query: { pageSize: '50', includeAll: 'true' },
    });
  }

  // Transactions
  static async createTransferChallenge(input: {
    userToken: string;
    walletId: string;
    destinationAddress: string;
    amount: string;
    tokenId: string;
    feeLevel?: 'LOW' | 'MEDIUM' | 'HIGH';
  }) {
    return this.request<any>('POST', '/v1/w3s/user/transactions/transfer', {
      userToken: input.userToken,
      body: {
        idempotencyKey: this.uuid(),
        walletId: input.walletId,
        destinationAddress: input.destinationAddress,
        amounts: [input.amount],
        tokenId: input.tokenId,
        feeLevel: input.feeLevel ?? 'MEDIUM',
      },
    });
  }

  static async listTransactions(userToken: string) {
    return this.request<any>('GET', '/v1/w3s/transactions', {
      userToken,
      query: { pageSize: '50', order: 'DESC' },
    });
  }

  // Faucet (best-effort: try ARC then ARC-TESTNET)
  static async faucetDrip(address: string) {
    const tryOnce = async (blockchain: string) =>
      this.request<any>('POST', '/v1/faucet/drips', {
        body: { address, blockchain, usdc: true },
      });

    try {
      return await tryOnce('ARC');
    } catch {
      return await tryOnce('ARC-TESTNET');
    }
  }
}

