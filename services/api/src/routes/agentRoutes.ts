import { Router } from 'express';
import { AgentController } from '../controllers/agentController';

const router = Router();

router.get('/policy', AgentController.getPolicy);
router.post('/policy', AgentController.setPolicy);

export default router;


