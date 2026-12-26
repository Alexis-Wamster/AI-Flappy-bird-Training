export function extractFeatures(bird, pipes, config) {
  const playableHeight = config.canvasHeight - config.groundHeight;
  const nextPipe = pipes.find((pipe) => pipe.x + config.pipeWidth >= bird.x) ?? null;

  if (!nextPipe) {
    return [
      1,
      0,
      0,
      Math.max(-1, Math.min(1, bird.vy / config.maxFallSpeed))
    ];
  }

  const dx = (nextPipe.x - bird.x) / config.canvasWidth;
  const dyTop = (nextPipe.gapTop - bird.y) / playableHeight;
  const dyBottom = (nextPipe.gapBottom - bird.y) / playableHeight;
  const birdVy = Math.max(-1, Math.min(1, bird.vy / config.maxFallSpeed));

  return [dx, dyTop, dyBottom, birdVy];
}
