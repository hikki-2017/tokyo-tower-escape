export class Chaser {
    constructor(player) {
        this.player = player;
        this.proximity = 0.0; // 0.0 = far, 1.0 = caught
        this.baseSpeed = 400; // The continuous speed the chaser runs at
        this.y = window.innerHeight + 200; // Start off-screen bottom
    }

    update(dt, playerSpeed) {
        // Logic:
        // If PlayerSpeed > ChaserSpeed, Proximity decreases (safe)
        // If PlayerSpeed < ChaserSpeed, Proximity increases (danger)

        const speedDiff = this.baseSpeed - playerSpeed;

        // If player is faster (speedDiff negative), proximity decreases slowly
        // If player is slower (speedDiff positive), proximity increases

        // Tuning: How fast do you get caught?
        // Max proximity is 1.0. 
        // Let's map proximity to specific Y position for visualization

        // If stopped (playerSpeed 0), speedDiff = 400.
        // Getting caught in ~5 seconds from full stop?
        // 400 * 5 = 2000 units.

        // Let's track "Distance Lead" instead? 
        // Nah, simplified Proximity metric is easier for a "Chase" feel.

        const catchRate = 0.2; // Proximity units per second at max diff
        const escapeRate = 0.1;

        if (speedDiff > 0) {
            // Getting closer
            this.proximity += (speedDiff / 400) * catchRate * dt;
        } else {
            // Escaping
            this.proximity += (speedDiff / 400) * escapeRate * dt;
        }

        this.proximity = Math.max(0, Math.min(1.0, this.proximity));

        // Update Y position based on proximity
        const startY = window.innerHeight + 200;
        const endY = this.player.y + 40;

        this.y = startY - (startY - endY) * this.proximity;

        // Attack Logic
        this.attackTimer = (this.attackTimer || 0) - dt;
        if (this.proximity > 0.2 && this.attackTimer <= 0) {
            this.throwProjectile();
            this.attackTimer = 2.0 + Math.random() * 3.0; // Attack every 2-5s
        }
    }

    throwProjectile() {
        // Create a projectile moving from Chaser to Player
        // We need access to BulletManager to add it? 
        // Or Chaser manages its own? Better to use BulletManager for collision uniformity.
        // For now, let's emit an event or assume Game checks Chaser.projectiles

        // Let's add it to a local list and expose it, or better, pass BulletManager to Chaser?
        // We'll modify Game.js to pass BulletManager or handle it.
        // Quick fix: Dispatch a custom event
        const event = new CustomEvent('CHASER_ATTACK', {
            detail: { x: this.player.x, y: this.y }
        });
        window.dispatchEvent(event);
    }

    isCaught() {
        return this.proximity >= 0.99;
    }

    draw(ctx) {
        if (this.proximity > 0.1) {
            // Warning Vignette
            const alpha = Math.max(0, (this.proximity - 0.5) * 2);
            if (alpha > 0) {
                // ... (vignette same as before)
                const gradient = ctx.createRadialGradient(
                    window.innerWidth / 2, window.innerHeight / 2, window.innerHeight / 4,
                    window.innerWidth / 2, window.innerHeight / 2, window.innerHeight
                );
                gradient.addColorStop(0, 'transparent');
                gradient.addColorStop(1, `rgba(255, 0, 0, ${alpha * 0.5})`);
                ctx.fillStyle = gradient;
                ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
            }

            ctx.save();
            ctx.translate(this.player.x, this.y);

            // Shake effect if close
            if (this.proximity > 0.6) {
                ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
            }

            // Draw Monster Emoji
            ctx.font = `${100 + this.proximity * 100}px serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.shadowBlur = 20;
            ctx.shadowColor = 'red';
            ctx.fillText('👹', 0, 0);

            // Hands reaching out?
            if (this.proximity > 0.7) {
                const reach = (Math.sin(performance.now() / 100) + 1) * 20;
                ctx.font = '60px serif';
                ctx.fillText('🖐️', -60, -50 - reach);
                ctx.fillText('🖐️', 60, -50 - reach);
            }

            ctx.restore();
        }
    }
}
