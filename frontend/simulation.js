// ============================================================================
// 古代提水核心框架 - AncientWaterLiftingFramework
// 统一链传动、刮水充水、磨损损耗三大模块
// ============================================================================

class AncientWaterLiftingFramework {
    constructor(config = {}) {
        this.config = {
            waterSourceCapacity: config.waterSourceCapacity || 1000,
            initialWaterLevel: config.initialWaterLevel || 1.0,
            liftHeight: config.liftHeight || 2.0,
            gravity: config.gravity || 9.8,
            waterDensity: config.waterDensity || 1000,
            ...config
        };

        this.time = 0;
        this.isRunning = false;

        this.waterSystem = {
            level: this.config.initialWaterLevel,
            volume: this.config.waterSourceCapacity * this.config.initialWaterLevel,
            capacity: this.config.waterSourceCapacity
        };

        this.performance = {
            totalWaterLifted: 0,
            currentFlowRate: 0,
            theoreticalFlowRate: 0,
            volumetricEfficiency: 0,
            mechanicalEfficiency: 0,
            overallEfficiency: 0,
            powerInput: 0,
            powerOutput: 0
        };

        this.submergedMetrics = {
            averageSubmergedDepth: 0,
            immersionRatio: 0,
            effectiveFillRatio: 0,
            waterLossRate: 0
        };

        this.history = [];
    }

    update(deltaTime) {
        if (!this.isRunning) return;
        this.time += deltaTime;
        this.recordSnapshot();
    }

    setWaterLevel(level) {
        this.waterSystem.level = Math.max(0, Math.min(1, level));
        this.waterSystem.volume = this.waterSystem.level * this.waterSystem.capacity;
    }

    consumeWater(amount) {
        this.waterSystem.volume = Math.max(0, this.waterSystem.volume - amount);
        this.waterSystem.level = this.waterSystem.volume / this.waterSystem.capacity;
    }

    addLiftedWater(amount) {
        this.performance.totalWaterLifted += amount;
    }

    calculateEfficiencies() {
        this.performance.volumetricEfficiency = this.performance.theoreticalFlowRate > 0
            ? (this.performance.currentFlowRate / this.performance.theoreticalFlowRate) * 100
            : 0;

        this.performance.powerOutput = (this.performance.currentFlowRate / 1000) * 
            this.config.gravity * this.config.liftHeight;

        this.performance.overallEfficiency = this.performance.powerInput > 0
            ? (this.performance.powerOutput / this.performance.powerInput) * 100
            : 0;
    }

    recordSnapshot() {
        const snapshot = {
            timestamp: this.time,
            waterLevel: this.waterSystem.level,
            flowRate: this.performance.currentFlowRate,
            theoreticalFlowRate: this.performance.theoreticalFlowRate,
            volumetricEfficiency: this.performance.volumetricEfficiency,
            mechanicalEfficiency: this.performance.mechanicalEfficiency,
            submergedDepth: this.submergedMetrics.averageSubmergedDepth,
            immersionRatio: this.submergedMetrics.immersionRatio,
            effectiveFillRatio: this.submergedMetrics.effectiveFillRatio
        };
        this.history.push(snapshot);
        if (this.history.length > 1000) this.history.shift();
    }

    getSnapshot() {
        return {
            time: this.time,
            waterSystem: { ...this.waterSystem },
            performance: { ...this.performance },
            submergedMetrics: { ...this.submergedMetrics }
        };
    }
}

// ============================================================================
// 链传动模块 - ChainTransmission
// 负责链条运动、链轮啮合、传动比计算
// ============================================================================

class ChainTransmission {
    constructor(config = {}) {
        this.config = {
            chainLength: config.chainLength || 5,
            sprocketTeeth: config.sprocketTeeth || 8,
            linkPitch: config.linkPitch || 0.05,
            maxSpeed: config.maxSpeed || 15,
            nominalSpeed: config.nominalSpeed || 5,
            ...config
        };

        this.state = {
            position: 0,
            speed: 0,
            targetSpeed: 0,
            angularPosition: 0,
            chainTension: 1.0,
            slipRatio: 0
        };

        this.meshing = {
            error: 0,
            backlash: 0.001,
            contactRatio: 1.0
        };

        this.kinematics = {
            linearVelocity: 0,
            angularVelocity: 0,
            transmissionRatio: 1
        };
    }

    setSpeed(speed) {
        this.state.targetSpeed = Math.max(0, Math.min(this.config.maxSpeed, speed));
    }

    update(deltaTime, wearFactor = 0) {
        const speedSmooth = 0.1;
        this.state.speed += (this.state.targetSpeed - this.state.speed) * speedSmooth;

        const wearEffect = 1 - wearFactor * 0.3;
        const effectiveSpeed = this.state.speed * wearEffect;

        this.state.position = (this.state.position + effectiveSpeed * deltaTime * 0.3) % 1;
        this.state.angularPosition += effectiveSpeed * deltaTime * Math.PI * 4;

        this.kinematics.linearVelocity = effectiveSpeed;
        this.kinematics.angularVelocity = effectiveSpeed * 2;

        this.meshing.error = wearFactor * 0.1 * (1 + Math.sin(this.state.position * Math.PI * 10) * 0.3);
        this.state.slipRatio = wearFactor * 0.15;

        return effectiveSpeed;
    }

    getLinkPosition(linkIndex, totalLinks) {
        return ((linkIndex / totalLinks) + this.state.position) % 1;
    }

    getSprocketAngle() {
        return this.state.angularPosition;
    }

    getTransmissionEfficiency() {
        return 1 - this.state.slipRatio - this.meshing.error * 0.5;
    }

    getState() {
        return {
            ...this.state,
            meshing: { ...this.meshing },
            kinematics: { ...this.kinematics }
        };
    }
}

// ============================================================================
// 刮水充水模块 - ScraperWaterSystem
// 强化浸没深度相关的提水量和容积效率计算
// ============================================================================

class ScraperWaterSystem {
    constructor(config = {}) {
        this.config = {
            scraperCount: config.scraperCount || 8,
            scraperWidth: config.scraperWidth || 0.3,
            scraperHeight: config.scraperHeight || 0.15,
            scraperPitch: config.scraperPitch || 0.25,
            troughAngle: config.troughAngle || 30,
            fillTimeConstant: config.fillTimeConstant || 0.5,
            drainTimeConstant: config.drainTimeConstant || 0.3,
            maxFillRatio: config.maxFillRatio || 0.9,
            ...config
        };

        this.scrapers = [];
        this.initScrapers();

        this.hydrodynamics = {
            fillRate: 0,
            drainRate: 0,
            spillLoss: 0,
            leakageLoss: 0
        };

        this.immersionAnalysis = {
            maxSubmergedDepth: 0,
            averageSubmergedDepth: 0,
            immersionDuration: 0,
            contactArea: 0
        };

        this.performance = {
            theoreticalVolume: 0,
            actualVolume: 0,
            cycleEfficiency: 0
        };
    }

    initScrapers() {
        this.scrapers = [];
        for (let i = 0; i < this.config.scraperCount; i++) {
            this.scrapers.push({
                id: i,
                position: i / this.config.scraperCount,
                fillRatio: 0,
                waterVolume: 0,
                isSubmerged: false,
                submergedDepth: 0,
                immersionTime: 0,
                state: 'empty'
            });
        }
    }

    setScraperCount(count) {
        this.config.scraperCount = Math.max(4, Math.min(16, count));
        this.initScrapers();
    }

    setTroughAngle(angle) {
        this.config.troughAngle = Math.max(10, Math.min(60, angle));
    }

    getScraperArea() {
        return this.config.scraperWidth * this.config.scraperHeight;
    }

    calculateSubmergedDepth(scraperY, waterSurfaceY) {
        const depth = Math.max(0, waterSurfaceY - scraperY);
        return Math.min(depth, this.config.scraperHeight);
    }

