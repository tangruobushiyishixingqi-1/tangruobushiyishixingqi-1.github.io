import config from "./project.config.js";

const list = document.querySelector(".project-list");
const dialog = document.querySelector(".project-dialog");
const title = document.querySelector("#project-title");
const intro = document.querySelector("#project-intro");
const number = document.querySelector(".project-number");
const links = document.querySelector(".project-links");
const dialogOrb = document.querySelector(".dialog-orb");
const collapseScreen = document.querySelector(".collapse-screen");
const collapseCanvas = document.querySelector(".collapse-canvas");
const namespace = "http://www.w3.org/2000/svg";
let transition = null;
let activeExplosionColor = "#C69955";
const collapseSprites = new Map();

// 前七颗的位置与设计图对应；增加项目后按三列分布。
const positions = [
  { x: 19.7, y: 28.2, size: 7.2 },
  { x: 56.1, y: 32.0, size: 4.8 },
  { x: 21.3, y: 52.2, size: 7.4 },
  { x: 42.5, y: 52.0, size: 7.8 },
  { x: 68.1, y: 52.0, size: 6.0 },
  { x: 17.8, y: 74.0, size: 7.0 },
  { x: 54.5, y: 81.0, size: 7.1 }
];

function setPlanetAppearance(element, index) {
  const sprite = index % 7;
  element.style.setProperty("--sprite-x", `${(sprite % 4) * 100 / 3}%`);
  element.style.setProperty("--sprite-y", sprite < 4 ? "0%" : "100%");
}

function getProjectUrl(url) {
  if (typeof url !== "string" || !url.trim()) return null;
  try {
    const parsed = new URL(url, window.location.href);
    return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : null;
  } catch {
    return null;
  }
}

const clamp = value => Math.max(0, Math.min(1, value));
function smoothstep(start, end, value) {
  const t = clamp((value - start) / (end - start));
  return t * t * (3 - 2 * t);
}

function getExplosionPalette(color) {
  const key = typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color)
    ? color.toUpperCase() : "#C69955";
  const base = [1, 3, 5].map(offset => parseInt(key.slice(offset, offset + 2), 16));
  const tint = amount => base.map(channel => Math.round(channel + (255 - channel) * amount));
  const shade = amount => base.map(channel => Math.round(channel * amount));
  return {
    key,
    stars: [base, tint(0.74), tint(0.36)],
    clouds: [shade(0.48), shade(0.92), tint(0.28)],
    background: shade(0.035).join(","),
    flash: tint(0.36).join(",")
  };
}

function createCollapseSprites(palette) {
  if (collapseSprites.has(palette.key)) return collapseSprites.get(palette.key);
  const glow = (red, green, blue) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const context = canvas.getContext("2d");
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.08, `rgba(${red},${green},${blue},0.95)`);
    gradient.addColorStop(0.24, `rgba(${red},${green},${blue},0.4)`);
    gradient.addColorStop(0.65, `rgba(${red},${green},${blue},0.055)`);
    gradient.addColorStop(1, `rgba(${red},${green},${blue},0)`);
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
    return canvas;
  };
  const cloud = (red, green, blue) => {
    const canvas = document.createElement("canvas");
    const size = 192;
    canvas.width = canvas.height = size;
    const context = canvas.getContext("2d");
    const pixels = context.createImageData(size, size);
    const hash = (x, y) => {
      let value = Math.imul(x, 374761393) + Math.imul(y, 668265263);
      value = Math.imul(value ^ (value >>> 13), 1274126177);
      return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
    };
    const noise = (x, y) => {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      const fx = x - ix;
      const fy = y - iy;
      const sx = fx * fx * (3 - 2 * fx);
      const sy = fy * fy * (3 - 2 * fy);
      const a = hash(ix, iy) * (1 - sx) + hash(ix + 1, iy) * sx;
      const b = hash(ix, iy + 1) * (1 - sx) + hash(ix + 1, iy + 1) * sx;
      return a * (1 - sy) + b * sy;
    };
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const radius = Math.hypot((x - size / 2) / (size / 2), (y - size / 2) / (size / 2));
        let turbulence = 0;
        let amplitude = 0.55;
        let frequency = 4.5;
        for (let octave = 0; octave < 5; octave++) {
          turbulence += noise(x / size * frequency + red, y / size * frequency + blue) * amplitude;
          frequency *= 2.03;
          amplitude *= 0.5;
        }
        const offset = (y * size + x) * 4;
        pixels.data[offset] = red;
        pixels.data[offset + 1] = green;
        pixels.data[offset + 2] = blue;
        pixels.data[offset + 3] = Math.pow(Math.max(0, 1 - radius), 1.4)
          * Math.pow(clamp((turbulence - 0.24) * 2.1), 1.3) * 220;
      }
    }
    context.putImageData(pixels, 0, 0);
    return canvas;
  };
  const sprites = {
    stars: palette.stars.map(color => glow(...color)),
    clouds: palette.clouds.map(color => cloud(...color))
  };
  collapseSprites.set(palette.key, sprites);
  return sprites;
}

