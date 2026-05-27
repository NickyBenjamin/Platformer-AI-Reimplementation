const GAME_VALUES = {
    SPEED: 200,
    JUMP_VELOCITY: -350,
    DASH_SPEED: 400,
    DASH_DURATION: 250,
    COYOTE_TIME: 100,
    ENEMY_SPEED: 50,
    PLAYER_SIZE: 16,
    FALL_THRESHOLD: 800,
    CAMERA_ZOOM: 2.5,
    SCALE: 1
};

class AttackHitbox extends Phaser.Physics.Arcade.Sprite {
    constructor(scene) {
        super(scene, -100, -100, 'Soldier');
        scene.add.existing(this);
        scene.physics.add.existing(this);
        this.body.setAllowGravity(false);
        this.body.setSize(16, 16);
        this.disable();
    }

    launch(direction, x, y) {
        const offset = AttackHitbox.OFFSETS[direction] || { x: 0, y: 0 };
        this.setPosition(x + offset.x, y + offset.y);
        this.direction = direction;
        this.body.enable = true;
        this.setActive(true);
        this.setVisible(false);
    }

    disable() {
        if (this.body) {
            this.body.enable = false;
        }
        this.setActive(false);
        this.setVisible(false);
        this.setPosition(-100, -100);
    }

    follow(player) {
        if (!this.active) {
            return;
        }
        this.body.setVelocity(player.body.velocity.x, player.body.velocity.y);
    }
}

AttackHitbox.OFFSETS = {
    left: { x: -20, y: -5 },
    right: { x: 20, y: -5 },
    up: { x: 0, y: -15 },
    down: { x: 0, y: 15 }
};

class PlayerController {
    constructor(scene, spawnPoint) {
        this.scene = scene;
        this.spawnPoint = spawnPoint;
        this.sprite = null;
        this.hitbox = null;
        this.keys = null;
        this.cursors = null;
        this.attacking = false;
        this.attackDirection = null;
        this.dashing = false;
        this.canDash = true;
        this.canJump = true;
        this.coyoteTimer = GAME_VALUES.COYOTE_TIME;
        this.dashTimer = GAME_VALUES.DASH_DURATION;
    }

    create() {
        const x = this.spawnPoint.x + GAME_VALUES.PLAYER_SIZE / 2;
        const y = this.spawnPoint.y - GAME_VALUES.PLAYER_SIZE / 2;

        this.sprite = this.scene.physics.add.sprite(x, y, 'Soldier');
        this.sprite.setOrigin(0.5, 1);
        this.sprite.body.setSize(GAME_VALUES.PLAYER_SIZE, GAME_VALUES.PLAYER_SIZE);
        this.sprite.setCollideWorldBounds(true);
        this.sprite.setBounce(0);
        this.sprite.setDepth(2);

        this.hitbox = new AttackHitbox(this.scene);

        this.keys = this.scene.input.keyboard.addKeys({
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D,
            up: Phaser.Input.Keyboard.KeyCodes.W,
            down: Phaser.Input.Keyboard.KeyCodes.S,
            jump: Phaser.Input.Keyboard.KeyCodes.SPACE
        });

        this.cursors = this.scene.input.keyboard.createCursorKeys();

        this.sprite.on('animationcomplete-attack', () => {
            this.stopAttack();
        });
    }

    update(delta) {
        const body = this.sprite.body;
        const isGrounded = body.blocked.down;

        if (isGrounded) {
            this.canDash = true;
            this.canJump = true;
            this.coyoteTimer = GAME_VALUES.COYOTE_TIME;
        } else if (this.coyoteTimer > 0) {
            this.coyoteTimer -= delta;
        } else {
            this.canJump = false;
        }

        if (this.dashing) {
            this.sprite.setAlpha(0.5);
            body.setVelocityY(0);
            this.dashTimer -= delta;
            if (this.dashTimer <= 0 || (!this.keys.left.isDown && !this.keys.right.isDown)) {
                this.endDash();
            }
        } else {
            this.sprite.setAlpha(1);
            if (this.keys.left.isDown) {
                body.setVelocityX(-GAME_VALUES.SPEED);
                if (!this.attacking) {
                    this.sprite.setFlipX(true);
                }
            } else if (this.keys.right.isDown) {
                body.setVelocityX(GAME_VALUES.SPEED);
                if (!this.attacking) {
                    this.sprite.resetFlip();
                }
            } else {
                body.setVelocityX(0);
                if (!this.attacking) {
                    this.sprite.anims.play('idle', true);
                }
            }
        }

        if (!this.attacking) {
            this.checkAttackInput();
        }

        if (Phaser.Input.Keyboard.JustDown(this.keys.up) || Phaser.Input.Keyboard.JustDown(this.keys.jump)) {
            if (this.canJump) {
                body.setVelocityY(GAME_VALUES.JUMP_VELOCITY);
                this.scene.sound.play('jump');
            } else {
                this.startDash();
            }
        }

        if (this.attacking) {
            this.hitbox.follow(this.sprite);
        }
    }

