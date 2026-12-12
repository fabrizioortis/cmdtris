'use strict';

const WIDTH = 10;
const HEIGHT = 20;
const TYPES = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];
const SHAPES = {
    I: [[1, 1, 1, 1]],
    J: [[1, 0, 0], [1, 1, 1]],
    L: [[0, 0, 1], [1, 1, 1]],
    O: [[1, 1], [1, 1]],
    S: [[0, 1, 1], [1, 1, 0]],
    T: [[0, 1, 0], [1, 1, 1]],
    Z: [[1, 1, 0], [0, 1, 1]]
};
const LINE_POINTS = [0, 40, 100, 300, 1200];

function shuffledTypes(random) {
    const types = [...TYPES];
    for (let index = types.length - 1; index > 0; index--) {
        const other = Math.floor(random() * (index + 1));
        [types[index], types[other]] = [types[other], types[index]];
    }
    return types;
}

function takeType(game) {
    if (game.bag.length === 0) game.bag = shuffledTypes(game.random);
    return game.bag.pop();
}

function makePiece(type) {
    const shape = SHAPES[type];
    return {
        type,
        shape: shape.map(row => [...row]),
        x: Math.floor((WIDTH - shape[0].length) / 2),
        y: 0
    };
}

function spawnPiece(game) {
    game.piece = makePiece(game.nextType);
    game.nextType = takeType(game);
    if (collides(game, game.piece, 0, 0)) game.gameOver = true;
}

function createGame(random = Math.random) {
    const game = {
        board: Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(null)),
        bag: [],
        random,
        piece: null,
        nextType: null,
        score: 0,
        lines: 0,
        level: 1,
        paused: false,
        gameOver: false
    };
    game.nextType = takeType(game);
    spawnPiece(game);
    return game;
}

function collides(game, piece, dx, dy) {
    for (let y = 0; y < piece.shape.length; y++) {
        for (let x = 0; x < piece.shape[y].length; x++) {
            if (!piece.shape[y][x]) continue;
            const boardX = piece.x + x + dx;
            const boardY = piece.y + y + dy;
            if (boardX < 0 || boardX >= WIDTH || boardY >= HEIGHT) return true;
            if (boardY >= 0 && game.board[boardY][boardX] !== null) return true;
        }
    }
    return false;
}

function move(game, dx, dy) {
    if (game.gameOver || game.paused || collides(game, game.piece, dx, dy)) return false;
    game.piece.x += dx;
    game.piece.y += dy;
    return true;
}

function rotateShape(shape, direction) {
    const height = shape.length;
    const width = shape[0].length;
    const rotated = Array.from({ length: width }, () => Array(height).fill(0));
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            if (direction > 0) rotated[x][height - 1 - y] = shape[y][x];
            else rotated[width - 1 - x][y] = shape[y][x];
        }
    }
    return rotated;
}

function rotate(game, direction = 1) {
    if (game.gameOver || game.paused || game.piece.type === 'O') return false;
    const previousShape = game.piece.shape;
    const previousX = game.piece.x;
    game.piece.shape = rotateShape(previousShape, direction);
    for (const offset of [0, -1, 1, -2, 2]) {
        if (!collides(game, game.piece, offset, 0)) {
            game.piece.x += offset;
            return true;
        }
    }
    game.piece.shape = previousShape;
    game.piece.x = previousX;
    return false;
}

function lockPiece(game) {
    for (let y = 0; y < game.piece.shape.length; y++) {
        for (let x = 0; x < game.piece.shape[y].length; x++) {
            if (!game.piece.shape[y][x]) continue;
            const boardY = game.piece.y + y;
            const boardX = game.piece.x + x;
            if (boardY < 0) {
                game.gameOver = true;
                return;
            }
            game.board[boardY][boardX] = game.piece.type;
        }
    }

    let cleared = 0;
    for (let y = HEIGHT - 1; y >= 0; y--) {
        if (game.board[y].every(cell => cell !== null)) {
            game.board.splice(y, 1);
            game.board.unshift(Array(WIDTH).fill(null));
            cleared++;
            y++;
        }
    }
    if (cleared > 0) {
        game.score += LINE_POINTS[cleared] * game.level;
        game.lines += cleared;
        game.level = Math.floor(game.lines / 10) + 1;
    }
    spawnPiece(game);
}

function tick(game) {
    if (game.gameOver || game.paused) return false;
    if (move(game, 0, 1)) return true;
    lockPiece(game);
    return false;
}

function hardDrop(game) {
    if (game.gameOver || game.paused) return 0;
    let distance = 0;
    while (move(game, 0, 1)) distance++;
    game.score += distance * 2;
    lockPiece(game);
    return distance;
}

module.exports = {
    WIDTH,
    HEIGHT,
    SHAPES,
    createGame,
    move,
    rotate,
    tick,
    hardDrop,
    lockPiece
};