function createCollapseAudio() {
  const sound = config.explosionSound;
  if (typeof sound?.src !== "string" || !sound.src.trim()) return null;
  try {
    const audio = new Audio();
    const volume = Number(sound.volume ?? 1);
    audio.preload = "auto";
    audio.volume = Number.isFinite(volume) ? clamp(volume) : 1;
    audio.src = sound.src;
    return audio;
  } catch {
    return null;
  }
}

const collapseAudio = createCollapseAudio();
let collapseAudioContext = null;

function resumeCollapseAudioGain() {
  const volume = Number(config.explosionSound?.volume ?? 1);
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!collapseAudio || !AudioContext || !Number.isFinite(volume) || volume <= 1) return;
  try {
    // 在点击触发时创建，并复用增益节点，突破原生音量 1 的上限。
    if (!collapseAudioContext) {
      const context = new AudioContext();
      const gain = context.createGain();
      gain.gain.value = volume;
      gain.connect(context.destination);
      context.createMediaElementSource(collapseAudio).connect(gain);
      collapseAudioContext = context;
    }
    if (collapseAudioContext.state === "suspended") {
      collapseAudioContext.resume()?.catch(() => {});
    }
  } catch {
    // 不支持增益时仍尝试原生音频播放。
  }
}

function setCollapseSoundPlaying(playing) {
  if (!collapseAudio) return;
  try {
    if (!playing) collapseAudio.pause();
    collapseAudio.currentTime = 0;
    if (playing) {
      resumeCollapseAudioGain();
      collapseAudio.play()?.catch(() => {});
    }
  } catch {
    // 音效加载或播放失败不影响动画与详情跳转。
  }
}

