// A single, short-lived score animation also handles several coins in one frame.
const score = document.querySelector('.coin-score');
const count = document.getElementById('coin-count');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let last = Number(count.textContent);

new MutationObserver(() => {
  const value = Number(count.textContent);
  score.classList.remove('bump');
  if (!reduced.matches && value > last) {
    score.dataset.pickup = `+${value - last}`;
    void score.offsetWidth;
    score.classList.add('bump');
  }
  last = value;
}).observe(count, { childList: true });

reduced.addEventListener('change', () => score.classList.remove('bump'));
