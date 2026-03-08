import * as THREE from 'three';

export class CityManager {
    constructor(scene) {
        this.scene = scene;
        this.buildings = [];
        this.props = [];
        this.removeDistance = 40;
        this.timer = 0;
        this.interval = 250; // Quicker building spawn (from 350)
        this.labels = ['HAKATA', 'TENJIN', 'NAKASU', 'DAIMYO', '福岡', '博多', '天神', '← TURN', 'TURN →', '極', '超', '爆', '走'];
        this.goalSpawned = false;
        this.goalTower = null;
    }

    spawn() {
        const side = Math.random() > 0.5 ? 1 : -1;
        const xPos = side * (12 + Math.random() * 20);

        const height = 15 + Math.random() * 40;
        const width = 8 + Math.random() * 12;
        const depth = 8 + Math.random() * 12;

        const geometry = new THREE.BoxGeometry(width, height, depth);
        const color = new THREE.Color().setHSL(Math.random() * 0.1 + 0.5, 0.5, 0.1);
        const material = new THREE.MeshPhongMaterial({
            color: color,
            emissive: color,
            emissiveIntensity: 0.1
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(xPos, height / 2, -180); // Closer spawn for smoother feel
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        // Windows / Grid glow
        const glowColor = Math.random() > 0.5 ? 0x00f2ff : 0xff00ff;
        const edges = new THREE.EdgesGeometry(geometry);
        const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: glowColor, transparent: true, opacity: 0.3 }));
        mesh.add(line);

        // Landmarks & Vertical Neon Signs
        if (Math.random() > 0.4) {
            const isVertical = Math.random() > 0.5;
            const labelGeo = isVertical ? new THREE.PlaneGeometry(2, 8) : new THREE.PlaneGeometry(6, 3);
            const canvas = document.createElement('canvas');
            canvas.width = 128;
            canvas.height = isVertical ? 512 : 64;
            const ctx = canvas.getContext('2d');

            const neonCol = Math.random() > 0.5 ? '#ff00ff' : '#00f2ff';
            ctx.fillStyle = '#111';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.strokeStyle = neonCol;
            ctx.lineWidth = 4;
            ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

            ctx.fillStyle = neonCol;
            ctx.font = 'bold 32px Orbitron';
            ctx.textAlign = 'center';
            ctx.shadowBlur = 10;
            ctx.shadowColor = neonCol;

            const text = this.labels[Math.floor(Math.random() * this.labels.length)];
            if (isVertical) {
                for (let i = 0; i < text.length; i++) {
                    ctx.fillText(text[i], 64, 60 + i * 50);
                }
            } else {
                ctx.fillText(text, 64, 45);
            }

            const labelMat = new THREE.MeshBasicMaterial({
                map: new THREE.CanvasTexture(canvas),
                transparent: true,
                side: THREE.DoubleSide
            });
            const labelMesh = new THREE.Mesh(labelGeo, labelMat);
            labelMesh.position.set(-side * (width / 2 + 0.1), height * 0.4, 0);
            labelMesh.rotation.y = Math.PI / 2;
            mesh.add(labelMesh);
        }

        this.scene.add(mesh);
        this.buildings.push(mesh);