// 原生 Canvas 绘制聚光、冲击环和具有景深的星云粒子，不依赖视频或外部库。
function playFullscreenCollapse(current) {
  const context = collapseCanvas.getContext("2d");
  if (!context) return Promise.resolve(true);
  const source = dialogOrb.getBoundingClientRect();
  const origin = {
    x: (source.left + source.width / 2) / window.innerWidth,
    y: (source.top + source.height / 2) / window.innerHeight
  };
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = reducedMotion ? 160 : 2400;
  const palette = getExplosionPalette(current.color);
  const sprites = reducedMotion ? null : createCollapseSprites(palette);
  const starColors = palette.stars.map(color => `rgb(${color.join(",")})`);
  let seed = 7319;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const compact = window.innerWidth < 700;
  const particles = Array.from({ length: reducedMotion ? 0 : compact ? 850 : 1700 }, (_, index) => ({
    angle: random() * Math.PI * 2,
    radius: Math.pow(random(), index % 4 === 0 ? 1.8 : 0.58),
    squash: index % 3 ? 0.3 + random() * 0.38 : 0.65 + random() * 0.7,
    depth: 0.75 + random() * 0.7,
    delay: random() * 0.2,
    spin: (random() - 0.5) * 0.28,
    size: 0.4 + Math.pow(random(), 3) * 2.2,
    color: index % 11 === 0 ? 2 : index % 3 === 0 ? 1 : 0,
    alpha: 0.35 + random() * 0.65
  }));
  const clouds = Array.from({ length: reducedMotion ? 0 : compact ? 30 : 54 }, (_, index) => ({
    angle: random() * Math.PI * 2,
    radius: Math.pow(random(), 0.65) * 0.67,
    size: 0.1 + random() * 0.2,
    squash: 0.4 + random() * 0.6,
    color: index % 3,
    alpha: 0.35 + random() * 0.5
  }));

  return new Promise(resolve => {
    const listeners = new AbortController();
    let frame = 0;
    let finished = false;
    let width, height, diagonal, shortSide;
    const resize = () => {
      const bounds = collapseCanvas.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      diagonal = Math.hypot(width, height);
      shortSide = Math.min(width, height);
      const ratio = Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 1.25);
      collapseCanvas.width = Math.round(width * ratio);
      collapseCanvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const finish = completed => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(frame);
      listeners.abort();
      setCollapseSoundPlaying(false);
      current.cancel = null;
      resolve(completed);
    };
    current.cancel = () => finish(false);
    const glow = (sprite, x, y, w, h, opacity) => {
      context.globalAlpha = clamp(opacity);
      context.drawImage(sprite, x - w / 2, y - h / 2, w, h);
    };
    const project = (particle, time) => {
      const age = Math.max(0, time - 0.48 - particle.delay);
      const spread = Math.pow(clamp(age / 0.96), 0.64) * (1 + Math.max(0, age - 0.96) * 0.15);
      const radius = diagonal * (0.008 + particle.radius * 0.69) * spread * particle.depth;
      const angle = particle.angle + age * particle.spin;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius * particle.squash;
      return { x: x * 0.969 + y * 0.247, y: y * 0.969 - x * 0.247, age };
    };

    try {
      collapseScreen.showModal();
      document.body.classList.add("is-entering-details");
      resize();
      window.addEventListener("resize", resize, { signal: listeners.signal });
      const started = performance.now();
      if (!reducedMotion) setCollapseSoundPlaying(true);
      const render = now => {
        if (finished) return;
        try {
          const elapsed = now - started;
          const time = Math.min(elapsed, duration) / 1000;
          context.globalCompositeOperation = "source-over";
          context.globalAlpha = 1;
          context.clearRect(0, 0, width, height);
          if (reducedMotion) {
            context.fillStyle = `rgba(${palette.background},${clamp(elapsed / duration)})`;
            context.fillRect(0, 0, width, height);
          } else {
            const gather = smoothstep(0, 0.42, time);
            const spread = Math.pow(smoothstep(0.48, 1.55, time), 0.7);
            const flash = Math.exp(-Math.pow((time - 0.59) / 0.105, 2));
            const fade = smoothstep(2.03, 2.4, time);
            const cx = width * (origin.x + (0.5 - origin.x) * gather);
            const cy = height * (origin.y + (0.5 - origin.y) * gather);
            context.fillStyle = `rgba(${palette.background},${smoothstep(0, 0.18, time)})`;
            context.fillRect(0, 0, width, height);
            context.globalCompositeOperation = "lighter";

            // 云雾随冲击波展开，使用当前星球的主题色。
            const cloudOpacity = smoothstep(0.48, 1.05, time);
            for (const cloud of clouds) {
              const angle = cloud.angle + time * 0.05;
              const radius = cloud.radius * diagonal * spread;
              const x = Math.cos(angle) * radius;
              const y = Math.sin(angle) * radius * cloud.squash;
              const size = diagonal * cloud.size * (0.35 + spread * 0.85);
              glow(sprites.clouds[cloud.color], cx + x * 0.969 + y * 0.247,
                cy + y * 0.969 - x * 0.247, size, size, cloudOpacity * cloud.alpha * 1.2);
            }

            // 爆发前，尘埃由四周汇聚至光点。
            if (time < 0.57) {
              const inward = Math.pow(1 - gather, 1.7);
              for (let index = 0; index < 85; index++) {
                const particle = particles[index];
                const radius = shortSide * (0.06 + particle.radius * 0.4) * inward;
                glow(sprites.stars[0], cx + Math.cos(particle.angle) * radius,
                  cy + Math.sin(particle.angle) * radius, 5, 5, gather * 0.65);
              }
            }

            // 倾斜的椭圆冲击环，向视口边缘快速扩散。
            for (let index = 0; index < 2; index++) {
              const progress = (time - 0.51 - index * 0.1) / 1.15;
              if (progress <= 0 || progress >= 1) continue;
              const opacity = Math.pow(Math.sin(progress * Math.PI), 0.8);
              const radius = diagonal * (0.035 + Math.pow(progress, 0.72) * 0.78);
              context.save();
              context.translate(cx, cy);
              context.rotate(-0.28 + index * 0.07);
              context.globalAlpha = opacity * 0.78;
              context.strokeStyle = starColors[index === 1 ? 1 : 0];
              context.lineWidth = 0.7 + (1 - progress) * 2;
              context.shadowColor = starColors[0];
              context.shadowBlur = 16;
              context.beginPath();
              for (let point = 0; point <= 180; point++) {
                const angle = point / 180 * Math.PI * 2;
                const ripple = 1 + Math.sin(angle * 31 + time * 9) * 0.005
                  + Math.sin(angle * 53 - time * 7) * 0.003;
                const x = Math.cos(angle) * radius * ripple;
                const y = Math.sin(angle) * radius * (0.3 + index * 0.14) * ripple;
                if (point === 0) context.moveTo(x, y);
                else context.lineTo(x, y);
              }
              context.closePath();
              context.stroke();
              context.shadowBlur = 0;
              for (let point = 0; point < 60; point++) {
                const angle = point / 60 * Math.PI * 2 + time * 0.2;
                glow(sprites.stars[1], Math.cos(angle) * radius,
                  Math.sin(angle) * radius * (0.3 + index * 0.14), 8, 8, opacity * 0.75);
              }
              context.restore();
            }

            // 带透视和运动拖尾的主题色星屑与浅色高光。
            for (const particle of particles) {
              const position = project(particle, time);
              if (position.age <= 0) continue;
              const x = cx + position.x;
              const y = cy + position.y;
              if (x < -35 || x > width + 35 || y < -35 || y > height + 35) continue;
              const previous = project(particle, time - 0.035);
              const opacity = clamp(position.age / 0.13) * particle.alpha;
              context.globalAlpha = opacity;
              context.strokeStyle = starColors[particle.color];
              context.lineWidth = particle.size * 0.65;
              context.beginPath();
              context.moveTo(cx + previous.x, cy + previous.y);
              context.lineTo(x, y);
              context.stroke();
              const size = 3 + particle.size * 3;
              glow(sprites.stars[particle.color], x, y, size, size, opacity);
            }

            // 中心爆闪与横向镜头光晕。
            const core = shortSide * (0.025 + flash * 1.12 + spread * 0.32);
            glow(sprites.stars[0], cx, cy, core * 2.2, core * 1.5, 0.6 + flash * 0.4);
            glow(sprites.stars[1], cx, cy, core, core, 0.65 + flash * 0.35);
            glow(sprites.stars[0], cx, cy, width * (0.55 + flash * 0.45),
              6 + gather * 5 + flash * 22, (0.28 + flash * 0.65) * (1 - spread * 0.55));
            context.globalCompositeOperation = "source-over";
            context.globalAlpha = 1;
            context.fillStyle = `rgba(${palette.flash},${flash * 0.23})`;
            context.fillRect(0, 0, width, height);
            context.fillStyle = `rgba(${palette.background},${fade})`;
            context.fillRect(0, 0, width, height);
          }
          if (elapsed >= duration) finish(true);
          else frame = requestAnimationFrame(render);
        } catch (error) {
          console.error("全屏转场绘制失败：", error);
          finish(true);
        }
      };
      render(started);
    } catch (error) {
      console.error("全屏转场初始化失败：", error);
      finish(true);
    }
  });
}

