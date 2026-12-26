export class NetworkVisualizer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
  }

  render(targetLabel, network) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (!network) {
      ctx.fillStyle = "#9aa7b8";
      ctx.font = "14px system-ui, sans-serif";
      ctx.fillText("Aucun réseau de neurones disponible.", 24, 40);
      return;
    }

    const topology = network.topology;
    const activations = network.lastActivations;
    const layerCount = topology.length;
    const padX = 70;
    const padY = 36;
    const usableW = w - padX * 2;
    const usableH = h - padY * 2;

    const coords = topology.map((count, l) => {
      const x = padX + (layerCount === 1 ? usableW / 2 : (l * usableW) / (layerCount - 1));
      const nodes = [];
      for (let n = 0; n < count; n++) {
        const y = padY + (count === 1 ? usableH / 2 : (n * usableH) / (count - 1));
        nodes.push({ x, y });
      }
      return nodes;
    });

    // Connexions et poids
    for (let l = 0; l < network.weights.length; l++) {
      const W = network.weights[l];
      const fromLayer = coords[l];
      const toLayer = coords[l + 1];

      for (let o = 0; o < W.length; o++) {
        for (let k = 0; k < W[o].length; k++) {
          const weight = W[o][k];
          const a = fromLayer[k];
          const b = toLayer[o];

          ctx.strokeStyle = weight >= 0 ? "rgba(88, 166, 255, 0.65)" : "rgba(248, 81, 73, 0.65)";
          ctx.lineWidth = Math.max(0.8, Math.min(4.5, Math.abs(weight) * 1.6));
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();

          ctx.fillStyle = "#c9d4e3";
          ctx.font = "10px monospace";
          ctx.fillText(weight.toFixed(1), (a.x + b.x) / 2 - 10, (a.y + b.y) / 2 - 3);
        }
      }
    }

    // Neurones et activations
    const inputLabels = ["dx", "dy_top", "dy_bot", "vy"];
    for (let l = 0; l < coords.length; l++) {
      for (let n = 0; n < coords[l].length; n++) {
        const { x, y } = coords[l][n];
        const act = activations[l]?.[n] ?? 0;
        const norm = Math.max(0, Math.min(1, (act + 1) / 2));

        ctx.fillStyle = `rgb(${Math.round(40 + (1 - norm) * 180)}, ${Math.round(60 + norm * 160)}, ${Math.round(90 + norm * 165)})`;
        ctx.beginPath();
        ctx.arc(x, y, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#e6edf3";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = "10px monospace";
        ctx.fillText(act.toFixed(2), x - 12, y + 3);

        if (l === 0 && inputLabels[n]) {
          ctx.fillStyle = "#9aa7b8";
          ctx.fillText(inputLabels[n], x - 56, y + 4);
        }
        if (l === coords.length - 1) {
          ctx.fillStyle = act > 0.5 ? "#3fb950" : "#9aa7b8";
          ctx.fillText(act > 0.5 ? "SAUT" : "WAIT", x + 22, y + 4);
        }
      }
    }

    ctx.fillStyle = "#8b949e";
    ctx.font = "11px system-ui, sans-serif";
    ctx.fillText(targetLabel, 12, 18);
  }
}
