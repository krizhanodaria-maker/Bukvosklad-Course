import type { Request, Response } from 'express';
import { gameService } from '../services/gameService.js';

class GameController {
  async getDaily(_req: Request, res: Response) {
    try {
      const payload = await gameService.getDailyGame();
      return res.json(payload);
    } catch (error) {
      console.error('getDaily error:', error);

      return res.status(400).json({
        ok: false,
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async getRandom(_req: Request, res: Response) {
    try {
      const payload = await gameService.getRandomGame();
      return res.json(payload);
    } catch (error) {
      console.error('getRandom error:', error);

      return res.status(400).json({
        ok: false,
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async getDebug(req: Request, res: Response) {
    try {
      const word = String(req.query.word ?? '').trim().toUpperCase();

      if (!word) {
        return res.status(400).json({
          ok: false,
          message: 'Word is required'
        });
      }

      const payload = await gameService.getDebugGame(word);
      return res.json(payload);
    } catch (error) {
      console.error('getDebug error:', error);

      return res.status(400).json({
        ok: false,
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async validateWord(req: Request, res: Response) {
    try {
      const word = String(req.query.word ?? '').trim().toUpperCase();

      if (!word) {
        return res.status(400).json({
          ok: false,
          message: 'Word is required'
        });
      }

      const payload = await gameService.validateWord(word);
      return res.json(payload);
    } catch (error) {
      console.error('validateWord error:', error);

      return res.status(400).json({
        ok: false,
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
}

export const gameController = new GameController();