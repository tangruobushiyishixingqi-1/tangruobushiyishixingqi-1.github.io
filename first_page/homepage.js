import config from "./homepage.config.js";
import { pianoKeys } from "./piano-keys.js";
import { createPianoAudio } from "./piano-audio.js?v=disc-mute-1";
import { pianoScore, compileScore } from "./piano-score.js";
import { createCurtainOverlay } from "./curtain.js";

function createScorePlayback(audio, entries, signal) {
  const score = compileScore({ ...pianoScore, tempo: pianoScore.tempo * 0.8 });
  const toggle = document.querySelector("#piano-playback-toggle");
  const status = document.querySelector("#piano-playback-status");
  const byMidi = new Map(entries.map(entry => [entry.key.midi, entry]));
  const scheduledVoices = new Set();
  let state = "stopped";
  let requested = false;
  let generation = 0;
  let timer;
  let frame;
  let highlighted;

  function updateControl() {
    toggle.dataset.state = state;
    toggle.setAttribute("aria-pressed", String(state === "playing"));
    const action = state === "playing" ? "停止音乐" : "播放音乐";
    toggle.setAttribute("aria-label", action);
    toggle.title = action;
    status.textContent = {
      waiting: "首次点击页面后开始演奏",
      playing: "正在演奏右手 · 第 1 页",
      stopped: "已停止",
      ended: "第 1 页演奏完毕",
      error: "无法播放，请点击重试"
    }[state];
  }

  function setState(next) {
    state = next;
    updateControl();
  }

  function highlight(midi) {
    const entry = byMidi.get(midi);
    if (entry === highlighted) return;
    if (highlighted) {
      highlighted.region.classList.remove("is-score-playing");
      highlighted.label.classList.remove("is-score-playing");
    }
    highlighted = entry;
    if (entry) {
      entry.region.classList.add("is-score-playing");
      entry.label.classList.add("is-score-playing");
    }
  }

  function stop(next = "stopped") {
    requested = false;
    generation++;
    clearInterval(timer);
    cancelAnimationFrame(frame);
    for (const release of scheduledVoices) release.cancel();
    scheduledVoices.clear();
    highlight(undefined);
    setState(next);
  }

  async function start() {
    if (state === "playing") return;
    const token = ++generation;
    requested = true;
    setState("waiting");
    try {
      // 若自动播放被拦截，resume 会等待真实点击；旧请求用 token 取消。
      await audio.unlock();
      if (!requested || token !== generation) return;
      if (document.hidden) { stop(); return; }
      setState("playing");
      const startedAt = audio.currentTime + 0.12;
      let nextNote = 0;
      let visualNote = 0;

      function schedule() {
        if (!requested || token !== generation) return;
        if (audio.state !== "running") { stop(); return; }
        const elapsed = audio.currentTime - startedAt;
        try {
          // 提前 180ms 调度至音频时钟，定时器的轻微延迟不改变音符节拍。
          while (nextNote < score.notes.length && score.notes[nextNote].at <= elapsed + 0.18) {
            const note = score.notes[nextNote++];
            if (note.at + note.duration <= elapsed) continue;
            scheduledVoices.add(audio.noteOn(note.midi, 0.85, {
              when: startedAt + note.at,
              holdSeconds: note.duration * 0.92
            }));
          }
          if (elapsed >= score.duration + 0.5) stop("ended");
        } catch (error) {
          stop("error");
          console.error("乐谱演奏失败：", error);
        }
      }

      function paint() {
        if (!requested || token !== generation) return;
        const elapsed = audio.currentTime - startedAt;
        while (visualNote + 1 < score.notes.length && score.notes[visualNote + 1].at <= elapsed) visualNote++;
        const note = score.notes[visualNote];
        highlight(elapsed >= note.at && elapsed < note.at + note.duration * 0.92 ? note.midi : undefined);
        frame = requestAnimationFrame(paint);
      }

      schedule();
      if (requested && token === generation) {
        timer = setInterval(schedule, 25);
        frame = requestAnimationFrame(paint);
      }
    } catch (error) {
      if (token !== generation) return;
      stop("error");
      console.error("乐谱音频未能启动：", error);
    }
  }

  toggle.addEventListener("click", () => {
    if (state === "playing") {
      stop();
    } else {
      audio.setMuted(false);
      void start();
    }
  }, { signal });

  function activate(event) {
    if (!requested || state !== "waiting" || event.repeat) return;
    if (event.target.closest?.("#piano-playback-toggle")) return;
    void start();
  }
  document.addEventListener("pointerdown", activate, { capture: true, signal });
  document.addEventListener("keydown", activate, { capture: true, signal });
  void start();
  return { stop };
}