function resetCollapse() {
  const previous = transition;
  transition = null;
  previous?.cancel?.();
  if (collapseScreen.open) collapseScreen.close();
  document.body.classList.remove("is-entering-details");
  dialog.removeAttribute("aria-busy");
  links.querySelectorAll("a").forEach(link => link.removeAttribute("aria-disabled"));
}

function showProject(project, index) {
  resetCollapse();
  activeExplosionColor = getExplosionPalette(project.explosionColor).key;
  number.textContent = `项目 ${String(index + 1).padStart(2, "0")}`;
  title.textContent = project.name || `项目 ${index + 1}`;
  intro.textContent = project.intro || "项目介绍即将补充。";
  setPlanetAppearance(dialogOrb, index);
  const entries = Array.isArray(project.links)
    ? project.links
    : [{ label: project.linkLabel || "查看详情", url: project.url }];
  links.replaceChildren();
  if (project.showDetails === true) {
    entries.forEach(entry => {
      const url = getProjectUrl(entry.url);
      if (!url) return;
      const link = document.createElement("a");
      link.className = "project-link";
      link.href = url;
      link.textContent = `${entry.label || "查看详情"} ↗`;
      links.append(link);
    });
  }
  links.hidden = !links.childElementCount;
  dialog.showModal();
}

links.addEventListener("click", async event => {
  const link = event.target.closest("a.project-link");
  if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (transition) return;
  const configuredProbability = Number(config.explosionProbability ?? 1 / 2);
  const probability = Number.isFinite(configuredProbability) ? clamp(configuredProbability) : 1 / 2;
  // 每次详情点击独立抽取一次；未抽中时直接进入详情。
  if (Math.random() >= probability) {
    window.location.assign(link.href);
    return;
  }
  const current = { url: link.href, color: activeExplosionColor };
  transition = current;
  dialog.setAttribute("aria-busy", "true");
  links.querySelectorAll("a").forEach(anchor => anchor.setAttribute("aria-disabled", "true"));
  let navigating = false;
  try {
    const completed = await playFullscreenCollapse(current);
    if (completed && transition === current && dialog.open) {
      window.location.assign(current.url);
      navigating = true;
    }
  } finally {
    if (!navigating && transition === current) resetCollapse();
  }
});

