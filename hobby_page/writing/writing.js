import config from "./writing.config.js";

const articles = config.articles.slice(0, Math.max(0, config.displayCount))
  .map((article, index) => ({ ...article, id: `article-${index + 1}` }));
const navigation = document.querySelector("#article-nav");
const reader = document.querySelector("#article-reader");
const links = new Map();

for (const article of articles) {
  const link = document.createElement("a");
  link.className = "article-link";
  link.href = `#${article.id}`;
  link.dataset.article = article.id;

  const title = document.createElement("strong");
  title.textContent = article.title;
  const summary = document.createElement("small");
  summary.textContent = article.summary.split(/\r?\n/).filter(Boolean).join(" · ");
  link.append(title, summary);
  navigation.append(link);
  links.set(article.id, link);

  link.addEventListener("click", (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.replaceState(null, "", `#${article.id}`);
    selectArticle(article.id, true);
  });
}

function selectArticle(id, scrollToTop = false) {
  const selected = articles.find(article => article.id === id) ?? articles[0];
  if (!selected) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "暂无文章";
    reader.replaceChildren(empty);
    document.title = "写作 · WDQL";
    return;
  }

  const article = document.createElement("article");
  article.className = "article-content";
  article.id = selected.id;

  const header = document.createElement("header");
  header.className = "article-heading";
  const title = document.createElement("h2");
  title.textContent = selected.title;
  const summary = document.createElement("div");
  summary.className = "article-summary";
  for (const line of selected.summary.split(/\r?\n/).filter(Boolean)) {
    const paragraph = document.createElement("p");
    paragraph.textContent = line;
    summary.append(paragraph);
  }
  header.append(title, summary);

  const body = document.createElement("div");
  body.className = "article-body";
  for (const line of selected.content.split(/\r?\n/)) {
    if (!line.trim()) {
      const blankLine = document.createElement("p");
      blankLine.className = "article-blank-line";
      blankLine.setAttribute("aria-hidden", "true");
      body.append(blankLine);
      continue;
    }
    const isChapter = /^(?:Chapter\s+\d+\.|[一二三四五六七八九十]+[．.、].+)$/u.test(line.trim());
    const element = document.createElement(isChapter ? "h3" : "p");
    element.textContent = line;
    body.append(element);
  }

  article.append(header, body);
  reader.replaceChildren(article);
  document.title = `${selected.title} · WDQL`;

  for (const [articleId, link] of links) {
    const active = articleId === selected.id;
    link.classList.toggle("is-active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (scrollToTop) window.scrollTo(0, 0);
}

window.addEventListener("hashchange", () => selectArticle(location.hash.slice(1), true));
selectArticle(location.hash.slice(1));

if (config.music?.src) initializeMusic(config.music);

function initializeMusic(music) {
  const audio = document.querySelector("#background-music");
  const player = document.querySelector(".music-player");
  const toggle = player.querySelector(".music-toggle");
  const track = player.querySelector(".music-track");
  const status = player.querySelector(".music-status");

  audio.src = music.src;
  audio.volume = Math.max(0, Math.min(1, music.volume ?? 0.2));
  track.textContent = music.title;
  track.title = music.title;
  track.href = music.sourceUrl;
  player.hidden = false;

  function updateButton() {
    const playing = !audio.paused && !audio.ended;
    toggle.classList.toggle("is-playing", playing);
    toggle.setAttribute("aria-pressed", String(playing));
    toggle.setAttribute("aria-label", playing ? "暂停背景音乐" : "播放背景音乐");
  }

  async function playMusic() {
    status.textContent = "加载中";
    try {
      await audio.play();
    } catch (error) {
      if (error.name === "AbortError") return;
      updateButton();
      status.textContent = error.name === "NotAllowedError"
        ? "点击播放"
        : "暂时无法播放";
    }
  }

  audio.addEventListener("play", updateButton);
  audio.addEventListener("playing", () => {
    updateButton();
    status.textContent = "正在播放";
  });
  audio.addEventListener("waiting", () => {
    if (!audio.paused) status.textContent = "缓冲中";
  });
  audio.addEventListener("pause", () => {
    updateButton();
    status.textContent = "已暂停";
  });
  audio.addEventListener("error", () => {
    updateButton();
    status.textContent = "暂时无法播放";
  });
  toggle.addEventListener("click", () => {
    if (audio.paused) void playMusic();
    else audio.pause();
  });

  void playMusic();
}
