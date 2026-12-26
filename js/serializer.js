import { NeuralNetwork } from "./neural-network.js";

export function serializeNetwork(nn) {
  const lines = [
    "# FLAPPY_NN_V1",
    `NAME: ${nn.name.replace(/\s+/g, "_")}`,
    "TYPE: feedforward",
    `TOPOLOGY: ${nn.topology.join(",")}`,
    `ACTIVATION_HIDDEN: ${nn.activationHidden}`,
    `ACTIVATION_OUTPUT: ${nn.activationOutput}`,
    ""
  ];

  for (let l = 0; l < nn.weights.length; l++) {
    const inCount = nn.topology[l];
    const outCount = nn.topology[l + 1];
    lines.push(`# LAYER ${l + 1} (${inCount} -> ${outCount})`);
    lines.push(`W${l + 1}:`);
    for (let o = 0; o < outCount; o++) {
      lines.push(nn.weights[l][o].map((v) => Number(v).toFixed(4)).join(" "));
    }
    lines.push(`B${l + 1}: ${nn.biases[l].map((v) => Number(v).toFixed(4)).join(" ")}`);
    lines.push("");
  }

  return lines.join("\n").trim() + "\n";
}

export function parseNetwork(text) {
  const rawLines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (rawLines[0] !== "# FLAPPY_NN_V1") {
    throw new Error("En-tête invalide : # FLAPPY_NN_V1 attendu.");
  }

  const meta = {};
  const weightsMap = new Map();
  const biasesMap = new Map();
  let currentSection = null;
  let currentLayerIndex = null;

  for (let i = 1; i < rawLines.length; i++) {
    const line = rawLines[i];
    if (line.startsWith("#")) continue;

    const wMatch = /^W(\d+):$/.exec(line);
    if (wMatch) {
      currentSection = "W";
      currentLayerIndex = Number(wMatch[1]);
      weightsMap.set(currentLayerIndex, []);
      continue;
    }

    const bMatch = /^B(\d+):\s*(.+)$/.exec(line);
    if (bMatch) {
      const layerIdx = Number(bMatch[1]);
      const values = bMatch[2].split(/\s+/).map(Number);
      if (values.some(Number.isNaN)) {
        throw new Error(`Biais B${layerIdx} invalide.`);
      }
      biasesMap.set(layerIdx, values);
      currentSection = null;
      continue;
    }

    const kvMatch = /^(NAME|TYPE|TOPOLOGY|ACTIVATION_HIDDEN|ACTIVATION_OUTPUT):\s*(.+)$/.exec(line);
    if (kvMatch) {
      meta[kvMatch[1]] = kvMatch[2].trim();
      continue;
    }

    if (currentSection === "W" && currentLayerIndex !== null) {
      const row = line.split(/\s+/).map(Number);
      if (row.some(Number.isNaN)) {
        throw new Error(`Matrice W${currentLayerIndex} invalide.`);
      }
      weightsMap.get(currentLayerIndex).push(row);
    }
  }

  if (!meta.TOPOLOGY) {
    throw new Error("TOPOLOGY manquant.");
  }

  const topology = meta.TOPOLOGY.split(",").map((n) => Number(n.trim()));
  if (topology.length < 2 || topology.some((n) => !Number.isInteger(n) || n <= 0)) {
    throw new Error("TOPOLOGY invalide.");
  }

  const layerCount = topology.length - 1;
  const weights = [];
  const biases = [];

  for (let l = 1; l <= layerCount; l++) {
    const W = weightsMap.get(l);
    const B = biasesMap.get(l);
    const inCount = topology[l - 1];
    const outCount = topology[l];

    if (!W || W.length !== outCount || W.some((r) => r.length !== inCount)) {
      throw new Error(`Dimensions W${l} incompatibles avec TOPOLOGY.`);
    }
    if (!B || B.length !== outCount) {
      throw new Error(`Dimensions B${l} incompatibles avec TOPOLOGY.`);
    }

    weights.push(W);
    biases.push(B);
  }

  return new NeuralNetwork({
    name: meta.NAME || `Import_${Date.now()}`,
    topology,
    activationHidden: meta.ACTIVATION_HIDDEN || "tanh",
    activationOutput: meta.ACTIVATION_OUTPUT || "sigmoid",
    weights,
    biases
  });
}

export function downloadNetworkTxt(nn) {
  const content = serializeNetwork(nn);
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${nn.name}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}
