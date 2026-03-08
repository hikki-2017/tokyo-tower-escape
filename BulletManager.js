import { Collision } from './Collision.js';

export class BulletManager {
    constructor(player) {
        this.player = player;
        this.bullets = [];
        this.timer = 0;
        this.spawnRate = 0.5; // seconds
        this.spawnTimer = 0;
        this.difficultyMultiplier = 1;
    }

    update(dt, gameTime, scrollSpeed) {
        // Difficulty progression based on distance? or time? Let's keep time for spawn rate for now.
        this.difficultyMultiplier = 1 + gameTime / 30;
        this.spawnRate = Math.max(0.2, 1.0 - gameTime / 60); // Spawn faster over time

        // Spawn obstacles
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
            this.spawnObstacle(gameTime, scrollSpeed);
            this.spawnTimer = this.spawnRate;
        }

        // Update obstacles
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const b = this.bullets[i];

            // Obstacles move DOWN relative to player
            // Their world Y increases (y+)
            // Obstacle Speed = Scroll Speed (World moving down) - Car Speed (Entity moving up/down)
            // For static obstacles: Speed = Scroll Speed
            // For cars coming at you: Speed = Scroll Speed + Car Velocity
            // For cars you are overtaking: Speed = Scroll Speed - Car Velocity

            let relativeSpeedY = scrollSpeed;

            if (b.type === 'car_incoming') {
                relativeSpeedY += b.speed;
            } else if (b.type === 'car_same_dir') {
                relativeSpeedY -= b.speed;
            } else if (b.type === 'projectile') {
                // Projectiles fly UP (against scroll)
                // Speed is absolute upward velocity
                relativeSpeedY = -b.speed;
            }

            b.y += relativeSpeedY * dt;
            // b.x intentionally static or simple sine wave?

            // Remove if off-screen (bottom OR top for projectiles)
            if (b.y > window.innerHeight + 100 || b.y < -100) {
                this.bullets.splice(i, 1);
            }
        }
    }

    spawnObstacle(gameTime, scrollSpeed) {
        const laneWidth = window.innerWidth / 5;
        const laneIndex = Math.floor(Math.random() * 5);
        const x = laneIndex * laneWidth + laneWidth / 2;
        const y = -100; // Start above screen

        const typeRoll = Math.random();
        let type = 'static';
        let speed = 0;
        let color = '#555'; // Rock/Barrier
        let radius = 20;

        if (typeRoll < 0.4) {
            type = 'car_incoming';
            speed = 300 + Math.random() * 200; // Moving towards player
            color = '#ff0000'; // Red highlight
            radius = 25;
        } else if (typeRoll < 0.6) {
            type = 'car_same_dir';
            speed = 100 + Math.random() * 100; // Moving vaguely with player
            color = '#0000ff'; // Can overtake these?
            radius = 25;
        }

        this.bullets.push({
            x, y,
            speed,
            radius,
            color,
            type
        });
    }

    spawnChaserProjectile(targetX, originY) {
        // Throws something from behind at the player
        // It moves FASTER than the scroll speed (relative up)

        const objects = ['🪨', '🔥', '📦', '🚗'];
        const emoji = objects[Math.floor(Math.random() * objects.length)];

        this.bullets.push({
            x: targetX + (Math.random() - 0.5) * 100, // Aim at player with variance
            y: originY,
            speed: 800, // Very fast relative speed
            radius: 15, // Hitbox size
            type: 'projectile',
            emoji: emoji,
            rotation: 0
        });
    }

    draw(ctx) {
        ctx.shadowBlur = 5;
        for (const b of this.bullets) {
            if (b.type === 'projectile') {
                ctx.font = '30px serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(b.emoji, b.x, b.y);
                continue;
            }

            // Draw cars/rocks
            if (b.type.includes('car')) {
                ctx.fillStyle = b.color;
                ctx.fillRect(b.x - 15, b.y - 25, 30, 50); // Car shape
                // Headlights
                ctx.fillStyle = 'yellow';
                if (b.type === 'car_incoming') {
                    ctx.fillRect(b.x - 12, b.y + 20, 8, 5);
                    ctx.fillRect(b.x + 4, b.y + 20, 8, 5);
                } else {
                    // Taillights
                    ctx.fillStyle = 'red';
                    ctx.fillRect(b.x - 12, b.y + 20, 8, 5);
                    ctx.fillRect(b.x + 4, b.y + 20, 8, 5);
                }
            } else {
                // Rock/Obstacle
                ctx.beginPath();
                ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
                ctx.fillStyle = b.color;
                ctx.shadowColor = b.color;
                ctx.fill();
            }
        }
        ctx.shadowBlur = 0;
    }
}
