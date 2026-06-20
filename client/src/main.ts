import './styles/reset.css';
import './styles/variables.css';
import './styles/app.css';

import { fetchDailyGame, fetchRandomGame, fetchDebugGame, validateWord } from './api/gameApi.js';import { evaluateGuess } from '@shared/game/evaluateGuess.js';
import type { GuessTile } from '@shared/types/game.js';
import { buildKeyboardState } from '@shared/game/buildKeyboardState.js';

const MIN_WORD_LENGTH = 4;
const MAX_WORD_LENGTH = 10;

const DAILY_STATE_KEY = 'bukvosklad-daily-state-v1';
const STATS_KEY = 'bukvosklad-stats-v1';

type GameMode = 'daily' | 'random' | 'debug';
type ToastType = 'info' | 'error' | 'success';

interface SavedDailyState {
  dateKey: string;
  targetWord: string;
  wordLength: number;
  guesses: GuessTile[][];
  finished: boolean;
  won: boolean;
}

interface StatsData {
  played: number;
  wins: number;
  losses: number;
  currentStreak: number;
  bestStreak: number;
  guessDistribution: Record<string, number>;
}

const root = document.querySelector<HTMLDivElement>('#app');

if (!root) {
  throw new Error('#app not found');
}

root.innerHTML = `
  <main class="app">
    <header class="topbar">
      <div class="brand">
        <h1>БУКВОСКЛАД</h1>
        <p id="subStatus" class="hidden"></p>
      </div>

      <div class="topbar-tools">
        <button id="menuFabBtn" type="button" class="icon-btn hidden" aria-label="Меню">🏠</button>
        <button id="statsFabBtn" type="button" class="icon-btn" aria-label="Статистика">📊</button>
        <button id="settingsFabBtn" type="button" class="icon-btn" aria-label="Налаштування">⚙️</button>
        <div class="timer hidden" id="timer"></div>
      </div>
    </header>

    <section class="game">
      <section class="menu-screen" id="menuScreen">
        <div class="menu-card">
          <button id="dailyBtn" type="button" class="menu-btn primary">Щоденне слово</button>
          <button id="randomBtn" type="button" class="menu-btn">Випадкове слово</button>

          <div class="input-row debug-row">
            <input
              id="debugWordInput"
              type="text"
              placeholder="Слово для дебагу"
              autocomplete="off"
              autocapitalize="characters"
              spellcheck="false"
            />
            <button id="debugBtn" type="button" class="menu-btn">Дебаг</button>
          </div>
        </div>
      </section>

      <section class="game-shell hidden" id="gameShell">
        <section class="board-wrap" id="boardWrap">
          <section class="board" id="board">
            <div class="board-rows" id="boardRows"></div>

            <section class="guess-panel" id="guessPanel">
              <div class="guess-row">
                <input
                  id="guessInput"
                  type="text"
                  maxlength="10"
                  autocomplete="off"
                  autocapitalize="characters"
                  autocorrect="off"
                  spellcheck="false"
                  inputmode="none"
                />
              </div>
            </section>
          </section>
        </section>
      </section>
    </section>

    <section class="keyboard-dock hidden" id="keyboardDock">
      <section class="keyboard" id="keyboard"></section>
    </section>

    <section class="overlay hidden" id="statsOverlay">
      <div class="overlay-backdrop" data-close-overlay="stats"></div>
      <div class="overlay-card stats-popup">
        <div class="stats-popup-head">
          <h2>Статистика</h2>
          <button id="closeStatsBtn" type="button" class="icon-btn" aria-label="Закрити">✕</button>
        </div>

        <div class="stats-popup-grid" id="statsGrid"></div>

        <div class="stats-popup-dist">
          <h3>Історія ігор</h3>
          <div class="dist-list" id="statsDist"></div>
        </div>

        <div class="stats-popup-share">
          <div class="share-timer-box">
            <div class="share-label">Наступне слово</div>
            <div class="timer" id="statsTimer"></div>
          </div>
          <button id="shareBtn" type="button" class="small-btn success">Поділитися</button>
        </div>
      </div>
    </section>

    <section class="overlay hidden" id="settingsOverlay">
      <div class="overlay-backdrop" data-close-overlay="settings"></div>
      <div class="overlay-card settings-popup">
        <div class="stats-popup-head">
          <h2>Налаштування</h2>
          <button id="closeSettingsBtn" type="button" class="icon-btn" aria-label="Закрити">✕</button>
        </div>

        <div class="settings-list">
          <button class="settings-item" type="button" disabled>Складний режим — Maintenance</button>
          <button class="settings-item" type="button" disabled>Темна тема — Maintenance</button>
          <button class="settings-item" type="button" disabled>Контрастні кольори — Maintenance</button>
        </div>
      </div>
    </section>

    <div class="daily-float hidden" id="dailyFloat"></div>
    <div class="toast" id="toast"></div>
  </main>
`;