function renderPianoKeys(piano, keys) {
  const audio = createPianoAudio();
  const bgmAudio = createPianoAudio({ volume: 0.32 }); // BGM 音量
  const events = new AbortController();
  const inputs = new Map();
  const soundingKeys = new Map();
  const namespace = "http://www.w3.org/2000/svg";
  const map = piano.querySelector(".piano-key-map");
  const labels = piano.querySelector(".piano-key-labels");
  const regions = document.createElementNS(namespace, "g");
  const leaders = document.createElementNS(namespace, "g");
  leaders.setAttribute("class", "piano-key-leaders");
  labels.replaceChildren();

  const entries = keys.map((key, index) => {
    const color = key.type === "white" ? "#ffffff" : "#000000";
    const region = document.createElementNS(namespace, "g");
    region.setAttribute("class", `piano-key-region piano-key-${key.type}`);
    region.setAttribute("data-key-id", key.id);
    region.style.setProperty("--key-color", color);

    const title = document.createElementNS(namespace, "title");
    title.textContent = `${key.type === "white" ? "白键" : "黑键"} ${key.label.slice(1)} · ${key.note}${key.caption ? ` · ${key.caption}` : ""}`;
    region.setAttribute("role", key.href ? "link" : "button");
    region.setAttribute("tabindex", "0");
    region.setAttribute("aria-label", title.textContent);
    if (!key.href) region.setAttribute("aria-pressed", "false");
    region.dataset.note = key.note;
    region.dataset.midi = String(key.midi);
    region.append(title);

    for (const points of key.polygons) {
      const polygon = document.createElementNS(namespace, "polygon");
      polygon.setAttribute("class", "piano-key-shape");
      polygon.setAttribute("points", points.map(([x, y]) => `${x * 1000},${y * 1000}`).join(" "));
      region.append(polygon);
    }

    if (key.caption) {
      const caption = document.createElementNS(namespace, "text");
      caption.setAttribute("class", "piano-key-caption");
      caption.setAttribute("x", String(key.center[0] * 1000));
      caption.setAttribute("y", String(key.center[1] * 1000));
      caption.setAttribute("text-anchor", "middle");
      caption.setAttribute("dominant-baseline", "central");
      caption.setAttribute("aria-hidden", "true");
      caption.textContent = key.caption;
      region.append(caption);
    }
    regions.append(region);

    const leader = document.createElementNS(namespace, "line");
    leader.setAttribute("x2", String(key.center[0] * 1000));
    leader.setAttribute("y2", String(key.center[1] * 1000));
    leader.style.stroke = color;
    leaders.append(leader);

    const label = document.createElement("span");
    label.className = "piano-key-label";
    label.textContent = key.label;
    label.title = title.textContent;
    label.dataset.keyId = key.id;
    label.style.setProperty("--key-color", color);
    labels.append(label);
    const entry = { key, label, leader, region };
    if (key.href) {
      region.addEventListener("click", () => {
        window.location.assign(key.href);
      }, { signal: events.signal });
    }
    region.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      region.setPointerCapture(event.pointerId);
      startInput(`pointer:${event.pointerId}`, entry);
    }, { signal: events.signal });
    region.addEventListener("lostpointercapture", (event) => {
      endInput(`pointer:${event.pointerId}`);
    }, { signal: events.signal });
    region.addEventListener("keydown", (event) => {
      if (event.code !== "Space" && event.code !== "Enter") return;
      event.preventDefault();
      if (key.href && event.code === "Enter") {
        if (!event.repeat) window.location.assign(key.href);
        return;
      }
      if (!event.repeat) startInput(`keyboard:${event.code}`, entry);
    }, { signal: events.signal });
    return entry;
  });

  map.replaceChildren(leaders, regions);
  map.setAttribute("role", "group");
  map.setAttribute("aria-label", `可演奏钢琴：${keys.filter(key => key.type === "white").length} 个白键，${keys.filter(key => key.type === "black").length} 个黑键；W 为白键，B 为黑键，按住发声、松开衰减`);
  const scorePlayback = createScorePlayback(bgmAudio, entries, events.signal);

  function startInput(input, entry) {
    if (inputs.has(input)) return;
    let sounding = soundingKeys.get(entry.key.id);
    if (!sounding) {
      try {
        sounding = { release: audio.noteOn(entry.key.midi), count: 0 };
      } catch (error) {
        console.error("钢琴发声失败：", error);
        return;
      }
      soundingKeys.set(entry.key.id, sounding);
      entry.region.classList.add("is-playing");
      entry.label.classList.add("is-playing");
      if (!entry.key.href) entry.region.setAttribute("aria-pressed", "true");
    }
    sounding.count++;
    inputs.set(input, entry);
  }

  function endInput(input) {
    const entry = inputs.get(input);
    if (!entry) return;
    inputs.delete(input);
    const sounding = soundingKeys.get(entry.key.id);
    if (!sounding || --sounding.count) return;
    sounding.release();
    soundingKeys.delete(entry.key.id);
    entry.region.classList.remove("is-playing");
    entry.label.classList.remove("is-playing");
    if (!entry.key.href) entry.region.setAttribute("aria-pressed", "false");
  }

  function stopAllInputs() {
    scorePlayback.stop();
    for (const input of [...inputs.keys()]) endInput(input);
    audio.stopAll();
    bgmAudio.stopAll();
  }

  for (const type of ["pointerup", "pointercancel"]) {
    window.addEventListener(type, event => endInput(`pointer:${event.pointerId}`), {
      capture: true, signal: events.signal
    });
  }
  window.addEventListener("keyup", event => endInput(`keyboard:${event.code}`), {
    capture: true, signal: events.signal
  });
  window.addEventListener("blur", stopAllInputs, { signal: events.signal });
  window.addEventListener("pagehide", stopAllInputs, { signal: events.signal });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopAllInputs();
  }, { signal: events.signal });

  function layoutPianoLabels() {
    const width = piano.clientWidth;
    const height = piano.clientHeight;
    if (!width || !height) return;

    for (const type of ["white", "black"]) {
      const column = entries.filter(entry => entry.key.type === type)
        .sort((a, b) => a.key.center[1] - b.key.center[1]);
      const padding = Math.min(12, height / 2);
      const gap = Math.min(22, (height - padding * 2) / Math.max(column.length - 1, 1));
      const positions = [];

      for (let i = 0; i < column.length; i++) {
        positions[i] = Math.max(column[i].key.center[1] * height, i ? positions[i - 1] + gap : padding);
      }
      positions[positions.length - 1] = Math.min(positions.at(-1), height - padding);
      for (let i = positions.length - 2; i >= 0; i--) {
        positions[i] = Math.min(positions[i], positions[i + 1] - gap);
      }

      column.forEach(({ key, label, leader }, index) => {
        const margin = label.offsetWidth / 2 + 4;
        const x = Math.max(margin, Math.min(width - margin,
          (key.center[0] - (type === "white" ? 0.17 : 0.32)) * width));
        const y = positions[index];
        label.style.left = `${x / width * 100}%`;
        label.style.top = `${y / height * 100}%`;
        leader.setAttribute("x1", String(x / width * 1000));
        leader.setAttribute("y1", String(y / height * 1000));
      });
    }
  }

  return {
    layout: layoutPianoLabels,
    dispose() {
      events.abort();
      stopAllInputs();
      void audio.dispose();
      void bgmAudio.dispose();
    }
  };
}