    calculateFillRate(submergedDepth, relativeSpeed) {
        if (submergedDepth <= 0) return 0;

        const depthRatio = submergedDepth / this.config.scraperHeight;
        const angleRad = this.config.troughAngle * Math.PI / 180;
        const angleFactor = Math.sin(angleRad);
        
        const hydrostaticPressure = depthRatio * 0.5 + 0.5;
        const velocityEffect = 0.5 + relativeSpeed * 0.1;
        const immersionEffect = 1 - Math.exp(-depthRatio * 3);

        return hydrostaticPressure * angleFactor * velocityEffect * immersionEffect / this.config.fillTimeConstant;
    }

    calculateDrainRate(fillRatio, angleRad) {
        if (fillRatio <= 0) return 0;
        const gravityEffect = Math.sin(angleRad) * 0.5;
        const viscosityEffect = 0.3;
        return fillRatio * (gravityEffect + viscosityEffect) / this.config.drainTimeConstant;
    }

    calculateSpillLoss(fillRatio, acceleration) {
        if (fillRatio < 0.7) return 0;
        const overfill = (fillRatio - 0.7) / 0.3;
        const inertialEffect = Math.abs(acceleration) * 2;
        return overfill * (0.1 + inertialEffect) * 0.1;
    }

    update(deltaTime, chainPosition, waterLevel, chainSpeed) {
        const waterSurfaceY = 0.75 + (1 - waterLevel) * 0.2;
        const angleRad = this.config.troughAngle * Math.PI / 180;
        const acceleration = 0;

        let totalSubmergedDepth = 0;
        let submergedCount = 0;
        let totalTheoreticalVolume = 0;
        let totalActualVolume = 0;

        this.scrapers.forEach((scraper, index) => {
            scraper.position = ((index / this.config.scraperCount) + chainPosition) % 1;

            const lowerY = 0.75;
            const upperY = 0.25;
            const posY = lowerY - scraper.position * (lowerY - upperY);

            const submergedDepth = this.calculateSubmergedDepth(posY, waterSurfaceY);
            scraper.submergedDepth = submergedDepth;
            scraper.isSubmerged = submergedDepth > 0.001;

            if (scraper.isSubmerged) {
                scraper.immersionTime += deltaTime;
                totalSubmergedDepth += submergedDepth;
                submergedCount++;

                const relativeSpeed = chainSpeed * Math.sin(angleRad);
                const fillRate = this.calculateFillRate(submergedDepth, relativeSpeed);
                
                const newFill = scraper.fillRatio + fillRate * deltaTime;
                const maxFill = Math.min(this.config.maxFillRatio, submergedDepth / this.config.scraperHeight * 1.2);
                scraper.fillRatio = Math.min(newFill, maxFill);
                scraper.state = 'filling';
            } else {
                scraper.immersionTime = 0;

                if (scraper.position > 0.2 && scraper.position < 0.8) {
                    const drainRate = this.calculateDrainRate(scraper.fillRatio, angleRad);
                    const spillLoss = this.calculateSpillLoss(scraper.fillRatio, acceleration);
                    scraper.fillRatio = Math.max(0, scraper.fillRatio - (drainRate + spillLoss) * deltaTime);
                    scraper.state = scraper.fillRatio > 0.1 ? 'carrying' : 'draining';
                }
            }

            scraper.waterVolume = scraper.fillRatio * this.getScraperArea() * 1000;
            totalTheoreticalVolume += this.getScraperArea() * 1000;
            totalActualVolume += scraper.waterVolume;
        });

        this.immersionAnalysis = {
            maxSubmergedDepth: Math.max(...this.scrapers.map(s => s.submergedDepth)),
            averageSubmergedDepth: submergedCount > 0 ? totalSubmergedDepth / submergedCount : 0,
            immersionDuration: this.scrapers.reduce((sum, s) => sum + s.immersionTime, 0) / this.scrapers.length,
            contactArea: submergedCount * this.config.scraperWidth * this.immersionAnalysis.averageSubmergedDepth
        };

        this.performance.theoreticalVolume = totalTheoreticalVolume;
        this.performance.actualVolume = totalActualVolume;
        this.performance.cycleEfficiency = totalTheoreticalVolume > 0 ? (totalActualVolume / totalTheoreticalVolume) * 100 : 0;

        return this.scrapers;
    }

    getDischargeAtPosition(positionThreshold = 0.3) {
        let dischargeVolume = 0;
        this.scrapers.forEach(scraper => {
            if (scraper.position < positionThreshold && scraper.fillRatio > 0.1) {
                dischargeVolume += scraper.waterVolume;
                scraper.fillRatio = 0;
                scraper.waterVolume = 0;
                scraper.state = 'empty';
            }
        });
        return dischargeVolume;
    }

    getState() {
        return {
            scrapers: this.scrapers.map(s => ({ ...s })),
            hydrodynamics: { ...this.hydrodynamics },
            immersionAnalysis: { ...this.immersionAnalysis },
            performance: { ...this.performance }
        };
    }
}

// ============================================================================
// 磨损损耗模块 - WearDegradation
// 负责链节磨损、啮合误差、疲劳累积
// ============================================================================

class WearDegradation {
    constructor(config = {}) {
        this.config = {
            wearRateCoefficient: config.wearRateCoefficient || 0.0001,
            speedSensitivity: config.speedSensitivity || 1.5,
            loadSensitivity: config.loadSensitivity || 1.2,
            criticalWearThreshold: config.criticalWearThreshold || 0.5,
            failureWearThreshold: config.failureWearThreshold || 0.9,
            meshErrorGrowthRate: config.meshErrorGrowthRate || 0.1,
            fatigueAccumulationRate: config.fatigueAccumulationRate || 0.00005,
            ...config
        };

        this.wear = {
            totalFactor: 0,
            chainLinkWear: 0,
            sprocketWear: 0,
            scraperWear: 0
        };

        this.meshing = {
            error: 0,
            backlash: 0.001,
            pitchError: 0,
            alignmentError: 0
        };

        this.fatigue = {
            accumulated: 0,
            cycleCount: 0,
            damageRate: 0
        };

        this.failures = {
            chainJumpCount: 0,
            lastJumpTime: 0,
            isJumping: false,
            jumpTimer: 0,
            toothSkipCount: 0,
            slipEvents: 0
        };

        this.degradationRates = {
            wearRate: 0,
            errorGrowthRate: 0,
            fatigueRate: 0
        };
    }

    reset() {
        this.wear = { totalFactor: 0, chainLinkWear: 0, sprocketWear: 0, scraperWear: 0 };
        this.meshing = { error: 0, backlash: 0.001, pitchError: 0, alignmentError: 0 };
        this.fatigue = { accumulated: 0, cycleCount: 0, damageRate: 0 };
        this.failures = { chainJumpCount: 0, lastJumpTime: 0, isJumping: false, jumpTimer: 0, toothSkipCount: 0, slipEvents: 0 };
    }

    calculateWearRate(speed, load, angle) {
        const speedFactor = Math.pow(speed / 5, this.config.speedSensitivity);
        const loadFactor = Math.pow(load / 50, this.config.loadSensitivity);
        const angleFactor = 1 + (angle - 30) / 60;
        
        return this.config.wearRateCoefficient * speedFactor * (1 + loadFactor * 0.5) * angleFactor;
    }

    calculateJumpProbability(deltaTime) {
        if (this.wear.totalFactor < 0.1) return 0;
        
        const wearProbability = Math.pow(this.wear.totalFactor, 2) * 0.02;
        const fatigueProbability = this.fatigue.accumulated * 0.01;
        const errorProbability = this.meshing.error * 0.05;
        
        return (wearProbability + fatigueProbability + errorProbability) * deltaTime;
    }

    triggerChainJump(currentTime) {
        this.failures.isJumping = true;
        this.failures.jumpTimer = 0.5 + Math.random() * 0.5;
        this.failures.chainJumpCount++;
        this.failures.lastJumpTime = currentTime;
        this.failures.toothSkipCount += Math.floor(Math.random() * 3) + 1;

        this.wear.chainLinkWear += 0.01;
        this.wear.sprocketWear += 0.005;
        
        return {
            jumpSeverity: 0.3 + Math.random() * 0.4,
            positionPerturbation: (Math.random() - 0.5) * 0.03
        };
    }