    checkAttackInput() {
        if (Phaser.Input.Keyboard.JustDown(this.cursors.right)) {
            this.startAttack('right');
        } else if (Phaser.Input.Keyboard.JustDown(this.cursors.left)) {
            this.startAttack('left');
        } else if (Phaser.Input.Keyboard.JustDown(this.cursors.up)) {
            this.startAttack('up');
        } else if (Phaser.Input.Keyboard.JustDown(this.cursors.down)) {
            this.startAttack('down');
        }
    }

    startAttack(direction) {
        if (this.dashing || this.attacking) {
            return;
        }

        this.attacking = true;
        this.attackDirection = direction;
        this.sprite.anims.play('attack', true);

        if (direction === 'left') {
            this.sprite.setFlipX(true);
            this.sprite.angle = 0;
        } else if (direction === 'right') {
            this.sprite.resetFlip();
            this.sprite.angle = 0;
        } else if (direction === 'up') {
            this.sprite.resetFlip();
            this.sprite.angle = -90;
        } else if (direction === 'down') {
            this.sprite.resetFlip();
            this.sprite.angle = 90;
        }

        this.hitbox.launch(direction, this.sprite.x, this.sprite.y);
        this.scene.sound.play('slash');
    }

    stopAttack() {
        this.attacking = false;
        this.attackDirection = null;
        this.sprite.angle = 0;
        this.hitbox.disable();
        this.sprite.anims.play('idle', true);
    }

    startDash() {
        if (this.dashing || this.attacking || !this.canDash) {
            return;
        }

        this.dashing = true;
        this.canDash = false;
        this.dashTimer = GAME_VALUES.DASH_DURATION;
        const directionX = this.keys.left.isDown ? -1 : this.keys.right.isDown ? 1 : this.sprite.flipX ? -1 : 1;
        this.sprite.body.setVelocityX(directionX * GAME_VALUES.DASH_SPEED);
        this.scene.sound.play('dash');
    }

    endDash() {
        this.dashing = false;
        this.sprite.setAlpha(1);
        this.dashTimer = GAME_VALUES.DASH_DURATION;
    }

    isDownAttack() {
        return this.attacking && this.attackDirection === 'down';
    }

    bounceFromGround() {
        this.sprite.body.setVelocityY(GAME_VALUES.JUMP_VELOCITY / 1.5);
        this.canDash = true;
    }

    bounceFromBounceTile() {
        this.sprite.body.setVelocityY(GAME_VALUES.JUMP_VELOCITY);
        this.canDash = true;
    }
}

class EnemyPatrol {
    constructor(sprite, groundLayer) {
        this.sprite = sprite;
        this.groundLayer = groundLayer;
    }

    update() {
        const tileSize = this.groundLayer.tilemap.tileWidth;
        const aheadX = this.sprite.flipX ? this.sprite.x - tileSize : this.sprite.x + tileSize;
        const checkY = this.sprite.y + tileSize;
        const tileAhead = this.groundLayer.getTileAtWorldXY(aheadX, checkY);

        if (!tileAhead || this.sprite.body.blocked.left || this.sprite.body.blocked.right) {
            this.sprite.toggleFlipX();
        }

        this.sprite.body.setVelocityX(this.sprite.flipX ? -GAME_VALUES.ENEMY_SPEED : GAME_VALUES.ENEMY_SPEED);
    }
}

class Platformer extends Phaser.Scene {
    constructor() {
        super({ key: 'platformerScene' });
    }

    preload() {
        this.load.setPath('./assets/Attack');
        for (let i = 0; i <= 5; i++) {
            this.load.image(`Soldier-Attack01-${i}`, `Soldier-Attack01-${i}.png`);
        }

        this.load.setPath('./assets/');
        this.load.image('Soldier', 'Soldier.png');
        this.load.tilemapTiledJSON('level', 'tilemap.json');
        this.load.spritesheet('tileset', 'monochrome_tilemap.png', { frameWidth: 16, frameHeight: 16 });
        this.load.audio('jump', 'jump.wav');
        this.load.audio('dash', 'dash.mp3');
        this.load.audio('slash', 'slash.mp3');
        this.load.audio('hit', 'hit.wav');
        this.load.audio('coin', 'coin.wav');
    }

    create() {
        this.buildMap();
        this.buildObjects();
        this.buildPlayer();
        this.buildEnemies();
        this.buildCollision();
        this.buildCamera();
    }

    update(time, delta) {
        this.player.update(delta);
        this.enemies.forEach((enemyPatrol) => enemyPatrol.update());
        this.checkFallDeath();
    }

    buildMap() {
        this.map = this.make.tilemap({ key: 'level' });
        this.tileset = this.map.addTilesetImage('tilemap', 'tileset');
        this.groundLayer = this.map.createLayer('Ground-n-Platforms', this.tileset, 0, 0);
        this.bounceLayer = this.map.createLayer('Bounce', this.tileset, 0, 0);

        this.groundLayer.setCollisionByProperty({ collides: true });
        this.bounceLayer.setCollisionByProperty({ collides: true });

        this.physics.world.setBounds(0, 0, this.map.widthInPixels, this.map.heightInPixels);
    }

