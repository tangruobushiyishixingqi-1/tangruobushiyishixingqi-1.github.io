// Shared silver-white butterfly cursor. All animation assets stay in mouse/.
const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("./butterfly.css", import.meta.url).href;
document.head.append(stylesheet);

const motion = matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = matchMedia("(any-hover: hover) and (any-pointer: fine)");
const canvas = document.createElement("canvas");
canvas.className = "butterfly-cursor-layer";
canvas.setAttribute("aria-hidden", "true");
const ctx = canvas.getContext("2d");

if (ctx) initialize();

function initialize() {
  document.body.append(canvas);
  const points = [];
  const particles = [];
  const life = 650;
  let x = 0;
  let y = 0;
  let angle = -0.5;
  let heading = angle;
  let visible = false;
  let frame = 0;
  let lastFrame = 0;
  let lastEmission = 0;
  let width = 0;
  let height = 0;
  let pixelRatio = 1;

  const upperWing = new Path2D("M0 0 C3 -7 9 -17 13 -15 C19 -12 12 1 2 3 Z");
  const lowerWing = new Path2D("M1 2 C7 0 15 3 12 9 C9 15 2 10 0 4 Z");

  function resize() {
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    points.length = 0;
  }

  function clear() {
    visible = false;
    cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = 0;
    points.length = 0;
    particles.length = 0;
    ctx.clearRect(0, 0, width, height);
  }

  function move(event) {
    if (event.pointerType !== "mouse" || motion.matches || !finePointer.matches || document.hidden) {
      clear();
      return;
    }
    const now = performance.now();
    // Leave the native cursor and its click target unobstructed.
    const nextX = event.clientX + 20;
    const nextY = event.clientY + 20;
    const dx = nextX - x;
    const dy = nextY - y;
    const distance = Math.hypot(dx, dy);
    if (!visible || distance > 300) {
      points.length = 0;
      particles.length = 0;
    } else if (distance > 1) {
      heading = Math.atan2(dy, dx) + Math.PI / 2;
    }
    x = nextX;
    y = nextY;
    visible = true;
    if (!points.length || distance > 1.5) {
      points.push({ x, y, time: now });
      if (points.length > 100) points.shift();
    }
    if (distance > 1 && now - lastEmission > 14) {
      lastEmission = now;
      particles.push({
        x: x + (Math.random() - 0.5) * 7,
        y: y + (Math.random() - 0.5) * 7,
        vx: (Math.random() - 0.5) * 13,
        vy: 5 + Math.random() * 9,
        size: 0.5 + Math.random() * 1.2,
        life: 400 + Math.random() * 350,
        phase: Math.random() * Math.PI * 2,
        time: now,
        star: Math.random() > 0.87,
      });
      if (particles.length > 70) particles.shift();
    }
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function drawTrail(now) {
    while (points.length && now - points[0].time > life) points.shift();
    // Two fine, gently rippling strands; the old end fades independently.
    for (let strand = 0; strand < 2; strand++) {
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        const age = (now - b.time) / life;
        const distance = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const nx = -(b.y - a.y) / distance;
        const ny = (b.x - a.x) / distance;
        const offset = (point) => {
          const elapsed = (now - point.time) / life;
          return Math.sin(elapsed * 10 - now * 0.002 + strand * 2.6) * elapsed * 7;
        };
        const offsetA = offset(a);
        const offsetB = offset(b);
        ctx.beginPath();
        ctx.moveTo(a.x + nx * offsetA, a.y + ny * offsetA);
        ctx.lineTo(b.x + nx * offsetB, b.y + ny * offsetB);
        ctx.strokeStyle = `rgba(232,242,255,${(1 - age) ** 2 * (strand ? 0.23 : 0.5)})`;
        ctx.lineWidth = strand ? 0.6 : 1;
        ctx.shadowColor = "rgba(220,237,255,0.65)";
        ctx.shadowBlur = 5;
        ctx.stroke();
      }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const particle = particles[i];
      const elapsed = now - particle.time;
      if (elapsed >= particle.life) {
        particles.splice(i, 1);
        continue;
      }
      const fade = (1 - elapsed / particle.life) ** 1.5;
      const shimmer = 0.65 + 0.35 * Math.sin(elapsed * 0.018 + particle.phase);
      const px = particle.x + particle.vx * elapsed / 1000;
      const py = particle.y + particle.vy * elapsed / 1000;
      const radius = particle.size * (0.6 + fade * 0.4);
      ctx.fillStyle = `rgba(245,249,255,${fade * shimmer})`;
      ctx.shadowColor = "rgba(226,240,255,0.9)";
      ctx.shadowBlur = particle.star ? 8 : 4;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();
      if (particle.star) {
        ctx.strokeStyle = `rgba(245,249,255,${fade * shimmer * 0.7})`;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(px - radius * 3, py);
        ctx.lineTo(px + radius * 3, py);
        ctx.moveTo(px, py - radius * 3);
        ctx.lineTo(px, py + radius * 3);
        ctx.stroke();
      }
    }
  }

  function drawButterfly() {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const size = 0.83 * 2 / 3;
    ctx.scale(size, size);
    // A fine dark edge keeps the luminous wings visible on light backgrounds.
    ctx.shadowColor = "rgba(12,24,35,0.6)";
    ctx.shadowBlur = 3;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.fillStyle = "#fff";
      ctx.fill(upperWing);
      ctx.fill(lowerWing);
      ctx.restore();
    }
    ctx.shadowColor = "rgba(235,246,255,0.8)";
    ctx.shadowBlur = 5;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(0, 7);
    ctx.stroke();
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.quadraticCurveTo(-1, -8, -4, -9);
    ctx.moveTo(0, -4);
    ctx.quadraticCurveTo(1, -8, 4, -9);
    ctx.stroke();
    ctx.restore();
  }

  function draw(now) {
    frame = 0;
    if (!visible) return;
    const elapsed = Math.min(now - (lastFrame || now), 50);
    lastFrame = now;
    const turn = Math.atan2(Math.sin(heading - angle), Math.cos(heading - angle));
    angle += turn * (1 - Math.exp(-elapsed / 110));
    ctx.clearRect(0, 0, width, height);
    drawTrail(now);
    drawButterfly();
    frame = requestAnimationFrame(draw);
  }

  // Keep the cursor above native modal dialogs as well as ordinary page content.
  function positionLayer() {
    const dialogs = [...document.querySelectorAll("dialog:modal")];
    const parent = document.fullscreenElement || dialogs.at(-1) || document.body;
    if (canvas.parentElement !== parent) parent.append(canvas);
  }

  resize();
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse") clear();
  }, { passive: true });
  document.addEventListener("pointerout", (event) => {
    if (!event.relatedTarget) clear();
  });
  window.addEventListener("blur", clear);
  window.addEventListener("pagehide", clear);
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clear();
  });
  document.addEventListener("fullscreenchange", positionLayer);
  motion.addEventListener("change", clear);
  finePointer.addEventListener("change", clear);
  new MutationObserver(positionLayer).observe(document.body, {
    subtree: true,
    attributes: true,
    attributeFilter: ["open"],
  });
}
