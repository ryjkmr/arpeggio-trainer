const DIGITS = ["1", "3", "5", "7"];
const COLUMN_COUNT = 4;
const STORAGE_KEY = "practice-grid-settings";
const songLibrary = window.SONG_LIBRARY ?? {
  blank: {
    label: "空欄",
    chords: [],
  },
};

const form = document.getElementById("controls");
const songPresetSelect = document.getElementById("songPreset");
const presetHelp = document.getElementById("presetHelp");
const rowCountInput = document.getElementById("rowCount");
const rowCountHelp = document.getElementById("rowCountHelp");
const repeatCountInput = document.getElementById("repeatCount");
const startingDigitInputs = Array.from(
  document.querySelectorAll('input[name="startingDigits"]')
);
const message = document.getElementById("message");
const summary = document.getElementById("summary");
const sheet = document.getElementById("sheet");
const cellTemplate = document.getElementById("cell-template");

function shuffle(values) {
  const next = [...values];

  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }

  return next;
}

function getSelectedStartingDigits() {
  const selected = startingDigitInputs
    .filter((input) => input.checked)
    .map((input) => input.value);

  if (selected.length === 0) {
    throw new Error("先頭数字を1つ以上指定してください。");
  }

  return selected;
}

function createCode(startDigit) {
  const rest = shuffle(DIGITS.filter((digit) => digit !== startDigit));
  return `${startDigit}${rest.join("")}`;
}

function formatCode(code) {
  return code.split("").join("-");
}

function buildDigitSequence(totalCells, startDigits, repeatCount) {
  const cells = [];

  if (repeatCount === 0) {
    const startDigit = startDigits[Math.floor(Math.random() * startDigits.length)];
    const code = createCode(startDigit);
    return Array.from({ length: totalCells }, () => code);
  }

  while (cells.length < totalCells) {
    const startDigit = startDigits[Math.floor(Math.random() * startDigits.length)];
    const code = createCode(startDigit);
    const remaining = totalCells - cells.length;
    const copies = Math.min(repeatCount, remaining);

    for (let index = 0; index < copies; index += 1) {
      cells.push(code);
    }
  }

  return cells;
}

function buildCellData(totalCells, digitSequence, chords = []) {
  return Array.from({ length: totalCells }, (_, index) => ({
    chord: chords[index] ?? "",
    digits: digitSequence[index],
  }));
}

function renderSheet(cells) {
  sheet.replaceChildren();

  const fragment = document.createDocumentFragment();

  cells.forEach((value) => {
    const cell = cellTemplate.content.firstElementChild.cloneNode(true);
    const chordInput = cell.querySelector(".cell-chord");
    const digits = cell.querySelector(".cell-digits");
    chordInput.value = value.chord;
    digits.textContent = formatCode(value.digits);
    fragment.appendChild(cell);
  });

  sheet.appendChild(fragment);
}

function setMessage(text = "") {
  message.textContent = text;
}

function saveSettings(rowCount, startDigits, repeatCount) {
  const payload = JSON.stringify({
    rowCount,
    startDigits,
    repeatCount,
    songPreset: songPresetSelect.value,
  });
  localStorage.setItem(STORAGE_KEY, payload);
}

function populateSongPresets() {
  const options = Object.entries(songLibrary).map(([key, preset]) => {
    const option = document.createElement("option");
    option.value = key;
    option.textContent = preset.label;
    return option;
  });

  songPresetSelect.replaceChildren(...options);
}

function updatePresetUi() {
  const isBlank = songPresetSelect.value === "blank";
  rowCountInput.readOnly = !isBlank;
  rowCountInput.setAttribute("aria-readonly", String(!isBlank));
  rowCountHelp.textContent = isBlank
    ? "空欄モードでは指定した行数で生成します"
    : "曲プリセット選択時はコマ数に合わせて自動設定します";
  presetHelp.textContent = isBlank
    ? "「空欄」を選ぶと上段のコード欄を自由に入力できます"
    : "生成時にプリセットのコード進行を上段へ自動入力します";
}

function loadSettings() {
  const saved = localStorage.getItem(STORAGE_KEY);

  if (!saved) {
    return;
  }

  try {
    const parsed = JSON.parse(saved);

    if (Number.isInteger(parsed.rowCount)) {
      rowCountInput.value = String(parsed.rowCount);
    }

    if (Number.isInteger(parsed.repeatCount)) {
      repeatCountInput.value = String(parsed.repeatCount);
    }

    if (Array.isArray(parsed.startDigits)) {
      const savedDigits = parsed.startDigits.filter((digit) => DIGITS.includes(digit));
      startingDigitInputs.forEach((input) => {
        input.checked = savedDigits.includes(input.value);
      });
    }

    if (typeof parsed.songPreset === "string" && parsed.songPreset in songLibrary) {
      songPresetSelect.value = parsed.songPreset;
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function getPresetChords() {
  const preset = songLibrary[songPresetSelect.value] ?? songLibrary.blank;
  return [...preset.chords];
}

function handleSubmit(event) {
  event.preventDefault();

  try {
    const repeatCount = Number.parseInt(repeatCountInput.value, 10);
    const startDigits = getSelectedStartingDigits();
    const presetChords = getPresetChords();
    const isBlankPreset = songPresetSelect.value === "blank";
    let rowCount = Number.parseInt(rowCountInput.value, 10);

    if (!Number.isInteger(rowCount) || rowCount < 1) {
      throw new Error("N は1以上の整数で指定してください。");
    }

    if (!Number.isInteger(repeatCount) || repeatCount < 0) {
      throw new Error("何コマごとに変えるかは0以上の整数で指定してください。");
    }

    if (!isBlankPreset) {
      rowCount = Math.max(1, Math.ceil(presetChords.length / COLUMN_COUNT));
      rowCountInput.value = String(rowCount);
    }

    const totalCells = rowCount * COLUMN_COUNT;
    const digitSequence = buildDigitSequence(totalCells, startDigits, repeatCount);
    const cells = buildCellData(totalCells, digitSequence, presetChords);
    renderSheet(cells);
    saveSettings(rowCount, startDigits, repeatCount);
    const repeatLabel = repeatCount === 0 ? "最後まで固定" : `${repeatCount}コマごとに切替`;
    summary.textContent = `${rowCount}行 × ${COLUMN_COUNT}列 / 全${cells.length}コマ / 先頭数字: ${startDigits.join(", ")} / ${repeatLabel} / 曲: ${songLibrary[songPresetSelect.value].label}`;
    setMessage("");
  } catch (error) {
    summary.textContent = "";
    sheet.replaceChildren();
    setMessage(error instanceof Error ? error.message : "生成に失敗しました。");
  }
}

form.addEventListener("submit", handleSubmit);
songPresetSelect.addEventListener("change", updatePresetUi);
populateSongPresets();
loadSettings();
updatePresetUi();
handleSubmit(new Event("submit"));