    buildObjects() {
        const objectsLayer = this.map.getObjectLayer('Objects');
        if (!objectsLayer || !objectsLayer.objects) {
            throw new Error('Expected a Tiled object layer named Objects');
        }

        this.spawnPoint = objectsLayer.objects.find((object) => object.name === 'spawn');
        if (!this.spawnPoint) {
            throw new Error('Spawn point object missing from Objects layer');
        }

        this.exitZone = this.createPhysicsZone('exit', 16, 16, 0x00ff00, 0);
        this.placeNamedObject(objectsLayer.objects, 'exit', this.exitZone);

        this.coinGroup = this.physics.add.staticGroup();
        this.buildObjectGroup(objectsLayer.objects, 'coin', this.coinGroup);

        this.enemyGroup = this.physics.add.group();
        this.buildObjectGroup(objectsLayer.objects, 'enemy1', this.enemyGroup, {
            allowGravity: false,
            immovable: true
        });
    }

    buildObjectGroup(objects, name, group, options = {}) {
        objects.filter((obj) => obj.name === name).forEach((object) => {
            const frameIndex = typeof object.gid === 'number' ? object.gid - 1 : 0;
            const x = object.x + GAME_VALUES.PLAYER_SIZE / 2;
            const y = object.y - GAME_VALUES.PLAYER_SIZE / 2;
            const item = group.create(x, y, 'tileset', frameIndex);
            item.setOrigin(0.5, 0.5);
            item.body.setSize(14, 14);
            item.body.setOffset(1, 1);
            if (options.allowGravity === false) {
                item.body.setAllowGravity(false);
            }
            if (options.immovable) {
                item.body.setImmovable(true);
            }
        });
    }

    createPhysicsZone(name, width, height, color, alpha) {
        const zone = this.add.rectangle(-100, -100, width, height, color, alpha);
        this.physics.add.existing(zone);
        zone.body.setAllowGravity(false);
        zone.body.setImmovable(true);
        return zone;
    }

    placeNamedObject(objects, name, objectToPlace) {
        const found = objects.find((object) => object.name === name);
        if (!found) {
            throw new Error(`Missing object named ${name} in Objects layer`);
        }
        objectToPlace.setPosition(found.x + GAME_VALUES.PLAYER_SIZE / 2, found.y - GAME_VALUES.PLAYER_SIZE / 2);
    }

    buildPlayer() {
        this.player = new PlayerController(this, this.spawnPoint);
        this.player.create();
    }

    buildEnemies() {
        this.enemyGroup.children.iterate((enemy) => {
            enemy.body.setAllowGravity(false);
            enemy.body.setImmovable(true);
            enemy.setDepth(1);
        });

        this.enemies = [];
        this.enemyGroup.getChildren().forEach((enemy) => {
            this.enemies.push(new EnemyPatrol(enemy, this.groundLayer));
        });
    }

    buildCollision() {
        this.physics.add.collider(this.player.sprite, this.groundLayer);
        this.physics.add.collider(this.player.sprite, this.bounceLayer);
        this.physics.add.collider(this.enemyGroup, this.groundLayer);
        this.physics.add.collider(this.enemyGroup, this.bounceLayer);

        this.physics.add.overlap(this.player.sprite, this.enemyGroup, () => {
            this.scene.restart();
        });

        this.physics.add.overlap(this.player.sprite, this.coinGroup, (player, coin) => {
            coin.destroy();
            this.sound.play('coin');
        });

        this.physics.add.overlap(this.player.sprite, this.exitZone, () => {
            this.scene.start('WinScene');
        });

        this.physics.add.overlap(this.player.hitbox, this.enemyGroup, (hitbox, enemy) => {
            if (!enemy.active) {
                return;
            }
            enemy.destroy();
            this.sound.play('hit');
            if (this.player.isDownAttack()) {
                this.player.bounceFromGround();
            }
        });

        this.physics.add.collider(this.player.hitbox, this.groundLayer, () => {
            if (this.player.isDownAttack()) {
                this.player.bounceFromGround();
            }
        });

        this.physics.add.collider(this.player.hitbox, this.bounceLayer, () => {
            if (this.player.isDownAttack()) {
                this.player.bounceFromBounceTile();
            }
        });
    }

    buildCamera() {
        this.cameras.main.startFollow(this.player.sprite, true, 0.8, 0.8, -120, -50);
        this.cameras.main.setZoom(GAME_VALUES.CAMERA_ZOOM);
        this.cameras.main.setDeadzone(200, 100);
        this.cameras.main.setBounds(0, 0, this.map.widthInPixels, this.map.heightInPixels);
    }

    checkFallDeath() {
        if (this.player.sprite.y > GAME_VALUES.FALL_THRESHOLD) {
            this.scene.restart();
        }
    }
}