let targetWord = '';
let guesses: GuessTile[][] = [];
let currentMode: GameMode | null = null;
let currentDateKey = '';
let currentWordLength = 0;
let gameFinished = false;
let gameWon = false;
let timerIntervalId: number | null = null;

const subStatusEl = document.getElementById('subStatus') as HTMLParagraphElement;
const timerEl = document.getElementById('timer') as HTMLDivElement;
const statsTimerEl = document.getElementById('statsTimer') as HTMLDivElement;
const keyboardEl = document.getElementById('keyboard') as HTMLDivElement;
const keyboardDockEl = document.getElementById('keyboardDock') as HTMLDivElement;
const inputEl = document.getElementById('guessInput') as HTMLInputElement;
const toastEl = document.getElementById('toast') as HTMLDivElement;
const dailyFloatEl = document.getElementById('dailyFloat') as HTMLDivElement;

const menuScreenEl = document.getElementById('menuScreen') as HTMLDivElement;
const menuFabBtn = document.getElementById('menuFabBtn') as HTMLButtonElement;
const gameShellEl = document.getElementById('gameShell') as HTMLDivElement;

const statsOverlayEl = document.getElementById('statsOverlay') as HTMLDivElement;
const settingsOverlayEl = document.getElementById('settingsOverlay') as HTMLDivElement;

const dailyBtn = document.getElementById('dailyBtn') as HTMLButtonElement;
const randomBtn = document.getElementById('randomBtn') as HTMLButtonElement;
const debugWordInput = document.getElementById('debugWordInput') as HTMLInputElement;
const debugBtn = document.getElementById('debugBtn') as HTMLButtonElement;

const shareBtn = document.getElementById('shareBtn') as HTMLButtonElement;

const statsFabBtn = document.getElementById('statsFabBtn') as HTMLButtonElement;
const settingsFabBtn = document.getElementById('settingsFabBtn') as HTMLButtonElement;
const closeStatsBtn = document.getElementById('closeStatsBtn') as HTMLButtonElement;
const closeSettingsBtn = document.getElementById('closeSettingsBtn') as HTMLButtonElement;

const statsGridEl = document.getElementById('statsGrid') as HTMLDivElement;
const statsDistEl = document.getElementById('statsDist') as HTMLDivElement;

function setSubStatus(message: string) {
  subStatusEl.textContent = message;
  subStatusEl.classList.toggle('hidden', !message);
}

function showToast(message: string, type: ToastType = 'info') {
  toastEl.textContent = message;
  toastEl.dataset.type = type;
  toastEl.classList.add('show');

  window.setTimeout(() => {
    toastEl.classList.remove('show');
  }, 2400);
}

function showDailyFloat(message: string) {
  dailyFloatEl.textContent = message;
  dailyFloatEl.classList.remove('hidden');
}

function hideDailyFloat() {
  dailyFloatEl.textContent = '';
  dailyFloatEl.classList.add('hidden');
}

function defaultStats(): StatsData {
  return {
    played: 0,
    wins: 0,
    losses: 0,
    currentStreak: 0,
    bestStreak: 0,
    guessDistribution: {}
  };
}

function loadStats(): StatsData {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return defaultStats();
    return { ...defaultStats(), ...JSON.parse(raw) } as StatsData;
  } catch {
    return defaultStats();
  }
}

function saveStats(stats: StatsData) {
  localStorage.setItem(STATS_KEY, JSON.stringify(stats));
}

