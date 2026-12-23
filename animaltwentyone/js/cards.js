// Draws the card faces as SVG on a 100 x 140 canvas.

const INK = { red: "#c8232c", black: "#1d1f24" };

/* ---------- Easy mode: animal cards ---------- */

export const ANIMALS = { fox: "🦊", pig: "🐷", panda: "🐼", penguin: "🐧" };

// How many animals go in each row, so that children can count them.
const ANIMAL_ROWS = {
  1: [1], 2: [1, 1], 3: [2, 1], 4: [2, 2], 5: [2, 1, 2], 6: [2, 2, 2],
  7: [2, 3, 2], 8: [3, 2, 3], 9: [3, 3, 3], 10: [3, 2, 2, 3], 11: [3, 3, 2, 3], 12: [3, 3, 3, 3],
};

function animalFace({ suit, color, rank }) {
  const rows = ANIMAL_ROWS[rank];
  const widest = Math.max(...rows);
  const top = 42;
  const height = 88;
  const size = Math.min(84 / widest, height / rows.length, 56);

  const animals = rows.flatMap((count, row) =>
    Array.from({ length: count }, (_, column) => {
      const x = 50 + (column - (count - 1) / 2) * size;
      const y = top + (height / rows.length) * (row + 0.5);
      return `<text x="${x}" y="${y}" font-size="${size * 0.76}" text-anchor="middle" dominant-baseline="central">${ANIMALS[suit]}</text>`;
    }));

  return `
    <rect x="4" y="4" width="92" height="132" rx="11" fill="#fffdf6" stroke="${INK[color]}" stroke-width="8"/>
    <text x="13" y="37" class="number" font-size="31" fill="${INK[color]}">${rank}</text>
    ${animals.join("")}`;
}

/* ---------- Hard mode: standard playing cards ---------- */

// Each suit is drawn around (0, 0) and is about 20 units tall.
const SUIT_PATHS = {
  hearts: "M0 10C-3 5-10 1-10-4.500C-10-8-7.500-10-5-10C-2.500-10-.8-8.500 0-6.500C.8-8.500 2.500-10 5-10C7.500-10 10-8 10-4.500C10 1 3 5 0 10Z",
  diamonds: "M0-11C2.500-6.500 5-3 8 0C5 3 2.500 6.500 0 11C-2.500 6.500-5 3-8 0C-5-3-2.500-6.500 0-11Z",
  spades: "M0-10C3-5 10-1 10 4C10 7 7.800 8.500 5.500 8.500C3.500 8.500 1.800 7.500 1 6C1.200 8 2 9.500 3.500 10.500H-3.500C-2 9.500-1.200 8-1 6C-1.800 7.500-3.500 8.500-5.500 8.500C-7.800 8.500-10 7-10 4C-10-1-3-5 0-10Z",
  clubs: "M0-10A4.700 4.700 0 0 1 3.900-2.700A4.800 4.800 0 1 1 1 4.800C1.200 7.500 2 9.500 3.500 10.500H-3.500C-2 9.500-1.200 7.500-1 4.800A4.800 4.800 0 1 1-3.900-2.700A4.700 4.700 0 0 1 0-10Z",
};

const suitMark = (suit, color, x, y, scale, flip = false) =>
  `<path d="${SUIT_PATHS[suit]}" fill="${INK[color]}" transform="translate(${x} ${y})${flip ? " rotate(180)" : ""} scale(${scale})"/>`;

const sides = (...ys) => ys.flatMap((y) => [[35, y], [65, y]]);

// The traditional pip layout: [x, how far down the card from 0 to 1].
const PIPS = {
  2: [[50, 0], [50, 1]],
  3: [[50, 0], [50, 0.5], [50, 1]],
  4: sides(0, 1),
  5: [...sides(0, 1), [50, 0.5]],
  6: sides(0, 0.5, 1),
  7: [...sides(0, 0.5, 1), [50, 0.25]],
  8: [...sides(0, 0.5, 1), [50, 0.25], [50, 0.75]],
  9: [...sides(0, 1 / 3, 2 / 3, 1), [50, 0.5]],
  10: [...sides(0, 1 / 3, 2 / 3, 1), [50, 1 / 6], [50, 5 / 6]],
};

const RANK_LETTERS = { 1: "A", 11: "J", 12: "Q", 13: "K" };

const GOLD = "#e9b53a";
const SKIN = "#f7dcc0";
const LINE = `stroke="#1d1f24" stroke-width="1" stroke-linejoin="round"`;

