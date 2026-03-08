import * as THREE from 'three';

export class NeonPlayer {
    constructor(scene) {
        this.scene = scene;
        this.group = new THREE.Group();
        this.mesh = this.createHumanMesh();
        this.group.add(this.mesh);
        this.scene.add(this.group);

        this.laneWidth = 4;
        this.currentLane = 0;
        this.targetX = 0;
        this.isJumping = false;
        this.jumpVelocity = 0;
        this.gravity = -0.012;
        this.jumpForce = 0.35;

        this.group.position.y = 0;

        // Animation state
        this.runCycle = 0;
        this.state = 'RUNNING'; // RUNNING, JUMPING, CAPTURED
    }

    createHumanMesh() {
        const group = new THREE.Group();
        const hoodieMat = new THREE.MeshPhongMaterial({ color: 0x222222 }); // Dark hoodie
        const skinMat = new THREE.MeshPhongMaterial({ color: 0xffdbac });
        const jeansMat = new THREE.MeshPhongMaterial({ color: 0x1a237e });

        // Torso with Hoodie detail (Smoother Capsule geometry)
        const torso = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.6, 8, 12), hoodieMat);
        body.position.y = 1.2;
        body.castShadow = true;
        body.receiveShadow = true;
        torso.add(body);

        // Hood (on the back)
        const hood = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 12), hoodieMat);
        hood.position.set(0, 1.4, 0.2);
        hood.castShadow = true;
        torso.add(hood);

        group.add(torso);
        this.torso = torso;

        // Head (Smoother Sphere)
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), skinMat);
        head.position.y = 1.8;
        head.castShadow = true;
        group.add(head);
        this.head = head;

        // Arms (Sleek Capsules)
        const armGeo = new THREE.CapsuleGeometry(0.1, 0.5, 8, 12);
        this.leftArm = new THREE.Mesh(armGeo, hoodieMat);
        this.leftArm.position.set(-0.4, 1.3, 0);
        this.leftArm.castShadow = true;
        group.add(this.leftArm);

        this.rightArm = new THREE.Mesh(armGeo, hoodieMat);
        this.rightArm.position.set(0.4, 1.3, 0);
        this.rightArm.castShadow = true;
        group.add(this.rightArm);

        // Legs (Sleek Capsules)
        const legGeo = new THREE.CapsuleGeometry(0.14, 0.7, 8, 12);
        this.leftLeg = new THREE.Mesh(legGeo, jeansMat);
        this.leftLeg.position.set(-0.2, 0.45, 0);
        this.leftLeg.castShadow = true;
        group.add(this.leftLeg);

        this.rightLeg = new THREE.Mesh(legGeo, jeansMat);
        this.rightLeg.position.set(0.2, 0.45, 0);
        this.rightLeg.castShadow = true;
        group.add(this.rightLeg);

        return group;
    }

    update(speed, deltaTime, isCaptured) {
        if (isCaptured) {
            this.state = 'CAPTURED';
            this.leftArm.rotation.x = -0.5;
            this.rightArm.rotation.x = -0.5;
            this.mesh.rotation.x = 0.5;
            return;
        }

        this.group.position.x += (this.targetX - this.group.position.x) * 0.15;

        if (this.isJumping) {
            this.group.position.y += this.jumpVelocity;
            this.jumpVelocity += this.gravity;

            if (this.group.position.y <= 0) {
                this.group.position.y = 0;
                this.isJumping = false;
                this.jumpVelocity = 0;
            }
        }

        if (!this.isJumping && speed > 0.1) {
            this.runCycle += deltaTime * speed * 0.06;

            const armSwing = Math.sin(this.runCycle) * 1.2;
            const legSwing = Math.cos(this.runCycle) * 1.1;

            this.leftArm.rotation.x = armSwing;
            this.rightArm.rotation.x = -armSwing;

            this.leftLeg.rotation.x = -legSwing;
            this.rightLeg.rotation.x = legSwing;

            const bob = Math.abs(Math.sin(this.runCycle)) * 0.2;
            this.mesh.position.y = bob;
            this.torso.rotation.y = Math.sin(this.runCycle) * 0.2;
            this.head.rotation.y = -Math.sin(this.runCycle) * 0.1;

            this.mesh.rotation.x = 0.35 + (speed * 0.1);
        } else if (this.isJumping) {
            this.leftLeg.rotation.x = -0.8;
            this.rightLeg.rotation.x = 0.8;
            this.leftArm.rotation.x = 1.2;
            this.rightArm.rotation.x = 1.2;
        }

        const tilt = (this.targetX - this.group.position.x) * 0.15;
        this.mesh.rotation.z = -tilt;
    }

    moveLeft() {
        if (this.currentLane > -1) {
            this.currentLane--;
            this.targetX = this.currentLane * this.laneWidth;
        }
    }

    moveRight() {
        if (this.currentLane < 1) {
            this.currentLane++;
            this.targetX = this.currentLane * this.laneWidth;
        }
    }

    jump() {
        if (!this.isJumping) {
            this.isJumping = true;
            this.jumpVelocity = this.jumpForce;
        }
    }
}