function updateStats(win: boolean, attemptsUsed: number) {
  const stats = loadStats();

  stats.played += 1;

  if (win) {
    stats.wins += 1;
    stats.currentStreak += 1;
    stats.bestStreak = Math.max(stats.bestStreak, stats.currentStreak);
    stats.guessDistribution[String(attemptsUsed)] =
      (stats.guessDistribution[String(attemptsUsed)] ?? 0) + 1;
  } else {
    stats.losses += 1;
    stats.currentStreak = 0;
  }

  saveStats(stats);
}

function loadSavedDailyState(): SavedDailyState | null {
  try {
    const raw = localStorage.getItem(DAILY_STATE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedDailyState;
  } catch {
    return null;
  }
}

function saveDailyState() {
  if (currentMode !== 'daily' || !currentDateKey || !targetWord) return;

  const state: SavedDailyState = {
    dateKey: currentDateKey,
    targetWord,
    wordLength: currentWordLength,
    guesses,
    finished: gameFinished,
    won: gameWon
  };

  localStorage.setItem(DAILY_STATE_KEY, JSON.stringify(state));
}

function clearBoardState() {
  guesses = [];
  gameFinished = false;
  gameWon = false;
  targetWord = '';
  currentDateKey = '';
  currentWordLength = 0;
  shareBtn.classList.add('hidden');
  inputEl.value = '';
}

function lockGame() {
  inputEl.disabled = true;
}

function unlockGame() {
  inputEl.disabled = false;
}

function showMenu() {
  menuScreenEl.classList.remove('hidden');
  gameShellEl.classList.add('hidden');
  keyboardDockEl.classList.add('hidden');
  menuFabBtn.classList.add('hidden');
  timerEl.classList.add('hidden');
  setSubStatus('');
  hideDailyFloat();
}

function showGame() {
  menuScreenEl.classList.add('hidden');
  gameShellEl.classList.remove('hidden');
  keyboardDockEl.classList.remove('hidden');
  menuFabBtn.classList.remove('hidden');
}

function getNextMidnight(): Date {
  const now = new Date();
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  return next;
}

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(
    seconds
  ).padStart(2, '0')}`;
}

function stopDailyTimer() {
  if (timerIntervalId !== null) {
    window.clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
}

function updateDailyTimer() {
  if (currentMode !== 'daily') {
    timerEl.classList.add('hidden');
    statsTimerEl.classList.add('hidden');
    return;
  }

  const now = Date.now();
  const nextMidnight = getNextMidnight().getTime();
  const value = formatCountdown(nextMidnight - now);

  timerEl.textContent = value;
  statsTimerEl.textContent = value;

  timerEl.classList.add('hidden');

  if (!statsOverlayEl.classList.contains('hidden')) {
    statsTimerEl.classList.remove('hidden');
  }
}

function startDailyTimer() {
  stopDailyTimer();
  updateDailyTimer();
  timerIntervalId = window.setInterval(updateDailyTimer, 1000);
}

function isAnyOverlayOpen(): boolean {
  return !statsOverlayEl.classList.contains('hidden') || !settingsOverlayEl.classList.contains('hidden');
}

function openStats() {
  renderStats();
  statsOverlayEl.classList.remove('hidden');
}

function closeStats() {
  statsOverlayEl.classList.add('hidden');
  statsFabBtn.focus();
}

function openSettings() {
  settingsOverlayEl.classList.remove('hidden');
}

function closeSettings() {
  settingsOverlayEl.classList.add('hidden');
  settingsFabBtn.focus();
}

function renderStats() {
  const stats = loadStats();
  const winRate = stats.played ? Math.round((stats.wins / stats.played) * 100) : 0;

  statsGridEl.innerHTML = `
    <div class="stat-line"><span>Всього ігор</span><strong>${stats.played}</strong></div>
    <div class="stat-line"><span>% перемог</span><strong>${winRate}</strong></div>
    <div class="stat-line"><span>Поточна серія</span><strong>${stats.currentStreak}</strong></div>
    <div class="stat-line"><span>Найкраща серія</span><strong>${stats.bestStreak}</strong></div>
  `;

  const maxStep = Math.max(currentWordLength || 6, 10);
  const entries = Array.from({ length: maxStep - 1 }, (_, i) => String(i + 1));

  statsDistEl.innerHTML = entries
    .map((step) => {
      const count = stats.guessDistribution[step] ?? 0;
      const maxCount = Math.max(
        1,
        ...entries.map((key) => stats.guessDistribution[key] ?? 0)
      );
      const width = `${Math.max(18, (count / maxCount) * 100)}%`;

      return `
        <div class="dist-row">
          <span>${step}</span>
          <div class="dist-bar-wrap">
            <div class="dist-bar" style="width:${width}">${count}</div>
          </div>
        </div>
      `;
    })
    .join('');

  if (currentMode === 'daily') {
    statsTimerEl.classList.remove('hidden');
    updateDailyTimer();
  } else {
    statsTimerEl.classList.add('hidden');
  }
}

function isContinuousGroupedSegment(
  row: GuessTile[],
  startIndex: number,
  endIndex: number
): boolean {
  for (let i = startIndex; i < endIndex; i += 1) {
    const current = row[i];
    const next = row[i + 1];

    if (!current || !next) return false;
    if (current.status !== 'grouped' || next.status !== 'grouped') return false;
    if (next.secretPos !== current.secretPos + 1) return false;
  }

  return true;
}

function isConnectedLeft(row: GuessTile[], index: number): boolean {
  const current = row[index];
  const prev = row[index - 1];

  if (!current || !prev) return false;
  if (current.status !== 'grouped' || prev.status !== 'grouped') return false;
  if (current.secretPos !== prev.secretPos + 1) return false;

  return isContinuousGroupedSegment(row, index - 1, index);
}

function isConnectedRight(row: GuessTile[], index: number): boolean {
  const current = row[index];
  const next = row[index + 1];

  if (!current || !next) return false;
  if (current.status !== 'grouped' || next.status !== 'grouped') return false;
  if (next.secretPos !== current.secretPos + 1) return false;

  return isContinuousGroupedSegment(row, index, index + 1);
}

function getGroupedShape(
  row: GuessTile[],
  index: number
): 'single' | 'left-round' | 'right-round' | 'both-square' {
  const current = row[index];

  if (!current || current.status !== 'grouped') {
    return 'single';
  }

  const connectedLeft = isConnectedLeft(row, index);
  const connectedRight = isConnectedRight(row, index);

  const isFirstSecretLetter = current.secretPos === 0;
  const isLastSecretLetter = current.secretPos === currentWordLength - 1;

  if (!connectedLeft && !connectedRight) {
    return 'single';
  }

  if (!connectedLeft && connectedRight) {
    return isFirstSecretLetter ? 'left-round' : 'both-square';
  }

  if (connectedLeft && !connectedRight) {
    return isLastSecretLetter ? 'right-round' : 'both-square';
  }

  return 'both-square';
}

function debugRenderRow(row: GuessTile[]) {
  const dump = row.map((tile, index) => {
    const connectedLeft = tile.status === 'grouped' ? isConnectedLeft(row, index) : false;
    const connectedRight = tile.status === 'grouped' ? isConnectedRight(row, index) : false;
    const shape = tile.status === 'grouped' ? getGroupedShape(row, index) : '-';

    return {
      i: index,
      l: tile.letter,
      st: tile.status,
      pos: tile.secretPos,
      left: connectedLeft,
      right: connectedRight,
      shape
    };
  });

  console.table(dump);
}

const boardWrapEl = document.getElementById('boardWrap') as HTMLDivElement;
const boardEl = document.getElementById('board') as HTMLDivElement;
const boardRowsEl = document.getElementById('boardRows') as HTMLDivElement;
const guessPanelEl = document.getElementById('guessPanel') as HTMLDivElement;

function renderBoard() {
  boardRowsEl.innerHTML = '';

  for (const row of guesses) {
    const rowEl = document.createElement('div');
    rowEl.className = 'board-row';

    for (let col = 0; col < row.length; col += 1) {
      const cell = document.createElement('div');
      const tile = row[col];

      cell.className = 'cell';
      cell.textContent = tile.letter;
      cell.dataset.status = tile.status;

      if (tile.status === 'grouped') {
        cell.dataset.groupShape = getGroupedShape(row, col);

        if (isConnectedLeft(row, col)) {
          cell.classList.add('joined-left');
        }

        if (isConnectedRight(row, col)) {
          cell.classList.add('joined-right');
        }
      }

      rowEl.appendChild(cell);
    }

    boardRowsEl.appendChild(rowEl);
  }

  requestAnimationFrame(() => {
    boardWrapEl.scrollTop = boardWrapEl.scrollHeight;
  });
}

function renderKeyboard() {
  const state = buildKeyboardState(guesses);
  const layout = [
    ['’', 'Й', 'Ц', 'У', 'К', 'Е', 'Н', 'Г', 'Ш', 'Щ', 'З', 'Х', 'Ї',],
    ['Ф', 'І', 'В', 'А', 'П', 'Р', 'О', 'Л', 'Д', 'Ж', 'Є'],
    ['⏎', "Ґ", 'Я', 'Ч', 'С', 'М', 'И', 'Т', 'Ь', 'Б', 'Ю', '⌫'],
  ];

  keyboardEl.innerHTML = '';

  for (const row of layout) {
    const rowEl = document.createElement('div');
    rowEl.className = 'keyboard-row';

    for (const key of row) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'key';

      if (key === '⌫') {
        btn.classList.add('key-wide', 'key-icon');
        btn.setAttribute('aria-label', 'Backspace');
        btn.textContent = '⌫';
        btn.addEventListener('click', () => {
          if (inputEl.disabled) return;
          inputEl.value = inputEl.value.slice(0, -1);
          inputEl.focus();
        });
      } else if (key === '⏎') {
        btn.classList.add('key-wide', 'key-icon');
        btn.setAttribute('aria-label', 'Enter');
        btn.textContent = '⏎';
        btn.addEventListener('click', () => {
          if (inputEl.disabled) return;
          void submitGuess();
        });
      } else {
        btn.textContent = key;
        btn.dataset.status = state[key] ?? 'idle';

        btn.addEventListener('click', () => {
          if (inputEl.disabled) return;
          if (inputEl.value.length >= MAX_WORD_LENGTH) return;
          inputEl.value += key;
          inputEl.focus();
        });
      }

      rowEl.appendChild(btn);
    }

    keyboardEl.appendChild(rowEl);
  }
}

function formatShareDate(dateKey: string): string {
  const [year, month, day] = dateKey.split('-');
  return `${month}/${day}/${year}`;
}

function toShareEmoji(row: GuessTile[], index: number): string {
  const tile = row[index];

  if (tile.status === 'miss') {
    return '⬛';
  }

  if (tile.status === 'present') {
    return '🟨';
  }

  const shape = getGroupedShape(row, index);

  if (shape === 'left-round' || shape === 'right-round') {
    return '🟢';
  }

  return '🟩';
}

function buildShareText(): string {
  const attemptsText = gameWon ? `${guesses.length}` : 'X';

  const header =
    currentMode === 'daily' && currentDateKey
      ? `Я грав/ла у Буквосклад ${formatShareDate(currentDateKey)} і відгадав/ла слово за ${attemptsText} спроб.`
      : `Я грав/ла у Буквосклад і відгадав/ла слово за ${attemptsText} спроб.`;

  const rows = guesses
    .map((row) => row.map((_, index) => toShareEmoji(row, index)).join(''))
    .join('\n');

  const footer = gameWon ? '✅' : '❌';

  return `${header}\n\n${rows}\n${footer}`;
}

async function shareResult() {
  const text = buildShareText();
  await navigator.clipboard.writeText(text);
  showToast('Результат скопійовано', 'success');
}

function finishGame(win: boolean) {
  if (gameFinished) return;

  gameFinished = true;
  gameWon = win;
  lockGame();
  shareBtn.classList.remove('hidden');

  updateStats(win, guesses.length);

  if (currentMode === 'daily') {
    saveDailyState();
  }

  if (win) {
    setSubStatus('');
    if (currentMode === 'daily') {
      showDailyFloat('Щоденне слово вгадано');
    }
    showToast('Перемога!', 'success');
  } else {
    setSubStatus('');
    if (currentMode === 'daily') {
      showDailyFloat(`Щоденне слово завершене. Слово: ${targetWord}`);
    }
    showToast(`Слово: ${targetWord}`, 'info');
  }
}

async function submitGuess() {
  syncGuessInput();
  const guess = inputEl.value.trim();

  if (!guess || gameFinished) return;

  if (guess.length < MIN_WORD_LENGTH || guess.length > MAX_WORD_LENGTH) {
    showToast(`Слово має містити від ${MIN_WORD_LENGTH} до ${MAX_WORD_LENGTH} літер`, 'error');
    return;
  }

  try {
    const exists = await validateWord(guess);

    if (!exists.exists) {
      showToast('На жаль, такого слова немає у словнику. Спробуйте інше.', 'error');
      return;
    }

    const result = evaluateGuess(guess, targetWord);
    guesses.push(result.letters);

    renderBoard();
    ensureGuessPanelVisible();
    renderKeyboard();

    if (currentMode === 'daily') {
      saveDailyState();
    }

    if (result.isWin) {
      finishGame(true);
      return;
    }

    inputEl.value = '';
    inputEl.focus();
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Помилка запиту', 'error');
  }
}

function isCompactViewport() {
  return window.matchMedia('(max-width: 944px)').matches;
}

function ensureGuessPanelVisible(behavior: ScrollBehavior = 'smooth') {
  if (!boardWrapEl || !guessPanelEl) return;

  requestAnimationFrame(() => {
    const wrapRect = boardWrapEl.getBoundingClientRect();
    const panelRect = guessPanelEl.getBoundingClientRect();
    const keyboardDock = document.querySelector('.keyboard-dock') as HTMLElement | null;
    const dockHeight = keyboardDock?.offsetHeight ?? 88;
    const safeGap = 12;

    const visibleBottom = window.innerHeight - dockHeight - safeGap;
    const overlap = panelRect.bottom - visibleBottom;

    if (overlap > 0) {
      boardWrapEl.scrollBy({
        top: overlap,
        behavior,
      });
    }

    if (panelRect.top < wrapRect.top) {
      boardWrapEl.scrollBy({
        top: panelRect.top - wrapRect.top - safeGap,
        behavior,
      });
    }
  });
}


function hydrateDailyState(saved: SavedDailyState) {
  currentMode = 'daily';
  targetWord = saved.targetWord;
  currentDateKey = saved.dateKey;
  currentWordLength = saved.wordLength;
  guesses = saved.guesses;
  gameFinished = saved.finished;
  gameWon = saved.won;

  renderBoard();

  renderKeyboard();
  shareBtn.classList.toggle('hidden', !saved.finished);

  if (saved.finished) {
    lockGame();
    setSubStatus('');

    if (currentMode === 'daily') {
      showDailyFloat(
        saved.won
          ? 'Щоденне слово вже пройдено'
          : `Щоденне слово вже завершене. Слово: ${targetWord}`
      );
    }
  } else {
    unlockGame();
    setSubStatus('');
    hideDailyFloat();
  }
}

async function startDailyGame() {
  showGame();
  clearBoardState();
  hideDailyFloat();
  setSubStatus('');
  currentMode = 'daily';

  try {
    const game = await fetchDailyGame();
    currentDateKey = game.dateKey;
    currentWordLength = game.wordLength;

    const saved = loadSavedDailyState();
    if (saved && saved.dateKey === game.dateKey) {
      hydrateDailyState(saved);
      startDailyTimer();
      return;
    }

    targetWord = game.targetWord;
    guesses = [];
    gameFinished = false;
    gameWon = false;

    saveDailyState();
    renderBoard();
    ensureGuessPanelVisible();
    renderKeyboard();
    unlockGame();
    inputEl.focus();
    setSubStatus('');
    startDailyTimer();
  } catch (error) {
    lockGame();
    showToast(error instanceof Error ? error.message : 'Не вдалося завантажити daily', 'error');
  }
}

async function startRandomGame() {
  showGame();
  stopDailyTimer();
  timerEl.classList.add('hidden');
  clearBoardState();
  hideDailyFloat();
  setSubStatus('');
  currentMode = 'random';

  try {
    const game = await fetchRandomGame();
    targetWord = game.targetWord;
    currentWordLength = game.wordLength;

    renderBoard();
    renderKeyboard();
    unlockGame();
    inputEl.focus();
    setSubStatus('');
  } catch (error) {
    lockGame();
    showToast(error instanceof Error ? error.message : 'Не вдалося завантажити random', 'error');
  }
}

async function startDebugGame() {
  const debugWord = debugWordInput.value.trim().toUpperCase();

  if (!debugWord) {
    showToast('Введи слово для дебагу', 'error');
    return;
  }

  showGame();
  stopDailyTimer();
  timerEl.classList.add('hidden');
  clearBoardState();
  hideDailyFloat();
  setSubStatus('');
  currentMode = 'debug';

  try {
    const game = await fetchDebugGame(debugWord);

    targetWord = game.targetWord;
    currentWordLength = game.wordLength;
    guesses = [];
    gameFinished = false;
    gameWon = false;

    renderBoard();
    renderKeyboard();
    unlockGame();
    inputEl.value = '';
    inputEl.focus();
    setSubStatus('');
  } catch (error) {
    lockGame();
    showToast(
      error instanceof Error ? error.message : 'Не вдалося завантажити debug',
      'error'
    );
  }
}

function normalizeGuessInput(value: string): string {
  return value
    .toUpperCase()
    .replace(/'/g, '’')
    .replace(/[^А-ЩЬЮЯҐЄІЇ’]/g, '')
    .slice(0, MAX_WORD_LENGTH);
}

function syncGuessInput() {
  const normalized = normalizeGuessInput(inputEl.value);
  if (inputEl.value !== normalized) {
    inputEl.value = normalized;
  }
}

inputEl.addEventListener('input', () => {
  syncGuessInput();
});

inputEl.addEventListener('paste', () => {
  window.setTimeout(syncGuessInput, 0);
});

document.addEventListener('keydown', (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    if (!statsOverlayEl.classList.contains('hidden')) {
      closeStats();
    }
    if (!settingsOverlayEl.classList.contains('hidden')) {
      closeSettings();
    }
    return;
  }

  if (isAnyOverlayOpen()) return;


  if (gameShellEl.classList.contains('hidden')) return;
  if (inputEl.disabled) return;

  if (event.key === 'Enter') {
    event.preventDefault();
    void submitGuess();
    return;
  }

  if (event.key === 'Backspace' && document.activeElement !== inputEl) {
    event.preventDefault();
    inputEl.value = inputEl.value.slice(0, -1);
    return;
  }

  if (event.key === "'" || event.key === '’') {
    if (document.activeElement !== inputEl && inputEl.value.length < MAX_WORD_LENGTH) {
      event.preventDefault();
      inputEl.value += '’';
    }
    return;
  }

  if (/^[а-щьюяґєії]$/i.test(event.key) && document.activeElement !== inputEl) {
    if (inputEl.value.length < MAX_WORD_LENGTH) {
      event.preventDefault();
      inputEl.value += event.key.toUpperCase();
    }
    return;
  }

  if (
    document.activeElement !== inputEl &&
    event.key.length === 1 &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey
  ) {
    event.preventDefault();
  }
});

dailyBtn.addEventListener('click', () => {
  void startDailyGame();
});

randomBtn.addEventListener('click', () => {
  void startRandomGame();
});

debugBtn.addEventListener('click', () => {
  void startDebugGame();
});

menuFabBtn.addEventListener('click', () => {
  stopDailyTimer();
  closeStats();
  closeSettings();
  showMenu();
  lockGame();
});

statsFabBtn.addEventListener('click', () => {
  openStats();
});

settingsFabBtn.addEventListener('click', () => {
  openSettings();
});

closeStatsBtn.addEventListener('click', () => {
  closeStats();
});

closeSettingsBtn.addEventListener('click', () => {
  closeSettings();
});

document.querySelectorAll<HTMLElement>('[data-close-overlay]').forEach((el) => {
  el.addEventListener('click', () => {
    closeStats();
    closeSettings();
  });
});

shareBtn.addEventListener('click', () => {
  void shareResult();
});

window.addEventListener('resize', () => {
  ensureGuessPanelVisible('auto');
});

renderBoard();
ensureGuessPanelVisible();
renderKeyboard();
lockGame();
showMenu();