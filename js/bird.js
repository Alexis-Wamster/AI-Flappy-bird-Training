export class Bird {
  constructor({ id, x, y, network = null, isHuman = false, sourceModelId = null }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.vy = 0;
    this.score = 0;
    this.ticksSurvived = 0;
    this.reward = 0;
    this.fitness = 0;
    this.deathDeltaY = 0;
    this.alive = true;
    this.network = network;
    this.isHuman = isHuman;
    this.sourceModelId = sourceModelId;
    this.animFrame = 0;
    this.lastOutput = 0;
  }

  flap() {
    if (!this.alive) return;
    this.vy = -4.6;
  }

  updatePhysics(config, tickReward = 0) {
    if (!this.alive) return;
    this.vy = Math.min(config.maxFallSpeed, this.vy + config.gravity);
    this.y += this.vy;
    this.ticksSurvived += 1;
    this.reward += tickReward;
    this.animFrame = (this.animFrame + 0.2) % 3;
  }
}
