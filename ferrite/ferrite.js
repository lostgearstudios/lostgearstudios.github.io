/* The Ferrite Frontier page: the list that shows its pictures on the phone, and a landing scene that
   leans a little with the pointer. */
const LEAN_SPEED = 5, PLAIN_SHIFT = 22, PHONE_SHIFT = 14, PHONE_TURN = 12, PHONE_TILT = 7, FLOAT_HEIGHT = 4, FLOAT_SPEED = 0.8;

class FerritePage extends Machine {
  constructor(root) {
    super(root);
    this.state = { picked: 0 };
    this.lean = { x: 0, y: 0 }; this.pointer = { x: 0, y: 0 };
  }
  start() {
    this.bind();
    this.still = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.landing = this.find('landing'); this.plain = this.find('plain'); this.phone = this.find('phone');
    this.picks = [...this.findAll('pick')];
    this.picks.forEach((button, index) => button.addEventListener('click', () => this.setState({ picked: index })));
    this.showThemAll();
    this.landing.addEventListener('pointermove', (event) => this.follow(event));
    this.last = performance.now();
    const loop = (now) => { requestAnimationFrame(loop); this.step(Math.min(0.05, (now - this.last) / 1000), now / 1000); this.last = now; };
    requestAnimationFrame(loop);
  }
  follow(event) {
    const box = this.landing.getBoundingClientRect();
    this.pointer = { x: (event.clientX - box.left) / box.width - 0.5, y: (event.clientY - box.top) / box.height - 0.5 };
  }
  step(seconds, now) {
    if (this.landing.getBoundingClientRect().bottom < 0) return;
    if (this.still.matches) { this.plain.style.transform = this.phone.style.transform = ''; return; }
    const ease = Math.min(1, seconds * LEAN_SPEED), lean = this.lean;
    lean.x += (this.pointer.x - lean.x) * ease; lean.y += (this.pointer.y - lean.y) * ease;
    this.plain.style.transform = 'translateX(' + (-lean.x * PLAIN_SHIFT).toFixed(1) + 'px)';
    this.phone.style.transform = 'perspective(1200px) translate(' + (lean.x * PHONE_SHIFT).toFixed(1) + 'px,' + (Math.sin(now * FLOAT_SPEED) * FLOAT_HEIGHT).toFixed(1) + 'px) rotateY(' + (lean.x * PHONE_TURN).toFixed(2) + 'deg) rotateX(' + (-lean.y * PHONE_TILT).toFixed(2) + 'deg)';
  }
  show() {
    const picked = this.state.picked;
    this.picks.forEach((button, index) => { button.classList.toggle('on', index === picked); button.setAttribute('aria-pressed', index === picked); });
    this.findAll('screen').forEach((screen, index) => screen.classList.toggle('on', index === picked));
    this.findAll('dot').forEach((dot, index) => dot.classList.toggle('on', index === picked));
  }
  /* Until someone taps, the pictures follow each other by themselves. A line that fills up under the text keeps the
     time (ferrite.css): it waits under the mouse, under the keyboard, and while the phone is not in view. */
  showThemAll() {
    const tour = this.find('tour');
    tour.classList.add('runs');
    tour.addEventListener('click', () => tour.classList.remove('runs'));
    tour.addEventListener('animationend', (event) => {
      if (event.animationName === 'time-for-one') this.setState({ picked: (this.state.picked + 1) % this.picks.length });
    });
    new IntersectionObserver(([entry]) => tour.classList.toggle('seen', entry.isIntersecting), { threshold: 0.45 }).observe(tour);
  }
  /* The arrows of a phone. What they show is read aloud, because only one text of the list is there. */
  turnTo(step) {
    const count = this.picks.length;
    this.setState({ picked: (this.state.picked + step + count) % count });
    this.find('spoken').textContent = this.picks[this.state.picked].innerText;
  }
  next() { this.turnTo(1); }
  previous() { this.turnTo(-1); }
  flash(event) {
    const crystals = event.currentTarget;
    crystals.classList.remove('flash'); void crystals.offsetWidth; crystals.classList.add('flash');
  }
}

const page = new FerritePage(document.getElementById('page'));
page.start();