// Top half of a court figure. The bottom half is the same drawing turned around.
function courtHalf(rank, color) {
  const robe = color === "red" ? "#c8232c" : "#27437f";
  const trim = color === "red" ? "#27437f" : "#c8232c";
  const hair = { 11: "#d99a3c", 12: "#8a4b22", 13: "#b9b3a8" }[rank];

  const body = `
    <path d="M24 70L30 57Q50 47 70 57L76 70Z" fill="${robe}" ${LINE}/>
    <path d="M43 52L50 70L57 52Z" fill="${GOLD}" ${LINE}/>
    <path d="M30 57L35 70M70 57L65 70" stroke="${trim}" stroke-width="4"/>`;

  const face = `
    <ellipse cx="50" cy="41" rx="9.500" ry="11" fill="${SKIN}" ${LINE}/>
    <circle cx="46.500" cy="40" r="1.100"/><circle cx="53.500" cy="40" r="1.100"/>
    <path d="M50 41L49 44.500H51" fill="none" stroke="#1d1f24" stroke-width=".7"/>
    <path d="M47.500 47.500Q50 49 52.500 47.500" fill="none" stroke="#a3322c" stroke-width="1.200"/>`;

  if (rank === 13) {
    return `${body}
      <path d="M38 36Q36 48 41 53H59Q64 48 62 36Z" fill="${hair}" ${LINE}/>${face}
      <path d="M41 44Q42 58 50 60Q58 58 59 44Q55 46 50 45.500Q45 46 41 44Z" fill="${hair}" ${LINE}/>
      <path d="M47.500 48.500H52.500" stroke="#a3322c" stroke-width="1.200"/>
      <path d="M38 34L36 20L43 27L50 17L57 27L64 20L62 34Z" fill="${GOLD}" ${LINE}/>
      <circle cx="50" cy="29" r="2" fill="${trim}"/>`;
  }
  if (rank === 12) {
    return `${body}
      <path d="M50 27Q35 27 36 44Q36 54 33 58H43L44 50H56L57 58H67Q64 54 64 44Q65 27 50 27Z" fill="${hair}" ${LINE}/>${face}
      <path d="M40 36Q42 30 50 30Q58 30 60 36Q56 33 50 33Q44 33 40 36Z" fill="${hair}"/>
      <path d="M38 31Q38 24 41 22Q44 26 46 24Q48 19 50 18Q52 19 54 24Q56 26 59 22Q62 24 62 31Q50 26 38 31Z" fill="${GOLD}" ${LINE}/>
      <circle cx="50" cy="23.500" r="1.800" fill="${trim}"/>`;
  }
  return `${body}
      <path d="M39 33Q37 47 40 51H45L44 42H56L55 51H60Q63 47 61 33Z" fill="${hair}" ${LINE}/>${face}
      <path d="M37 34Q36 23 48 22Q62 21 63 34Q50 29 37 34Z" fill="${trim}" ${LINE}/>
      <path d="M58 26Q62 15 72 18Q70 26 60 29Z" fill="${GOLD}" ${LINE}/>`;
}

function playingFace({ suit, color, rank }) {
  const label = RANK_LETTERS[rank] ?? rank;
  const corner = `
    <text x="12.500" y="20" class="index" font-size="${rank === 10 ? 16 : 18}" text-anchor="middle" fill="${INK[color]}">${label}</text>
    ${suitMark(suit, color, 12.5, 30, 0.62)}`;

  let middle;
  if (rank === 1) {
    middle = suitMark(suit, color, 50, 70, 2.3);
  } else if (rank <= 10) {
    middle = PIPS[rank].map(([x, down]) => suitMark(suit, color, x, 24 + down * 92, 0.88, down > 0.5)).join("");
  } else {
    const half = `${courtHalf(rank, color)}${suitMark(suit, color, 31, 24, 0.6)}`;
    middle = `
      <rect x="23" y="14" width="54" height="112" fill="#fdf6e3" stroke="#27437f" stroke-width="1"/>
      ${half}<g transform="rotate(180 50 70)">${half}</g>
      <path d="M23 70H77" stroke="#1d1f24" stroke-width="1"/>`;
  }

  return `
    <rect x=".5" y=".5" width="99" height="139" rx="7" fill="#fff" stroke="#b9b9b9"/>
    ${middle}${corner}<g transform="rotate(180 50 70)">${corner}</g>`;
}

/* ---------- Shared ---------- */

function back(mode) {
  if (mode === "easy") {
    const paws = [[30, 38, -20], [68, 56, 15], [34, 86, -10], [70, 108, 20]]
      .map(([x, y, turn]) => `<text transform="translate(${x} ${y}) rotate(${turn})" font-size="24" text-anchor="middle" dominant-baseline="central">🐾</text>`)
      .join("");
    return `<rect x="4" y="4" width="92" height="132" rx="11" fill="#ffd45c" stroke="#f08a3c" stroke-width="8"/>${paws}`;
  }
  let lattice = "";
  for (let i = -140; i <= 100; i += 10) lattice += `M${i} 0l140 140M${i + 140} 0l-140 140`;
  return `
    <rect x=".5" y=".5" width="99" height="139" rx="7" fill="#fff" stroke="#b9b9b9"/>
    <svg x="7" y="7" width="86" height="126" viewBox="0 0 86 126">
      <rect width="86" height="126" fill="#8f1d2c"/>
      <path d="${lattice}" stroke="#e8b9b4" stroke-width="1.200"/>
    </svg>
    <rect x="7" y="7" width="86" height="126" fill="none" stroke="#8f1d2c" stroke-width="2"/>`;
}

const svg = (content) => `<svg viewBox="0 0 100 140" aria-hidden="true">${content}</svg>`;

export const faceSvg = (mode, card) => svg(mode === "easy" ? animalFace(card) : playingFace(card));
export const backSvg = (mode) => svg(back(mode));
