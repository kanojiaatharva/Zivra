// Agent Service to monitor catalog and auto-trigger generation
export class AgentService {
  
  private static dailyBudget = 100.0; // USDC
  private static spentToday = 15.0; // Mock initial spend
  private static allowedCategories = ['woman', 'man', 'kids'] as const;

  static getPolicy() {
    return {
      dailyBudget: this.dailyBudget,
      spentToday: this.spentToday,
      currency: 'USDC',
    };
  }

  static setPolicy(input: { dailyBudget?: number }) {
    if (typeof input.dailyBudget === 'number' && Number.isFinite(input.dailyBudget) && input.dailyBudget > 0) {
      this.dailyBudget = input.dailyBudget;
    }
    return this.getPolicy();
  }

  static async checkPolicies(
    estimatedCost: number,
    category?: string
  ): Promise<{ allowed: boolean; reason?: string }> {
    if (this.spentToday + estimatedCost > this.dailyBudget) {
      return { allowed: false, reason: 'Daily budget exceeded' };
    }
    
    if (typeof category === 'string' && category.trim()) {
      const c = category.trim().toLowerCase();
      if (!this.allowedCategories.includes(c as any)) {
        return { allowed: false, reason: `Category not allowed: ${c}` };
      }
    }
    
    return { allowed: true };
  }

  static async recordSpend(amount: number) {
    this.spentToday += amount;
    console.log(`Agent spend updated: ${this.spentToday}/${this.dailyBudget} USDC`);
  }

  static async autoGenerate(product: any) {
    // Logic to decide if a product needs 3D assets
    // e.g. "If new product && image_count > 1 && no_3d_asset"
    
    const cost = 0.05; // Estimate (matches JobController base cost)
    const policyCheck = await this.checkPolicies(cost, product?.category);
    
    if (policyCheck.allowed) {
      console.log(`Agent Auto-Trigger: Generating assets for ${product.name}`);
      await this.recordSpend(cost);
      // Call GenerationService...
      return true;
    } else {
      console.log(`Agent Blocked: ${policyCheck.reason}`);
      return false;
    }
  }
}

