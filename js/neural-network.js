function activate(value, fnName) {
  if (fnName === "tanh") return Math.tanh(value);
  if (fnName === "sigmoid") return 1 / (1 + Math.exp(-value));
  if (fnName === "relu") return Math.max(0, value);
  return value;
}

export class NeuralNetwork {
  constructor({
    name = "NN",
    topology = [4, 6, 1],
    activationHidden = "tanh",
    activationOutput = "sigmoid",
    weights = null,
    biases = null
  }) {
    this.name = name;
    this.topology = [...topology];
    this.activationHidden = activationHidden;
    this.activationOutput = activationOutput;

    this.weights = weights
      ? weights.map((layer) => layer.map((row) => [...row]))
      : this._initWeights();

    this.biases = biases
      ? biases.map((layer) => [...layer])
      : this._initBiases();

    this.lastActivations = [];
  }

  _initWeights() {
    const layers = [];
    for (let i = 0; i < this.topology.length - 1; i++) {
      const inCount = this.topology[i];
      const outCount = this.topology[i + 1];
      const matrix = [];
      for (let o = 0; o < outCount; o++) {
        const row = [];
        for (let k = 0; k < inCount; k++) {
          row.push(Number((Math.random() * 2 - 1).toFixed(4)));
        }
        matrix.push(row);
      }
      layers.push(matrix);
    }
    return layers;
  }

  _initBiases() {
    const layers = [];
    for (let i = 0; i < this.topology.length - 1; i++) {
      const outCount = this.topology[i + 1];
      const vec = [];
      for (let o = 0; o < outCount; o++) {
        vec.push(Number((Math.random() * 0.4 - 0.2).toFixed(4)));
      }
      layers.push(vec);
    }
    return layers;
  }

  forward(inputs) {
    let current = [...inputs];
    this.lastActivations = [current];

    for (let l = 0; l < this.weights.length; l++) {
      const W = this.weights[l];
      const B = this.biases[l];
      const isOutput = l === this.weights.length - 1;
      const fnName = isOutput ? this.activationOutput : this.activationHidden;
      const next = [];

      for (let o = 0; o < W.length; o++) {
        let sum = B[o] ?? 0;
        const row = W[o];
        for (let k = 0; k < row.length; k++) {
          sum += row[k] * (current[k] ?? 0);
        }
        next.push(activate(sum, fnName));
      }

      current = next;
      this.lastActivations.push(current);
    }

    return current;
  }

  clone(newName = this.name) {
    return new NeuralNetwork({
      name: newName,
      topology: this.topology,
      activationHidden: this.activationHidden,
      activationOutput: this.activationOutput,
      weights: this.weights,
      biases: this.biases
    });
  }
}
