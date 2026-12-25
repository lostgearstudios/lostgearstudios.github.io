/* What the home and beta pages share: the text on a page follows the state of its machines.
   data-text="name" shows a value, data-show="name" shows or hides, data-click="name" and data-down="name" call a method. */
class Machine {
  constructor(root) { this.root = root; this.state = {}; }
  find(name) { return this.root.querySelector('[data-' + name + ']'); }
  findAll(name) { return this.root.querySelectorAll('[data-' + name + ']'); }
  bind() {
    this.findAll('click').forEach((part) => part.addEventListener('click', (event) => this[part.dataset.click](event)));
    this.findAll('down').forEach((part) => part.addEventListener('pointerdown', (event) => this[part.dataset.down](event)));
  }
  setState(change, then) {
    Object.assign(this.state, typeof change === 'function' ? change(this.state) : change);
    this.show();
    if (then) then();
  }
  fill(values) {
    this.findAll('text').forEach((part) => { const text = String(values[part.dataset.text]); if (part.textContent !== text) part.textContent = text; });
    this.findAll('show').forEach((part) => { part.hidden = !values[part.dataset.show]; });
  }
}
