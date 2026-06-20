import { Router } from 'express';
import { gameController } from '../controllers/gameController.js';

const router = Router();

router.get('/daily', gameController.getDaily.bind(gameController));
router.get('/random', gameController.getRandom.bind(gameController));
router.get('/validate', gameController.validateWord.bind(gameController));
router.get('/debug', (req, res) => gameController.getDebug(req, res));

export default router;