import { clamp } from "./scene";

// A station flip board that spells out the newest real headline, one flap at a time.
const DRUM = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:'&-?!₹%/";
const clean = (text) => text.toUpperCase().normalize("NFKD").replace(/[‘’`]/g, "'").replace(/[–—]/g, "-").replace(/[^\x20-\x7e₹]/g, "").split("").map((c) => (DRUM.includes(c) ? c : " ")).join("").replace(/ +/g, " ").trim();

export function layOut(text, cols, rows) {
  const lines = [""];
  for (const word of clean(text).split(" ")) {
    const line = lines[lines.length - 1];
    if (!line) lines[lines.length - 1] = word.slice(0, cols);
    else if (line.length + 1 + word.length <= cols) lines[lines.length - 1] = `${line} ${word}`;
    else lines.push(word.slice(0, cols));
  }
  // A headline too long for the board ends in dots, never halfway through a word.
  if (lines.length > rows) {
    lines.length = rows;
    const words = lines[rows - 1].split(" ");
    while (words.length > 1 && words.join(" ").length + 3 > cols) words.pop();
    lines[rows - 1] = `${words.join(" ").slice(0, cols - 3)}...`;
  }
  return lines.concat(Array(rows).fill("")).slice(0, rows).map((line) => line.padEnd(cols));
}

export function makeFlaps(s) {
  const { ctx } = s;
  let cells = [];
  let text = null;
  let grid = "";

  return () => {
    const wide = s.w > 1000;
    const cols = wide ? 16 : 14;
    const rows = 5;
    const width = wide ? Math.min(s.w * 0.52, 800) : Math.min(s.w - Math.max(32, s.w * 0.08), 640);
    const cell = width / cols;
    const tall = Math.min(cell * 1.42, (s.h * (wide ? 0.8 : 0.4)) / rows);
    const left = wide ? Math.min(s.w - width - 24, s.w / 2 + 736 - width) : Math.max(16, s.w * 0.04);
    const top = wide ? (s.h - tall * rows) / 2 + 10 : s.h - tall * rows - 24;
    if (`${cols}x${rows}` !== grid) {
      grid = `${cols}x${rows}`;
      cells = Array.from({ length: cols * rows }, () => ({ now: 0, goal: 0, turn: 0, wait: 0 }));
      text = null;
    }
    if (s.data !== text) {
      text = s.data;
      layOut(text || "", cols, rows).join("").split("").forEach((letter, i) => {
        const goal = DRUM.indexOf(letter);
        const one = cells[i];
        one.wait = ((i % cols) + Math.floor(i / cols) * 3) * 0.035;
        // Start a short way back on the drum, so near and far letters land together.
        if (one.goal !== goal) one.now = (goal - 5 - (i % 4) + DRUM.length) % DRUM.length;
        one.goal = goal;
        if (s.still) one.now = goal;
      });
    }
    let busy = false;
    const [w, h] = [cell - 3, tall - 5];
    const mid = h / 2;
    const px = Math.min(h * 0.82, w * 1.35);
    const half = (letter, x, y, upper, squash, shade) => {
      ctx.save();
      ctx.translate(x, y + mid);
      ctx.scale(1, squash);
      ctx.beginPath();
      ctx.roundRect(0, upper ? -mid : 0.4, w, mid - 0.4, upper ? [4, 4, 0, 0] : [0, 0, 4, 4]);
      ctx.fillStyle = s.ink;
      ctx.fill();
      ctx.clip();
      if (letter !== " ") s.text(letter, w / 2, px * 0.045, px, { weight: 800, align: "center", base: "middle", color: s.ground });
      if (shade) {
        ctx.fillStyle = `rgb(0 0 0 / ${shade})`;
        ctx.fillRect(0, -mid, w, h);
      }
      ctx.restore();
    };
    cells.forEach((one, i) => {
      const x = left + (i % cols) * cell;
      const y = top + Math.floor(i / cols) * tall;
      if (one.now !== one.goal || one.turn > 0) {
        busy = true;
        if (one.wait > 0) one.wait -= s.dt;
        else one.turn += s.dt * 13;
        if (one.turn >= 1) {
          one.now = (one.now + 1) % DRUM.length;
          one.turn = one.now === one.goal ? 0 : one.turn - 1;
        }
      }
      const letter = DRUM[one.now];
      if (one.turn <= 0) {
        half(letter, x, y, true, 1);
        half(letter, x, y, false, 1);
        return;
      }
      const next = DRUM[(one.now + 1) % DRUM.length];
      half(next, x, y, true, 1);
      half(letter, x, y, false, 1);
      const angle = clamp(one.turn) * Math.PI;
      if (angle < Math.PI / 2) half(letter, x, y, true, Math.cos(angle), angle * 0.3);
      else half(next, x, y, false, -Math.cos(angle), (Math.PI - angle) * 0.3);
    });
    return busy;
  };
}
