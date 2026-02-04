import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { UPLOAD_DIR } from './config/paths';
import jobRoutes from './routes/jobRoutes';
import productRoutes from './routes/productRoutes';
import orderRoutes from './routes/orderRoutes';
import agentRoutes from './routes/agentRoutes';
import web3LabRoutes from './routes/web3LabRoutes';

// Load env from a few common locations (supports running from services/api with env in services/.env)
const envCandidates = [
  path.join(process.cwd(), '.env'),
  path.join(process.cwd(), '../.env'),
  path.join(process.cwd(), '../../.env'),
];
for (const p of envCandidates) {
  if (fs.existsSync(p)) {
    dotenv.config({ path: p });
    break;
  }
}

const app = express();
// Default to 3002 to avoid collision with Next dev servers (often 3000/3001).
const port = Number(process.env.PORT || 3002);

app.use(cors());
app.use(bodyParser.json());
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
app.use('/uploads', express.static(UPLOAD_DIR));

app.use('/api/jobs', jobRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/agent', agentRoutes);
app.use('/api/web3-lab', web3LabRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'arc-agentic-commerce-api' });
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
