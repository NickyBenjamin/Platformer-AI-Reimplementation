# Platformer Game Design Document

## 1. Overview

This is a 2D side-scrolling platformer built with Phaser 3 using arcade physics. The game uses a single tilemap level (`assets/tilemap.json`) and a simple player character sprite with directional attack animations. The objective is to move the player from a spawn point to an exit while avoiding enemies and collecting coins.

Scenes:
- `platformerScene` — primary gameplay scene implemented in `src/Scenes/Platformer.js`
- `WinScene` — victory screen implemented in `src/Scenes/WinScene.js`

## 2. Core Gameplay Systems

### Player movement

Input:
- `A` / `D` — move left / right
- `W` or `Space` — jump (when grounded) or dash (while airborne)
- Arrow keys — directional attack

Physics and values:
- `this.SPEED = 200` (horizontal move speed)
- `this.JUMP_VELOCITY = -350` (upward jump impulse)
- World gravity: `this.physics.world.gravity.y = 750`
- Player body size: `16x16`
- Camera zoom: `2.5`, with smooth follow lerp and deadzone

Movement behavior:
- Holding `A` or `D` sets horizontal velocity to `-200` or `200`
- Releasing horizontal input sets velocity X to `0`
- Jump is only allowed if the player is grounded or within coyote time
- Grounded detection uses Arcade Physics `body.blocked.down`

Coyote time:
- `this.coyoteTime = 100` milliseconds
- When the player leaves the ground, coyote time starts counting down
- The player can still jump for up to `100ms` after falling off a ledge

Dash:
- Triggered by pressing `W` or `Space` while airborne and `this.canJump` is false
- Dash velocity is `this.SPEED * 2` (i.e. `400`) horizontally
- Dash lasts up to `this.dashDuration = 250` milliseconds
- Dash ends early if no horizontal directional input remains
- During dash, the player is semi-transparent (`alpha = 0.5`) and vertical velocity is locked to `0`
- `canDash` resets when the player lands or when certain hitbox collisions occur

### Attack system

Input:
- `cursors.right`, `cursors.left`, `cursors.up`, `cursors.down`

Attack behavior:
- Pressing any arrow key triggers a directional attack if not already attacking
- The player plays the `attack` animation and an invisible hitbox is spawned
- The hitbox is a Phaser physics sprite with gravity disabled and alpha set to `0`
- The hitbox is positioned relative to the player based on attack direction
- Attack frames are loaded from `assets/Attack/Soldier-Attack01-2.png` through `Soldier-Attack01-5.png`

Hitbox behavior:
- The hitbox follows the player's velocity during the attack
- Collision with enemies destroys the enemy, plays the `hit` sound, and can apply a small upward bounce to the player
- Collision with the ground layer while attacking downward triggers a small upward bounce and resets dash availability
- Collision with the bounce layer while attacking downward uses the full jump velocity for a stronger bounce

Animation:
- `attack` animation has 4 frames at `8fps`
- `idle` animation uses a single frame (`Soldier-Attack01-5`)
- After `animationcomplete-attack`, the hitbox is destroyed and `attacking` resets to false

## 3. Level Design and Tilemap

Tilemap file:
- `assets/tilemap.json`
- Map size: `250` tiles wide x `44` tiles tall
- Tile size: `16x16`
- Tileset image: `assets/monochrome_tilemap.png` (339x339, 20 columns, 400 tiles)

Layers:
- `Ground-n-Platforms` — main collision layer for floor and platforms
- `Bounce` — secondary layer for special bounce blocks

Collision setup:
- `Ground-n-Platforms` is configured with `setCollisionByProperty({ collides: true })`
- `Bounce` is also configured with `setCollisionByProperty({ collides: true })`
- Several tiles in the tileset have the custom property `collides: true`
- Bounce tiles also have the custom property `bouncy: true`

Tile properties:
- Tile IDs in the tileset with `collides: true` include many platform edge and tile variants
- Tile IDs with both `collides: true` and `bouncy: true` include a row of bouncy tiles used for spring behavior

