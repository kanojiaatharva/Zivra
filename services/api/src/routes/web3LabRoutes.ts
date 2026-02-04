import { Router } from 'express';
import { Web3LabController } from '../controllers/web3LabController';

const router = Router();

// Arc RPC
router.get('/arc/health', Web3LabController.arcHealth);
router.get('/arc/tx/:txHash', Web3LabController.arcVerifyTx);

// Circle Wallets (user-controlled)
router.get('/circle/wallets', Web3LabController.circleListWallets);
router.post('/circle/user/initialize', Web3LabController.circleUserInitialize);
router.post('/circle/wallets/create-challenge', Web3LabController.circleCreateWalletChallenge);
router.get('/circle/wallets/:walletId/balances', Web3LabController.circleWalletBalances);

router.post('/circle/users', Web3LabController.circleCreateUser);
router.post('/circle/users/token', Web3LabController.circleCreateUserToken);
router.post('/circle/auth/device-token/social', Web3LabController.circleDeviceTokenSocial);
router.post('/circle/auth/device-token/email', Web3LabController.circleDeviceTokenEmail);

router.post('/circle/faucet/drip', Web3LabController.circleFaucetDrip);

router.post('/circle/transactions/transfer-challenge', Web3LabController.circleCreateTransferChallenge);
router.get('/circle/transactions', Web3LabController.circleListTransactions);

// Test account sponsored payment (developer-controlled wallet)
router.get('/test-payer/ping', (req, res) => res.json({ ok: true }));
router.get('/test-payer/balance', Web3LabController.testPayerBalance);
router.post('/test-payer/pay', Web3LabController.testPayerPay);

// x402-like paywall demo
router.get('/x402/config', Web3LabController.x402Config);
router.get('/x402/resource', Web3LabController.x402Resource);

export default router;

