import { buildNextGeneration, createSeedPopulation } from "./evolution.js";

export class SimulationController {
  constructor(engine, registry, config) {
    this.engine = engine;
    this.registry = registry;
    this.config = config;

    this.mode = "ai"; // "human" | "ai" | "training"
    this.speedMode = "normal"; // "stop" | "slow" | "normal" | "fast" | "max"
    this.selectedBirdId = null;
    this.slowAccumulator = 0;

    this.trainingParams = {
      population: config.trainingDefaults.population,
      elitismPercent: Math.round(config.trainingDefaults.elitismRate * 100),
      mutationPercent: Math.round(config.trainingDefaults.mutationRate * 100),
      mutationPower: config.trainingDefaults.mutationPower
    };
    this.generationIndex = 1;
    this.trainingSeedModelId = null;
    this.pendingNextGeneration = null;
    this.onStateChange = null;

    // Un seul élément cliqué à la fois : { kind: "model" | "bird", id: string | number }
    this.lastClickedTarget = null;

    this.engine.onAllDead = () => this._handleMatchEnd();
  }

  prepareGeneration() {
    this.pendingNextGeneration = null;

    if (this.mode === "human") {
      this.engine.prepareStart({ mode: "human", populationCount: 1, selectedModels: [] });
      this.selectedBirdId = 1;
      return;
    }

    if (this.mode === "training") {
      const seedEntry =
        this.registry.getById(this.trainingSeedModelId) ??
        this.registry.getSelectedList()[0] ??
        this.registry.getAll()[0];

      if (!seedEntry) {
        this.engine.birds = [];
        this.engine.phase = "start";
        return;
      }

      this.trainingSeedModelId = seedEntry.id;
      const networks = createSeedPopulation(
        seedEntry.network,
        this.trainingParams.population,
        this.trainingParams,
        this.config
      );

      this.engine.prepareStart({
        mode: "training",
        populationCount: networks.length,
        selectedModels: [seedEntry],
        customNetworks: networks
      });
      this.selectedBirdId = this.engine.birds[0]?.id ?? null;
      this.lastClickedTarget = this.selectedBirdId
        ? { kind: "bird", id: this.selectedBirdId }
        : null;
      return;
    }

    // Mode "ai"
    const selectedModels = this.registry.getSelectedList();
    this.engine.prepareStart({
      mode: "ai",
      populationCount: selectedModels.length,
      selectedModels
    });
    this.selectedBirdId = this.engine.birds[0]?.id ?? null;
  }

  startTrainingFromModel(modelId) {
    this.trainingSeedModelId = modelId;
    this.generationIndex = 1;
    this.mode = "training";
    this.prepareGeneration();
    this.engine.startMatch();
    if (this.onStateChange) this.onStateChange();
  }

  prepareNextGeneration() {
    if (this.mode !== "training" || !this.pendingNextGeneration) return;
    this.generationIndex += 1;
    const networks = this.pendingNextGeneration;
    this.pendingNextGeneration = null;

    this.engine.prepareStart({
      mode: "training",
      populationCount: networks.length,
      selectedModels: [],
      customNetworks: networks
    });
    this.selectedBirdId = this.engine.birds[0]?.id ?? null;
    this.lastClickedTarget = this.selectedBirdId
      ? { kind: "bird", id: this.selectedBirdId }
      : null;
    this.engine.startMatch();
    if (this.onStateChange) this.onStateChange();
  }

  _handleMatchEnd() {
    if (this.mode === "training" && this.engine.birds.length > 0) {
      this.engine.birds.sort((a, b) => b.fitness - a.fitness);
      this.pendingNextGeneration = buildNextGeneration(
        this.engine.birds,
        this.generationIndex + 1,
        this.trainingParams,
        this.config
      );
      this.selectedBirdId = this.engine.birds[0]?.id ?? null;
      this.lastClickedTarget = this.selectedBirdId
        ? { kind: "bird", id: this.selectedBirdId }
        : null;
    }
    if (this.onStateChange) this.onStateChange();
  }

  startOrRestart() {
    if (this.engine.phase === "gameover") {
      if (this.mode === "training" && this.pendingNextGeneration) {
        this.prepareNextGeneration();
        return;
      }
      this.prepareGeneration();
      this.engine.startMatch();
      return;
    }
    this.engine.startMatch();
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === "human" || mode === "ai") {
      this.pendingNextGeneration = null;
      const firstModel = this.registry.getAll()[0];
      this.lastClickedTarget = firstModel ? { kind: "model", id: firstModel.id } : null;
    }
    this.prepareGeneration();
  }

  setTrainingParam(key, value) {
    this.trainingParams[key] = value;
  }

  setSpeedMode(speedMode) {
    this.speedMode = speedMode;
  }

  selectModelForViz(modelId) {
    this.lastClickedTarget = { kind: "model", id: modelId };
    if (this.mode === "training") {
      this.generationIndex = 1;
      this.trainingSeedModelId = modelId;
      this.prepareGeneration();
    }
  }

  selectBird(id) {
    this.selectedBirdId = id;
    this.lastClickedTarget = { kind: "bird", id };
  }

  getActiveNetworkTarget() {
    if (this.mode === "training") {
      const bird =
        (this.lastClickedTarget?.kind === "bird"
          ? this.engine.birds.find((b) => b.id === this.lastClickedTarget.id)
          : null) ?? this.engine.birds[0] ?? null;

      return {
        label: bird
          ? `G${this.generationIndex} — Oiseau #${bird.id} (fit ${bird.fitness.toFixed(1)})`
          : "Aucun oiseau",
        network: bird?.network ?? null
      };
    }

    const modelEntry =
      (this.lastClickedTarget?.kind === "model"
        ? this.registry.getById(this.lastClickedTarget.id)
        : null) ?? this.registry.getAll()[0] ?? null;

    return {
      label: modelEntry ? `${modelEntry.network.name} (modèle)` : "Aucun",
      network: modelEntry?.network ?? null
    };
  }

  updateFrame() {
    if (this.speedMode === "stop" || this.engine.phase !== "playing") {
      return;
    }

    const isTraining = this.mode === "training";

    if (this.speedMode === "slow") {
      this.slowAccumulator += 0.5;
      while (this.slowAccumulator >= 1 && this.engine.phase === "playing") {
        this.slowAccumulator -= 1;
        this.engine.stepTick({ playAudio: true, isTraining });
      }
      return;
    }

    if (this.speedMode === "normal") {
      this.engine.stepTick({ playAudio: true, isTraining });
      return;
    }

    if (this.speedMode === "fast") {
      for (let i = 0; i < 4 && this.engine.phase === "playing"; i++) {
        this.engine.stepTick({ playAudio: false, isTraining });
      }
      return;
    }

    if (this.speedMode === "max") {
      const start = performance.now();
      let steps = 0;
      while (
        this.engine.phase === "playing" &&
        performance.now() - start < 14 &&
        steps < 2000
      ) {
        this.engine.stepTick({ playAudio: false, isTraining });
        steps += 1;
      }
    }
  }
}
