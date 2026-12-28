/* The home page: the lighthouse, the small Ferrite Frontier factory, the production line and the rocket. */
const TAU = Math.PI * 2;
const round = (value) => Math.round(value * 100) / 100;
const smooth = (value) => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
/* The 24 pictures of a turning part sit in a sheet of 6 by 4. */
const showFrame = (element, frame) => { element.style.backgroundPosition = (frame % 6) * 20 + '% ' + Math.floor(frame / 6) * 33.3333 + '%'; };

const SOCKET = { x: 0.3286, y: 0.5719 }, ADRIFT = { x: 0.145, y: 0.865 };

/* Ferrite Frontier: where the game's own sprites sit in the sheet. */
const SHEET = './img/game.webp';
const STRIPS = {"straight":[[924,428],[1188,428],[1452,428],[1716,428],[0,560],[264,560],[528,560],[792,560],[1056,560],[1320,560],[1584,560],[1848,560],[132,692],[396,692],[660,692],[924,692]],"corner":[[1056,428],[1320,428],[1584,428],[1848,428],[132,560],[396,560],[660,560],[924,560],[1188,560],[1452,560],[1716,560],[0,692],[264,692],[528,692],[792,692],[1056,692]],"head":[[1712,164],[1844,164],[0,296],[132,296],[264,296],[396,296],[528,296],[660,296],[792,296],[924,296],[1056,296],[1188,296],[1320,296],[1452,296],[1584,296],[1716,296],[1848,296],[0,428],[132,428],[264,428],[396,428],[528,428],[660,428],[792,428]],"ground":[[1452,692],[396,824],[1320,824],[264,956],[1584,692],[528,824],[1452,824],[396,956],[1716,692],[660,824],[1584,824],[528,956],[1848,692],[792,824],[1716,824],[660,956],[0,824],[924,824],[1848,824],[792,956],[132,824],[1056,824],[0,956],[924,956],[264,824],[1188,824],[132,956],[1056,956]]};
const CELL = 128, COLUMNS = 6, ROWS = 4, GOAL = 8, BELT_SPEED = 2.1, GAP = 0.55;
const UP = 0, RIGHT = 1, DOWN = 2, LEFT = 3;
const STEP_X = [0, 1, 0, -1], STEP_Y = [-1, 0, 1, 0];
/* The line from the miner to the terminal. `out` is the way each cell sends its goods. */
const LINE = [
  { x: 0, y: 0, out: RIGHT, kind: 'miner' }, { x: 1, y: 0, out: RIGHT }, { x: 2, y: 0, out: RIGHT, loose: 3 }, { x: 3, y: 0, out: RIGHT, kind: 'smelter' },
  { x: 4, y: 0, out: RIGHT }, { x: 5, y: 0, out: DOWN, loose: 2 }, { x: 5, y: 1, out: DOWN }, { x: 5, y: 2, out: DOWN, loose: 3 }, { x: 5, y: 3, out: LEFT },
  { x: 4, y: 3, out: LEFT, kind: 'press' }, { x: 3, y: 3, out: LEFT, loose: 1 }, { x: 2, y: 3, out: LEFT }, { x: 1, y: 3, out: LEFT }, { x: 0, y: 3, out: LEFT, kind: 'terminal' },
];
const SMELTER = 3, PRESS = 9, END = LINE.length - 1;
const LOOSE = LINE.map((cell, index) => index).filter((index) => LINE[index].loose);
const wayIn = (index) => (index ? LINE[index - 1].out : LINE[0].out);
const startTurns = () => LINE.map((cell) => cell.loose || 0);

/* Satisfactory Planner */
const MOST_MACHINES = 5, EACH = 15, ORDER = 45;
const BELT_FROM = { x: 0.1655, y: 0.6876 }, BELT_TO = { x: 0.9038, y: 0.4622 };

