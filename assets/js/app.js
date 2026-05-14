const TOTAL_ROUNDS = 100;
const DIGIT_LABELS = ["个位", "十位", "百位"];

const state = {
  digits: 1,
  currentIndex: 0,
  values: []
};

const introView = document.querySelector("#introView");
const testView = document.querySelector("#testView");
const resultView = document.querySelector("#resultView");
const startButton = document.querySelector("#startButton");
const restartButton = document.querySelector("#restartButton");
const againButton = document.querySelector("#againButton");
const difficultyCards = Array.from(document.querySelectorAll(".difficulty-card"));
const numberGrid = document.querySelector("#numberGrid");
const gridWrap = document.querySelector("#gridWrap");
const modeTitle = document.querySelector("#modeTitle");
const currentCount = document.querySelector("#currentCount");
const progressFill = document.querySelector("#progressFill");
const messageLine = document.querySelector("#messageLine");
const scoreText = document.querySelector("#scoreText");
const rankBadge = document.querySelector("#rankBadge");
const verdictText = document.querySelector("#verdictText");
const favorGrid = document.querySelector("#favorGrid");
const overallChart = document.querySelector("#overallChart");
const positionCharts = document.querySelector("#positionCharts");
const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;

difficultyCards.forEach((card) => {
  card.addEventListener("click", () => {
    const nextDigits = Number(card.dataset.digits);
    state.digits = nextDigits;
    difficultyCards.forEach((item) => {
      const isActive = item === card;
      item.classList.toggle("active", isActive);
      item.setAttribute("aria-checked", String(isActive));
    });
  });
});

startButton.addEventListener("click", startTest);
restartButton.addEventListener("click", resetToIntro);
againButton.addEventListener("click", resetToIntro);

function startTest() {
  state.currentIndex = 0;
  state.values = Array(TOTAL_ROUNDS).fill("");

  introView.classList.add("hidden");
  resultView.classList.add("hidden");
  testView.classList.remove("hidden");

  modeTitle.textContent = getModeTitle();
  messageLine.textContent = "输入当前格，按 Enter / 换行收集；已提交内容会被封存。";
  messageLine.classList.remove("error");

  renderGrid();
  updateProgress();
  requestAnimationFrame(() => focusCurrentCell(true));
}

