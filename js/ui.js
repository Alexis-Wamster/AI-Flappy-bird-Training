import { downloadNetworkTxt } from "./serializer.js";

export class UIController {
  constructor({ simulation, registry, visualizer, onImportFile, onRandomModel, onAddBirdToModels }) {
    this.simulation = simulation;
    this.registry = registry;
    this.visualizer = visualizer;
    this.onImportFile = onImportFile;
    this.onRandomModel = onRandomModel;
    this.onAddBirdToModels = onAddBirdToModels;

    this.els = {
      bestScore: document.getElementById("stat-best-score"),
      currentScore: document.getElementById("stat-current-score"),
      aliveCount: document.getElementById("stat-alive-count"),
      ticks: document.getElementById("stat-ticks"),
      networkLabel: document.getElementById("network-target-label"),
      modelsList: document.getElementById("models-list"),
      birdsList: document.getElementById("birds-list"),
      populationInput: document.getElementById("input-population"),
      populationVal: document.getElementById("val-population"),
      elitismInput: document.getElementById("input-elitism"),
      elitismVal: document.getElementById("val-elitism"),
      mutationRateInput: document.getElementById("input-mutation-rate"),
      mutationRateVal: document.getElementById("val-mutation-rate"),
      mutationPowerInput: document.getElementById("input-mutation-power"),
      mutationPowerVal: document.getElementById("val-mutation-power"),
      nextGenBtn: document.getElementById("btn-next-generation"),
      speedSelect: document.getElementById("select-speed"),
      importBtn: document.getElementById("btn-import-model"),
      fileInput: document.getElementById("file-import-model"),
      randomBtn: document.getElementById("btn-random-model")
    };

    this._bindEvents();
  }