class Home extends Machine {
  constructor(root) {
    super(root);
    this.state = { hero: false, turns: startTurns(), plates: 0, machines: 1, plannerDone: false, ferriteEver: false, toast: '', sound: false, caught: false };
    this.gear = { ...ADRIFT, mode: 'adrift' }; this.gearTime = 0; this.beam = 0; this.sweep = 0;
    this.goods = []; this.angles = this.state.turns.map((turn) => turn); this.wait = 0; this.stock = 0; this.flight = 0;
  }
  start() {
    this.bind();
    this.still = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.onMove = (event) => this.dragMove(event);
    this.onUp = (event) => this.dragEnd(event);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    this.sheet = new Image();
    this.findAll('tile').forEach((tile) => tile.addEventListener('click', () => this.turnBelt(+tile.dataset.tile)));
    this.last = performance.now();
    const loop = (now) => { this.frame = requestAnimationFrame(loop); this.step(Math.min(0.05, (now - this.last) / 1000), now / 1000); this.last = now; };
    this.frame = requestAnimationFrame(loop);
  }
  /* Only what is on screen moves. */
  visible(name) { return this.near(name, 80); }
  near(name, margin = 700) { const box = this.root.querySelector('[data-board="' + name + '"]').getBoundingClientRect(); return box.bottom > -margin && box.top < window.innerHeight + margin; }

  step(seconds, now) {
    this.calm = this.still.matches;
    const pace = this.calm ? 0 : 1;
    if (this.visible('hero')) { this.stepHero(seconds, now, pace); this.stepTooth(now, pace); }
    if (this.near('ferrite')) { if (!this.sheet.src) this.sheet.src = SHEET; this.stepFerrite(seconds, now); }
    if (this.visible('planner')) this.stepPlanner(seconds);
    if (this.visible('orbit')) this.stepRocket(seconds, now);
  }

