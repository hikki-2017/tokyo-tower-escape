export class CityBackground {
    constructor() {
        this.scrollOffset = 0;
        this.roadColor = '#111';
        this.lineColor = '#00ffff';
        this.buildings = [];
        this.generateBuildings();
    }

    generateBuildings() {
        // Generate some random building silhouettes
        const count = 20;
        for (let i = 0; i < count; i++) {
            this.buildings.push({
                x: Math.random() * window.innerWidth,
                y: Math.random() * window.innerHeight * 0.5 - 100, // Top half
                w: 50 + Math.random() * 100,
                h: 200 + Math.random() * 300,
                color: `hsl(${200 + Math.random() * 60}, 50%, ${10 + Math.random() * 20}%)`,
                speedFactor: 0.1 + Math.random() * 0.2 // Parallax
            });
        }
        // Sort by speed (depth)
        this.buildings.sort((a, b) => a.speedFactor - b.speedFactor);
    }

    update(dt, scrollSpeed) {
        this.scrollOffset += scrollSpeed * dt;

        // Update buildings (parallax)
        // Note: In a vertical scroller, parallax usually means side-to-side or just slower vertical scrolling for background
        // Let's make buildings scroll down slowly
        for (const b of this.buildings) {
            b.y += scrollSpeed * dt * b.speedFactor;
            if (b.y > window.innerHeight) {
                b.y = -b.h - 100;
                b.x = Math.random() * window.innerWidth;
            }
        }
    }

    draw(ctx) {
        // 0. Clear / Base Color
        ctx.fillStyle = '#050000'; // Deep dark red/black
        ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

        // 1. Draw Road (Grid) - Bottom Layer
        this.drawRoad(ctx);

        // 2. Draw Buildings (Silhouettes) - Top Layer ? 
        // actually if it's a runner, buildings usually on horizon or sides. 
        // The current logic draws buildings as rectangles. Let's make them visible.
        for (const b of this.buildings) {
            ctx.fillStyle = b.color;
            ctx.fillRect(b.x, b.y, b.w, b.h);

            // Windows
            ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
            if (Math.random() < 0.1) ctx.fillRect(b.x + 10, b.y + 10, 5, 5);
        }
    }

    drawRoad(ctx) {
        const roadY = 0; // Top of road
        const horizonY = 0;

        // Removed full screen fill from here

        // Vertical Lines (Perspective)
        const lanes = 5;
        const laneWidth = window.innerWidth / lanes;

        ctx.strokeStyle = '#aa0000'; // Bright Blood Red for visibility
        ctx.lineWidth = 2;
        ctx.shadowBlur = 5;
        ctx.shadowColor = '#ff0000';

        for (let i = 1; i < lanes; i++) {
            ctx.beginPath();
            const x = i * laneWidth;
            ctx.moveTo(x, 0);
            ctx.lineTo(x, window.innerHeight);
            ctx.stroke();
        }

        // Moving Horizontal Lines
        const spacing = 100;
        const offset = this.scrollOffset % spacing;

        ctx.strokeStyle = 'rgba(50, 0, 0, 0.3)'; // Very faint red
        ctx.lineWidth = 1;

        for (let y = -offset; y < window.innerHeight; y += spacing) {
            if (y < 0) continue;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(window.innerWidth, y);
            ctx.stroke();
        }

        // Draw Neon Signs on sides (Glitchy)
        this.drawNeonSign(ctx, 50, window.innerHeight * 0.3, "HELP", '#ff0000');
        this.drawNeonSign(ctx, window.innerWidth - 60, window.innerHeight * 0.5, "DIE", '#aa0000');

        ctx.shadowBlur = 0;
    }

    drawNeonSign(ctx, x, y, text, color) {
        // Simple flicker
        if (Math.random() > 0.95) return;

        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = '#111';
        ctx.fillRect(-20, -100, 40, 200); // Board

        ctx.shadowBlur = 20;
        ctx.shadowColor = color;
        ctx.fillStyle = color;
        ctx.font = '24px serif';
        ctx.textAlign = 'center';

        // Vertical Text
        for (let i = 0; i < text.length; i++) {
            ctx.fillText(text[i], 0, -80 + i * 30);
        }

        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.strokeRect(-18, -98, 36, 196);

        ctx.restore();
    }
}
