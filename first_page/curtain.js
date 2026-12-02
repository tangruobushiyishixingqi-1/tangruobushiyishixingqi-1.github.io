export function createCurtainOverlay(root) {
  const canvas = document.createElement("canvas");
  canvas.className = "curtain-overlay";
  canvas.setAttribute("aria-hidden", "true");
  const context = canvas.getContext("2d");
  if (!context) return { dispose() {} };
  root.append(canvas);

  const opacity = 0.12;
  const duration = 22;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  let width = 1;
  let height = 1;
  let elapsed = 0;
  let previous = null;
  let frame = 0;
  let disposed = false;

  function surface(u, v, time) {
    const loose = v ** 1.8;
    const phase = u * Math.PI * 6 + .3 * loose * Math.sin(v * 4 - time);
    const breeze = loose * (.055 * Math.sin(time - v * .9)
      + .025 * Math.sin(time * 2 - v * 2 + u * 2));
    const hem = .956 + .027 * Math.cos(u * Math.PI * 6 + .6)
      + .012 * Math.sin(u * Math.PI * 2);
    return {
      x: width * (-.045 + u * .94 + .014 * Math.sin(phase) + breeze),
      y: height * (-.018 + v * hem + .014 * loose * Math.sin(time + u * 6)),
      light: Math.pow((Math.cos(phase) + 1) * .5, 3)
    };
  }

  function draw() {
    const time = elapsed / duration * Math.PI * 2;
    context.clearRect(0, 0, width, height);

    function traceMaterialLine(fixed, vertical, reverse = false) {
      for (let step = 0; step <= 48; step++) {
        const fraction = reverse ? 1 - step / 48 : step / 48;
        const point = vertical ? surface(fixed, fraction, time) : surface(fraction, fixed, time);
        context.lineTo(point.x, point.y);
      }
    }

    context.save();
    context.beginPath();
    const corner = surface(0, 0, time);
    context.moveTo(corner.x, corner.y);
    traceMaterialLine(0, false);
    traceMaterialLine(1, true);
    traceMaterialLine(1, false, true);
    traceMaterialLine(0, true, true);
    context.closePath();
    context.clip();

    const columns = 144;
    for (let column = 0; column < columns; column++) {
      const u0 = column / columns;
      const u1 = (column + 1) / columns;
      const middle = (u0 + u1) / 2;
      const glow = context.createLinearGradient(0, 0, 0, height);
      for (const fraction of [0, .4, .75, 1]) {
        const light = surface(middle, fraction, time).light;
        glow.addColorStop(fraction, `rgba(255,255,255,${opacity * (.16 + light * 1.3)})`);
      }
      context.fillStyle = glow;
      context.beginPath();
      const start = surface(u0, 0, time);
      context.moveTo(start.x, start.y);
      traceMaterialLine(u0, true);
      traceMaterialLine(u1, true, true);
      context.closePath();
      context.fill();
    }

    context.lineWidth = .45;
    const warpThreads = Math.ceil(width / 1.8);
    for (let thread = 0; thread <= warpThreads; thread++) {
      const u = thread / warpThreads;
      const highlight = surface(u, .5, time).light;
      context.strokeStyle = `rgba(255,255,255,${opacity * (.06 + highlight * .2)})`;
      context.beginPath();
      const start = surface(u, 0, time);
      context.moveTo(start.x, start.y);
      traceMaterialLine(u, true);
      context.stroke();
    }
    const weftThreads = Math.ceil(height / 2.8);
    context.strokeStyle = `rgba(255,255,255,${opacity * .065})`;
    context.lineWidth = .4;
    for (let thread = 0; thread <= weftThreads; thread++) {
      const v = thread / weftThreads;
      context.beginPath();
      const start = surface(0, v, time);
      context.moveTo(start.x, start.y);
      traceMaterialLine(v, false);
      context.stroke();
    }

    context.strokeStyle = `rgba(255,255,255,${opacity * .8})`;
    context.lineWidth = 1;
    context.beginPath();
    const hemStart = surface(0, 1, time);
    context.moveTo(hemStart.x, hemStart.y);
    traceMaterialLine(1, false);
    context.stroke();
    context.strokeStyle = `rgba(255,255,255,${opacity * .3})`;
    context.lineWidth = .6;
    context.beginPath();
    const edgeStart = surface(1, 0, time);
    context.moveTo(edgeStart.x, edgeStart.y);
    traceMaterialLine(1, true);
    context.stroke();
    context.restore();
  }

  function stopAnimation() {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = null;
  }

  function tick(now) {
    frame = 0;
    if (disposed || document.hidden || reducedMotion.matches) {
      previous = null;
      return;
    }
    if (previous === null) previous = now;
    if (now - previous >= 1000 / 30) {
      elapsed += Math.min((now - previous) / 1000, .1);
      previous = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function syncAnimation() {
    stopAnimation();
    if (!disposed && !document.hidden && !reducedMotion.matches) {
      frame = requestAnimationFrame(tick);
    }
  }

  function resize() {
    if (disposed) return;
    const bounds = canvas.getBoundingClientRect();
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  document.addEventListener("visibilitychange", syncAnimation, { signal: events.signal });
  reducedMotion.addEventListener("change", syncAnimation, { signal: events.signal });
  window.addEventListener("pagehide", stopAnimation, { signal: events.signal });
  window.addEventListener("pageshow", syncAnimation, { signal: events.signal });
  resize();
  syncAnimation();

  return {
    dispose() {
      disposed = true;
      stopAnimation();
      observer.disconnect();
      events.abort();
      canvas.remove();
    }
  };
}