Important note:
- The gameplay code expects an object layer named `Objects` containing objects named `coin`, `enemy1`, `spawn`, and `exit`.
- The current JSON file in this project does not appear to include an `Objects` layer, but the scene is written to create game objects from it.

## 4. Objects and Entities

Intended object definitions:
- `spawn` — player spawn point position
- `exit` — level exit trigger
- `coin` — collectible objects that play `coin.wav` when collected
- `enemy1` — enemy entities that patrol on platforms

Spawn and exit:
- The player is spawned at the `spawn` object location plus an X offset of `+10`
- `exit` is created as a static physics body and triggers `WinScene` on overlap with the player

Enemies:
- Enemies are created from objects named `enemy1`
- Each enemy is enabled as a dynamic body with gravity disabled and immovable set to true
- Enemies collide with the ground layer and are included in `enemyGroup`
- Patrol movement is handled each frame:
  - Check tile at `aheadX`, `checkY` based on enemy direction and tile size
  - If no tile is found ahead, flip direction
  - Horizontal velocity is `-50` when facing left, `50` when facing right

Player-enemy interaction:
- Overlap between the player body and `enemyGroup` restarts the scene (player death)
- If the attack hitbox overlaps an enemy, the enemy is destroyed and the player can bounce upward slightly

Coin collection:
- Overlap between the player and `coinGroup` destroys the coin and plays a sound

Death condition:
- If the player falls below `y > 800`, the scene restarts

## 5. Audio and Visual Assets

Sprites and tiles:
- `assets/Soldier.png` — main player sprite
- `assets/Attack/Soldier-Attack01-2.png` through `Soldier-Attack01-5.png` — attack animation frames
- `assets/monochrome_tilemap.png` — tile atlas for the level
- Potential original Tiled map source: `assets/tilemap.tmx`

Audio:
- `assets/jump.wav` — played on jump
- `assets/dash.mp3` — played on dash
- `assets/slash.mp3` — played when attacking
- `assets/hit.wav` — played when enemy is hit by the attack
- `assets/coin.wav` — played on coin pickup

Other assets:
- `assets/Attack/` — attack frame images
- `assets/Soldier/` — additional sprite images for the player or attack system

## 6. Scene and UI Flow

Startup:
- `index.html` loads Phaser, `Platformer.js`, `WinScene.js`, then `main.js`
- `main.js` initializes the Phaser game with `game.config.scene = [Platformer, WinScene]`
- The first scene is `platformerScene`

Win screen:
- `WinScene` displays a translucent dark overlay and "You Win!"
- Provides a clickable `Restart Game` button and `R` keyboard shortcut
- Restart logic attempts to start common scene keys `Game`, `Main`, `Play`, or the first configured scene; if none are found, it reloads the page

## 7. Reimplementation Notes

To reimplement this game cleanly, preserve these systems:
- Arcade physics with gravity and a small player hitbox
- Ground and bounce layers with `collides` properties
- Jump + coyote time + airborne dash on the same input key
- Directional attack via arrow keys, spawning an invisible hitbox
- Enemy patrol by checking tiles ahead and flipping direction
- Win and death conditions via player overlap and falling out of bounds

Asset wiring:
- Load the tilemap JSON and tileset image in preload
- Load audio clips and sprite frames in preload
- Create the main tile layers and set collisions in `create()`
- Use `createFromObjects('Objects', ...)` for spawn, coin, enemy, and exit objects

Special collision behavior:
- Bounce platform collisions are handled through attack hitbox interaction rather than standard player landing
- A downward attack that hits the ground or bounce layer can recharge the dash and/or launch the player upward

## 8. Known limitations in current code

- The level JSON provided does not include the expected `Objects` object layer, so spawn, coin, enemy, and exit placement may not exist at runtime.
- Player dash is only available once until the player lands or triggers a bounce reset.
- Current attack implementation uses an invisible physics sprite with hardcoded relative offsets, which may require tuning for reliable enemy collisions.
- The game currently uses fixed `SCALE = 1.0` and a fixed 1440x900 canvas size.
