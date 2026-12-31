// The looping ribbon and the splash of petals and leaves around a bouquet.
export type Piece = { x: number; y: number; z: number; vx: number; vy: number; size: number; spin: number; turn: number; flip: number; colour: string; leaf: boolean };

const LEAVES = ["#6f9a2e", "#84a83c", "#557d24"];
const random = (from: number, to: number) => from + Math.random() * (to - from);

function piece(petals: string[], fromCentre: boolean): Piece {
  const leaf = Math.random() < .28;
  const colours = leaf ? LEAVES : petals;
  const angle = random(0, Math.PI * 2), speed = random(.25, .95);
  return {
    // Positions are fractions of the bouquet box.
    x: fromCentre ? random(.4, .6) : random(-.1, 1.1),
    y: fromCentre ? random(.25, .4) : random(-.2, -.05),
    z: random(-1, 1),
    vx: fromCentre ? Math.cos(angle) * speed : random(-.03, .03),
    vy: fromCentre ? Math.sin(angle) * speed - .25 : random(.02, .07),
    size: random(.018, .04), spin: angle, turn: random(-2, 2), flip: random(0, 6),
    colour: colours[Math.floor(random(0, colours.length))], leaf,
  };
}

export const splash = (petals: string[]) => Array.from({ length: 56 }, () => piece(petals, true));

export function movePieces(pieces: Piece[], petals: string[], seconds: number) {
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    // The burst slows down quickly, then everything drifts down like petals in still air.
    const drag = Math.exp(-2.2 * seconds);
    p.vx = p.vx * drag + Math.sin(p.flip) * .02 * seconds;
    p.vy = p.vy * drag + .11 * seconds;
    p.x += p.vx * seconds; p.y += p.vy * seconds;
    p.spin += p.turn * seconds; p.flip += seconds * 2.4;
    if (p.y > 1.08) pieces[i] = piece(petals, false);
  }
}

export function drawPiece(context: CanvasRenderingContext2D, p: Piece, width: number, height: number) {
  const size = p.size * width * (1 + p.z * .35);
  context.save();
  context.translate(p.x * width, p.y * height);
  context.rotate(p.spin);
  context.scale(1, .35 + .65 * Math.abs(Math.cos(p.flip)));
  context.fillStyle = p.colour;
  context.beginPath();
  if (p.leaf) {
    context.moveTo(-size * 1.4, 0);
    context.quadraticCurveTo(0, -size, size * 1.4, 0);
    context.quadraticCurveTo(0, size, -size * 1.4, 0);
  } else {
    context.moveTo(-size, 0);
    context.bezierCurveTo(-size * .4, -size, size, -size * .9, size, 0);
    context.bezierCurveTo(size, size * .9, -size * .4, size, -size, 0);
  }
  context.fill();
  context.strokeStyle = "rgb(0 0 0 / .18)";
  context.lineWidth = 1;
  context.beginPath(); context.moveTo(-size * .8, 0); context.lineTo(size * .7, 0); context.stroke();
  context.restore();
}

// A two-turn loop. Segments with negative depth belong behind the bouquet.
export function drawRibbon(context: CanvasRenderingContext2D, width: number, height: number, time: number, colour: string, front: boolean) {
  const steps = 180;
  context.lineCap = "round";
  function point(t: number) {
    const angle = t * Math.PI * 4 + time * .55;
    const radius = width * (.52 + Math.sin(t * 7 + time) * .025);
    const depth = Math.sin(angle);
    return { x: width / 2 + Math.cos(angle) * radius, y: height * (.22 + t * .52) + depth * height * .075, depth };
  }
  for (let i = 0; i < steps; i++) {
    const a = point(i / steps), b = point((i + 1) / steps);
    if ((a.depth >= 0) !== front) continue;
    const taper = Math.min(1, i / 18, (steps - i) / 18);
    const thickness = width * .022 * taper * (1 + a.depth * .3);
    context.strokeStyle = colour; context.lineWidth = thickness;
    context.beginPath(); context.moveTo(a.x, a.y); context.lineTo(b.x, b.y); context.stroke();
    context.strokeStyle = front ? "rgb(255 255 255 / .38)" : "rgb(0 0 0 / .14)";
    context.lineWidth = thickness * .28;
    context.beginPath(); context.moveTo(a.x, a.y - thickness * .18); context.lineTo(b.x, b.y - thickness * .18); context.stroke();
  }
}
