import * as THREE from 'three';
import { NeonEngine } from './NeonEngine.js';
import { NeonPlayer } from './NeonPlayer.js';
import { ObstacleManager } from './ObstacleManager.js';
import { CityManager } from './CityManager.js';
import { PursuerSystem } from './PursuerSystem.js';

class Game {
    constructor() {
        this.container = document.getElementById('game-container');
        this.engine = new NeonEngine(this.container);
        this.player = new NeonPlayer(this.engine.scene);
        this.obstacles = new ObstacleManager(this.engine.scene);
        this.city = new CityManager(this.engine.scene);
        this.pursuer = new PursuerSystem(this.engine.scene);

        // Pre-setup for start screen
        this.pursuer.group.position.set(0, 0, this.pursuer.distance);
        this.engine.camera.position.set(0, 4, 12);
        this.engine.camera.lookAt(0, 1, -5);

        this.state = 'START';
        this.distance = 0;
        this.speed = 0;
        this.maxSpeed = 2.8;
        this.stunTimer = 0;
        this.goalDist = 5000;
        this.isWin = false;

        this.stamina = 100;
        this.isDashing = false;
        this.keys = {};

        this.setupGround();
        this.setupUI();
        this.setupInput();

        this.lastTime = performance.now(); // Using high-res timer
        this.animate(this.lastTime);
    }