    update(deltaTime, speed, flowRate, angle, currentTime) {
        const load = flowRate * 2;
        const wearRate = this.calculateWearRate(speed, load, angle);
        
        this.wear.chainLinkWear += wearRate * deltaTime * 0.4;
        this.wear.sprocketWear += wearRate * deltaTime * 0.35;
        this.wear.scraperWear += wearRate * deltaTime * 0.25;
        
        this.wear.totalFactor = Math.min(1, 
            this.wear.chainLinkWear * 0.4 + 
            this.wear.sprocketWear * 0.35 + 
            this.wear.scraperWear * 0.25
        );

        this.meshing.error = this.wear.totalFactor * this.config.meshErrorGrowthRate * 
            (1 + Math.sin(currentTime * 0.5) * 0.3);
        this.meshing.pitchError = this.wear.chainLinkWear * 0.05;
        this.meshing.backlash = 0.001 + this.wear.totalFactor * 0.02;

        this.fatigue.cycleCount += speed * deltaTime * 0.5;
        this.fatigue.accumulated = Math.min(1, this.fatigue.accumulated + 
            this.config.fatigueAccumulationRate * speed * deltaTime);
        this.fatigue.damageRate = this.fatigue.accumulated * (1 + this.wear.totalFactor);

        this.degradationRates = {
            wearRate: wearRate,
            errorGrowthRate: this.meshing.error * 0.1,
            fatigueRate: this.config.fatigueAccumulationRate * speed
        };

        if (this.failures.isJumping) {
            this.failures.jumpTimer -= deltaTime;
            if (this.failures.jumpTimer <= 0) {
                this.failures.isJumping = false;
            }
        }

        const jumpProb = this.calculateJumpProbability(deltaTime);
        if (Math.random() < jumpProb && currentTime - this.failures.lastJumpTime > 10) {
            return this.triggerChainJump(currentTime);
        }

        if (this.meshing.error > 0.05 && Math.random() < deltaTime * 0.1) {
            this.failures.slipEvents++;
            return { slipOccurred: true, slipAmount: this.meshing.error * 0.5 };
        }

        return null;
    }

    getOverallEfficiencyFactor() {
        const wearFactor = 1 - this.wear.totalFactor * 0.4;
        const meshFactor = 1 - this.meshing.error * 0.3;
        const fatigueFactor = 1 - this.fatigue.accumulated * 0.2;
        const jumpFactor = this.failures.isJumping ? 0.3 : 1;
        
        return wearFactor * meshFactor * fatigueFactor * jumpFactor;
    }

    getWearStatus() {
        if (this.wear.totalFactor >= this.config.failureWearThreshold) return 'critical';
        if (this.wear.totalFactor >= this.config.criticalWearThreshold) return 'warning';
        return 'normal';
    }

    getState() {
        return {
            wear: { ...this.wear },
            meshing: { ...this.meshing },
            fatigue: { ...this.fatigue },
            failures: { ...this.failures },
            overallFactor: this.getOverallEfficiencyFactor(),
            status: this.getWearStatus()
        };
    }
}

// ============================================================================
// 拔车实现 - BucketLiftSimulation
// 继承古代提水框架，集成所有模块
// ============================================================================

class BucketLiftSimulation extends AncientWaterLiftingFramework {
    constructor(canvas, config = {}) {
        super(config);
        
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        
        this.chainTransmission = new ChainTransmission(config.chainConfig);
        this.scraperSystem = new ScraperWaterSystem(config.scraperConfig);
        this.wearDegradation = new WearDegradation(config.wearConfig);
        
        this.animation = {
            id: null,
            lastTime: 0,
            waterDrops: [],
            waterParticles: []
        };

        this.currentOperationId = null;
        this.snapshotInterval = null;
        
        this.initControls();
        this.draw();
    }

    initControls() {
        document.getElementById('speedControl')?.addEventListener('input', (e) => {
            this.chainTransmission.setSpeed(parseFloat(e.target.value));
            document.getElementById('speedValue').textContent = e.target.value;
        });
        
        document.getElementById('angleControl')?.addEventListener('input', (e) => {
            this.scraperSystem.setTroughAngle(parseInt(e.target.value));
            document.getElementById('angleValue').textContent = e.target.value;
        });
        
        document.getElementById('scraperCountControl')?.addEventListener('input', (e) => {
            this.scraperSystem.setScraperCount(parseInt(e.target.value));
            document.getElementById('scraperCountValue').textContent = e.target.value;
        });
    }

    start() {
        if (!this.isRunning) {
            this.isRunning = true;
            this.animation.lastTime = performance.now();
            this.animate();
            this.startAutoSnapshot();
        }
    }

    pause() {
        this.isRunning = false;
        if (this.animation.id) {
            cancelAnimationFrame(this.animation.id);
        }
        this.stopAutoSnapshot();
    }

    reset() {
        this.pause();
        this.time = 0;
        this.waterSystem.level = this.config.initialWaterLevel;
        this.waterSystem.volume = this.waterSystem.capacity * this.waterSystem.level;
        this.performance.totalWaterLifted = 0;
        this.animation.waterDrops = [];
        this.animation.waterParticles = [];
        this.wearDegradation.reset();
        this.scraperSystem.initScrapers();
        this.history = [];
        this.updateDisplay();
        this.draw();
    }

    startAutoSnapshot() {
        if (this.snapshotInterval) return;
        this.snapshotInterval = setInterval(() => {
            if (this.isRunning) {
                this.saveSnapshotToBackend();
            }
        }, 5000);
    }

    stopAutoSnapshot() {
        if (this.snapshotInterval) {
            clearInterval(this.snapshotInterval);
            this.snapshotInterval = null;
        }
    }

