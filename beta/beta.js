/* The beta page: screenshots to swipe through and a rocket that leaves when all three steps are done. */
const round = (value) => Math.round(value * 100) / 100;
const SHOT_COUNT = 5;
const wrapped = (index) => ((index % SHOT_COUNT) + SHOT_COUNT) % SHOT_COUNT;
const CLOUDS = Array.from({ length: 12 }, (_, index) => ({ side: index % 2 ? 1 : -1, reach: 0.35 + ((index * 37) % 10) / 14, late: (index % 6) * 0.13 }));
const BURN = 0.9, AWAY = 4.2;

class Beta extends Machine {
  constructor(root) {
    super(root);
    this.state = { shot: 0, done: [false, false, false] };
    this.place = 0; this.pull = 0; this.flight = -1;
  }
  start() {
    this.bind();
    this.still = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.onMove = (event) => { if (this.swipe) { this.pull = -(event.clientX - this.swipe.x) / this.swipe.width; } };
    this.onUp = () => { if (!this.swipe) return; this.swipe = null; const step = Math.abs(this.pull) > 0.14 ? Math.sign(this.pull) : 0; this.place += this.pull; this.pull = 0; if (step) this.go(step); };
    window.addEventListener('pointermove', this.onMove); window.addEventListener('pointerup', this.onUp); window.addEventListener('pointercancel', this.onUp);
    this.findAll('tick').forEach((button, index) => button.addEventListener('click', () => this.tick(index)));
    this.last = performance.now();
    const loop = (now) => { this.frame = requestAnimationFrame(loop); this.step(Math.min(0.05, (now - this.last) / 1000), now / 1000); this.last = now; };
    this.frame = requestAnimationFrame(loop);
  }
  go(step) { this.setState((state) => ({ shot: state.shot + step })); }
  step(seconds, now) {
    const root = this.root;
    const still = this.still.matches;
    if (!this.swipe) this.place += (this.state.shot - this.place) * (still ? 1 : Math.min(1, seconds * 11));
    const place = this.place + this.pull, half = SHOT_COUNT / 2;
    root.querySelectorAll('[data-shot]').forEach((shot, index) => {
      const offset = wrapped(index - place + half) - half;
      shot.style.transform = 'translateX(' + round(offset * 100) + '%)'; shot.style.visibility = Math.abs(offset) < 1 ? 'visible' : 'hidden';
    });
    /* Lift-off: the engine lights, shakes the rocket, and then it goes. */
    if (this.flight >= 0) this.flight = still ? BURN + 1.1 : Math.min(9, this.flight + seconds);
    const t = this.flight, burning = t >= 0, up = burning ? Math.max(0, t - BURN) : 0, shake = burning && !still && t < BURN + 1 ? Math.sin(now * 70) * 0.25 : 0;
    const rocket = root.querySelector('[data-rocket]'), flame = root.querySelector('[data-flame]');
    rocket.style.transform = 'translate(' + round(shake) + '%,' + round(-9 * up * up) + '%)'; rocket.style.visibility = up > AWAY ? 'hidden' : 'visible';
    flame.style.opacity = burning ? round(Math.min(1, t * 2.5)) : 0; flame.style.transform = 'scaleY(' + round((0.35 + Math.min(0.65, Math.max(0, t) * 0.7)) * (still ? 1 : 0.94 + 0.06 * Math.sin(now * 37))) + ')';
    root.querySelectorAll('[data-cloud]').forEach((cloud, index) => {
      const { side, reach, late } = CLOUDS[index], age = t - 0.15 - late, life = age / 3.4;
      if (age <= 0 || life >= 1) { cloud.style.opacity = 0; return; }
      const out = 1 - Math.pow(1 - life, 3);
      cloud.style.opacity = round(Math.min(1, life * 8) * (1 - life) * 0.95);
      cloud.style.transform = 'translate(' + round(side * reach * out * 190) + '%,' + round(12 - out * 24 * reach) + '%) scale(' + round(0.5 + out * 1.1) + ')';
    });
  }
  tick(index) {
    const done = this.state.done.map((value, at) => (at === index ? !value : value));
    this.flight = done.every(Boolean) ? 0 : -1; this.setState({ done });
  }
  show() {
    const { done, shot } = this.state, count = done.filter(Boolean).length;
    this.fill({
      caption: this.findAll('shot')[wrapped(shot)].dataset.caption, ready: count === 3,
      padText: count === 3 ? 'Lift-off! Now keep the game installed for at least 14 days and play now and then. That\'s all Google needs.' : count ? (3 - count) + (count === 2 ? ' lamp' : ' lamps') + ' to go.' : 'Fuelled up and waiting for you.',
    });
    this.findAll('lamp').forEach((lamp, index) => { lamp.style.opacity = done[index] ? 1 : 0; });
    this.findAll('tick').forEach((button, index) => { button.setAttribute('aria-pressed', done[index]); button.textContent = done[index] ? 'Done, lamp lit' : 'I did this'; });
  }
  next() { this.go(1); }
  previous() { this.go(-1); }
  again() { this.flight = 0; }
  swipeDown(event) {
    if (event.button) return;
    this.swipe = { x: event.clientX, width: this.find('phone').clientWidth }; this.place = this.state.shot;
  }
}

const page = new Beta(document.getElementById('page'));
page.start();