function resetToIntro() {
  testView.classList.add("hidden");
  resultView.classList.add("hidden");
  introView.classList.remove("hidden");
  numberGrid.innerHTML = "";
  state.currentIndex = 0;
  state.values = [];
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderGrid() {
  numberGrid.innerHTML = "";

  for (let index = 0; index < TOTAL_ROUNDS; index += 1) {
    const shell = document.createElement("div");
    shell.className = "cell-shell";
    shell.dataset.index = String(index);

    const label = document.createElement("span");
    label.className = "cell-index";
    label.textContent = String(index + 1).padStart(2, "0");

    const input = document.createElement("input");
    input.className = "number-cell";
    input.type = "text";
    input.inputMode = "numeric";
    input.enterKeyHint = "next";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.maxLength = state.digits;
    input.readOnly = index !== 0;
    input.tabIndex = index === 0 ? 0 : -1;
    input.setAttribute("aria-label", `第 ${index + 1} 个输入格`);

    input.addEventListener("beforeinput", keepDigitsOnly);
    input.addEventListener("input", handleInput);
    input.addEventListener("keydown", handleKeydown);
    input.addEventListener("keyup", handleKeyup);
    input.addEventListener("paste", (event) => event.preventDefault());
    input.addEventListener("drop", (event) => event.preventDefault());
    input.addEventListener("focus", () => {
      if (index !== state.currentIndex) {
        focusCurrentCell(false);
      }
    });

    shell.append(label, input);
    numberGrid.append(shell);
  }

  updateCellStates();
}

function keepDigitsOnly(event) {
  if (event.data && /\D/.test(event.data)) {
    event.preventDefault();
  }
}

function handleInput(event) {
  const input = event.currentTarget;
  const cleanValue = input.value.replace(/\D/g, "").slice(0, state.digits);
  if (input.value !== cleanValue) {
    input.value = cleanValue;
  }
  clearError();
}

function handleKeydown(event) {
  const input = event.currentTarget;

  if (event.key === "Enter") {
    event.preventDefault();
    submitCurrentValue(input.value);
    return;
  }

  if (event.key === "Tab") {
    event.preventDefault();
  }
}

function handleKeyup(event) {
  const input = event.currentTarget;
  if (event.key === "Enter" && input === getCurrentInput()) {
    submitCurrentValue(input.value);
  }
}

function submitCurrentValue(rawValue) {
  const value = rawValue.trim();
  const input = getCurrentInput();

  if (!isLegalValue(value)) {
    showError(`需要输入 ${state.digits} 位数字，可以包含开头的 0。`);
    if (input) {
      input.value = value.replace(/\D/g, "").slice(0, state.digits);
      input.focus();
      input.select();
    }
    return;
  }

  state.values[state.currentIndex] = value;

  if (state.currentIndex >= TOTAL_ROUNDS - 1) {
    finishTest();
    return;
  }

  state.currentIndex += 1;
  updateCellStates();
  updateProgress();
  clearError();
  focusCurrentCell(true);
}

function isLegalValue(value) {
  return new RegExp(`^\\d{${state.digits}}$`).test(value);
}

function updateCellStates() {
  const shells = Array.from(numberGrid.querySelectorAll(".cell-shell"));

  shells.forEach((shell, index) => {
    const input = shell.querySelector("input");
    const isDone = index < state.currentIndex;
    const isCurrent = index === state.currentIndex;

    shell.classList.toggle("done", isDone);
    shell.classList.toggle("current", isCurrent);
    input.readOnly = !isCurrent;
    input.tabIndex = isCurrent ? 0 : -1;

    if (isDone) {
      input.value = "";
      input.setAttribute("aria-label", `第 ${index + 1} 个输入格，已封存`);
    } else {
      input.setAttribute("aria-label", `第 ${index + 1} 个输入格`);
    }
  });
}

function updateProgress() {
  currentCount.textContent = String(Math.min(state.currentIndex + 1, TOTAL_ROUNDS));
  progressFill.style.width = `${(state.currentIndex / TOTAL_ROUNDS) * 100}%`;
}

function focusCurrentCell(shouldScroll) {
  const shell = getCurrentShell();
  const input = getCurrentInput();
  if (!shell || !input) {
    return;
  }

  input.readOnly = false;
  input.focus({ preventScroll: true });

  if (shouldScroll) {
    shell.scrollIntoView({
      behavior: isCoarsePointer ? "auto" : "smooth",
      block: "center",
      inline: "nearest"
    });
  }
}

function getCurrentShell() {
  return numberGrid.querySelector(`.cell-shell[data-index="${state.currentIndex}"]`);
}

function getCurrentInput() {
  const shell = getCurrentShell();
  return shell ? shell.querySelector("input") : null;
}

function showError(text) {
  messageLine.textContent = text;
  messageLine.classList.remove("error");
  void messageLine.offsetWidth;
  messageLine.classList.add("error");
}

function clearError() {
  messageLine.textContent = "输入当前格，按 Enter / 换行收集；已提交内容会被封存。";
  messageLine.classList.remove("error");
}

function finishTest() {
  progressFill.style.width = "100%";
  const stats = calculateStats();
  renderResults(stats);
  testView.classList.add("hidden");
  resultView.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function calculateStats() {
  const positionCounts = Array.from({ length: state.digits }, () => Array(10).fill(0));
  const overallCounts = Array(10).fill(0);

  state.values.forEach((value) => {
    value.split("").forEach((char, position) => {
      const digit = Number(char);
      positionCounts[position][digit] += 1;
      overallCounts[digit] += 1;
    });
  });

  const expectedPerPosition = TOTAL_ROUNDS / 10;
  const expectedOverall = expectedPerPosition * state.digits;
  const totalDeviation = positionCounts.reduce((sum, counts) => {
    return sum + counts.reduce((innerSum, count) => innerSum + Math.abs(count - expectedPerPosition), 0);
  }, 0);
  const maxDeviation = 180 * state.digits;
  const score = Math.max(0, Math.round(100 * (1 - totalDeviation / maxDeviation)));
  const rank = getRank(score);

  const over = findLargestGap(overallCounts, expectedOverall, "over");
  const under = findLargestGap(overallCounts, expectedOverall, "under");
  const verdict = buildVerdict(score, over, under, expectedOverall);

  return {
    score,
    rank,
    verdict,
    positionCounts,
    overallCounts,
    expectedPerPosition,
    expectedOverall,
    over,
    under,
    totalDeviation
  };
}

function findLargestGap(counts, expected, direction) {
  let winner = { digit: 0, count: counts[0], gap: counts[0] - expected };

  counts.forEach((count, digit) => {
    const gap = count - expected;
    const isBetter = direction === "over"
      ? gap > winner.gap
      : gap < winner.gap;

    if (isBetter) {
      winner = { digit, count, gap };
    }
  });

  return winner;
}

function getRank(score) {
  if (score >= 96) return "S";
  if (score >= 90) return "A";
  if (score >= 82) return "B";
  if (score >= 72) return "C";
  return "D";
}

function buildVerdict(score, over, under, expectedOverall) {
  const overGap = over.gap;
  const underGap = Math.abs(under.gap);
  const mildGap = Math.max(2, Math.ceil(expectedOverall * 0.14));
  const strongGap = Math.max(4, Math.ceil(expectedOverall * 0.28));

  if (score >= 96 && overGap <= mildGap && underGap <= mildGap) {
    return "你是数字雨露均沾派，0-9 在你这里待遇相当体面。";
  }

  const loveText = overGap >= strongGap ? `重度爱${over.digit}人士` : `爱${over.digit}人士`;
  const dislikeText = underGap >= strongGap ? `坚定厌${under.digit}人士` : `轻微厌${under.digit}人士`;

  if (overGap < mildGap && underGap >= mildGap) {
    return `你是${dislikeText}，${under.digit} 在这 100 格里有点坐冷板凳。`;
  }

  if (overGap >= mildGap && underGap < mildGap) {
    return `你是${loveText}，${over.digit} 获得了额外照顾。`;
  }

  return `你是${loveText}，同时也是${dislikeText}，端水的时候手感很有个人风格。`;
}

function renderResults(stats) {
  scoreText.textContent = `${stats.score}`;
  rankBadge.textContent = stats.rank;
  verdictText.textContent = stats.verdict;

  renderFavorCards(stats);
  renderChart(overallChart, stats.overallCounts, stats.expectedOverall);
  renderPositionCharts(stats);
}

function renderFavorCards(stats) {
  favorGrid.innerHTML = "";

  const averageDeviation = (stats.totalDeviation / state.digits).toFixed(1);
  const hasClearOver = stats.over.gap >= Math.max(2, Math.ceil(stats.expectedOverall * 0.14));
  const hasClearUnder = Math.abs(stats.under.gap) >= Math.max(2, Math.ceil(stats.expectedOverall * 0.14));
  const cards = [
    {
      title: hasClearOver ? `爱 ${stats.over.digit}` : "无偏爱",
      text: hasClearOver
        ? `出现 ${stats.over.count} 次，理想是 ${stats.expectedOverall} 次。`
        : "没有哪个数字被明显加餐。"
    },
    {
      title: hasClearUnder ? `厌 ${stats.under.digit}` : "无冷落",
      text: hasClearUnder
        ? `出现 ${stats.under.count} 次，理想是 ${stats.expectedOverall} 次。`
        : "没有哪个数字被明显冷处理。"
    },
    {
      title: `${state.digits} 位`,
      text: `共收集 ${TOTAL_ROUNDS} 组，逐位检查 0-9。`
    },
    {
      title: `${averageDeviation}`,
      text: "平均每一位的总偏差，越低越端平。"
    }
  ];

  cards.forEach((card) => {
    const item = document.createElement("div");
    item.className = "favor-card";
    item.innerHTML = `<strong>${card.title}</strong><span>${card.text}</span>`;
    favorGrid.append(item);
  });
}

function renderPositionCharts(stats) {
  positionCharts.innerHTML = "";

  stats.positionCounts.forEach((counts, index) => {
    const panel = document.createElement("div");
    panel.className = "pixel-panel position-panel";

    const title = document.createElement("div");
    title.className = "panel-title";
    title.textContent = getPositionLabel(index);

    const chart = document.createElement("div");
    chart.className = "chart";

    panel.append(title, chart);
    positionCharts.append(panel);
    renderChart(chart, counts, stats.expectedPerPosition);
  });
}

function renderChart(container, counts, expected) {
  container.innerHTML = "";
  const maxCount = Math.max(...counts, expected, 1);

  counts.forEach((count, digit) => {
    const item = document.createElement("div");
    item.className = "bar-item";

    const value = document.createElement("div");
    value.className = "bar-value";
    value.textContent = count;

    const bar = document.createElement("div");
    bar.className = "bar";
    if (Math.abs(count - expected) <= Math.max(1, expected * 0.08)) {
      bar.classList.add("target");
    }
    bar.style.height = `${Math.max(8, (count / maxCount) * 100)}%`;
    bar.style.animationDelay = `${digit * 38}ms`;

    const label = document.createElement("div");
    label.className = "bar-label";
    label.textContent = digit;

    item.append(value, bar, label);
    container.append(item);
  });
}

function getModeTitle() {
  if (state.digits === 1) return "一位数字";
  if (state.digits === 2) return "两位数字";
  return "三位数字";
}

function getPositionLabel(index) {
  if (state.digits === 1) {
    return "这一位";
  }

  const reverseIndex = state.digits - 1 - index;
  return DIGIT_LABELS[reverseIndex] || `第 ${index + 1} 位`;
}

initMatrixRain();

function initMatrixRain() {
  const canvas = document.getElementById("matrixRain");
  if (!canvas) {
    return;
  }

  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const glyphs = "0123456789";
  const fontSize = 18;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let columns = 0;
  let drops = [];
  let speeds = [];
  let rafId = 0;
  let lastTick = 0;

  function resize() {
    dpr = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    columns = Math.ceil(width / fontSize);
    drops = Array.from({ length: columns }, () => {
      return (Math.random() * height * -1) / fontSize;
    });
    speeds = Array.from({ length: columns }, () => {
      return 0.55 + Math.random() * 1.25;
    });

    context.font = `${fontSize}px monospace`;
    context.textBaseline = "top";
  }

  function drawFrame(now) {
    rafId = requestAnimationFrame(drawFrame);
    if (now - lastTick < 33) {
      return;
    }
    lastTick = now;

    context.fillStyle = "rgba(1, 8, 18, 0.18)";
    context.fillRect(0, 0, width, height);

    for (let column = 0; column < columns; column += 1) {
      const x = column * fontSize;
      const y = drops[column] * fontSize;
      const char = glyphs[Math.floor(Math.random() * glyphs.length)];
      const isHead = Math.random() > 0.84;

      context.fillStyle = isHead ? "#d8ffe7" : "#48f46a";
      context.fillText(char, x, y);

      drops[column] += speeds[column];
      if (y > height + fontSize * 2 && Math.random() > 0.972) {
        drops[column] = -Math.random() * (height / fontSize);
      }
    }
  }

  function stop() {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function start() {
    stop();
    context.fillStyle = "rgba(1, 8, 18, 1)";
    context.fillRect(0, 0, width, height);
    if (!motionQuery.matches) {
      rafId = requestAnimationFrame(drawFrame);
    }
  }

  resize();
  start();

  window.addEventListener("resize", () => {
    resize();
    start();
  });

  motionQuery.addEventListener("change", start);
}