  _bindEvents() {
    document.querySelectorAll('input[name="player-mode"]').forEach((radio) => {
      radio.addEventListener("change", (e) => {
        this.simulation.setMode(e.target.value);
        this.renderModelsList();
        this.renderBirdsList();
        this.updateDynamic();
      });
    });

    this.els.populationInput.addEventListener("input", (e) => {
      const val = Number(e.target.value);
      this.els.populationVal.textContent = String(val);
      this.simulation.setTrainingParam("population", val);
    });

    this.els.elitismInput.addEventListener("input", (e) => {
      const val = Number(e.target.value);
      this.els.elitismVal.textContent = `${val}%`;
      this.simulation.setTrainingParam("elitismPercent", val);
    });

    this.els.mutationRateInput.addEventListener("input", (e) => {
      const val = Number(e.target.value);
      this.els.mutationRateVal.textContent = `${val}%`;
      this.simulation.setTrainingParam("mutationPercent", val);
    });

    this.els.mutationPowerInput.addEventListener("input", (e) => {
      const val = Number(e.target.value);
      this.els.mutationPowerVal.textContent = val.toFixed(2);
      this.simulation.setTrainingParam("mutationPower", val);
    });

    this.els.nextGenBtn.addEventListener("click", () => {
      this.simulation.prepareNextGeneration();
      this.renderBirdsList();
      this.updateDynamic();
    });

    this.els.speedSelect.addEventListener("change", (e) => {
      this.simulation.setSpeedMode(e.target.value);
    });

    this.els.importBtn.addEventListener("click", () => {
      this.els.fileInput.click();
    });

    this.els.fileInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (file) {
        this.onImportFile(file);
        e.target.value = "";
      }
    });

    this.els.randomBtn.addEventListener("click", () => {
      this.onRandomModel();
      this.renderModelsList();
    });
  }

  syncModeRadio() {
    const radio = document.querySelector(`input[name="player-mode"][value="${this.simulation.mode}"]`);
    if (radio) radio.checked = true;
  }

  renderModelsList() {
    const list = this.els.modelsList;
    list.innerHTML = "";

    const lastKind = this.simulation.lastClickedTarget?.kind;
    const lastId = this.simulation.lastClickedTarget?.id;

    for (const item of this.registry.getAll()) {
      const checked = this.registry.isSelected(item.id);
      const isLastClicked =
        this.simulation.mode !== "training" && lastKind === "model" && lastId === item.id;

      const li = document.createElement("li");
      li.className = "list-row" + (isLastClicked ? " is-selected" : "");

      const checkWrap = document.createElement("label");
      checkWrap.className = "list-check";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = checked;
      checkbox.addEventListener("change", () => {
        this.registry.setSelected(item.id, checkbox.checked);
        if (this.simulation.mode === "ai") {
          this.simulation.prepareGeneration();
          this.renderBirdsList();
        }
      });

      const selectBtn = document.createElement("button");
      selectBtn.type = "button";
      selectBtn.className = "list-main";
      selectBtn.textContent = `${item.network.name} (${item.source})`;
      selectBtn.addEventListener("click", () => {
        this.simulation.selectModelForViz(item.id);
        this.renderModelsList();
        this.renderBirdsList();
        this.updateDynamic();
      });

      checkWrap.append(checkbox, selectBtn);

      const actions = document.createElement("div");
      actions.className = "list-actions";

      const trainBtn = document.createElement("button");
      trainBtn.type = "button";
      trainBtn.textContent = "Entraîner";
      trainBtn.addEventListener("click", () => {
        this.simulation.startTrainingFromModel(item.id);
        this.syncModeRadio();
        this.renderModelsList();
        this.renderBirdsList();
        this.updateDynamic();
      });

      const renameBtn = document.createElement("button");
      renameBtn.type = "button";
      renameBtn.textContent = "Renommer";
      renameBtn.addEventListener("click", () => {
        const nextName = prompt("Nouveau nom du modèle :", item.network.name);
        if (nextName) {
          this.registry.rename(item.id, nextName);
          this.renderModelsList();
          this.updateDynamic();
        }
      });

      const exportBtn = document.createElement("button");
      exportBtn.type = "button";
      exportBtn.textContent = "Export";
      exportBtn.addEventListener("click", () => downloadNetworkTxt(item.network));

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.textContent = "Suppr";
      deleteBtn.addEventListener("click", () => {
        this.registry.remove(item.id);
        if (lastKind === "model" && lastId === item.id) {
          this.simulation.lastClickedTarget = null;
        }
        if (this.simulation.mode === "ai") {
          this.simulation.prepareGeneration();
        }
        this.renderModelsList();
        this.renderBirdsList();
        this.updateDynamic();
      });

      actions.append(trainBtn, renameBtn, exportBtn, deleteBtn);
      li.append(checkWrap, actions);
      list.appendChild(li);
    }
  }

  renderBirdsList() {
    const list = this.els.birdsList;
    list.innerHTML = "";

    if (this.simulation.mode !== "training") {
      return;
    }

    const lastKind = this.simulation.lastClickedTarget?.kind;
    const lastId = this.simulation.lastClickedTarget?.id;

    for (const bird of this.simulation.engine.birds) {
      const isLastClicked = lastKind === "bird" && lastId === bird.id;

      const li = document.createElement("li");
      li.className =
        "list-row" +
        (isLastClicked ? " is-selected" : "") +
        (!bird.alive ? " is-dead" : "");

      const selectBtn = document.createElement("button");
      selectBtn.type = "button";
      selectBtn.className = "list-main";
      selectBtn.textContent = `#${bird.id} — R:${bird.reward.toFixed(2)} (${bird.alive ? "vivant" : "mort"})`;
      selectBtn.addEventListener("click", () => {
        this.simulation.selectBird(bird.id);
        this.renderBirdsList();
        this.updateDynamic();
      });

      const actions = document.createElement("div");
      actions.className = "list-actions";

      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.textContent = "Ajouter aux modèles";
      addBtn.disabled = !bird.network;
      addBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (bird.network) {
          this.onAddBirdToModels(bird.network);
          this.renderModelsList();
        }
      });

      const exportBtn = document.createElement("button");
      exportBtn.type = "button";
      exportBtn.textContent = "Export";
      exportBtn.disabled = !bird.network;
      exportBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (bird.network) downloadNetworkTxt(bird.network);
      });

      actions.append(addBtn, exportBtn);
      li.append(selectBtn, actions);
      list.appendChild(li);
    }
  }

  updateDynamic() {
    const engine = this.simulation.engine;
    const aliveCount = engine.getAliveCount();

    this.els.bestScore.textContent = String(engine.bestScore);
    this.els.currentScore.textContent = String(engine.currentScore);
    this.els.aliveCount.textContent = `${aliveCount} / ${engine.birds.length}`;
    this.els.ticks.textContent = String(engine.ticks);

    const canAdvanceGen =
      this.simulation.mode === "training" &&
      engine.phase === "gameover" &&
      Array.isArray(this.simulation.pendingNextGeneration);
    this.els.nextGenBtn.disabled = !canAdvanceGen;

    const target = this.simulation.getActiveNetworkTarget();
    this.els.networkLabel.textContent = target.label;
    this.visualizer.render(target.label, target.network);
  }
}