function renderText(element, { text, fontSize, color }) {
  element.style.fontSize = `${fontSize}px`;
  element.style.color = color;

  const accessibleText = document.createElement("span");
  accessibleText.className = "sr-only";
  accessibleText.textContent = text;

  const characters = document.createElement("span");
  characters.className = "line-characters";
  characters.setAttribute("aria-hidden", "true");

  for (const character of Array.from(text)) {
    const span = document.createElement("span");
    span.className = "character";
    span.textContent = character;
    characters.append(span);
  }

  element.replaceChildren(accessibleText, characters);
}

export function renderHomepage(settings) {
  const root = document.querySelector("#homepage");
  const background = root.querySelector(".background-image");
  const piano = root.querySelector(".piano");
  const pianoImage = piano.querySelector(".piano-image");
  const textLines = root.querySelector(".text-lines");
  const name = root.querySelector(".name");
  const identity = root.querySelector(".identity");

  document.title = `${settings.name.text} · 个人主页`;
  root.setAttribute("aria-label", `${settings.name.text} 的个人主页`);
  renderText(name, settings.name);
  name.style.opacity = String(settings.name.opacity ?? 1);
  name.style.webkitTextStroke = `${settings.name.strokeWidth}px ${settings.name.strokeColor}`;
  renderText(identity, settings.identity);
  identity.style.webkitTextStroke = `${settings.identity.strokeWidth}px ${settings.identity.strokeColor}`;

  const personalNote = root.querySelector(".personal-note");
  const noteSettings = settings.personalNote;
  personalNote.replaceChildren(...(noteSettings?.paragraphs ?? []).map(text => {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    return paragraph;
  }));
  personalNote.hidden = !personalNote.childElementCount;
  personalNote.style.color = noteSettings?.color ?? "#fff4d1";
  personalNote.style.opacity = String(noteSettings?.opacity ?? 1);

  // 以配置文件地址为基准解析素材路径。
  const configUrl = new URL("./homepage.config.js", import.meta.url);
  background.src = new URL(settings.background.src, configUrl).href;
  background.style.opacity = String(settings.background.opacity ?? 1);
  pianoImage.src = new URL(settings.piano.src, configUrl).href;

  const { top, bottom, left, right } = settings.piano;
  Object.assign(piano.style, {
    top,
    bottom,
    left,
    right,
    width: `calc(100% - ${left} - ${right})`,
    height: `calc(100% - ${top} - ${bottom})`
  });
  const pianoControls = renderPianoKeys(piano, pianoKeys);
  const curtain = createCurtainOverlay(root);

  function layout() {
    pianoControls.layout();
    // 两行使用相同宽度，多出的空间分配至字间，保留各自字号。
    const naturalWidths = [name, identity].map((line) =>
      [...line.querySelectorAll(".character")].reduce(
        (width, character) => width + parseFloat(getComputedStyle(character).width),
        0
      )
    );
    const textWidth = Math.max(...naturalWidths, 1);
    textLines.style.width = `${textWidth}px`;

    // 窄屏整体等比缩小，两行仍保持边缘对齐及字号比例。
    const scale = Math.min(
      1,
      (root.clientWidth * 0.88) / textWidth,
      (root.clientHeight * 0.8) / Math.max(textLines.offsetHeight, 1)
    );
    textLines.style.setProperty("--text-scale", String(scale));

    if (!background.naturalWidth) return;

    const crop = {
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
      ...settings.background.crop
    };
    const cropWidth = background.naturalWidth * (1 - crop.left - crop.right);
    const cropHeight = background.naturalHeight * (1 - crop.top - crop.bottom);
    const imageScale = Math.max(
      root.clientWidth / cropWidth,
      root.clientHeight / cropHeight
    );
    const width = background.naturalWidth * imageScale;
    const height = background.naturalHeight * imageScale;

    Object.assign(background.style, {
      width: `${width}px`,
      height: `${height}px`,
      left: `${(root.clientWidth - cropWidth * imageScale) / 2 - width * crop.left}px`,
      top: `${(root.clientHeight - cropHeight * imageScale) / 2 - height * crop.top}px`
    });
  }

  background.addEventListener("load", layout);
  const observer = new ResizeObserver(layout);
  observer.observe(root);
  observer.observe(piano);
  document.fonts.ready.then(layout);
  layout();

  // 重新传入配置前可释放本次渲染的监听。
  return () => {
    observer.disconnect();
    background.removeEventListener("load", layout);
    pianoControls.dispose();
    curtain.dispose();
  };
}

renderHomepage(config);
