import { NeuralNetwork } from "./neural-network.js";

function gaussianRandom() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function pickWeightedIndex(weights) {
  const total = weights.reduce((acc, w) => acc + w, 0);
  if (total <= 0) return 0;
  let r = Math.random() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r <= 0) return i;
  }
  return weights.length - 1;
}

function crossoverNetworks(netA, netB, name, crossoverRate) {
  if (Math.random() > crossoverRate) {
    return netA.clone(name);
  }

  const weights = netA.weights.map((layerA, l) => {
    const layerB = netB.weights[l];
    return layerA.map((rowA, o) => {
      const rowB = layerB[o];
      return rowA.map((valA, k) => (Math.random() < 0.5 ? valA : rowB[k]));
    });
  });

  const biases = netA.biases.map((biasA, l) => {
    const biasB = netB.biases[l];
    return biasA.map((valA, o) => (Math.random() < 0.5 ? valA : biasB[o]));
  });

  return new NeuralNetwork({
    name,
    topology: netA.topology,
    activationHidden: netA.activationHidden,
    activationOutput: netA.activationOutput,
    weights,
    biases
  });
}

function mutateNetwork(network, mutationRate, mutationPower, resetProb, clampBound) {
  for (let l = 0; l < network.weights.length; l++) {
    const W = network.weights[l];
    for (let o = 0; o < W.length; o++) {
      for (let k = 0; k < W[o].length; k++) {
        if (Math.random() < mutationRate) {
          if (Math.random() < resetProb) {
            W[o][k] = Number((Math.random() * 2 - 1).toFixed(4));
          } else {
            W[o][k] = Number(clamp(W[o][k] + gaussianRandom() * mutationPower, -clampBound, clampBound).toFixed(4));
          }
        }
      }
    }

    const B = network.biases[l];
    for (let o = 0; o < B.length; o++) {
      if (Math.random() < mutationRate) {
        if (Math.random() < resetProb) {
          B[o] = Number((Math.random() * 2 - 1).toFixed(4));
        } else {
          B[o] = Number(clamp(B[o] + gaussianRandom() * mutationPower, -clampBound, clampBound).toFixed(4));
        }
      }
    }
  }
}

export function computeBirdFitness(bird, pipes, config) {
  const { pipeBonus, weightClamp } = config.trainingDefaults;
  const playableHeight = config.canvasHeight - config.groundHeight;
  const nextPipe = pipes.find((p) => p.x + config.pipeWidth >= bird.x) ?? pipes[pipes.length - 1] ?? null;
  const gapCenter = nextPipe ? (nextPipe.gapTop + nextPipe.gapBottom) / 2 : playableHeight / 2;
  const deltaY = Math.abs(bird.y - gapCenter);

  bird.deathDeltaY = deltaY;
  const rawScore = bird.ticksSurvived + bird.score * pipeBonus;
  bird.fitness = Math.max(1, rawScore - deltaY);
  return bird.fitness;
}

export function createSeedPopulation(seedNetwork, populationCount, params, config) {
  const { mutationRate, mutationPower, resetWeightProb, weightClamp } = config.trainingDefaults;
  const networks = [];

  for (let i = 0; i < populationCount; i++) {
    const child = seedNetwork.clone(`Train_G1_#${i + 1}`);
    if (i > 0) {
      mutateNetwork(
        child,
        params.mutationRate ?? mutationRate,
        params.mutationPower ?? mutationPower,
        resetWeightProb,
        weightClamp
      );
    }
    networks.push(child);
  }
  return networks;
}

export function buildNextGeneration(rankedBirds, generationIndex, params, config) {
  const {
    crossoverRate,
    parentPoolRatio,
    resetWeightProb,
    weightClamp
  } = config.trainingDefaults;

  const N = Math.max(1, rankedBirds.length);
  const elitismRate = (params.elitismPercent ?? 5) / 100;
  const mutationRate = (params.mutationPercent ?? 10) / 100;
  const mutationPower = params.mutationPower ?? 0.2;

  const eliteCount = Math.min(N, Math.max(1, Math.floor(N * elitismRate)));
  const poolSize = Math.min(N, Math.max(eliteCount, Math.ceil(N * parentPoolRatio)));
  const parentPool = rankedBirds.slice(0, poolSize);
  const poolWeights = parentPool.map((b) => Math.pow(Math.max(1, b.fitness), 2));

  const nextNetworks = [];

  // Élites placés en premier sans modification
  for (let i = 0; i < eliteCount; i++) {
    const eliteNet = rankedBirds[i].network.clone(`Gen${generationIndex}_Elite#${i + 1}`);
    nextNetworks.push(eliteNet);
  }

  // Enfants (croisement + mutation)
  for (let i = eliteCount; i < N; i++) {
    const parentA = parentPool[pickWeightedIndex(poolWeights)];
    const parentB = parentPool[pickWeightedIndex(poolWeights)];
    const child = crossoverNetworks(
      parentA.network,
      parentB.network,
      `Gen${generationIndex}_#${i + 1}`,
      crossoverRate
    );
    mutateNetwork(child, mutationRate, mutationPower, resetWeightProb, weightClamp);
    nextNetworks.push(child);
  }

  return nextNetworks;
}
