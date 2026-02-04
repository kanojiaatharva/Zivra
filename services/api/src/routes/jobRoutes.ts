import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { JobController } from '../controllers/jobController';
import fs from 'node:fs';
import { UPLOAD_DIR } from '../config/paths';

const router = Router();

// Configure Multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

const uploadFields = upload.fields([
  { name: 'front', maxCount: 1 },
  { name: 'back', maxCount: 1 }
]);

router.post('/quote', JobController.quoteJob);
router.post('/', uploadFields, JobController.createJob);
router.get('/', JobController.getJobs);
router.get('/:id/logs', JobController.getJobLogs);
router.get('/:id', JobController.getJob);

export default router;

