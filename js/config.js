export const GAME_CONFIG = Object.freeze({
  canvasWidth: 288,
  canvasHeight: 512,
  groundHeight: 112,
  gravity: 0.25,
  flapImpulse: -4.6,
  maxFallSpeed: 10,
  scrollSpeed: 1.5,
  pipeWidth: 52,
  pipeGap: 104,
  pipeSpawnInterval: 96,
  birdX: 60,
  birdStartY: 220,
  birdRadius: 11,
  unselectedBirdAlpha: 0.35,
  selectedBirdAlpha: 1.0,
  maxPopulation: 1000,
  trainingDefaults: Object.freeze({
    population: 250,
    elitismRate: 0.05,
    mutationRate: 0.1,
    mutationPower: 0.2,
    crossoverRate: 0.8,
    parentPoolRatio: 0.2,
    resetWeightProb: 0.05,
    weightClamp: 2.0,
    tickReward: 0.005,
    pipeBonus: 500
  }),
  assets: Object.freeze({
    sprites: Object.freeze({
      background: "assets/sprites/background-day.png",
      base: "assets/sprites/base.png",
      pipe: "assets/sprites/pipe-green.png",
      message: "assets/sprites/message.png",
      gameOver: "assets/sprites/gameover.png",
      digits: [
        "assets/sprites/0.png",
        "assets/sprites/1.png",
        "assets/sprites/2.png",
        "assets/sprites/3.png",
        "assets/sprites/4.png",
        "assets/sprites/5.png",
        "assets/sprites/6.png",
        "assets/sprites/7.png",
        "assets/sprites/8.png",
        "assets/sprites/9.png"
      ],
      birdFrames: [
        "assets/sprites/yellowbird-downflap.png",
        "assets/sprites/yellowbird-midflap.png",
        "assets/sprites/yellowbird-upflap.png"
      ]
    }),
    audio: Object.freeze({
      wing: "assets/audio/wing.wav",
      point: "assets/audio/point.wav",
      hit: "assets/audio/hit.wav",
      die: "assets/audio/die.wav"
    })
  })
});
