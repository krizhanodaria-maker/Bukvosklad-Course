import 'dotenv/config';
import app from './app.js';
import { evaluateGuess } from '@shared/game/evaluateGuess.js';
import { renderHintBlocks } from '@shared/game/renderHintBlocks.js';

const PORT = Number(process.env.PORT) || 3010;

app.listen(PORT, () => {
  console.log(`Bukvosklad server running on http://localhost:${PORT}`);
});
