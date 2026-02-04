import type { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { memoryDb, nowIso } from '../store/memory';
import type { Order, OrderLine, ShippingInfo } from '../types';

function reqString(x: unknown): string | null {
  return typeof x === 'string' && x.trim() ? x.trim() : null;
}

export class OrderController {
  static async createOrder(req: Request, res: Response) {
    const { lines, shipping } = req.body ?? {};
    if (!Array.isArray(lines) || lines.length === 0) {
      res.status(400).json({ error: 'lines is required' });
      return;
    }
    const s = shipping as Partial<ShippingInfo>;
    const fullName = reqString(s?.fullName);
    const email = reqString(s?.email);
    const address1 = reqString(s?.address1);
    const city = reqString(s?.city);
    const postalCode = reqString(s?.postalCode);
    const country = reqString(s?.country);
    if (!fullName || !email || !address1 || !city || !postalCode || !country) {
      res.status(400).json({ error: 'shipping fields missing' });
      return;
    }

    const normalizedLines: OrderLine[] = [];
    for (const line of lines) {
      const productId = reqString(line?.productId);
      const quantity = Number(line?.quantity);
      if (!productId || !Number.isFinite(quantity) || quantity <= 0) continue;
      const product = memoryDb.products.find((p) => p.id === productId);
      if (!product) continue;
      normalizedLines.push({
        productId,
        quantity,
        unitPrice: product.price,
        nameSnapshot: product.name,
      });
    }
    if (normalizedLines.length === 0) {
      res.status(400).json({ error: 'No valid order lines' });
      return;
    }

    const subtotal = normalizedLines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
    const shippingCost = 0;
    const total = subtotal + shippingCost;

    const order: Order = {
      id: `ord_${uuidv4()}`,
      createdAt: nowIso(),
      currency: 'USDC',
      lines: normalizedLines,
      shipping: {
        fullName,
        email,
        address1,
        address2: reqString(s?.address2) ?? undefined,
        city,
        state: reqString(s?.state) ?? undefined,
        postalCode,
        country,
      },
      subtotal,
      shippingCost,
      total,
      txHash: undefined, // mock USDC checkout can populate later
    };

    memoryDb.orders.push(order);
    res.status(201).json(order);
  }

  static async listOrders(req: Request, res: Response) {
    res.json({ items: memoryDb.orders.slice().reverse(), total: memoryDb.orders.length });
  }

  static async getOrder(req: Request, res: Response) {
    const order = memoryDb.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    res.json(order);
  }
}


