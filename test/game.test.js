'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { WIDTH, HEIGHT, createGame, move, rotate, hardDrop, lockPiece } = require('../game');

test('creates an empty board and a playable piece', () => {
    const game = createGame(() => 0.5);
    assert.equal(game.board.length, HEIGHT);
    assert.ok(game.board.every(row => row.length === WIDTH && row.every(cell => cell === null)));
    assert.ok(game.piece);
    assert.ok(game.nextType);
});

test('movement stops at the walls', () => {
    const game = createGame(() => 0.5);
    while (move(game, -1, 0)) {}
    assert.equal(move(game, -1, 0), false);
    assert.ok(game.piece.x >= 0);
});

test('rotation preserves the piece when the rotated shape would leave the board', () => {
    const game = createGame(() => 0.5);
    game.piece.type = 'I';
    game.piece.shape = [[1, 1, 1, 1]];
    game.piece.x = 3;
    game.piece.y = HEIGHT - 1;
    const before = game.piece.shape.map(row => [...row]);
    assert.equal(rotate(game), false);
    assert.deepEqual(game.piece.shape, before);
});

test('clears a full row, scores it, and does not persist scores', () => {
    const game = createGame(() => 0.5);
    game.piece = { type: 'O', shape: [[1, 1], [1, 1]], x: 4, y: 18 };
    for (let x = 0; x < WIDTH; x++) {
        if (x !== 4 && x !== 5) game.board[HEIGHT - 1][x] = 'I';
    }
    lockPiece(game);
    assert.equal(game.lines, 1);
    assert.equal(game.score, 40);
    assert.deepEqual(game.board[HEIGHT - 1], [null, null, null, null, 'O', 'O', null, null, null, null]);
});

test('awards the four-line Tetris bonus', () => {
    const game = createGame(() => 0.5);
    for (let y = HEIGHT - 4; y < HEIGHT; y++) {
        for (let x = 0; x < WIDTH; x++) {
            if (x !== 4) game.board[y][x] = 'J';
        }
    }
    game.piece = { type: 'I', shape: [[1], [1], [1], [1]], x: 4, y: HEIGHT - 4 };

    lockPiece(game);

    assert.equal(game.lines, 4);
    assert.equal(game.score, 1200);
    assert.ok(game.board.every(row => row.every(cell => cell === null)));
});

test('hard drop awards distance points and locks the piece', () => {
    const game = createGame(() => 0.5);
    const distance = hardDrop(game);
    assert.ok(distance > 0);
    assert.equal(game.score, distance * 2);
    assert.ok(game.board.some(row => row.some(cell => cell !== null)));
});