        // Denser Props
        this.spawnProp(side);
        if (Math.random() > 0.6) this.spawnProp(-side);
    }

    spawnProp(side) {
        const type = Math.random();
        const propGroup = new THREE.Group();
        const zPos = -200;
        const xPos = side * 7; // Sidewalk edge

        if (type < 0.4) {
            // Street Light
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 6), new THREE.MeshPhongMaterial({ color: 0x333333 }));
            pole.position.y = 3;
            pole.castShadow = true;
            propGroup.add(pole);

            const lamp = new THREE.Mesh(new THREE.BoxGeometry(1, 0.3, 0.6), new THREE.MeshPhongMaterial({ color: 0x555555 }));
            lamp.position.set(-side * 0.5, 6, 0);
            propGroup.add(lamp);

            // Actual Light Source
            const light = new THREE.PointLight(0xffffaa, 5, 15);
            light.position.set(-side, 5.8, 0);
            propGroup.add(light);
        } else if (type < 0.7) {
            // Vending Machine (Jidouhanbaiki)
            const box = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 1), new THREE.MeshPhongMaterial({ color: side > 0 ? 0xcc0000 : 0x0000cc }));
            box.position.y = 1.1;
            box.castShadow = true;
            propGroup.add(box);

            const display = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2), new THREE.MeshBasicMaterial({ color: 0xeeffff }));
            display.position.set(0, 1.2, 0.51);
            propGroup.add(display);

            // Adding a small point light to the machine
            const machineLight = new THREE.PointLight(0xffffff, 1, 5);
            machineLight.position.set(0, 1.5, 0.6);
            propGroup.add(machineLight);
        } else {
            // Traffic Cone / Pylon
            const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 8), new THREE.MeshPhongMaterial({ color: 0xffaa00 }));
            cone.position.y = 0.4;
            cone.castShadow = true;
            propGroup.add(cone);
        }

        propGroup.position.set(xPos, 0, zPos);
        this.scene.add(propGroup);
        this.props.push(propGroup);
    }

    spawnGoalTower() {
        if (this.goalSpawned) return;
        this.goalSpawned = true;

        const group = new THREE.Group();
        const metalMat = new THREE.MeshPhongMaterial({ color: 0x888888, shininess: 100 });
        const windowsMat = new THREE.MeshPhongMaterial({ color: 0x00f2ff, emissive: 0x00f2ff, emissiveIntensity: 0.5 });

        // Base
        const base = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 10), metalMat);
        base.position.y = 2.5;
        group.add(base);

        // Tower Body (Triangular/Prismatic look)
        const towerHeight = 200;
        const towerGeo = new THREE.CylinderGeometry(2, 8, towerHeight, 3);
        const tower = new THREE.Mesh(towerGeo, metalMat);
        tower.position.y = towerHeight / 2 + 5;
        tower.castShadow = true;
        group.add(tower);

        // Observation Deck
        const deck = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 5, 3), windowsMat);
        deck.position.y = 150;
        group.add(deck);

        // Neon lines
        const lineGeo = new THREE.BoxGeometry(0.2, towerHeight, 0.2);
        const lineMat = new THREE.MeshBasicMaterial({ color: 0x00f2ff });
        for (let i = 0; i < 3; i++) {
            const l = new THREE.Mesh(lineGeo, lineMat);
            l.rotation.y = (i * Math.PI * 2) / 3;
            l.position.set(Math.cos(l.rotation.y) * 4, towerHeight / 2 + 5, Math.sin(l.rotation.y) * 4);
            group.add(l);
        }

        group.position.set(0, 0, -300);
        this.scene.add(group);
        this.goalTower = group;
    }

    update(deltaTime, speed, distance, goalDist) {
        this.timer += deltaTime;

        // Intensity scaling
        const progress = distance / goalDist;
        const currentInterval = Math.max(150, this.interval - progress * 200);

        if (this.timer > currentInterval && distance < goalDist - 200) {
            this.spawn();
            this.timer = 0;
        }

        if (distance > goalDist - 300 && !this.goalSpawned) {
            this.spawnGoalTower();
        }

        if (this.goalTower) {
            this.goalTower.position.z += speed;
        }

        // Optimized updates with Culling and Disposal
        for (let i = this.buildings.length - 1; i >= 0; i--) {
            const b = this.buildings[i];
            b.position.z += speed;
            if (b.position.z > this.removeDistance) {
                this.scene.remove(b);
                b.geometry.dispose();
                b.material.dispose();
                this.buildings.splice(i, 1);
            }
        }

        for (let i = this.props.length - 1; i >= 0; i--) {
            const p = this.props[i];
            p.position.z += speed;

            // LIGHT CULLING: Only enable lights near the player to save performance
            p.traverse(child => {
                if (child.isPointLight) {
                    child.visible = (p.position.z > -50 && p.position.z < 30);
                }
            });

            if (p.position.z > this.removeDistance) {
                this.scene.remove(p);
                p.traverse(child => {
                    if (child.geometry) child.geometry.dispose();
                    if (child.material) {
                        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
                        else child.material.dispose();
                    }
                });
                this.props.splice(i, 1);
            }
        }
    }

    reset() {
        this.buildings.forEach(b => this.scene.remove(b));
        this.props.forEach(p => this.scene.remove(p));
        this.buildings = [];
        this.props = [];
    }
}
