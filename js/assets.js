function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Échec du chargement image : ${src}`));
    img.src = src;
  });
}

function loadAudio(src) {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.preload = "auto";
    audio.oncanplaythrough = () => resolve(audio);
    audio.onerror = () => {
      console.warn(`Audio indisponible : ${src}`);
      resolve(null);
    };
    audio.src = src;
  });
}

export async function loadAssets(assetConfig) {
  const sprites = {
    background: await loadImage(assetConfig.sprites.background),
    base: await loadImage(assetConfig.sprites.base),
    pipe: await loadImage(assetConfig.sprites.pipe),
    message: await loadImage(assetConfig.sprites.message),
    gameOver: await loadImage(assetConfig.sprites.gameOver),
    digits: await Promise.all(assetConfig.sprites.digits.map(loadImage)),
    birdFrames: await Promise.all(assetConfig.sprites.birdFrames.map(loadImage))
  };

  const audio = {
    wing: await loadAudio(assetConfig.audio.wing),
    point: await loadAudio(assetConfig.audio.point),
    hit: await loadAudio(assetConfig.audio.hit),
    die: await loadAudio(assetConfig.audio.die)
  };

  return { sprites, audio };
}

export function playSound(audioEl) {
  if (!audioEl) return;
  try {
    audioEl.currentTime = 0;
    audioEl.play().catch(() => {});
  } catch (_) {}
}
