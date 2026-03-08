import * as THREE from 'three';

export class ObstacleManager {
    constructor(scene) {
        this.scene = scene;
        this.obstacles = [];
        this.laneWidth = 4;
        this.spawnDistance = -150;
        this.removeDistance = 35;
        this.spawnTimer = 0;
        this.spawnInterval = 1000;
    }

    spawn() {
        const lane = Math.floor(Math.random() * 3) - 1;
        const type = Math.random();

        if (type < 0.6) {
            this.spawnBarricade(lane);
        } else if (type < 0.85) {
            this.spawnParkedCar(lane);
        } else {
            this.spawnRamp(lane);
        }
    }

    spawnBarricade(lane) {
        const group = new THREE.Group();
        const geo = new THREE.BoxGeometry(2.5, 0.8, 0.4);
        const mat = new THREE.MeshPhongMaterial({ color: 0xaa0000 });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.y = 0.4;
        group.add(mesh);

        // Hazard lights
        const light = new THREE.PointLight(0xff0000, 2, 5);
        light.position.y = 1;
        group.add(light);

        group.position.set(lane * this.laneWidth, 0, this.spawnDistance);
        this.scene.add(group);
        this.obstacles.push({ mesh: group, type: 'BARRICADE' });
    }

    spawnParkedCar(lane) {
        const group = new THREE.Group();
        const bodyMat = new THREE.MeshPhongMaterial({ color: Math.random() > 0.5 ? 0x333333 : 0xaa2222 });

        // Simple car block
        const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 4.5), bodyMat);
        body.position.y = 0.7;
        group.add(body);

        // Windows
        const windows = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 2), new THREE.MeshPhongMaterial({ color: 0x111111 }));
        windows.position.set(0, 1.3, 0);
        group.add(windows);

        group.position.set(lane * this.laneWidth, 0, this.spawnDistance);
        this.scene.add(group);
        this.obstacles.push({ mesh: group, type: 'BARRICADE' }); // Acts as barricade
    }

    spawnRamp(lane) {
        const shape = new THREE.Shape();
        shape.moveTo(0, 0);
        shape.lineTo(0, 2.5);
        shape.lineTo(12, 0);
        shape.lineTo(0, 0);

        const extrudeSettings = { depth: 4, bevelEnabled: false };
        const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);
        const material = new THREE.MeshPhongMaterial({
            color: 0x00f2ff,
            emissive: 0x00f2ff,
            emissiveIntensity: 0.3,
            transparent: true,
            opacity: 0.7
        });
        const mesh = new THREE.Mesh(geometry, material);

        mesh.rotation.y = -Math.PI / 2;
        mesh.position.set(lane * this.laneWidth + 2, 0, this.spawnDistance);

        this.scene.add(mesh);
        this.obstacles.push({ mesh: mesh, type: 'RAMP' });
    }

    update(deltaTime, speed) {
        this.spawnTimer += deltaTime;
        if (this.spawnTimer > this.spawnInterval) {
            this.spawn();
            this.spawnTimer = 0;
            this.spawnInterval = Math.max(450, this.spawnInterval * 0.9985);
        }

        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            const obstacle = this.obstacles[i];
            obstacle.mesh.position.z += speed;

            if (obstacle.mesh.position.z > this.removeDistance) {
                this.scene.remove(obstacle.mesh);

                // DISPOSAL: Free up memory
                obstacle.mesh.traverse(child => {
                    if (child.geometry) child.geometry.dispose();
                    if (child.material) {
                        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
                        else child.material.dispose();
                    }
                });

                this.obstacles.splice(i, 1);
            }
        }
    }

    reset() {
        this.obstacles.forEach(o => this.scene.remove(o.mesh));
        this.obstacles = [];
        this.spawnInterval = 1000;
    }
}