    async saveSnapshotToBackend() {
        const state = this.getFullState();
        const data = {
            operation_id: this.currentOperationId,
            scraper_positions: state.scrapers,
            water_level: state.waterSystem.level,
            water_flow_rate: state.performance.currentFlowRate,
            theoretical_flow_rate: state.performance.theoreticalFlowRate,
            volumetric_efficiency: state.performance.volumetricEfficiency,
            mechanical_efficiency: state.performance.mechanicalEfficiency,
            wear_factor: state.wear.wear.totalFactor,
            meshing_error: state.wear.meshing.error,
            chain_jump_count: state.wear.failures.chainJumpCount,
            submerged_depth: state.submergedMetrics.averageSubmergedDepth,
            immersion_ratio: state.submergedMetrics.immersionRatio,
            effective_fill_ratio: state.submergedMetrics.effectiveFillRatio,
            wear_chain_link: state.wear.wear.chainLinkWear,
            wear_sprocket: state.wear.wear.sprocketWear,
            wear_scraper: state.wear.wear.scraperWear,
            fatigue_accumulated: state.wear.fatigue.accumulated
        };
        
        try {
            await fetch('/api/snapshots', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
        } catch (error) {
            console.error('快照保存失败:', error);
        }
    }

    animate(currentTime = 0) {
        if (!this.isRunning) return;
        
        const deltaTime = Math.min((currentTime - this.animation.lastTime) / 1000, 0.1);
        this.animation.lastTime = currentTime;
        
        this.update(deltaTime);
        this.draw();
        
        this.animation.id = requestAnimationFrame((t) => this.animate(t));
    }

    update(deltaTime) {
        super.update(deltaTime);

        const speed = this.chainTransmission.state.targetSpeed;
        const angle = this.scraperSystem.config.troughAngle;
        
        const jumpEvent = this.wearDegradation.update(
            deltaTime, speed, this.performance.currentFlowRate, angle, this.time
        );

        if (jumpEvent && jumpEvent.positionPerturbation) {
            this.chainTransmission.state.position += jumpEvent.positionPerturbation;
        }

        const wearEfficiency = this.wearDegradation.getOverallEfficiencyFactor();
        const effectiveSpeed = this.chainTransmission.update(deltaTime, this.wearDegradation.wear.totalFactor);

        const chainPosition = this.chainTransmission.state.position;
        this.scraperSystem.update(deltaTime, chainPosition, this.waterSystem.level, effectiveSpeed);

        const discharged = this.scraperSystem.getDischargeAtPosition(0.3);
        
        const angleRad = angle * Math.PI / 180;
        const fillEfficiency = this.scraperSystem.performance.cycleEfficiency / 100;
        
        this.performance.theoreticalFlowRate = effectiveSpeed * Math.sin(angleRad) * 
            this.scraperSystem.getScraperArea() * this.config.waterDensity * (angle / 50);
        
        this.performance.currentFlowRate = this.performance.theoreticalFlowRate * wearEfficiency * fillEfficiency;
        
        this.performance.totalWaterLifted += this.performance.currentFlowRate * deltaTime;
        this.consumeWater(this.performance.currentFlowRate * deltaTime * 0.01);

        this.submergedMetrics.averageSubmergedDepth = this.scraperSystem.immersionAnalysis.averageSubmergedDepth;
        this.submergedMetrics.immersionRatio = this.submergedMetrics.averageSubmergedDepth / 
            this.scraperSystem.config.scraperHeight;
        this.submergedMetrics.effectiveFillRatio = this.scraperSystem.performance.cycleEfficiency / 100;

        const speedFactor = speed / 10;
        const angleFactor = angle / 45;
        const optimalEfficiency = Math.exp(-Math.pow(speedFactor - 0.6, 2) * 2) * 
                                  Math.exp(-Math.pow(angleFactor - 0.8, 2) * 1.5);
        this.performance.mechanicalEfficiency = optimalEfficiency * 100 * wearEfficiency;

        this.performance.powerInput = this.performance.currentFlowRate > 0
            ? (this.performance.currentFlowRate / 1000 * this.config.gravity * this.config.liftHeight) / 
              (this.performance.mechanicalEfficiency / 100 || 0.01)
            : 0;

        this.calculateEfficiencies();
        this.updateWaterEffects(deltaTime);
        this.updateDisplay();
    }

    updateWaterEffects(deltaTime) {
        if (this.waterSystem.level > 0.1) {
            this.animation.waterParticles.push({
                x: 50 + Math.random() * 100,
                y: 380 + (1 - this.waterSystem.level) * 100 + Math.random() * 20,
                vx: (Math.random() - 0.5) * 0.5,
                vy: -this.chainTransmission.state.speed * 0.3 - Math.random() * 0.5,
                size: 2 + Math.random() * 3,
                life: 1
            });
        }

        this.animation.waterParticles = this.animation.waterParticles.filter(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += deltaTime * 2;
            p.life -= deltaTime * 0.5;
            return p.life > 0 && p.y < 450;
        });

        this.animation.waterDrops = this.animation.waterDrops.filter(d => {
            d.x += d.vx;
            d.y += d.vy;
            d.vy += deltaTime * 10;
            d.life -= deltaTime * 0.7;
            return d.life > 0;
        });
    }

    createWaterDrops(yPos, waterAmount = 1) {
        const canvasY = this.canvas.height * yPos;
        const dropCount = Math.floor(waterAmount * 20);
        for (let i = 0; i < dropCount; i++) {
            this.animation.waterDrops.push({
                x: 650 + Math.random() * 30,
                y: canvasY,
                vx: (Math.random() - 0.5) * 2,
                vy: 1 + Math.random() * 2,
                size: 3 + Math.random() * 4,
                life: 1
            });
        }
    }

    getFullState() {
        return {
            ...this.getSnapshot(),
            transmission: this.chainTransmission.getState(),
            scrapers: this.scraperSystem.getState().scrapers,
            wear: this.wearDegradation.getState()
        };
    }

    updateDisplay() {
        const state = this.getFullState();
        
        document.getElementById('flowRate')?.textContent && 
            (document.getElementById('flowRate').textContent = state.performance.currentFlowRate.toFixed(2));
        document.getElementById('totalWater')?.textContent && 
            (document.getElementById('totalWater').textContent = state.performance.totalWaterLifted.toFixed(2));
        document.getElementById('efficiency')?.textContent && 
            (document.getElementById('efficiency').textContent = state.performance.mechanicalEfficiency.toFixed(1));
        document.getElementById('volumetricEfficiency')?.textContent && 
            (document.getElementById('volumetricEfficiency').textContent = state.performance.volumetricEfficiency.toFixed(1));
        document.getElementById('waterLevel')?.textContent && 
            (document.getElementById('waterLevel').textContent = (state.waterSystem.level * 100).toFixed(1));
        document.getElementById('wearFactor')?.textContent && 
            (document.getElementById('wearFactor').textContent = (state.wear.wear.totalFactor * 100).toFixed(1));
        document.getElementById('power')?.textContent && 
            (document.getElementById('power').textContent = state.performance.powerInput.toFixed(1));
        document.getElementById('chainSpeed')?.textContent && 
            (document.getElementById('chainSpeed').textContent = (state.transmission.speed * 6).toFixed(1));
        document.getElementById('runTime')?.textContent && 
            (document.getElementById('runTime').textContent = Math.floor(state.time));
    }

