import { GAME_CONFIG } from "./config.js";
import { loadAssets } from "./assets.js";
import { GameEngine } from "./game-engine.js";
import { ModelsRegistry } from "./models-registry.js";
import { SimulationController } from "./simulation.js";
import { NetworkVisualizer } from "./network-visualizer.js";
import { UIController } from "./ui.js";
import { NeuralNetwork } from "./neural-network.js";
import { parseNetwork } from "./serializer.js";

async function main() {
  const gameCanvas = document.getElementById("game-canvas");
  const networkCanvas = document.getElementById("network-canvas");

  const assets = await loadAssets(GAME_CONFIG.assets);
  const registry = new ModelsRegistry();
  const engine = new GameEngine(gameCanvas, GAME_CONFIG, assets);
  const simulation = new SimulationController(engine, registry, GAME_CONFIG);
  const visualizer = new NetworkVisualizer(networkCanvas);

  let ui = null;

  simulation.onStateChange = () => {
    if (!ui) return;
    ui.renderModelsList();
    ui.renderBirdsList();
    ui.updateDynamic();
  };

  ui = new UIController({
    simulation,
    registry,
    visualizer,
    onImportFile: async (file) => {
      try {
        const text = await file.text();
        const nn = parseNetwork(text);
        const newId = registry.addImported(nn, "imported");
        simulation.selectModelForViz(newId);
        simulation.prepareGeneration();
        ui.renderModelsList();
        ui.renderBirdsList();
      } catch (err) {
        console.error(err);
        alert(`Import impossible : ${err.message}`);
      }
    },
    onRandomModel: () => {
      const nn = new NeuralNetwork({
        name: `Random_${Date.now().toString().slice(-4)}`,
        topology: [4, 6, 1],
        activationHidden: "tanh",
        activationOutput: "sigmoid"
      });
      const newId = registry.addImported(nn, "random");
      simulation.selectModelForViz(newId);
      simulation.prepareGeneration();
      ui.renderBirdsList();
    },
    onAddBirdToModels: (network) => {
      const clone = network.clone(`${network.name}_saved`);
      registry.addImported(clone, "trained");
    }
  });

    const handleActionInput = () => {
    if (simulation.mode === "human") {
      if (engine.phase === "start") {
        simulation.startOrRestart();
        engine.flapHuman();
      } else if (engine.phase === "playing") {
        engine.flapHuman();
      } else if (engine.phase === "gameover") {
        simulation.startOrRestart();
        ui.renderBirdsList();
        ui.updateDynamic();
      }
      return;
    }

    if (engine.phase === "start") {
      simulation.startOrRestart();
      ui.renderBirdsList();
      ui.updateDynamic();
    } else if (engine.phase === "gameover") {
      simulation.startOrRestart();
      ui.renderBirdsList();
      ui.updateDynamic();
    }
  };


  window.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      handleActionInput();
    }
  });

  gameCanvas.addEventListener("pointerdown", () => {
    handleActionInput();
  });

  const initialModel = registry.getAll()[0];
  if (initialModel) {
    simulation.lastClickedTarget = { kind: "model", id: initialModel.id };
  }

  simulation.prepareGeneration();
  ui.syncModeRadio();
  ui.renderModelsList();
  ui.renderBirdsList();
  ui.updateDynamic();

  let uiRefreshCounter = 0;

  function loop() {
    simulation.updateFrame();
    engine.render(simulation.selectedBirdId);

    uiRefreshCounter += 1;
    if (uiRefreshCounter % 4 === 0) {
      ui.updateDynamic();
    }

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
}

main().catch((err) => {
  console.error("Erreur d'initialisation :", err);
});
