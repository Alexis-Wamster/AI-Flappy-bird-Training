import { Bird } from "./bird.js";
import { extractFeatures } from "./features.js";
import { computeBirdFitness } from "./evolution.js";
import { playSound } from "./assets.js";

export class GameEngine {
  constructor(canvas, config, assets) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.config = config;
    this.assets = assets;

    this.pipes = [];
    this.birds = [];
    this.ticks = 0;
    this.pipeTimer = 0;
    this.groundOffset = 0;
    this.bestScore = 0;
    this.currentScore = 0;
    this.phase = "start"; // "start" | "playing" | "gameover"
    this.onAllDead = null;
  }

  prepareStart({ mode, populationCount, selectedModels, customNetworks = null }) {
    this.pipes = [];
    this.birds = [];
    this.ticks = 0;
    this.pipeTimer = 0;
    this.currentScore = 0;
    this.phase = "start";

    if (mode === "human") {
      this.birds.push(
        new Bird({
          id: 1,
          x: this.config.birdX,
          y: this.config.birdStartY,
          isHuman: true
        })
      );
      return;
    }

    if (Array.isArray(customNetworks) && customNetworks.length > 0) {
      for (let i = 0; i < customNetworks.length; i++) {
        this.birds.push(
          new Bird({
            id: i + 1,
            x: this.config.birdX,
            y: this.config.birdStartY,
            network: customNetworks[i],
            isHuman: false
          })
        );
      }
      return;
    }

    const pool = selectedModels.length > 0 ? selectedModels : [];
    for (let i = 0; i < populationCount; i++) {
      const modelEntry = pool[i % pool.length];
      const network = modelEntry
        ? modelEntry.network.clone(`${modelEntry.network.name}_#${i + 1}`)
        : null;
      this.birds.push(
        new Bird({
          id: i + 1,
          x: this.config.birdX,
          y: this.config.birdStartY,
          network,
          isHuman: false,
          sourceModelId: modelEntry ? modelEntry.id : null
        })
      );
    }
  }

  startMatch() {
    if (this.phase === "start") {
      this.phase = "playing";
    }
  }

  flapHuman() {
    if (this.phase === "start") {
      this.phase = "playing";
    }
    if (this.phase !== "playing") return;
    const humanBird = this.birds.find((b) => b.isHuman && b.alive);
    if (humanBird) {
      humanBird.flap();
      playSound(this.assets.audio.wing);
    }
  }

  stepTick({ playAudio = true, isTraining = false } = {}) {
    if (this.phase !== "playing") return;
    if (this.birds.length === 0) {
      this.phase = "gameover";
      return;
    }

    this.ticks += 1;
    this.groundOffset = (this.groundOffset + this.config.scrollSpeed) % 24;

    if (this.pipeTimer <= 0) {
      const playableHeight = this.config.canvasHeight - this.config.groundHeight;
      const minGapTop = 40;
      const maxGapTop = playableHeight - this.config.pipeGap - 40;
      const gapTop = minGapTop + Math.random() * (maxGapTop - minGapTop);
      this.pipes.push({
        x: this.config.canvasWidth,
        gapTop,
        gapBottom: gapTop + this.config.pipeGap,
        passed: false
      });
      this.pipeTimer = this.config.pipeSpawnInterval;
    } else {
      this.pipeTimer -= 1;
    }

    for (const pipe of this.pipes) {
      pipe.x -= this.config.scrollSpeed;
    }
    this.pipes = this.pipes.filter((p) => p.x + this.config.pipeWidth > -20);

    const floorY = this.config.canvasHeight - this.config.groundHeight;
    let scoredThisTick = false;

    for (const bird of this.birds) {
      if (!bird.alive) continue;

      if (!bird.isHuman && bird.network) {
        const inputs = extractFeatures(bird, this.pipes, this.config);
        const [out] = bird.network.forward(inputs);
        bird.lastOutput = out;
        if (out > 0.5) {
          bird.flap();
          if (playAudio) playSound(this.assets.audio.wing);
        }
      }

      const tickReward = isTraining ? this.config.trainingDefaults.tickReward : 0;
      bird.updatePhysics(this.config, tickReward);

      if (bird.y - this.config.birdRadius < 0 || bird.y + this.config.birdRadius >= floorY) {
        bird.alive = false;
        computeBirdFitness(bird, this.pipes, this.config);
        if (playAudio) playSound(this.assets.audio.hit);
        continue;
      }

      for (const pipe of this.pipes) {
        const withinX =
          bird.x + this.config.birdRadius > pipe.x &&
          bird.x - this.config.birdRadius < pipe.x + this.config.pipeWidth;
        if (
          withinX &&
          (bird.y - this.config.birdRadius < pipe.gapTop ||
            bird.y + this.config.birdRadius > pipe.gapBottom)
        ) {
          bird.alive = false;
          computeBirdFitness(bird, this.pipes, this.config);
          if (playAudio) playSound(this.assets.audio.hit);
          break;
        }
        if (!pipe.passed && pipe.x + this.config.pipeWidth < bird.x) {
          pipe.passed = true;
          scoredThisTick = true;
        }
      }
    }

    if (scoredThisTick) {
      this.currentScore += 1;
      if (this.currentScore > this.bestScore) {
        this.bestScore = this.currentScore;
      }
      for (const bird of this.birds) {
        if (bird.alive) {
          bird.score += 1;
        }
      }
      if (playAudio) playSound(this.assets.audio.point);
    }

    if (this.getAliveCount() === 0) {
      for (const bird of this.birds) {
        if (bird.fitness === 0) {
          computeBirdFitness(bird, this.pipes, this.config);
        }
      }
      this.phase = "gameover";
      if (playAudio) playSound(this.assets.audio.die);
      if (this.onAllDead) {
        this.onAllDead();
      }
    }
  }

  getAliveCount() {
    return this.birds.filter((b) => b.alive).length;
  }

  _drawScoreSprites(score, centerY) {
    const ctx = this.ctx;
    const digits = this.assets.sprites.digits;
    const str = String(Math.max(0, Math.floor(score)));
    const digitW = digits[0]?.width ?? 24;
    const digitH = digits[0]?.height ?? 36;
    const totalW = str.length * digitW;
    let x = (this.config.canvasWidth - totalW) / 2;

    for (const ch of str) {
      const idx = Number(ch);
      const img = digits[idx];
      if (img) {
        ctx.drawImage(img, x, centerY, digitW, digitH);
      }
      x += digitW;
    }
  }

  render(selectedBirdId) {
    const ctx = this.ctx;
    const { sprites } = this.assets;
    const floorY = this.config.canvasHeight - this.config.groundHeight;

    ctx.drawImage(sprites.background, 0, 0, this.config.canvasWidth, this.config.canvasHeight);

    for (const pipe of this.pipes) {
      ctx.save();
      ctx.translate(pipe.x + this.config.pipeWidth / 2, pipe.gapTop);
      ctx.scale(1, -1);
      ctx.drawImage(sprites.pipe, -this.config.pipeWidth / 2, 0, this.config.pipeWidth, 320);
      ctx.restore();

      ctx.drawImage(sprites.pipe, pipe.x, pipe.gapBottom, this.config.pipeWidth, 320);
    }

    ctx.drawImage(
      sprites.base,
      -this.groundOffset,
      floorY,
      this.config.canvasWidth + 24,
      this.config.groundHeight
    );

    // Uniquement les oiseaux vivants
    for (const bird of this.birds) {
      if (!bird.alive) continue;

      ctx.globalAlpha =
        bird.id === selectedBirdId
          ? this.config.selectedBirdAlpha
          : this.config.unselectedBirdAlpha;

      const frameImg = sprites.birdFrames[Math.floor(bird.animFrame) % sprites.birdFrames.length];
      ctx.drawImage(frameImg, bird.x - 17, bird.y - 12, 34, 24);
    }
    ctx.globalAlpha = 1;

    if (this.phase === "start") {
      const msg = sprites.message;
      const x = (this.config.canvasWidth - msg.width) / 2;
      const y = (floorY - msg.height) / 2;
      ctx.drawImage(msg, x, y, msg.width, msg.height);
      return;
    }

    this._drawScoreSprites(this.currentScore, 36);

    if (this.phase === "gameover") {
      const go = sprites.gameOver;
      const x = (this.config.canvasWidth - go.width) / 2;
      const y = (floorY - go.height) / 2 - 24;
      ctx.drawImage(go, x, y, go.width, go.height);
      this._drawScoreSprites(this.currentScore, y + go.height + 16);
    }
  }
}