    setupGround() {
        // Realistic Asphalt Roadway
        const roadGroup = new THREE.Group();

        // Main asphalt
        const floorGeo = new THREE.PlaneGeometry(100, 1000);
        const floorMat = new THREE.MeshPhongMaterial({
            color: 0x1a1a1a,
            shininess: 10
        });
        this.floor = new THREE.Mesh(floorGeo, floorMat);
        this.floor.rotation.x = -Math.PI / 2;
        this.floor.receiveShadow = true;
        roadGroup.add(this.floor);

        // Grid details (asphalt texture simulation)
        const gridHelper = new THREE.GridHelper(100, 50, 0x000000, 0x222222);
        gridHelper.position.y = 0.01;
        roadGroup.add(gridHelper);

        // Lane markings
        for (let i = -1; i <= 1; i++) {
            const laneLine = new THREE.Mesh(
                new THREE.PlaneGeometry(0.3, 1000),
                new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 })
            );
            laneLine.rotation.x = -Math.PI / 2;
            laneLine.position.set(i * 4 + 2, 0.02, 0);
            roadGroup.add(laneLine);
        }

        this.engine.scene.add(roadGroup);
        this.grid = roadGroup;
    }

    setupUI() {
        this.distanceEl = document.getElementById('distance-val');
        this.speedEl = document.getElementById('speed-val');
        this.vignette = document.getElementById('vignette');
        this.startBtn = document.getElementById('start-button');
        this.restartBtn = document.getElementById('restart-button');
        this.startScreen = document.getElementById('start-screen');
        this.gameOverScreen = document.getElementById('game-over-screen');

        this.staminaContainer = document.createElement('div');
        this.staminaContainer.id = 'stamina-container';
        this.staminaBar = document.createElement('div');
        this.staminaBar.id = 'stamina-bar';
        this.staminaContainer.appendChild(this.staminaBar);
        document.getElementById('hud').appendChild(this.staminaContainer);

        this.startBtn.addEventListener('click', () => this.start());
        this.restartBtn.addEventListener('click', () => this.restart());
    }

    setupInput() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.key] = true;
            if (this.state !== 'PLAYING') return;

            if (e.key === 'ArrowLeft' || e.key === 'a') this.player.moveLeft();
            if (e.key === 'ArrowRight' || e.key === 'd') this.player.moveRight();
            if (e.key === ' ' || e.key === 'ArrowUp') this.player.jump();
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.key] = false;
        });
    }

    start() {
        console.log("Starting Fukuoka Escape...");
        this.state = 'PLAYING';
        this.isWin = false;
        this.startScreen.classList.add('hidden');
        this.gameOverScreen.classList.add('hidden');
        document.querySelector('#hud .stat-box .label').innerText = 'DIST TO TOWER';
    }

    restart() {
        this.obstacles.reset();
        this.city.reset();
        this.player.group.position.set(0, 0, 0);
        this.player.targetX = 0;
        this.player.currentLane = 0;
        this.player.state = 'RUNNING';
        this.engine.camera.position.set(0, 4, 12);
        this.engine.camera.lookAt(0, 1, -5);
        this.engine.camera.rotation.z = 0;
        this.distance = 0;
        this.speed = 0.5;
        this.stamina = 100;
        this.stunTimer = 0;
        this.pursuer.reset();
        this.pursuer.distance = 8;
        this.start();
    }

    gameOver(reason) {
        if (this.isWin) return;
        this.state = reason === 'CAPTURED' ? 'BUSTED_SCENE' : 'GAMEOVER';
        if (this.state === 'GAMEOVER') {
            this.gameOverScreen.classList.remove('hidden');
            this.gameOverScreen.querySelector('.title').innerText = 'CRASHED';
            document.getElementById('final-distance').innerText = Math.floor(this.distance);
        }
    }

    win() {
        this.state = 'WIN_SCENE';
        this.isWin = true;
        this.gameOverScreen.classList.remove('hidden');
        const titleEl = this.gameOverScreen.querySelector('.title');
        titleEl.innerText = 'MISSION COMPLETE';
        titleEl.style.color = '#fff200';
        document.getElementById('final-distance').innerText = 'REACHED FUKUOKA TOWER';

        // Win cinematic: Look at Tower
        this.engine.camera.position.y += 0.1;
        this.engine.camera.lookAt(0, 50, -100);
    }

    checkCollisions() {
        const playerBox = new THREE.Box3().setFromObject(this.player.mesh);
        for (const obstacle of this.obstacles.obstacles) {
            const obstacleBox = new THREE.Box3().setFromObject(obstacle.mesh);
            if (playerBox.intersectsBox(obstacleBox)) {
                if (obstacle.type === 'BARRICADE') {
                    this.speed = 0.1;
                    this.stunTimer = 1200;
                } else if (obstacle.type === 'RAMP') {
                    this.player.jump();
                    this.player.jumpVelocity = 0.5;
                }
            }
        }
    }

    animate(time) {
        if (!this.lastTime) this.lastTime = time;
        const deltaTime = Math.min(time - this.lastTime, 100); // Cap delta time to prevent physics jumps
        this.lastTime = time;

        if (this.state === 'PLAYING') {
            const progress = this.distance / this.goalDist;

            if (this.stunTimer > 0) {
                this.stunTimer -= deltaTime;
                this.isDashing = false;
            } else {
                // Dash Mechanic
                this.isDashing = (this.keys['Shift'] || this.keys['w'] || this.keys['ArrowUp']) && this.stamina > 0;

                if (this.isDashing) {
                    this.stamina = Math.max(0, this.stamina - deltaTime * 0.05);
                    this.speed = Math.min(this.maxSpeed + 1.2, this.speed + 0.02); // Faster dash acceleration
                } else {
                    this.stamina = Math.min(100, this.stamina + deltaTime * 0.02);
                    const currentMaxSpeed = 1.0 + progress * (this.maxSpeed - 1.0);
                    if (this.speed > currentMaxSpeed) {
                        this.speed -= 0.005; // Slow down from dash
                    } else {
                        // Increase base acceleration so player doesn't start too slow
                        this.speed = Math.min(currentMaxSpeed, this.speed + 0.01);
                    }
                }
            }
            this.distance += this.speed;

            if (this.distance >= this.goalDist) {
                this.win();
                return;
            }

            // Visual tilt for dashing
            this.player.mesh.rotation.x = 0.35 + (this.speed * 0.1) + (this.isDashing ? 0.2 : 0);

            this.player.update(this.speed, deltaTime, false);
            this.obstacles.update(deltaTime, this.speed);
            this.city.update(deltaTime, this.speed, this.distance, this.goalDist);

            // RETUNED Pursuer: Forces player to dash to maintain lead
            const currentMaxSpeed = 1.0 + progress * (this.maxSpeed - 1.0);
            const pursuerBaseSpeed = currentMaxSpeed * 1.08; // Police is 8% faster than normal running speed
            const relativeSpeed = this.speed - pursuerBaseSpeed;

            if (relativeSpeed > 0) {
                // Escaping! (Player is dashing)
                this.pursuer.distance = Math.min(18, this.pursuer.distance + relativeSpeed * 0.4);
            } else {
                // Getting caught! (Normal running or stunned)
                // Reduce the capture multiplier significantly from 0.8 to 0.1 so police closes in slowly
                this.pursuer.distance += relativeSpeed * 0.1;
            }

            this.pursuer.update(deltaTime, this.speed, this.stunTimer > 0);

            // Update Directional Light to follow player (for premium shadows)
            this.engine.dirLight.position.set(this.player.group.position.x + 10, 25, this.player.group.position.z + 10);
            this.engine.dirLight.target.position.set(this.player.group.position.x, 0, this.player.group.position.z - 5);
            this.engine.dirLight.target.updateMatrixWorld();

            // Pursuer vehicle position
            this.pursuer.group.position.set(this.player.group.position.x, 0, this.pursuer.distance);

            // Capture Logic
            if (this.pursuer.distance <= 1.5) {
                this.gameOver('CAPTURED');
            }

            // Movement & Camera
            this.grid.position.z += this.speed;
            if (this.grid.position.z > 20) this.grid.position.z = 0;
            this.checkCollisions();

            this.distanceEl.innerText = Math.max(0, Math.floor(this.goalDist - this.distance)).toString().padStart(5, '0');
            this.staminaBar.style.width = `${this.stamina}%`;

            const danger = Math.max(0, (18 - this.pursuer.distance) / 16);
            this.speedEl.innerText = danger > 0.9 ? 'BUSTED!' : (danger > 0.7 ? 'CAUGHT' : (danger > 0.3 ? 'CHASING' : 'SAFE'));
            this.vignette.style.boxShadow = `inset 0 0 ${150 + danger * 400}px rgba(255, 0, 0, ${danger * 0.9})`;

            // Camera shake during dash
            if (this.isDashing) {
                this.engine.camera.position.x += (Math.random() - 0.5) * 0.1;
                this.engine.camera.position.y += (Math.random() - 0.5) * 0.1;
            }

            this.engine.camera.position.x += (this.player.group.position.x * 0.6 - this.engine.camera.position.x) * 0.05;
            this.engine.camera.rotation.z *= 0.95;
            this.engine.camera.lookAt(this.player.group.position.x * 0.5, 1, -5);

        } else if (this.state === 'BUSTED_SCENE') {
            // Dramatic Capture Sequence
            this.speed *= 0.9;
            this.player.update(this.speed, deltaTime, true);
            this.pursuer.update(deltaTime, this.speed, true);

            this.pursuer.distance = Math.max(0.5, this.pursuer.distance - 0.2);
            this.pursuer.group.position.z = this.pursuer.distance;

            this.engine.camera.position.x += (5 - this.engine.camera.position.x) * 0.05;
            this.engine.camera.position.z += (5 - this.engine.camera.position.z) * 0.05;
            this.engine.camera.position.y += (3 - this.engine.camera.position.y) * 0.05;
            this.engine.camera.lookAt(this.player.group.position.x, 1, 0);

            if (this.speed < 0.01) {
                this.gameOverScreen.classList.remove('hidden');
                this.gameOverScreen.querySelector('.title').innerText = 'CAPTURED';
                document.getElementById('final-distance').innerText = Math.floor(this.distance);
                this.state = 'GAMEOVER';
            }
        } else if (this.state === 'WIN_SCENE') {
            // Celebrate!
            this.engine.camera.position.y += 0.05;
            this.engine.camera.lookAt(0, progress * 100, -100);
        }

        this.engine.render();
        requestAnimationFrame((t) => this.animate(t));
    }
}

new Game();
