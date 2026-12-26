import { NeuralNetwork } from "./neural-network.js";

function createDeterministicModel() {
  return new NeuralNetwork({
    name: "Gen34_#48",
    topology: [4, 2, 1],
    activationHidden: "tanh",
    activationOutput: "sigmoid",
    weights: [
      [
        [-0.2447, -0.4432, -8.0, 0.2452],
        [0.1493, -1.4045, 2.0, -2.0]
      ],
      [[6.0, 0.6969]]
    ],
    biases: [
      [0.2769, 0.02],
      [-0.2382]
    ]
  });
}

function createHardcodedModel() {
  return new NeuralNetwork({
    name: "Gen35_#139",
    topology: [4, 6, 1],
    activationHidden: "tanh",
    activationOutput: "sigmoid",
    weights: [
      [
        [0.1265, 1.3923, -2.0, 0.3617],
        [0.4864, -0.9389, 1.9614, 0.4307],
        [-0.8, 0.2223, 0.002, -2.0],
        [0.5831, 0.2646, -0.9101, 0.0206],
        [0.4878, -0.4312, 1.8382, -0.5302],
        [0.2873, 0.8787, 0.0208, -0.9003]
      ],
      [[1.4085, -1.0261, -0.835, 1.0829, -0.8136, 0.88]]
    ],
    biases: [
      [0.1, -0.543, -1.058, 0.0, 0.1208, 0.3047],
      [-0.2849]
    ]
  });
}

export class ModelsRegistry {
  constructor() {
    this.models = [
      { id: "det", source: "deterministic", network: createDeterministicModel() },
      { id: "hard", source: "hardcoded", network: createHardcodedModel() }
    ];
    this.selectedIds = new Set(["det"]);
  }

  getAll() {
    return this.models;
  }

  getSelectedList() {
    return this.models.filter((m) => this.selectedIds.has(m.id));
  }

  isSelected(id) {
    return this.selectedIds.has(id);
  }

  setSelected(id, checked) {
    if (!this.models.some((m) => m.id === id)) return;
    if (checked) {
      this.selectedIds.add(id);
    } else {
      this.selectedIds.delete(id);
    }
  }

  getById(id) {
    return this.models.find((m) => m.id === id) ?? null;
  }

  rename(id, newName) {
    const entry = this.getById(id);
    const cleaned = String(newName ?? "").trim();
    if (entry && cleaned) {
      entry.network.name = cleaned;
    }
  }

  addImported(network, source = "imported") {
    const id = `model_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    this.models.push({ id, source, network });
    this.selectedIds.add(id);
    return id;
  }

  remove(id) {
    this.models = this.models.filter((m) => m.id !== id);
    this.selectedIds.delete(id);
  }
}
