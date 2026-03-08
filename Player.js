export class Player {
    constructor(inputManager) {
        this.input = inputManager;
        this.x = window.innerWidth / 2;
        this.y = window.innerHeight / 2;
        this.radius = 8;
        this.color = '#00ffff';

        // Dash stats
        this.canDash = true;
        this.isDashing = false;
        this.dashDuration = 0.15; // seconds
        this.dashCooldown = 1.0; // seconds
        this.dashTimer = 0;
        this.cooldownTimer = 0;

        // Slow stats
        this.slowGauge = 100;
        this.maxSlowGauge = 100;
        this.isSlow = false;
    }

    update(dt) {
        const cursor = this.input.getCursor();
        // Smooth follow or direct follow? Requirement says "Player Pos = Cursor Pos"
        // So we just set it directly for responsiveness
        this.x = cursor.x;
        this.y = cursor.y;

        // Handle Dash
        if (this.input.isDashing && this.canDash && this.cooldownTimer <= 0) {
            this.startDash();
        }

        if (this.isDashing) {
            this.dashTimer -= dt;
            if (this.dashTimer <= 0) {
                this.isDashing = false;
                this.cooldownTimer = this.dashCooldown;
            }
        }

        if (this.cooldownTimer > 0) {
            this.cooldownTimer -= dt;
        }

        // Slow behavior
        this.isSlow = this.input.isSlowing && this.slowGauge > 0;
        if (this.isSlow) {
            this.slowGauge -= dt * 20;
            if (this.slowGauge <= 0) this.slowGauge = 0;
        } else {
            if (this.slowGauge < this.maxSlowGauge) {
                this.slowGauge += dt * 10;
            }
        }

        // Visuals: Trail
        this.trailTimer = (this.trailTimer || 0) + dt;
        this.trail = this.trail || [];
        if (this.trailTimer > 0.05) { // Add trail point every 50ms
            this.trail.push({ x: this.x, y: this.y, alpha: 1.0 });
            this.trailTimer = 0;
        }
        // Update trails
        for (let i = this.trail.length - 1; i >= 0; i--) {
            this.trail[i].alpha -= dt * 2.0; // Fade out
            if (this.trail[i].alpha <= 0) this.trail.splice(i, 1);
        }

        // Visuals: Bobbing (Run Cycle)
        // Bob faster with speed
        // We don't have direct access to 'currentSpeed' here easily unless passed in update
        // But we can infer activity from input
        this.runCycle = (this.runCycle || 0) + dt * (this.input.activityLevel * 20);
    }

    startDash() {
        this.isDashing = true;
        this.dashTimer = this.dashDuration;
        // Emit event or callback if needed for Audio
    }

    draw(ctx) {
        // Draw Trail
        if (this.trail) {
            for (const t of this.trail) {
                ctx.beginPath();
                ctx.arc(t.x, t.y, this.radius * 0.8, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(0, 255, 255, ${t.alpha * 0.5})`;
                ctx.fill();
            }
        }

        ctx.save();
        ctx.translate(this.x, this.y);

        // Apply Bobbing (Scale squeeze)
        const bob = Math.sin(this.runCycle) * 0.1;
        ctx.scale(1 + bob, 1 - bob);

        // Draw Dash Cooldown Ring
        if (this.cooldownTimer > 0) {
            ctx.beginPath();
            ctx.arc(0, 0, this.radius + 15, 0, Math.PI * 2 * (1 - this.cooldownTimer / this.dashCooldown));
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.lineWidth = 3;
            ctx.stroke();
        }

        // Draw Player Emoji
        ctx.font = '40px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Flip sprite based on movement direction logic?
        // Not easy without tracking X velocity specifically for facing.
        // Let's just assume facing forward (up) or use a neutral runner.

        ctx.shadowBlur = this.isDashing ? 20 : 10;
        ctx.shadowColor = this.color;

        // Use different emoji for states
        let emoji = '🏃';
        if (this.isDashing) emoji = '⚡';
        if (this.isSlow) emoji = '🐌';

        ctx.fillText(emoji, 0, 0);

        // "Wind/Speed" Lines if fast
        if (this.input.activityLevel > 0.5) {
            ctx.beginPath();
            ctx.moveTo(-this.radius, 0);
            ctx.lineTo(-this.radius - 20 * this.input.activityLevel, 0);
            ctx.moveTo(this.radius, 0);
            ctx.lineTo(this.radius + 20 * this.input.activityLevel, 0);
            ctx.strokeStyle = `rgba(255, 255, 255, ${this.input.activityLevel})`;
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        ctx.restore();
    }
}
