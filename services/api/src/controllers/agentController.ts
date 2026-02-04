import type { Request, Response } from 'express';
import { AgentService } from '../services/agentService';

export class AgentController {
  static async getPolicy(req: Request, res: Response) {
    res.json(AgentService.getPolicy());
  }

  static async setPolicy(req: Request, res: Response) {
    const { dailyBudget } = req.body ?? {};
    const parsed = typeof dailyBudget === 'string' ? Number(dailyBudget) : dailyBudget;
    res.json(AgentService.setPolicy({ dailyBudget: parsed }));
  }
}