dialog.addEventListener("close", resetCollapse);
// Escape 可以在转场期间取消跳转。
dialog.addEventListener("cancel", resetCollapse);
collapseScreen.addEventListener("cancel", event => {
  event.preventDefault();
  resetCollapse();
});
collapseScreen.addEventListener("close", () => {
  if (!collapseScreen.open && transition) resetCollapse();
});
// 在原生 dialog 的关闭操作前处理，避免一次 Escape 同时关闭两个弹窗。
window.addEventListener("keydown", event => {
  if (event.key !== "Escape" || !collapseScreen.open) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  resetCollapse();
}, { capture: true });
window.addEventListener("pageshow", event => {
  if (event.persisted) resetCollapse();
});

const projects = Array.isArray(config.projects) ? config.projects : [];
const requestedCount = Number(config.displayCount ?? projects.length);
const count = Number.isFinite(requestedCount)
  ? Math.min(projects.length, Math.max(0, Math.floor(requestedCount)))
  : projects.length;
const visibleProjects = projects.slice(0, count);

visibleProjects.forEach((project, index) => {
  const position = count <= positions.length ? positions[index] : {
    x: 16 + (index % 3) * 25,
    y: 30 + Math.floor(index / 3) * (55 / Math.max(1, Math.ceil(count / 3) - 1)),
    size: 6.5
  };
  const item = document.createElement("li");
  item.className = "project-item";
  item.dataset.projectId = project.id || `project-${index + 1}`;
  item.style.setProperty("--x", `${position.x}%`);
  item.style.setProperty("--y", `${position.y}%`);
  item.style.setProperty("--size", `${position.size}vw`);

  const button = document.createElement("button");
  button.type = "button";
  button.className = "project-trigger";
  button.setAttribute("aria-haspopup", "dialog");
  button.setAttribute("aria-controls", "project-details");

  const planet = document.createElement("span");
  planet.className = "planet-art";
  planet.setAttribute("aria-hidden", "true");
  setPlanetAppearance(planet, index);

  const leader = document.createElementNS(namespace, "svg");
  leader.setAttribute("class", "project-leader");
  leader.setAttribute("viewBox", "0 0 48 45");
  leader.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(namespace, "path");
  path.setAttribute("d", "M 10 35 L 33 7 L 48 7");
  const dot = document.createElementNS(namespace, "circle");
  dot.setAttribute("cx", "10");
  dot.setAttribute("cy", "35");
  dot.setAttribute("r", "1.7");
  leader.append(path, dot);

  const label = document.createElement("span");
  label.className = "project-label";
  label.textContent = project.name || `项目 ${index + 1}`;
  button.append(planet, leader, label);
  button.addEventListener("click", () => showProject(project, index));
  item.append(button);
  list.append(item);
});

dialog.id = "project-details";
document.querySelector(".empty-message").hidden = count > 0;

// 原生 dialog 支持 Escape、焦点限制和关闭后返回触发按钮。
dialog.addEventListener("click", event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right
    || event.clientY < bounds.top || event.clientY > bounds.bottom) {
    dialog.close();
  }
});

function openProjectFromReturn() {
  if (dialog.open) return;
  const projectId = window.location.hash.slice(1);
  let index = visibleProjects.findIndex(project => project.id === projectId);
  if (!projectId && document.referrer) {
    try {
      const referrer = new URL(document.referrer);
      if (referrer.origin === window.location.origin) {
        index = visibleProjects.findIndex(project => {
          const entries = Array.isArray(project.links) ? project.links : [{ url: project.url }];
          return entries.some(entry => {
            const url = getProjectUrl(entry.url);
            if (!url) return false;
            const target = new URL(url);
            return target.origin === referrer.origin && target.pathname === referrer.pathname;
          });
        });
      }
    } catch {
      // 无法解析来源时，保持项目列表页。
    }
  }
  if (index >= 0) showProject(visibleProjects[index], index);
}

window.addEventListener("hashchange", openProjectFromReturn);
window.addEventListener("pageshow", openProjectFromReturn);
openProjectFromReturn();
