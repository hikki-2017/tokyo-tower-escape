import { InputManager } from './InputManager.js';
import { Player } from './Player.js';
import { ObstacleManager } from './BulletManager.js'; // "Bullet" is legacy name
import { Collision } from './Collision.js';
import { CityBackground } from './CityBackground.js';
import { Chaser } from './Chaser.js';
import { ScoreManager } from './ScoreManager.js';
import { AudioManager } from './AudioManager.js';

export class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.input = new InputManager(); // Handles mouse/keyboard/motion
        this.input.game = this; // Link back for audio resume
        this.audio = new AudioManager();
        this.scores = new ScoreManager();

        this.resize();
        window.addEventListener('resize', () => this.resize());

        // State
        // ... (existing state)
        this.state = 'START';
        this.score = 0;
        this.distance = 0;
        this.bestDistance = localStorage.getItem('CITYRUN_BEST') || 0;
        this.gameTime = 0;

        // Entities
        this.player = new Player(this.input);
        this.bullets = null;
        this.background = new CityBackground();
        this.chaser = null;

        // UI Elements
        this.ui = {
            start: document.getElementById('startScreen'),
            gameOver: document.getElementById('gameOverScreen'),
            hud: document.getElementById('hud'),
            score: document.getElementById('scoreVal'),
            time: document.getElementById('timeVal'), // Use for speed
            highScore: document.getElementById('highScoreVal'),
            dashCd: document.getElementById('dashCd'),
            slowGauge: document.getElementById('slowGauge'),
            finalScore: document.getElementById('finalScore')
        };

        this.ui.highScore.innerText = Math.floor(this.bestDistance) + "m";

        // Event Bindings
        window.addEventListener('CHASER_ATTACK', (e) => {
            if (this.state === 'PLAYING') {
                this.bullets.spawnChaserProjectile(e.detail.x, e.detail.y);
                this.audio.playNearMiss(); // Reuse sound or new one
            }
        });

        this.input.on('DASH_START', () => {
            if (this.state === 'START' || this.state === 'GAMEOVER') {
                this.startGame();
            } else if (this.state === 'PLAYING') {
                if (this.player.canDash && this.player.cooldownTimer <= 0) {
                    this.audio.playDash();
                }
            }
        });

        this.lastTime = performance.now();
        requestAnimationFrame((t) => this.loop(t));
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    startGame() {
        if (this.state === 'PLAYING') return;

        this.state = 'PLAYING';
        this.score = 0;
        this.distance = 0;
        this.gameTime = 0;
        this.currentSpeed = 0;

        this.player = new Player(this.input);
        this.bullets = new BulletManager(this.player);
        this.chaser = new Chaser(this.player);

        this.ui.start.style.display = 'none';
        this.ui.gameOver.style.display = 'none';
        this.ui.hud.style.display = 'block';
    }

    gameOver() {
        if (this.state === 'GAMEOVER') return;

        this.state = 'GAMEOVER';
        this.audio.playHit();

        if (this.distance > this.bestDistance) {
            this.bestDistance = Math.floor(this.distance);
            localStorage.setItem('CITYRUN_BEST', this.bestDistance);
        }

        this.ui.finalScore.innerText = Math.floor(this.distance) + "m";
        this.ui.highScore.innerText = Math.floor(this.bestDistance) + "m"; // Keep this line for displaying best distance
        this.ui.gameOver.style.display = 'flex';

        // Auto-save score without prompt
        setTimeout(() => {
            const name = "Runner " + Math.floor(Math.random() * 1000);
            this.scores.saveScore(name, this.distance);
            this.updateLeaderboardUI();
        }, 100);

        this.ui.hud.style.display = 'none';
    }

    updateLeaderboardUI() {
        const scores = this.scores.getTopScores();
        const list = scores.map((s, i) => `<div>${i + 1}. ${s.name} - ${s.distance}m</div>`).join('');
        // Inject into Game Over screen if possible, or Alert for now
        // Let's add a container to index.html instead of alert
        let board = document.getElementById('leaderboard');
        if (!board) {
            board = document.createElement('div');
            board.id = 'leaderboard';
            board.style.color = 'white';
            board.style.marginTop = '20px';
            board.style.fontFamily = 'monospace';
            this.ui.gameOver.appendChild(board);
        }
        board.innerHTML = "<h3>TOP ESCAPES</h3>" + list;
    }

    loop(now) {
        const dt = (now - this.lastTime) / 1000;
        this.lastTime = now;

        if (this.state === 'PLAYING') {
            this.update(dt);
        }
        this.draw();

        requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
        this.gameTime += dt;
        this.input.update(dt);

        // Speed Logic
        const desiredSpeed = this.input.activityLevel * 1000;
        this.currentSpeed = this.currentSpeed || 0;
        this.currentSpeed = this.currentSpeed * 0.95 + desiredSpeed * 0.05;

        // Distance
        const distanceMoved = this.currentSpeed * dt;
        this.distance += distanceMoved / 100; // Meters?

        // Difficulty
        // Chaser tracks speed, but maybe increases base speed over time?
        this.chaser.baseSpeed = 300 + (this.gameTime * 5); // Example progression

        // Entities
        // Audio: Footsteps
        // We can use Player.runCycle to time steps
        if (this.player.runCycle % (Math.PI) < 0.2 && this.player.input.activityLevel > 0.1) {
            // Debounce?
            const now = performance.now();
            if (now - (this.lastStepTime || 0) > 300 - (this.player.input.activityLevel * 200)) {
                this.audio.playFootstep();
                this.lastStepTime = now;
            }
        }

        // Start Ambience once
        if (this.audio.startHorrorAmbience) {
            this.audio.startHorrorAmbience();
        } else {
            // Fallback if method name didn't update perfectly
            this.audio.startCityAmbience && this.audio.startCityAmbience();
        }

        // HEARTBEAT System
        const proximity = this.chaser.proximity || 0;
        let beatInterval = 1000;
        if (proximity > 0.3) beatInterval = 600;
        if (proximity > 0.6) beatInterval = 400;
        if (proximity > 0.8) beatInterval = 250;

        if (Date.now() - (this.lastBeatTime || 0) > beatInterval) {
            this.audio.playHeartbeat(proximity);
            this.lastBeatTime = Date.now();

            // Random scream
            if (proximity > 0.7 && Math.random() > 0.9) this.audio.playScream && this.audio.playScream();
        }

        // Screen Shake (Horror Tension)
        if (proximity > 0.6) {
            const intensity = (proximity - 0.6) * 15;
            const dx = (Math.random() - 0.5) * intensity;
            const dy = (Math.random() - 0.5) * intensity;
            this.canvas.style.transform = `translate(${dx}px, ${dy}px)`;
        } else {
            this.canvas.style.transform = 'none';
        }

        this.player.update(dt);
        this.background.update(dt, this.currentSpeed);
        this.bullets.update(dt, this.gameTime, this.currentSpeed);
        this.chaser.update(dt, this.currentSpeed);

        if (this.chaser.isCaught()) {
            this.gameOver();
            return;
        }

        // Collision
        for (const b of this.bullets.bullets) {
            // Direct Hit
            if (!this.player.isDashing) {
                const hit = Collision.checkCircle(
                    { x: this.player.x, y: this.player.y, radius: this.player.radius * 0.8 },
                    b
                );
                if (hit) {
                    // Hitting obstacle = STOP (crash)
                    this.audio.playHit();
                    this.currentSpeed = 0;
                    this.input.activityLevel = 0; // Reset input momentum
                    // Chaser will likely catch you now
                    b.type = 'dead'; // remove obstacle?
                }
            }
        }
        // Cleanup dead bullets
        this.bullets.bullets = this.bullets.bullets.filter(b => b.type !== 'dead');

        // Update UI
        this.ui.score.innerText = Math.floor(this.distance) + "m";
        this.ui.time.innerText = Math.floor(this.currentSpeed) + " px/s"; // Show Speed

        const cdPct = Math.max(0, this.player.cooldownTimer / this.player.dashCooldown);
        this.ui.dashCd.style.width = `${(1 - cdPct) * 100}%`;
        this.ui.dashCd.style.backgroundColor = cdPct > 0 ? '#555' : '#00ffff';

        const slowPct = this.player.slowGauge / this.player.maxSlowGauge;
        this.ui.slowGauge.style.width = `${slowPct * 100}%`;
    }

    draw() {
        this.ctx.fillStyle = '#050510';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.background.draw(this.ctx);

        if (this.state === 'PLAYING' || this.state === 'GAMEOVER') {
            this.bullets.draw(this.ctx);
            this.player.draw(this.ctx);
            this.chaser.draw(this.ctx);
        }
    }
}
