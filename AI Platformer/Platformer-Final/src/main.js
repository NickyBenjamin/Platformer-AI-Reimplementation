"use strict";

const gameConfig = {
    parent: 'phaser-game',
    type: Phaser.CANVAS,
    render: {
        pixelArt: true
    },
    width: 1440,
    height: 900,
    physics: {
        default: 'arcade',
        arcade: {
            debug: false,
            gravity: {
                x: 0,
                y: 750
            }
        }
    },
    scene: [Platformer, WinScene]
};

window.addEventListener('load', () => {
    new Phaser.Game(gameConfig);
});