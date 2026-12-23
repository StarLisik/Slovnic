const VOWELS = "аеёиоуыэюя";
const $ = id => document.getElementById(id);

let words = [];
let current = null;
let correct = 0;
let total = 0;

async function loadWords() {
  try {
    const response = await fetch("words.json", { cache: "no-cache" });
    if (!response.ok) {
      throw new Error(response.status);
    }
    words = await response.json();
    showNextWord();
  } catch (error) {
    $("word").textContent = "Не удалось загрузить слова";
    console.error(error);
  }
}

function showNextWord() {
  const pool = words.filter(w => w !== current);
  current = pool[Math.floor(Math.random() * pool.length)];
  $("result").textContent = "";
  $("next").hidden = true;
  $("word").replaceChildren(...[...current.word].map(createLetter));
}

function createLetter(letter, index) {
  const button = document.createElement("button");
  button.textContent = letter;
  if (VOWELS.includes(letter)) {
    button.className = "vowel";
    button.onclick = () => checkAnswer(index);
  } else {
    button.disabled = true;
  }
  return button;
}

function checkAnswer(index) {
  const buttons = $("word").children;
  const isRight = index === current.stress;

  total++;
  if (isRight) {
    correct++;
  } else {
    buttons[index].classList.add("wrong");
  }
  buttons[current.stress].classList.add("right");
  buttons[current.stress].textContent = current.word[current.stress].toUpperCase();

  for (const button of buttons) {
    button.disabled = true;
  }

  $("result").textContent = isRight ? "Верно!" : "Неверно";
  $("score").textContent = `Правильно: ${correct} из ${total}`;
  $("next").hidden = false;
}

$("next").onclick = showNextWord;
loadWords();
