import * as THREE from 'three';

export class PursuerSystem {
    constructor(scene) {
        this.scene = scene;
        this.distance = 8; // Distance behind player
        this.minDistance = 0;
        this.catchUpSpeed = 0.055;
        this.escapeSpeed = 0.012;

        this.group = new THREE.Group();
        this.car = this.createPoliceCar();
        this.group.add(this.car);

        this.sirens = this.createSirenLights();
        this.group.add(this.sirens);

        this.scene.add(this.group);
    }

    createPoliceCar() {
        const carGroup = new THREE.Group();
        const bodyMat = new THREE.MeshPhongMaterial({ color: 0x111111 }); // Black
        const whiteMat = new THREE.MeshPhongMaterial({ color: 0xffffff }); // White doors/roof
        const windowMat = new THREE.MeshPhongMaterial({ color: 0x333333, shininess: 100 });
        const metalMat = new THREE.MeshPhongMaterial({ color: 0x888888, shininess: 80 });

        // Chassis (Boxier but shadowed)
        const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.9, 5), bodyMat);
        chassis.position.y = 0.55;
        chassis.castShadow = true;
        chassis.receiveShadow = true;
        carGroup.add(chassis);

        // White body panels
        const doors = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.6, 2.5), whiteMat);
        doors.position.y = 0.8;
        doors.castShadow = true;
        carGroup.add(doors);

        // Cabin / Roof
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(2, 0.7, 2.2), windowMat);
        cabin.position.set(0, 1.3, 0);
        cabin.castShadow = true;
        carGroup.add(cabin);

        // Bull Bar (Push Bumper) - NEW 3D Detail
        const barGeo = new THREE.BoxGeometry(2.2, 0.6, 0.2);
        const bullBar = new THREE.Mesh(barGeo, metalMat);
        bullBar.position.set(0, 0.6, -2.6);
        bullBar.castShadow = true;
        carGroup.add(bullBar);

        // Side Mirrors - NEW 3D Detail
        const mirrorGeo = new THREE.BoxGeometry(0.2, 0.15, 0.3);
        const leftMirror = new THREE.Mesh(mirrorGeo, bodyMat);
        leftMirror.position.set(-1.35, 1.2, 0.5);
        carGroup.add(leftMirror);

        const rightMirror = new THREE.Mesh(mirrorGeo, bodyMat);
        rightMirror.position.set(1.35, 1.2, 0.5);
        carGroup.add(rightMirror);

        this.tires = [];
        // Wheels
        const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.35, 24);
        const tireMat = new THREE.MeshPhongMaterial({ color: 0x050505 });
        const positions = [
            [-1.3, 0.42, 1.8], [1.3, 0.42, 1.8],
            [-1.3, 0.42, -1.8], [1.3, 0.42, -1.8]
        ];
        positions.forEach(p => {
            const tire = new THREE.Mesh(tireGeo, tireMat);
            tire.rotation.z = Math.PI / 2;
            tire.position.set(...p);
            tire.castShadow = true;
            carGroup.add(tire);
            this.tires.push(tire);
        });

        // Detailed Siren Light bar
        const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.4), bodyMat);
        barBase.position.set(0, 1.7, 0);
        carGroup.add(barBase);

        return carGroup;
    }

    createSirenLights() {
        const group = new THREE.Group();

        this.redLight = new THREE.PointLight(0xff0000, 15, 120);
        this.blueLight = new THREE.PointLight(0x0000ff, 15, 120);

        this.redLight.position.set(-0.7, 1.9, 0);
        this.blueLight.position.set(0.7, 1.9, 0);

        group.add(this.redLight);
        group.add(this.blueLight);

        return group;
    }

    update(deltaTime, playerSpeed, isStunned) {
        // Distance update is now purely handled by main.js to avoid double logic!

        // Spin wheels
        const wheelSpin = playerSpeed * 0.5;
        this.tires.forEach(tire => {
            tire.rotation.x -= wheelSpin;
        });

        // Flash sirens
        const flash = Math.sin(Date.now() * 0.015) > 0;
        this.redLight.intensity = flash ? 30 : 0;
        this.blueLight.intensity = flash ? 0 : 30;

        // Movement bobbing
        this.car.position.y = Math.sin(Date.now() * 0.02) * 0.04;
        this.car.rotation.z = Math.sin(Date.now() * 0.01) * 0.015;
    }

    reset() {
        this.distance = 8;
    }
}