    draw() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        
        ctx.clearRect(0, 0, w, h);
        this.drawBackground(ctx, w, h);
        this.drawWaterSource(ctx, w, h);
        this.drawTrough(ctx, w, h);
        this.drawChainSystem(ctx, w, h);
        this.drawScrapers(ctx, w, h);
        this.drawCrank(ctx, w, h);
        this.drawWaterDrops(ctx);
        this.drawWaterParticles(ctx);
        this.drawWaterOutlet(ctx, w, h);
        this.drawWearIndicator(ctx, w, h);
    }

    drawBackground(ctx, w, h) {
        const skyGradient = ctx.createLinearGradient(0, 0, 0, h);
        skyGradient.addColorStop(0, '#87CEEB');
        skyGradient.addColorStop(0.6, '#E0F7FA');
        skyGradient.addColorStop(1, '#B2EBF2');
        ctx.fillStyle = skyGradient;
        ctx.fillRect(0, 0, w, h);
        
        ctx.fillStyle = '#8BC34A';
        ctx.beginPath();
        ctx.moveTo(0, h * 0.85);
        ctx.quadraticCurveTo(w * 0.25, h * 0.75, w * 0.5, h * 0.8);
        ctx.quadraticCurveTo(w * 0.75, h * 0.85, w, h * 0.8);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();
        
        this.drawCloud(ctx, 100, 60, 40);
        this.drawCloud(ctx, 300, 40, 30);
        this.drawCloud(ctx, 600, 70, 35);
        this.drawCloud(ctx, 800, 50, 25);
    }

    drawCloud(ctx, x, y, size) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.arc(x + size * 0.8, y - size * 0.2, size * 0.7, 0, Math.PI * 2);
        ctx.arc(x + size * 1.4, y, size * 0.6, 0, Math.PI * 2);
        ctx.fill();
    }

    drawWaterSource(ctx, w, h) {
        const waterSurfaceY = h * (0.75 + (1 - this.waterSystem.level) * 0.2);
        
        ctx.fillStyle = '#3E2723';
        ctx.fillRect(0, waterSurfaceY, w, h - waterSurfaceY);
        
        const waterGradient = ctx.createLinearGradient(0, waterSurfaceY, 0, h);
        waterGradient.addColorStop(0, '#4FC3F7');
        waterGradient.addColorStop(0.5, '#0288D1');
        waterGradient.addColorStop(1, '#01579B');
        ctx.fillStyle = waterGradient;
        ctx.fillRect(0, waterSurfaceY, w, h - waterSurfaceY);
        
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 2;
        const time = Date.now() / 1000;
        const visibleWaves = Math.max(1, Math.floor(this.waterSystem.level * 5));
        for (let i = 0; i < visibleWaves; i++) {
            ctx.beginPath();
            for (let x = 0; x < w; x += 10) {
                const waveY = waterSurfaceY + i * 15 + Math.sin(x * 0.02 + time * 2 + i) * 3;
                if (x === 0) ctx.moveTo(x, waveY);
                else ctx.lineTo(x, waveY);
            }
            ctx.stroke();
        }
        
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.font = 'bold 14px Microsoft YaHei';
        ctx.fillText(`水位: ${(this.waterSystem.level * 100).toFixed(1)}%`, 20, waterSurfaceY - 10);
        
        const barWidth = 100;
        const barHeight = 8;
        const barX = 20;
        const barY = waterSurfaceY - 30;
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.fillRect(barX, barY, barWidth, barHeight);
        
        const levelColor = this.waterSystem.level > 0.5 ? '#4CAF50' : this.waterSystem.level > 0.2 ? '#FF9800' : '#f44336';
        ctx.fillStyle = levelColor;
        ctx.fillRect(barX, barY, barWidth * this.waterSystem.level, barHeight);
        
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barWidth, barHeight);

        if (this.wearDegradation.failures.isJumping) {
            ctx.fillStyle = 'rgba(255, 100, 100, 0.3)';
            ctx.fillRect(0, 0, w, h);
            
            ctx.fillStyle = '#f44336';
            ctx.font = 'bold 24px Microsoft YaHei';
            ctx.textAlign = 'center';
            ctx.fillText('⚠️ 跳链中！', w / 2, 50);
            ctx.textAlign = 'left';
        }
    }

    drawTrough(ctx, w, h) {
        const startX = 100;
        const startY = h * 0.7;
        const troughWidth = 80;
        
        const angleRad = this.scraperSystem.config.troughAngle * Math.PI / 180;
        const length = 500;
        const actualEndX = startX + length * Math.cos(angleRad);
        const actualEndY = startY - length * Math.sin(angleRad);
        
        ctx.save();
        
        ctx.strokeStyle = '#5D4037';
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        
        ctx.beginPath();
        ctx.moveTo(startX, startY - troughWidth/2);
        ctx.lineTo(actualEndX, actualEndY - troughWidth/2);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(startX, startY + troughWidth/2);
        ctx.lineTo(actualEndX, actualEndY + troughWidth/2);
        ctx.stroke();
        
        ctx.strokeStyle = '#8D6E63';
        ctx.lineWidth = 3;
        for (let i = 0; i <= 10; i++) {
            const t = i / 10;
            const x = startX + (actualEndX - startX) * t;
            const y1 = startY - troughWidth/2 + (actualEndY - startY) * t;
            const y2 = startY + troughWidth/2 + (actualEndY - startY) * t;
            
            ctx.beginPath();
            ctx.moveTo(x, y1);
            ctx.lineTo(x, y2);
            ctx.stroke();
        }
        
        const waterGradient = ctx.createLinearGradient(startX, startY, actualEndX, actualEndY);
        waterGradient.addColorStop(0, 'rgba(100, 200, 255, 0.6)');
        waterGradient.addColorStop(1, 'rgba(50, 150, 255, 0.4)');
        ctx.fillStyle = waterGradient;
        
        ctx.beginPath();
        ctx.moveTo(startX, startY - troughWidth/2 + 10);
        ctx.lineTo(actualEndX, actualEndY - troughWidth/2 + 10);
        ctx.lineTo(actualEndX, actualEndY + troughWidth/2 - 10);
        ctx.lineTo(startX, startY + troughWidth/2 - 10);
        ctx.closePath();
        ctx.fill();
        
        ctx.restore();
    }

    drawChainSystem(ctx, w, h) {
        const startX = 100;
        const startY = h * 0.7;
        const angleRad = this.scraperSystem.config.troughAngle * Math.PI / 180;
        const length = 500;
        const endX = startX + length * Math.cos(angleRad);
        const endY = startY - length * Math.sin(angleRad);
        
        this.drawChain(ctx, startX, startY - 30, endX, endY - 30);
        this.drawChain(ctx, startX, startY + 30, endX, endY + 30);
        
        this.drawSprocket(ctx, startX, startY, 25);
        this.drawSprocket(ctx, endX, endY, 25);
    }

    drawChain(ctx, x1, y1, x2, y2) {
        const length = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
        const linkSize = 12;
        const links = Math.floor(length / linkSize);
        
        ctx.strokeStyle = '#616161';
        ctx.lineWidth = 3;
        
        const offset = (this.chainTransmission.state.position * linkSize) % linkSize;
        
        for (let i = 0; i < links; i++) {
            const t1 = ((i * linkSize + offset) % length) / length;
            const t2 = (((i + 0.5) * linkSize + offset) % length) / length;
            
            const lx1 = x1 + (x2 - x1) * t1;
            const ly1 = y1 + (y2 - y1) * t1;
            const lx2 = x1 + (x2 - x1) * t2;
            const ly2 = y1 + (y2 - y1) * t2;
            
            ctx.beginPath();
            ctx.moveTo(lx1, ly1);
            ctx.lineTo(lx2, ly2);
            ctx.stroke();
        }
    }

    drawSprocket(ctx, x, y, radius) {
        ctx.fillStyle = '#37474F';
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#546E7A';
        ctx.beginPath();
        ctx.arc(x, y, radius * 0.6, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#263238';
        ctx.lineWidth = 3;
        const teeth = this.chainTransmission.config.sprocketTeeth;
        for (let i = 0; i < teeth; i++) {
            const angle = (i / teeth) * Math.PI * 2 + this.chainTransmission.getSprocketAngle();
            const tx1 = x + Math.cos(angle) * (radius - 3);
            const ty1 = y + Math.sin(angle) * (radius - 3);
            const tx2 = x + Math.cos(angle) * (radius + 6);
            const ty2 = y + Math.sin(angle) * (radius + 6);
            
            ctx.beginPath();
            ctx.moveTo(tx1, ty1);
            ctx.lineTo(tx2, ty2);
            ctx.stroke();
        }
        
        ctx.fillStyle = '#78909C';
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
    }

    drawScrapers(ctx, w, h) {
        const startX = 100;
        const startY = h * 0.7;
        const angleRad = this.scraperSystem.config.troughAngle * Math.PI / 180;
        const length = 500;
        
        this.scraperSystem.scrapers.forEach(scraper => {
            const x = startX + length * Math.cos(angleRad) * scraper.position;
            const y = startY - length * Math.sin(angleRad) * scraper.position;
            
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(-angleRad);
            
            ctx.fillStyle = scraper.fillRatio > 0.1 ? '#2E7D32' : '#5D4037';
            ctx.fillRect(-35, -25, 70, 50);
            
            ctx.strokeStyle = '#3E2723';
            ctx.lineWidth = 2;
            ctx.strokeRect(-35, -25, 70, 50);
            
            if (scraper.fillRatio > 0) {
                ctx.fillStyle = `rgba(100, 200, 255, ${scraper.fillRatio * 0.8})`;
                ctx.fillRect(-30, -20 + (1 - scraper.fillRatio) * 35, 60, scraper.fillRatio * 35);
            }
            
            const wearColor = this.wearDegradation.wear.scraperWear > 0.3 ? '#8D6E63' : '#A1887F';
            ctx.fillStyle = wearColor;
            ctx.fillRect(-30, -20, 8, 40);
            ctx.fillRect(22, -20, 8, 40);
            
            ctx.restore();
        });
    }

    drawCrank(ctx, w, h) {
        const startX = 100;
        const startY = h * 0.7;
        
        ctx.save();
        ctx.translate(startX, startY);
        ctx.rotate(this.chainTransmission.getSprocketAngle());
        
        ctx.fillStyle = '#6D4C41';
        ctx.fillRect(-5, -80, 10, 80);
        
        ctx.translate(0, -80);
        ctx.rotate(-this.chainTransmission.getSprocketAngle() * 2);
        
        ctx.fillStyle = '#8D6E63';
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#5D4037';
        ctx.lineWidth = 3;
        ctx.stroke();
        
        ctx.fillStyle = '#A1887F';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.beginPath();
        ctx.ellipse(startX + 50, startY + 10, 40, 15, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawWaterDrops(ctx) {
        this.animation.waterDrops.forEach(drop => {
            ctx.fillStyle = `rgba(100, 200, 255, ${drop.life})`;
            ctx.beginPath();
            ctx.arc(drop.x, drop.y, drop.size, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    drawWaterParticles(ctx) {
        this.animation.waterParticles.forEach(p => {
            ctx.fillStyle = `rgba(135, 206, 250, ${p.life * 0.7})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    drawWaterOutlet(ctx, w, h) {
        const startX = 100;
        const startY = h * 0.7;
        const angleRad = this.scraperSystem.config.troughAngle * Math.PI / 180;
        const length = 500;
        const endX = startX + length * Math.cos(angleRad);
        const endY = startY - length * Math.sin(angleRad);
        
        ctx.fillStyle = '#5D4037';
        ctx.fillRect(endX - 40, endY + 50, 80, 60);
        
        ctx.fillStyle = '#3E2723';
        ctx.fillRect(endX - 50, endY + 30, 100, 25);
        
        if (this.isRunning && this.performance.currentFlowRate > 0) {
            const flowHeight = Math.min(this.performance.currentFlowRate * 2, 30);
            const gradient = ctx.createLinearGradient(endX, endY + 55, endX, endY + 130);
            gradient.addColorStop(0, 'rgba(100, 200, 255, 0.9)');
            gradient.addColorStop(1, 'rgba(50, 150, 255, 0.6)');
            ctx.fillStyle = gradient;
            ctx.fillRect(endX - 20, endY + 55, 40, flowHeight + 50);
            
            const time = Date.now() / 100;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            for (let i = 0; i < 5; i++) {
                const splashX = endX - 15 + (i * 8);
                const splashY = endY + 105 + Math.sin(time + i) * 5;
                ctx.beginPath();
                ctx.arc(splashX, splashY, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    drawWearIndicator(ctx, w, h) {
        const wearState = this.wearDegradation.getState();
        if (wearState.wear.totalFactor < 0.01) return;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(w - 180, 10, 170, 80);
        
        const statusColors = {
            normal: '#4caf50',
            warning: '#ff9800',
            critical: '#f44336'
        };
        
        ctx.fillStyle = statusColors[wearState.status];
        ctx.font = 'bold 12px Microsoft YaHei';
        ctx.fillText(`状态: ${wearState.status === 'normal' ? '正常' : wearState.status === 'warning' ? '警告' : '危险'}`, w - 170, 30);
        
        ctx.fillStyle = '#fff';
        ctx.fillText(`总磨损: ${(wearState.wear.totalFactor * 100).toFixed(1)}%`, w - 170, 48);
        ctx.fillText(`啮合误差: ${(wearState.meshing.error * 100).toFixed(1)}%`, w - 170, 66);
        
        if (wearState.failures.chainJumpCount > 0) {
            ctx.fillStyle = '#f44336';
            ctx.fillText(`跳链次数: ${wearState.failures.chainJumpCount}`, w - 170, 84);
        }
    }
}

class ChartRenderer {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.currentChart = 'speed';
        this.curveData = null;
        this.realtimeData = {
            flowRate: [],
            efficiency: [],
            maxPoints: 60
        };
    }

    setCurveData(data) {
        this.curveData = data;
        this.draw();
    }

    addRealtimeData(flowRate, efficiency) {
        const time = new Date().toLocaleTimeString();
        this.realtimeData.flowRate.push({ time, value: flowRate });
        this.realtimeData.efficiency.push({ time, value: efficiency });
        
        if (this.realtimeData.flowRate.length > this.realtimeData.maxPoints) {
            this.realtimeData.flowRate.shift();
            this.realtimeData.efficiency.shift();
        }
        
        if (this.currentChart === 'realtime') {
            this.draw();
        }
    }

    setChartType(type) {
        this.currentChart = type;
        this.draw();
    }

    draw() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        const padding = { top: 30, right: 60, bottom: 40, left: 60 };
        const chartW = w - padding.left - padding.right;
        const chartH = h - padding.top - padding.bottom;

        ctx.clearRect(0, 0, w, h);
        
        ctx.fillStyle = '#fafafa';
        ctx.fillRect(0, 0, w, h);
        
        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 5; i++) {
            const y = padding.top + (chartH / 5) * i;
            ctx.beginPath();
            ctx.moveTo(padding.left, y);
            ctx.lineTo(w - padding.right, y);
            ctx.stroke();
        }

        switch (this.currentChart) {
            case 'speed':
                this.drawSpeedCurve(ctx, padding, chartW, chartH);
                break;
            case 'angle':
                this.drawAngleCurve(ctx, padding, chartW, chartH);
                break;
            case 'submerged':
                this.drawSubmergedCurve(ctx, padding, chartW, chartH);
                break;
            case 'realtime':
                this.drawRealtimeCurve(ctx, padding, chartW, chartH);
                break;
        }
    }

    drawSpeedCurve(ctx, padding, chartW, chartH) {
        if (!this.curveData?.speed_curve) return;
        
        const data = this.curveData.speed_curve;
        const maxFlow = Math.max(...data.map(d => d.theoretical_flow)) * 1.1;
        const maxEff = 100;
        
        ctx.fillStyle = '#666';
        ctx.font = '12px Microsoft YaHei';
        ctx.textAlign = 'right';
        for (let i = 0; i <= 5; i++) {
            const y = padding.top + (chartH / 5) * i;
            const val = (maxFlow * (5 - i) / 5).toFixed(1);
            ctx.fillText(val + ' L/s', padding.left - 5, y + 4);
        }
        
        ctx.fillStyle = '#FF9800';
        for (let i = 0; i <= 5; i++) {
            const y = padding.top + (chartH / 5) * i;
            const val = (maxEff * (5 - i) / 5).toFixed(0);
            ctx.fillText(val + ' %', this.canvas.width - padding.right + 50, y + 4);
        }
        
        ctx.textAlign = 'center';
        ctx.fillStyle = '#666';
        const minSpeed = data[0]?.speed || 1;
        const maxSpeed = data[data.length - 1]?.speed || 15;
        for (let i = 0; i <= 5; i++) {
            const x = padding.left + (chartW / 5) * i;
            const val = (minSpeed + (maxSpeed - minSpeed) * i / 5).toFixed(0);
            ctx.fillText(val + ' m/s', x, this.canvas.height - padding.bottom + 20);
        }

        this.drawLine(ctx, data, padding, chartW, chartH, 
            d => d.theoretical_flow, maxFlow, '#2196F3', '理论流量');
        this.drawLine(ctx, data, padding, chartW, chartH, 
            d => d.actual_flow, maxFlow, '#4CAF50', '实际流量');
        this.drawLine(ctx, data, padding, chartW, chartH, 
            d => d.efficiency, maxEff, '#FF9800', '效率', true);

        ctx.fillStyle = '#333';
        ctx.font = 'bold 14px Microsoft YaHei';
        ctx.fillText('速度-效率曲线', this.canvas.width / 2, padding.top - 10);
    }

    drawAngleCurve(ctx, padding, chartW, chartH) {
        if (!this.curveData?.angle_curve) return;
        
        const data = this.curveData.angle_curve;
        const maxFlow = Math.max(...data.map(d => d.theoretical_flow)) * 1.1;
        const maxEff = 100;
        
        ctx.fillStyle = '#666';
        ctx.font = '12px Microsoft YaHei';
        ctx.textAlign = 'right';
        for (let i = 0; i <= 5; i++) {
            const y = padding.top + (chartH / 5) * i;
            const val = (maxFlow * (5 - i) / 5).toFixed(1);
            ctx.fillText(val + ' L/s', padding.left - 5, y + 4);
        }
        
        ctx.textAlign = 'center';
        ctx.fillStyle = '#666';
        for (let i = 0; i <= 5; i++) {
            const x = padding.left + (chartW / 5) * i;
            const val = (15 + 35 * i / 5).toFixed(0);
            ctx.fillText(val + '°', x, this.canvas.height - padding.bottom + 20);
        }

        this.drawLine(ctx, data, padding, chartW, chartH, 
            d => d.theoretical_flow, maxFlow, '#2196F3', '理论流量');
        this.drawLine(ctx, data, padding, chartW, chartH, 
            d => d.actual_flow, maxFlow, '#4CAF50', '实际流量');
        this.drawLine(ctx, data, padding, chartW, chartH, 
            d => d.efficiency, maxEff, '#FF9800', '效率', true);

        ctx.fillStyle = '#333';
        ctx.font = 'bold 14px Microsoft YaHei';
        ctx.fillText('角度-效率曲线', this.canvas.width / 2, padding.top - 10);
    }

    drawSubmergedCurve(ctx, padding, chartW, chartH) {
        if (!this.curveData?.submerged_curve) return;
        
        const data = this.curveData.submerged_curve;
        const maxFlow = Math.max(...data.map(d => d.flow_rate)) * 1.1 || 10;
        const maxEff = 100;
        
        ctx.fillStyle = '#666';
        ctx.font = '12px Microsoft YaHei';
        ctx.textAlign = 'right';
        for (let i = 0; i <= 5; i++) {
            const y = padding.top + (chartH / 5) * i;
            const val = (maxFlow * (5 - i) / 5).toFixed(1);
            ctx.fillText(val + ' L/s', padding.left - 5, y + 4);
        }
        
        ctx.textAlign = 'center';
        ctx.fillStyle = '#666';
        for (let i = 0; i <= 5; i++) {
            const x = padding.left + (chartW / 5) * i;
            const val = (0.15 * i / 5 * 100).toFixed(0);
            ctx.fillText(val + ' cm', x, this.canvas.height - padding.bottom + 20);
        }

        this.drawLine(ctx, data, padding, chartW, chartH, 
            d => d.flow_rate, maxFlow, '#4CAF50', '流量');
        this.drawLine(ctx, data, padding, chartW, chartH, 
            d => d.volumetric_efficiency, maxEff, '#FF9800', '容积效率', true);
        this.drawLine(ctx, data, padding, chartW, chartH, 
            d => d.fill_ratio * 100, maxEff, '#9C27B0', '充满率', true);

        ctx.fillStyle = '#333';
        ctx.font = 'bold 14px Microsoft YaHei';
        ctx.fillText('浸没深度-效率曲线', this.canvas.width / 2, padding.top - 10);
    }

    drawRealtimeCurve(ctx, padding, chartW, chartH) {
        const data = this.realtimeData.flowRate;
        if (data.length < 2) {
            ctx.fillStyle = '#999';
            ctx.font = '14px Microsoft YaHei';
            ctx.textAlign = 'center';
            ctx.fillText('运行模拟以收集实时数据...', this.canvas.width / 2, this.canvas.height / 2);
            return;
        }
        
        const maxFlow = Math.max(10, ...data.map(d => d.value)) * 1.1;
        const maxEff = 100;
        
        ctx.fillStyle = '#666';
        ctx.font = '12px Microsoft YaHei';
        ctx.textAlign = 'right';
        for (let i = 0; i <= 5; i++) {
            const y = padding.top + (chartH / 5) * i;
            const val = (maxFlow * (5 - i) / 5).toFixed(1);
            ctx.fillText(val + ' L/s', padding.left - 5, y + 4);
        }

        this.drawLine(ctx, data, padding, chartW, chartH, 
            (d, i) => d.value, maxFlow, '#4CAF50', '流量', false, true);
        this.drawLine(ctx, this.realtimeData.efficiency, padding, chartW, chartH, 
            (d, i) => d.value, maxEff, '#FF9800', '效率', true, true);

        ctx.fillStyle = '#333';
        ctx.font = 'bold 14px Microsoft YaHei';
        ctx.textAlign = 'center';
        ctx.fillText('实时数据曲线', this.canvas.width / 2, padding.top - 10);
    }

    drawLine(ctx, data, padding, chartW, chartH, valueFn, maxVal, color, label, isRightAxis = false, isRealtime = false) {
        if (data.length < 2) return;
        
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        
        data.forEach((d, i) => {
            const x = padding.left + (chartW / (data.length - 1)) * i;
            const val = valueFn(d, i);
            const y = padding.top + chartH - (val / maxVal) * chartH;
            
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.stroke();
        
        data.forEach((d, i) => {
            const x = padding.left + (chartW / (data.length - 1)) * i;
            const val = valueFn(d, i);
            const y = padding.top + chartH - (val / maxVal) * chartH;
            
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(x, y, 3, 0, Math.PI * 2);
            ctx.fill();
        });
    }
}

let chartRenderer = null;
let currentTool = null;
let allTools = [];

document.addEventListener('DOMContentLoaded', async () => {
    const canvas = document.getElementById('simulationCanvas');
    if (canvas) {
        window.simulation = new BucketLiftSimulation(canvas, {
            waterSourceCapacity: 1000,
            initialWaterLevel: 1.0,
            liftHeight: 2.0,
            chainConfig: {
                chainLength: 5,
                sprocketTeeth: 8,
                maxSpeed: 15
            },
            scraperConfig: {
                scraperCount: 8,
                scraperWidth: 0.3,
                scraperHeight: 0.15,
                troughAngle: 30
            },
            wearConfig: {
                wearRateCoefficient: 0.0001,
                criticalWearThreshold: 0.5
            }
        });

        chartRenderer = new ChartRenderer('chartCanvas');
        
        await loadTools();
        await loadEfficiencyCurve(1);
        await loadToolComparison();
        setupChartTabs();
        setupWaterControls();
        setupToolSelector();

        document.getElementById('startBtn')?.addEventListener('click', () => window.simulation.start());
        document.getElementById('pauseBtn')?.addEventListener('click', () => window.simulation.pause());
        document.getElementById('resetBtn')?.addEventListener('click', () => window.simulation.reset());
        
        document.getElementById('saveBtn')?.addEventListener('click', async () => {
            const state = window.simulation.getFullState();
            const data = {
                tool_id: currentTool?.id || 1,
                tool_name: currentTool?.name || '龙骨水车',
                scraper_speed: state.transmission.targetSpeed,
                trough_angle: window.simulation.scraperSystem.config.troughAngle,
                water_flow_rate: state.performance.currentFlowRate,
                efficiency: state.performance.mechanicalEfficiency,
                total_water_lifted: state.performance.totalWaterLifted,
                volumetric_efficiency: state.performance.volumetricEfficiency,
                submerged_depth: state.submergedMetrics.averageSubmergedDepth,
                wear_factor: state.wear.wear.totalFactor
            };
            
            try {
                const response = await fetch('/api/params', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                const result = await response.json();
                window.simulation.currentOperationId = result.id;
                alert(`✓ ${result.message} (ID: ${result.id})`);
            } catch (error) {
                console.error('保存失败:', error);
                alert('保存失败，请确保后端服务器已启动');
            }
        });
        
        document.getElementById('analysisBtn')?.addEventListener('click', async () => {
            try {
                const response = await fetch('/api/efficiency/analysis');
                const analysis = await response.json();
                console.log('效率分析:', analysis);
                alert(`效率分析完成!\n平均容积效率: ${analysis.average_volumetric_efficiency?.toFixed(1)}%\n平均机械效率: ${analysis.average_mechanical_efficiency?.toFixed(1)}%\n快照数量: ${analysis.total_snapshots}`);
            } catch (error) {
                console.error('分析失败:', error);
                alert('分析失败，请确保后端服务器已启动');
            }
        });
        
        document.getElementById('loadBtn')?.addEventListener('click', async () => {
            const panel = document.getElementById('historyPanel');
            const list = document.getElementById('historyList');
            
            try {
                const response = await fetch('/api/params');
                const history = await response.json();
                
                list.innerHTML = '';
                if (history.length === 0) {
                    list.innerHTML = '<p style="color: #888; text-align: center; padding: 20px;">暂无历史记录</p>';
                } else {
                    history.forEach(item => {
                        const div = document.createElement('div');
                        div.className = 'history-item';
                        div.innerHTML = `
                            <div class="time">${new Date(item.timestamp).toLocaleString()} ${item.tool_name ? '- ' + item.tool_name : ''}</div>
                            <div class="params">
                                <span class="param">速度: ${item.scraper_speed}m/s</span>
                                <span class="param">倾角: ${item.trough_angle}°</span>
                                <span class="param">流量: ${(item.water_flow_rate || 0).toFixed(2)}L/s</span>
                                <span class="param">效率: ${(item.efficiency || 0).toFixed(1)}%</span>
                                ${item.volumetric_efficiency ? `<span class="param">容积效率: ${item.volumetric_efficiency.toFixed(1)}%</span>` : ''}
                                ${item.submerged_depth !== undefined ? `<span class="param">浸没: ${(item.submerged_depth * 100).toFixed(1)}%</span>` : ''}
                            </div>
                        `;
                        list.appendChild(div);
                    });
                }
                
                panel.classList.remove('hidden');
            } catch (error) {
                console.error('加载失败:', error);
                alert('加载失败，请确保后端服务器已启动');
            }
        });
        
        document.getElementById('closeHistory')?.addEventListener('click', () => {
            document.getElementById('historyPanel')?.classList.add('hidden');
        });

        setInterval(() => {
            if (window.simulation?.isRunning && chartRenderer) {
                const state = window.simulation.getFullState();
                chartRenderer.addRealtimeData(
                    state.performance.currentFlowRate,
                    state.performance.mechanicalEfficiency
                );
            }
        }, 1000);
    }
});

function setupChartTabs() {
    const tabs = document.querySelectorAll('.chart-tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            chartRenderer?.setChartType(tab.dataset.chart);
        });
    });
}

function setupWaterControls() {
    const initLevelControl = document.getElementById('initWaterLevelControl');
    const initLevelValue = document.getElementById('initWaterLevelValue');
    const levelControl = document.getElementById('waterLevelControl');
    const levelValue = document.getElementById('waterLevelValue');
    
    initLevelControl?.addEventListener('input', (e) => {
        initLevelValue.textContent = e.target.value;
    });
    
    levelControl?.addEventListener('input', (e) => {
        const level = e.target.value / 100;
        levelValue.textContent = e.target.value;
        if (window.simulation) {
            window.simulation.setWaterLevel(level);
        }
        updateWaterBar(level);
    });
    
    document.getElementById('addWaterBtn')?.addEventListener('click', () => {
        if (window.simulation) {
            const newLevel = Math.min(1, window.simulation.waterSystem.level + 0.2);
            window.simulation.setWaterLevel(newLevel);
            levelControl.value = newLevel * 100;
            levelValue.textContent = (newLevel * 100).toFixed(1);
            updateWaterBar(newLevel);
        }
    });
    
    document.getElementById('drainWaterBtn')?.addEventListener('click', () => {
        if (window.simulation) {
            const newLevel = Math.max(0, window.simulation.waterSystem.level - 0.2);
            window.simulation.setWaterLevel(newLevel);
            levelControl.value = newLevel * 100;
            levelValue.textContent = (newLevel * 100).toFixed(1);
            updateWaterBar(newLevel);
        }
    });
}

function updateWaterBar(level) {
    const bar = document.getElementById('waterBarFill');
    const label = document.getElementById('waterBarLabel');
    if (bar) bar.style.width = (level * 100) + '%';
    if (label) label.textContent = (level * 100).toFixed(0) + '%';
}

function setupToolSelector() {
    const selector = document.getElementById('toolSelector');
    selector?.addEventListener('change', async (e) => {
        const toolId = e.target.value;
        await selectTool(toolId);
    });
}

async function loadTools() {
    try {
        const response = await fetch('/api/water-tools');
        allTools = await response.json();
        currentTool = allTools[0];
        updateToolInfo(currentTool);
    } catch (error) {
        console.error('加载工具列表失败:', error);
    }
}

async function loadEfficiencyCurve(toolId) {
    try {
        const response = await fetch(`/api/efficiency/curve?toolId=${toolId}`);
        const data = await response.json();
        chartRenderer?.setCurveData(data);
    } catch (error) {
        console.error('加载效率曲线失败:', error);
    }
}

async function loadToolComparison() {
    try {
        const response = await fetch('/api/tools/comparison');
        const data = await response.json();
        renderToolComparison(data.tools);
    } catch (error) {
        console.error('加载工具对比失败:', error);
    }
}

function renderToolComparison(tools) {
    const container = document.getElementById('toolComparison');
    if (!container) return;
    
    container.innerHTML = '';
    tools.forEach(tool => {
        const div = document.createElement('div');
        div.className = 'comparison-item' + (tool.id === currentTool?.id ? ' selected' : '');
        div.innerHTML = `
            <div class="tool-name">${tool.name} (${tool.dynasty})</div>
            <div class="tool-stats">
                <span>扬程: ${tool.max_lift_height}m</span>
                <span>流量: ${tool.typical_flow_rate}L/s</span>
                <span>效率: ${tool.typical_efficiency}%</span>
                <span>动力: ${tool.power_source}</span>
            </div>
            <span class="tool-tag">${tool.type}</span>
        `;
        div.addEventListener('click', () => {
            document.getElementById('toolSelector').value = tool.id;
            selectTool(tool.id);
        });
        container.appendChild(div);
    });
}

async function selectTool(toolId) {
    const tool = allTools.find(t => t.id === parseInt(toolId));
    if (!tool) return;
    
    currentTool = tool;
    updateToolInfo(tool);
    await loadEfficiencyCurve(toolId);
    
    if (tool.parameters) {
        if (tool.parameters.default_speed && window.simulation) {
            const speedControl = document.getElementById('speedControl');
            const speedValue = document.getElementById('speedValue');
            if (speedControl) {
                speedControl.value = tool.parameters.default_speed;
                speedValue.textContent = tool.parameters.default_speed;
                window.simulation.chainTransmission.setSpeed(tool.parameters.default_speed);
            }
        }
        if (tool.parameters.default_angle && window.simulation) {
            const angleControl = document.getElementById('angleControl');
            const angleValue = document.getElementById('angleValue');
            if (angleControl) {
                angleControl.value = tool.parameters.default_angle;
                angleValue.textContent = tool.parameters.default_angle;
                window.simulation.scraperSystem.setTroughAngle(tool.parameters.default_angle);
            }
        }
        if (tool.parameters.default_scraper_count && window.simulation) {
            const countControl = document.getElementById('scraperCountControl');
            const countValue = document.getElementById('scraperCountValue');
            if (countControl) {
                countControl.value = tool.parameters.default_scraper_count;
                countValue.textContent = tool.parameters.default_scraper_count;
                window.simulation.scraperSystem.setScraperCount(tool.parameters.default_scraper_count);
            }
        }
    }
    
    document.querySelectorAll('.comparison-item').forEach(item => {
        item.classList.remove('selected');
        if (item.querySelector('.tool-name')?.textContent.includes(tool.name)) {
            item.classList.add('selected');
        }
    });
}

function updateToolInfo(tool) {
    const badge = document.getElementById('toolInfoBadge');
    if (badge) {
        badge.querySelector('.tool-name').textContent = tool.name;
        badge.querySelector('.tool-dynasty').textContent = `${tool.dynasty} · ${tool.inventor || '佚名'}`;
    }
    
    const desc = document.getElementById('toolDescription');
    if (desc) {
        desc.textContent = tool.description;
    }
}

setInterval(() => {
    if (window.simulation) {
        const level = window.simulation.waterSystem.level;
        const levelControl = document.getElementById('waterLevelControl');
        const levelValue = document.getElementById('waterLevelValue');
        if (levelControl && document.activeElement !== levelControl) {
            levelControl.value = level * 100;
            levelValue.textContent = (level * 100).toFixed(1);
        }
        updateWaterBar(level);
        
        const state = window.simulation.getFullState();
        document.getElementById('submergedDepth').textContent = 
            (state.submergedMetrics.averageSubmergedDepth * 100).toFixed(1);
    }
}, 100);
