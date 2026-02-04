import { Router } from 'express';
import { OrderController } from '../controllers/orderController';

const router = Router();

router.post('/', OrderController.createOrder);
router.get('/', OrderController.listOrders);
router.get('/:id', OrderController.getOrder);

export default router;


