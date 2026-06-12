const DIGITS = ["1", "3", "5", "7"];
const COLUMN_COUNT = 4;
const STORAGE_KEY = "practice-grid-settings";

const form = document.getElementById("controls");
const rowCountInput = document.getElementById("rowCount");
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

function buildCells(rowCount, startDigits, repeatCount) {
  const totalCells = rowCount * COLUMN_COUNT;
  const cells = [];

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

function renderSheet(cells) {
  sheet.replaceChildren();

  const fragment = document.createDocumentFragment();

  cells.forEach((value) => {
    const cell = cellTemplate.content.firstElementChild.cloneNode(true);
    cell.textContent = formatCode(value);
    fragment.appendChild(cell);
  });

  sheet.appendChild(fragment);
}

function setMessage(text = "") {
  message.textContent = text;
}

function saveSettings(rowCount, startDigits, repeatCount) {
  const payload = JSON.stringify({ rowCount, startDigits, repeatCount });
  localStorage.setItem(STORAGE_KEY, payload);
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
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function handleSubmit(event) {
  event.preventDefault();

  try {
    const rowCount = Number.parseInt(rowCountInput.value, 10);
    const repeatCount = Number.parseInt(repeatCountInput.value, 10);
    const startDigits = getSelectedStartingDigits();

    if (!Number.isInteger(rowCount) || rowCount < 1) {
      throw new Error("N は1以上の整数で指定してください。");
    }

    if (!Number.isInteger(repeatCount) || repeatCount < 1) {
      throw new Error("何コマごとに変えるかは1以上の整数で指定してください。");
    }

    const cells = buildCells(rowCount, startDigits, repeatCount);
    renderSheet(cells);
    saveSettings(rowCount, startDigits, repeatCount);
    summary.textContent = `${rowCount}行 × ${COLUMN_COUNT}列 / 全${cells.length}コマ / 先頭数字: ${startDigits.join(", ")} / ${repeatCount}コマごとに切替`;
    setMessage("");
  } catch (error) {
    summary.textContent = "";
    sheet.replaceChildren();
    setMessage(error instanceof Error ? error.message : "生成に失敗しました。");
  }
}

form.addEventListener("submit", handleSubmit);
loadSettings();
handleSubmit(new Event("submit"));
