import { Router } from 'express';
import { ProductController } from '../controllers/productController';

const router = Router();

router.post('/', ProductController.createProduct);
router.get('/', ProductController.listProducts);
router.get('/:id', ProductController.getProduct);
router.patch('/:id', ProductController.patchProduct);

export default router;


