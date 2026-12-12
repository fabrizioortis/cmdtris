'use strict';

const {
    WIDTH,
    HEIGHT,
    createGame,
    move,
    rotate,
    tick,
    hardDrop
} = require('./game');
const readline = require('node:readline');

const GREEN = '\x1b[32m';
const GOLD = '\x1b[1;33m';
const RESET = '\x1b[0m';
const DIM = '\x1b[2m';
const EFFECT_BELLS = { move: 1, rotate: 2, lock: 1, drop: 2, gameOver: 4 };
let game = createGame();
let elapsed = 0;
let lastFrame = Date.now();
let stopped = false;
let soundEnabled = true;
let tetrisCelebrationUntil = 0;

if (!process.stdin.isTTY || !process.stdout.isTTY) {
    process.stderr.write('ORTRIS richiede un terminale interattivo. Avvialo con: node ortris.js\n');
    process.exitCode = 1;
} else {
    readline.emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdout.write('\x1b[2J\x1b[H\x1b[?25l');

    function render() {
        const celebrating = Date.now() < tetrisCelebrationUntil;
        const blockColor = celebrating ? GOLD : GREEN;
        const view = game.board.map(row => [...row]);
        for (let y = 0; y < game.piece.shape.length; y++) {
            for (let x = 0; x < game.piece.shape[y].length; x++) {
                const boardY = game.piece.y + y;
                const boardX = game.piece.x + x;
                if (game.piece.shape[y][x] && boardY >= 0 && boardY < HEIGHT) {
                    view[boardY][boardX] = game.piece.type;
                }
            }
        }

        const info = `${GREEN}ORTRIS${RESET} | P:${game.score} R:${game.lines} L:${game.level} Next:${game.nextType} Audio:${soundEnabled ? 'ON' : 'OFF'}`;
        const controls = game.gameOver
            ? 'GAME OVER | R nuova | M audio | Q esci'
            : game.paused
                ? 'PAUSA | P riprendi | M audio | Q esci'
                : process.stdout.columns >= 84
                    ? '←/→ muovi | ↓ giù | ↑/X ruota | Z inversa | SP drop | P pausa | M audio | Q esci'
                    : process.stdout.columns >= 64
                        ? '←→ muovi ↓ giù ↑ ruota Z inversa SP drop P pausa M audio Q esci'
                        : '←→muovi ↓giu ↑ruota Zinv SPdrop Ppausa Mmute Qesci';
        const rows = [
            `+${'--'.repeat(WIDTH)}+`,
            ...view.map((row, y) => {
                if (game.gameOver && y === Math.floor(HEIGHT / 2)) {
                    const message = 'GAME OVER';
                    const leftPadding = Math.floor((WIDTH * 2 - message.length) / 2);
                    return `|${' '.repeat(leftPadding)}${GOLD}${message}${RESET}${' '.repeat(WIDTH * 2 - leftPadding - message.length)}|`;
                }
                return `|${row.map(cell => cell ? `${blockColor}[]${RESET}` : `${DIM}..${RESET}`).join('')}|`;
            }),
            `+${'--'.repeat(WIDTH)}+`,
            info,
            celebrating ? `${GOLD}*** TETRIS! 4 RIGHE! ***${RESET}` : controls
        ];
        process.stdout.write(`\x1b[H${rows.join('\n')}\x1b[J`);
    }

    function cleanup() {
        if (stopped) return;
        stopped = true;
        clearInterval(timer);
        process.stdin.removeListener('keypress', onInput);
        if (process.stdin.isTTY) process.stdin.setRawMode(false);
        process.stdout.write('\x1b[?25h\x1b[0m\n');
    }

    function quit() {
        cleanup();
        process.exit(0);
    }

    function newGame() {
        game = createGame();
        elapsed = 0;
        lastFrame = Date.now();
    }

    function playEffect(effect) {
        if (soundEnabled) process.stdout.write('\x07'.repeat(EFFECT_BELLS[effect]));
    }

    function playTetrisEffect() {
        tetrisCelebrationUntil = Date.now() + 1600;
        if (!soundEnabled) return;
        for (const delay of [0, 110, 220, 440, 550, 660]) {
            setTimeout(() => {
                if (soundEnabled && !stopped) process.stdout.write('\x07');
            }, delay);
        }
    }

    function playLineClearEffect() {
        if (!soundEnabled) return;
        setTimeout(() => {
            if (soundEnabled && !stopped) process.stdout.write('\x07');
        }, 180);
    }

    function playTransitionEffect(previousPiece, previousLines, wasGameOver) {
        const cleared = game.lines - previousLines;
        if (cleared >= 4) playTetrisEffect();
        else if (cleared > 0) playLineClearEffect();
        if (!wasGameOver && game.gameOver) playEffect('gameOver');
        else if (cleared === 0 && game.piece !== previousPiece) playEffect('lock');
    }

    function advanceGame() {
        const previousPiece = game.piece;
        const previousLines = game.lines;
        const wasGameOver = game.gameOver;
        tick(game);
        playTransitionEffect(previousPiece, previousLines, wasGameOver);
    }

    function onInput(_input, key) {
        const name = key.name;
        if ((key.ctrl && name === 'c') || name === 'q') {
            quit();
            return;
        }
        if (name === 'm') {
            soundEnabled = !soundEnabled;
            render();
            return;
        }
        if (game.gameOver) {
            if (name === 'r') newGame();
            render();
            return;
        }
        if (name === 'p') {
            game.paused = !game.paused;
            elapsed = 0;
        }
        if (game.paused) {
            render();
            return;
        }

        if ((name === 'up' || name === 'w' || name === 'x') && rotate(game, 1)) playEffect('rotate');
        if (name === 'z' && rotate(game, -1)) playEffect('rotate');
        if ((name === 'left' || name === 'a') && move(game, -1, 0)) playEffect('move');
        if ((name === 'right' || name === 'd') && move(game, 1, 0)) playEffect('move');
        if (name === 'down' || name === 's') {
            if (move(game, 0, 1)) {
                game.score++;
                playEffect('move');
            } else {
                const previousPiece = game.piece;
                const previousLines = game.lines;
                const wasGameOver = game.gameOver;
                tick(game);
                playTransitionEffect(previousPiece, previousLines, wasGameOver);
            }
        }
        if (name === 'space') {
            const previousPiece = game.piece;
            const previousLines = game.lines;
            const wasGameOver = game.gameOver;
            const distance = hardDrop(game);
            if (distance > 0) playEffect('drop');
            playTransitionEffect(previousPiece, previousLines, wasGameOver);
        }
        render();
    }

    process.stdin.on('keypress', onInput);
    process.on('SIGTERM', quit);
    process.on('exit', () => {
        if (process.stdin.isTTY && process.stdin.isRaw) process.stdin.setRawMode(false);
        process.stdout.write('\x1b[?25h\x1b[0m');
    });

    const timer = setInterval(() => {
        const now = Date.now();
        elapsed += now - lastFrame;
        lastFrame = now;
        if (!game.paused && !game.gameOver) {
            const gravity = Math.max(80, 800 * Math.pow(0.8, game.level - 1));
            if (elapsed >= gravity) {
                advanceGame();
                elapsed = 0;
            }
        }
        render();
    }, 50);

    render();
}
