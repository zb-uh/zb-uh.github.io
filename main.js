const nav = document.querySelector('nav');
const hero = document.querySelector('header');
const menu = document.querySelector('.menu');
function updateNav() {
  nav.classList.toggle('sand', hero.getBoundingClientRect().bottom <= nav.offsetHeight);
}
updateNav();
window.addEventListener('scroll', updateNav, {passive:true});
window.addEventListener('resize', updateNav);
function toggleMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
nav.addEventListener('click', event => toggleMenu(event.target === menu && menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    entry.target.classList.toggle('paused', !entry.isIntersecting);
    if (entry.isIntersecting) entry.target.classList.add('seen');
  }
});
document.querySelectorAll('.scene').forEach(scene => observer.observe(scene));
// The footer landscape is cropped from the left on narrow screens.
const dunes = document.querySelector('.desert');
const footerRunner = dunes.querySelector('.runner');
new ResizeObserver(() => {
  const visibleWidth = dunes.parentElement.clientWidth / dunes.getBoundingClientRect().width;
  footerRunner.style.setProperty('--span', visibleWidth * dunes.viewBox.baseVal.width + 'px');
}).observe(dunes.parentElement);
const mascot = document.querySelector('.mascot');
mascot.addEventListener('click', () => {
  mascot.classList.remove('wave');
  void mascot.offsetWidth;
  mascot.classList.add('wave');
});
document.querySelectorAll('.tail').forEach(tail => tail.style.animationDuration = (6+Math.random()*4)+'s');

nav.addEventListener('focusout', event => {
  if (!nav.contains(event.relatedTarget)) toggleMenu(false);
});
const motion = document.querySelector('.motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function updateMotion() {
  const stopped = document.body.classList.contains('still');
  motion.hidden = reduced.matches;
  motion.textContent = stopped ? 'Resume motion' : 'Pause motion';
  mascot.disabled = stopped || reduced.matches;
}
motion.addEventListener('click', () => {
  document.body.classList.toggle('still');
  updateMotion();
});
reduced.addEventListener('change', updateMotion);
updateMotion();