  stepHero(seconds, now, pace) {
    const gear = this.gear, button = this.find('gear'), scene = this.find('float');
    scene.style.transform = 'translateY(' + round(pace ? Math.sin(now * 0.7) * 5 : 0) + 'px)';
    if (gear.mode === 'flying') {
      gear.way = Math.min(1, gear.way + (this.calm ? 1 : seconds * 1.9)); const t = smooth(gear.way);
      gear.x = gear.from.x + (SOCKET.x - gear.from.x) * t; gear.y = gear.from.y + (SOCKET.y - gear.from.y) * t - Math.sin(t * Math.PI) * gear.arc;
      if (gear.way >= 1) this.gearIn();
    }
    if (gear.mode === 'back') { const k = Math.min(1, seconds * 6); gear.x += (ADRIFT.x - gear.x) * k; gear.y += (ADRIFT.y - gear.y) * k; if (Math.abs(gear.x - ADRIFT.x) < 0.002) gear.mode = 'adrift'; }
    const bob = gear.mode === 'adrift' && pace ? Math.sin(now * 1.1) * 0.012 : 0, size = button.offsetWidth;
    button.style.transform = 'translate(' + round(gear.x * scene.offsetWidth - size / 2) + 'px,' + round((gear.y + bob) * scene.offsetHeight - size / 2) + 'px)';
    if (this.state.hero) { this.power = Math.min(1, (this.power || 0) + seconds * 0.6); this.gearTime += seconds * pace * this.power * 21; }
    showFrame(button, Math.floor(this.gearTime) % 24);
    this.beam += ((this.state.hero ? 1 : 0) - this.beam) * Math.min(1, seconds * 1.1);
    this.sweep += seconds * pace * 0.62 * this.beam;
    const turn = this.calm ? 0.55 : Math.cos(this.sweep), facing = Math.pow(1 - Math.abs(turn), 2);
    const beam = this.find('beam'), halo = this.find('halo');
    beam.style.transform = 'translateY(-50%) rotate(' + round(turn > 0 ? 5 : -5) + 'deg) scaleX(' + round(turn) + ')';
    beam.style.opacity = round(this.beam * Math.min(1, Math.abs(turn) * 2.5));
    halo.style.opacity = round(this.beam * (0.5 + 0.5 * facing)); halo.style.transform = 'scale(' + round(0.7 + 0.6 * facing) + ')';
  }
  gearIn() {
    this.gear = { ...SOCKET, mode: 'in' }; this.power = 0; this.clunk(); this.setState({ hero: true });
    this.won('The light is back on. One machine running.');
  }
  fly() { const { x, y } = this.gear; this.gear = { x, y, mode: 'flying', way: 0, from: { x, y }, arc: Math.hypot(x - SOCKET.x, y - SOCKET.y) * 0.3 }; }
  spotOf(event) { const box = this.find('float').getBoundingClientRect(); return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height }; }
  gearDown(event) {
    if (event.button || this.state.hero) return;
    event.preventDefault(); const spot = this.spotOf(event);
    this.drag = { dx: this.gear.x - spot.x, dy: this.gear.y - spot.y, x: event.clientX, y: event.clientY, moved: false }; this.gear.mode = 'held';
  }
  dragMove(event) {
    const drag = this.drag; if (!drag) return;
    if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 6) drag.moved = true;
    const spot = this.spotOf(event); this.gear.x = spot.x + drag.dx; this.gear.y = spot.y + drag.dy;
  }
  dragEnd(event) {
    const drag = this.drag; if (!drag) return; this.drag = null; this.dropped = performance.now();
    const close = Math.hypot(this.gear.x - SOCKET.x, this.gear.y - SOCKET.y) < 0.13;
    if (event.type !== 'pointercancel' && (close || !drag.moved)) this.fly(); else this.gear.mode = 'back';
  }
  gearClick() { if (!this.state.hero && this.gear.mode !== 'flying' && performance.now() - (this.dropped || 0) > 300) this.fly(); }
  stepTooth(now, pace) {
    const tooth = this.find('tooth'), sky = tooth.parentElement, wide = sky.clientWidth > 900;
    if (this.flee > 0) this.flee -= 0.012;
    const boost = Math.max(0, this.flee || 0), t = pace ? now * 0.12 : 0.6, left = wide ? sky.clientWidth * 0.44 : sky.clientWidth * 0.4, width = sky.clientWidth - 64 - left;
    const base = wide ? 14 : this.root.querySelector('[data-board="hero"]').offsetTop + 28;
    tooth.style.transform = 'translate(' + round(left + width * (0.5 + 0.5 * Math.sin(t))) + 'px,' + round(base + 22 * Math.sin(t * 2.3) + 22 - boost * 160) + 'px)';
    showFrame(tooth, Math.floor(pace ? now * (6 + boost * 40) : 1) % 24);
  }

  /* Ferrite Frontier: goods move along the line up to the first belt that points the wrong way. */
  firstWrong() { const index = LOOSE.find((at) => this.state.turns[at] % 4 !== 0); return index === undefined ? 99 : index; }
  turnBelt(index) {
    if (this.firstWrong() === 99) return;
    this.beep(330, 0.06, 0.1);
    this.setState((state) => ({ turns: state.turns.map((turn, at) => (at === index ? turn + 1 : turn)) }), () => { if (this.firstWrong() === 99) { this.clunk(); this.ding(1); } });
  }
  stepFerrite(seconds, now) {
    const stop = this.firstWrong() - 0.78; let ahead = 1e9, moved = false; this.jams = {}; this.busy = {};
    this.goods.forEach((good) => {
      let most = ahead - GAP; if (good.at <= stop + 0.01) most = Math.min(most, stop);
      const next = Math.min(good.at + seconds * BELT_SPEED, Math.max(good.at, most));
      moved = next > good.at + 0.0001; if (moved) this.busy[Math.round(next)] = true; else this.jams[Math.round(next)] = true;
      good.at = next; ahead = next;
    });
    if (this.goods.length && this.goods[0].at >= END - 0.1) {
      this.goods.shift();
      if (this.state.plates < GOAL) { const plates = this.state.plates + 1; this.ding(plates); this.setState({ plates }); if (plates === GOAL) { this.won(this.state.ferriteEver ? 'Contract complete, again.' : 'Contract complete. The full game has a lot more of these.'); this.setState({ ferriteEver: true }); } }
    }
    const lastGood = this.goods[this.goods.length - 1]; this.wait += seconds;
    this.mining = !lastGood || lastGood.at > GAP || moved;
    if (this.wait > 0.75 && (!lastGood || lastGood.at >= GAP - 0.01)) { this.goods.push({ at: 0 }); this.wait = 0; }
    this.state.turns.forEach((turn, index) => { this.angles[index] += (turn - this.angles[index]) * (this.calm ? 1 : Math.min(1, seconds * 16)); });
    this.drawPlot(now, seconds);
  }
  placeOn(at) {
    const index = Math.min(END, Math.round(at)), cell = LINE[index], from = wayIn(index), part = at - index;
    const x = cell.x + 0.5, y = cell.y + 0.5;
    if (from === cell.out) return { x: x + STEP_X[cell.out] * part, y: y + STEP_Y[cell.out] * part };
    const t = (part + 0.5) * Math.PI / 2; /* a quarter circle around the inner corner */
    const cx = x + (STEP_X[cell.out] - STEP_X[from]) * 0.5, cy = y + (STEP_Y[cell.out] - STEP_Y[from]) * 0.5;
    return { x: cx + (STEP_X[from] * Math.sin(t) - STEP_X[cell.out] * Math.cos(t)) * 0.5, y: cy + (STEP_Y[from] * Math.sin(t) - STEP_Y[cell.out] * Math.cos(t)) * 0.5 };
  }
  drawPlot(now, seconds) {
    const canvas = this.find('plot'), sheet = this.sheet; if (!sheet.complete || !sheet.naturalWidth) return;
    const width = Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1)); if (canvas.width !== width) { canvas.width = width; canvas.height = Math.round((width * ROWS) / COLUMNS); }
    const pen = canvas.getContext('2d'), scale = width / (COLUMNS * CELL), time = this.calm ? 0 : now;
    const put = (from, size, x, y, options) => {
      const { angle = 0, alpha = 1, flip = false, zoom = 1, add = false } = options || {};
      pen.save(); pen.translate(x, y); if (angle) pen.rotate(angle); pen.scale(flip ? -zoom : zoom, zoom); pen.globalAlpha = alpha; if (add) pen.globalCompositeOperation = 'lighter';
      pen.drawImage(sheet, from[0], from[1], size, size, -size / 2, -size / 2, size, size); pen.restore();
    };
    const middle = (cell) => [(cell.x + 0.5) * CELL, (cell.y + 0.5) * CELL];
    pen.setTransform(scale, 0, 0, scale, 0, 0); pen.imageSmoothingQuality = 'high';
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLUMNS; x++) pen.drawImage(sheet, STRIPS.ground[(y * 7 + x) % 28][0], STRIPS.ground[(y * 7 + x) % 28][1], 128, 128, x * CELL, y * CELL, CELL, CELL);
    put([1188, 956], 160, 0.5 * CELL, 1.5 * CELL); put([1188, 956], 160, 0.5 * CELL, 0.5 * CELL); put([1352, 956], 160, 4.45 * CELL, 1.55 * CELL); put([1680, 956], 160, 0.52 * CELL, 2.42 * CELL, { zoom: 0.8 }); put([1516, 956], 160, 4.3 * CELL, 2.35 * CELL, { zoom: 0.62 });
    const run = Math.floor((time * BELT_SPEED * 32) % 16);
    LINE.forEach((cell, index) => {
      if (cell.kind) return;
      const bend = wayIn(index) !== cell.out, jammed = this.jams[index], angle = (cell.out + this.angles[index]) * Math.PI / 2, [x, y] = middle(cell);
      const mirrored = bend && (cell.out - wayIn(index) + 4) % 4 === 1;
      put(jammed ? (bend ? [1320, 692] : [1188, 692]) : (bend ? STRIPS.corner : STRIPS.straight)[run], 128, x, y, { angle, flip: mirrored });
    });
    this.goods.forEach((good) => { const spot = this.placeOn(good.at); put(good.at < SMELTER ? [1160, 164] : good.at < PRESS ? [1244, 164] : [1328, 164], 80, spot.x * CELL, spot.y * CELL); });
    const wrong = this.firstWrong();
    LOOSE.forEach((index) => { if (this.state.turns[index] % 4) { const [x, y] = middle(LINE[index]); put([1580, 164], 128, x, y, { zoom: this.calm ? 0.94 : 0.92 + 0.05 * Math.sin(now * 5), alpha: index === wrong ? 1 : 0.55 }); } });
    const lamp = (x, y, on) => put([on ? 1412 : 1456, 164], 40, x, y);

    const [minerX, minerY] = middle(LINE[0]), mining = this.mining;
    put(mining ? [0, 0] : [164, 0], 160, minerX, minerY); if (mining) put([328, 0], 72, minerX, minerY, { alpha: 0.6 + 0.15 * Math.sin(time * 9) });
    if (mining && !this.calm) this.fan = ((this.fan || 0) + seconds * 1.6 * TAU) % TAU;
    put([mining ? 404 : 536, 0], 128, minerX, minerY, { angle: this.fan || 0 }); lamp(minerX - 0.28 * CELL, minerY - 0.28 * CELL, mining);

    const [smeltX, smeltY] = middle(LINE[SMELTER]), hot = this.busy[SMELTER] || this.busy[SMELTER - 1]; this.heat = Math.max(0, Math.min(1, (this.heat || 0) + (hot ? seconds * 5 : -seconds * 0.8)));
    put(this.heat > 0.3 ? [668, 0] : [832, 0], 160, smeltX, smeltY); put([996, 0], 128, smeltX, smeltY, { alpha: this.heat * (0.8 + 0.2 * Math.sin(time * 13)) }); put([1128, 0], 128, smeltX + 0.16 * CELL, smeltY, { alpha: this.heat, add: true }); lamp(smeltX - 0.305 * CELL, smeltY - 0.305 * CELL, this.heat > 0.3);
    if (this.heat > 0.3 && !this.calm) for (let puff = 0; puff < 3; puff++) { const t = (time * 0.6 + puff / 3) % 1; put([1544, 164], 32, smeltX - 0.22 * CELL - t * 26, smeltY + 0.2 * CELL - t * 44, { alpha: 0.6 * (1 - t), zoom: 0.6 + t * 1.3 }); }

    const [pressX, pressY] = middle(LINE[PRESS]), pressing = this.busy[PRESS] || this.busy[PRESS - 1]; this.push = Math.max(0, Math.min(1, (this.push || 0) + (pressing ? seconds * 6 : -seconds * 1.4)));
    put(this.push > 0.3 ? [1260, 0] : [1424, 0], 160, pressX, pressY); put(this.push > 0.3 && !this.calm ? STRIPS.head[Math.floor(time * 30) % 24] : [1588, 0], 128, pressX, pressY); lamp(pressX - 0.305 * CELL, pressY - 0.305 * CELL, this.push > 0.3);

    const [endX, endY] = middle(LINE[END]), full = this.state.plates >= GOAL, pulse = 0.5 + 0.5 * Math.sin(time * (full ? 5 : 3));
    put([1720, 0], 160, endX, endY); put([660, 164], 128, endX, endY, { alpha: full ? 0.35 * pulse + 0.15 : 0.12, add: true });
    pen.lineWidth = 9; pen.lineCap = 'round'; pen.strokeStyle = '#100D1B'; pen.beginPath(); pen.arc(endX, endY, 39, 0, TAU); pen.stroke();
    if (this.state.plates) { pen.strokeStyle = full ? '#7CF0A6' : '#3DD6C0'; pen.lineWidth = 6; pen.beginPath(); pen.arc(endX, endY, 39, -TAU / 4, -TAU / 4 + (TAU * this.state.plates) / GOAL); pen.stroke(); }
    put([132, 164], 128, endX, endY, { angle: time * 0.14, zoom: 0.72 }); put([1884, 0], 128, endX, endY, { zoom: 0.86 }); put([full ? 924 : 792, 164], 128, endX, endY, { angle: time * 1.6 }); put([full ? 528 : 396, 164], 128, endX, endY); put([full ? 1108 : 1056, 164], 48, endX, endY, { alpha: pulse * 0.8, add: true });
  }
  shuffle() { this.goods = []; this.setState({ turns: startTurns(), plates: 0 }); }

  /* Satisfactory Planner: every machine sends its own plates down the belt. */
  setMachines(change) {
    const machines = Math.max(1, Math.min(MOST_MACHINES, this.state.machines + change)); if (machines === this.state.machines) return;
    this.clunk(); this.setState({ machines });
    if (machines * EACH === ORDER && !this.state.plannerDone) { this.setState({ plannerDone: true }); this.won('Forty-five a minute, exactly as planned.'); }
  }
  stepPlanner(seconds) {
    if (!this.calm) this.stock += seconds * 0.15;
    const scene = this.root.querySelector('[data-board="planner"]'), width = scene.clientWidth, height = scene.clientHeight, room = 0.32;
    this.root.querySelectorAll('[data-stock]').forEach((plate, index) => {
      const machine = index % MOST_MACHINES, from = ((machine - 2) * 1.9 + 4.6) / 9.2;
      const way = ((((machine * room) / this.state.machines + this.stock) % room) + room) % room + Math.floor(index / MOST_MACHINES) * room;
      const shown = machine < this.state.machines && way > from && way < 0.985;
      plate.style.opacity = shown ? round(Math.min(1, (way - from) * 30, (0.985 - way) * 30)) : 0;
      if (shown) plate.style.transform = 'translate(' + round((BELT_FROM.x + (BELT_TO.x - BELT_FROM.x) * way - 0.03) * width) + 'px,' + round((BELT_FROM.y + (BELT_TO.y - BELT_FROM.y) * way) * height - width * 0.0195) + 'px)';
    });
  }

  /* The rocket flies once around the planet and lands where it stood. */
  launch() { if (!this.flight) { this.flight = 0.0001; this.beep(90, 0.9, 0.2); } }
  stepRocket(seconds, now) {
    if (this.flight) this.flight += seconds / (this.calm ? 0.05 : 7);
    if (this.flight >= 1) { this.flight = 0; this.clunk(); }
    const t = this.flight, way = smooth(t), up = Math.min(1, Math.sin(t * Math.PI) * 2.6), ship = this.find('ship'), size = ship.offsetHeight, room = ship.parentElement.clientWidth;
    const angle = way * TAU - TAU / 4, reach = room * 0.295 + size * (0.45 + 0.02 * up);
    ship.style.transform = 'translate(' + round(Math.cos(angle) * reach) + 'px,' + round(Math.sin(angle) * reach) + 'px) rotate(' + round((angle * 360) / TAU + 90 + smooth(up) * 82 * (t > 0.9 ? 1 - smooth((t - 0.9) * 10) : 1)) + 'deg)';
    const flame = this.find('flame'); flame.style.opacity = round(up); flame.style.transform = 'scaleY(' + round(0.7 + 0.3 * Math.sin(now * 31) * up) + ')';
  }

  beep(pitch, length, volume) {
    if (!this.state.sound) return;
    this.audio = this.audio || new (window.AudioContext || window.webkitAudioContext)();
    const tone = this.audio.createOscillator(), level = this.audio.createGain(), start = this.audio.currentTime;
    tone.type = 'triangle'; tone.frequency.value = pitch; level.gain.setValueAtTime(volume || 0.16, start); level.gain.exponentialRampToValueAtTime(0.001, start + length);
    tone.connect(level).connect(this.audio.destination); tone.start(start); tone.stop(start + length);
  }
  clunk() { this.beep(170, 0.12); this.beep(95, 0.2); }
  ding(step) { this.beep(392 * Math.pow(2, [0, 2, 4, 7, 9][(step || 0) % 5] / 12), 0.45, 0.1); }
  say(toast) { this.setState({ toast }); clearTimeout(this.toastTimer); this.toastTimer = setTimeout(() => this.setState({ toast: '' }), 4600); }
  won(text) { this.say(text); [0, 1, 2, 3].forEach((note) => setTimeout(() => this.ding(note), note * 110)); }
  catchTooth() {
    this.flee = 1; this.won(this.state.caught ? 'Caught it again. It never stays.' : 'You caught our lost tooth! We could put it back, but then we\'d need a new name.');
    this.setState({ caught: true });
  }

  show() {
    const state = this.state, fixed = [state.hero, state.ferriteEver, state.plannerDone], count = fixed.filter(Boolean).length;
    const wrong = LOOSE.filter((index) => state.turns[index] % 4 !== 0), done = state.plates >= GOAL, rate = state.machines * EACH, machineText = state.machines + (state.machines === 1 ? ' machine' : ' machines');
    this.fill({
      heroOpen: !state.hero, heroFixed: state.hero, ferriteDone: done, plates: state.plates, rate, machineText,
      heroText: state.hero ? 'Light\'s on. Ships everywhere say thanks.' : 'Drag the gear into the engine house.',
      ferriteText: done ? 'Contract complete. Meridian will want it with fewer machines next time.' : wrong.length ? (wrong.length === 1 ? 'One belt points the wrong way.' : wrong.length + ' belts point the wrong way.') + ' Tap to turn them.' : 'It runs! Ore in, plates out.',
      plannerText: rate === ORDER ? 'Exactly right. Now do that for a few hundred parts, or let the planner do it.' : rate < ORDER ? 'Each machine makes ' + EACH + ' plates a minute. The order asks for ' + ORDER + '.' : 'Too many. ' + (rate - ORDER) + ' plates a minute have nowhere to go.',
      footerText: count === 3 ? 'All three machines run. You\'re hired.' : count ? count + ' of 3 machines running.' : 'Three machines on this page are waiting for you.',
    });
    this.findAll('lamp').forEach((lamp, index) => lamp.classList.toggle('on', fixed[index]));
    this.find('score').setAttribute('aria-label', count + ' of 3 machines running');
    this.find('sound').setAttribute('aria-pressed', state.sound);
    this.find('soundmark').setAttribute('d', state.sound ? 'M14 8Q16 11 14 14M17 5.5Q21 11 17 16.5' : 'M14.5 8.5L19.5 13.5M19.5 8.5L14.5 13.5');
    this.find('light').style.opacity = state.hero ? 1 : 0;
    this.find('gear').setAttribute('aria-label', state.hero ? 'The gear, turning in the engine house' : 'The lost gear. Put it in the engine house.');
    this.find('gear').setAttribute('aria-disabled', state.hero);
    this.find('count').style.color = done ? '#7CF0A6' : '#F3EEFA'; this.find('bar').style.width = (state.plates / GOAL) * 100 + '%';
    this.findAll('tile').forEach((tile) => { tile.hidden = !wrong.length; tile.setAttribute('aria-label', 'Turn this belt. ' + (state.turns[tile.dataset.tile] % 4 ? 'It points the wrong way.' : 'It points the right way.')); });
    this.findAll('line').forEach((line) => { line.style.opacity = +line.dataset.line === state.machines ? 1 : 0; });
    this.root.querySelector('[data-board="planner"]').setAttribute('aria-label', 'A production line with ' + machineText);
    this.find('rate').style.color = rate === ORDER ? '#7FE0A8' : '#FFFFFF';
    const toast = this.find('toast'); toast.hidden = !state.toast; toast.textContent = state.toast;
  }
  /* The light in the dark coughs, flares and burns on. */
  flicker(event) { const light = event.currentTarget; light.classList.remove('flicker'); void light.offsetWidth; light.classList.add('flicker'); }
  less() { this.setMachines(-1); }
  more() { this.setMachines(1); }
  toggleSound() { this.setState({ sound: !this.state.sound }, () => this.ding(2)); }
}

const page = new Home(document.getElementById('page'));
page.start();
