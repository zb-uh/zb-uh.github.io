const nav = document.querySelector('nav');
const hero = document.querySelector('header');
const menu = document.querySelector('.menu');
function updateNav() {
  nav.classList.toggle('scrolled', window.scrollY > 12);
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
  syncGaits();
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
// Drive the legs from distance travelled. Opposite front and rear feet
// plant together, then bend inward as they swing forward.
const runners = [...document.querySelectorAll('.runner')].map(runner => {
  const scale = runner.firstElementChild.transform.baseVal.getItem(1).matrix.a;
  const tail = runner.querySelector('.tail');
  const limbs = [...runner.querySelectorAll('.step path')].map(path => {
    const rest = path.getAttribute('d');
    const [x,y,kx,ky,fx,fy] = rest.match(/-?\d+/g).map(Number);
    return {path,rest,x,y,kx,ky,fx,fy};
  });
  let moving = false;
  function pose() {
    const style = getComputedStyle(runner);
    const pace = Number(style.getPropertyValue('--pace'));
    if (!pace) {
      if (moving) {
        limbs.forEach(({path,rest}) => path.setAttribute('d',rest));
        tail.removeAttribute('transform');
        moving = false;
      }
      return;
    }
    moving = true;
    const distance = new DOMMatrixReadOnly(style.transform).e / scale;
    const cycle = distance / 44;
    tail.setAttribute('transform', 'rotate('+ (pace*9*Math.sin(2*Math.PI*cycle)) +')');
    limbs.forEach(({path,x,y,kx,ky,fx,fy},i) => {
      const t = ((cycle + (i===1 || i===2 ? .5 : 0)) % 1 + 1) % 1;
      const swing = Math.max(0,(t-.42)/.58);
      const lift = Math.sin(Math.PI*swing)*pace;
      const reach = (Math.min(t,.42)*-44 + 9.24 + 18.48*swing*swing*(3-2*swing))*pace;
      const side = Math.sign(y);
      const knee = ky + side*(lift*2.5 - Math.abs(reach)*.32);
      const toe = fy - side*lift*3.8;
      path.setAttribute('d',`M${x} ${y}L${kx+reach*.54} ${knee}L${fx+reach} ${toe}l3 0`);
    });
  }
  return {runner,pose};
});
let gaitFrame;
function syncGaits() {
  cancelAnimationFrame(gaitFrame);
  if (reduced.matches) {
    runners.forEach(item => item.pose());
    return;
  }
  if (document.body.classList.contains('still')) return;
  const visible = runners.filter(({runner}) =>
    !runner.closest('.paused') && runner.ownerSVGElement.clientWidth);
  if (!visible.length) return;
  function tick() {
    visible.forEach(item => item.pose());
    gaitFrame = requestAnimationFrame(tick);
  }
  tick();
}
window.addEventListener('resize',syncGaits);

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
  syncGaits();
}
motion.addEventListener('click', () => {
  document.body.classList.toggle('still');
  updateMotion();
});
reduced.addEventListener('change', updateMotion);
updateMotion();
