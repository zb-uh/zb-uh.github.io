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
new ResizeObserver(() => {
  const visibleWidth = dunes.parentElement.clientWidth / dunes.getBoundingClientRect().width;
  dunes.style.setProperty('--span', visibleWidth * dunes.viewBox.baseVal.width + 'px');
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
// One walk and settling sequence. Keep time only while the footer is visible.
const coyote = document.getElementById('coyote');
const parts = Object.fromEntries([...coyote.querySelectorAll('[id]')].map(node => [node.id,node]));
let elapsed = 0;
function poseCoyote(t) {
  const ease = (a,b) => {
    const u = Math.min(1,Math.max(0,(t-a)/(b-a)));
    return u*u*(3-2*u);
  };
  const set = (name,attr,value) => parts[name].setAttribute(attr,value);
  const move = (name,x,y,angle=0) => set(name,'transform',`translate(${x} ${y}) rotate(${angle})`);
  const turn = ease(3.1,4.25), side = 1-turn;
  const sit = ease(4,4.9);
  const walk = 1-ease(3,4.2);
  const braking = Math.min(1.2,Math.max(0,t-3));
  const travel = 48*Math.min(t,3) + 48*braking - 20*braking**2;
  const phase = travel / 36;
  const lift = ease(6.3,6.85)-ease(7.85,8.4);
  const rub = lift*Math.sin((t-6.85)*Math.PI*8);
  const bob = Math.cos(4*Math.PI*phase)*walk;
  const hip = -19*side, shoulder = 17*side;
  const rump = -32+20*sit+bob;
  const chest = -34-3*sit+bob;
  coyote.setAttribute('transform',`translate(${travel-172.8} 0)`);
  // Offset the four footfalls. A paw stays on the sand for half a stride.
  function leg(name,front,near,offset) {
    const step = (phase+offset)%1;
    const reach = (step<.5 ? 9-36*step : -9*Math.cos((step-.5)*2*Math.PI))*walk;
    const rise = step<.5 ? 0 : 6*Math.sin((step-.5)*2*Math.PI)*walk;
    const x = (front?shoulder:hip)+(near?1:-1)*(front?9:12)*turn;
    const y = front?chest:rump;
    const foot = x+reach+(front?0:-4)*side;
    const knee = x+reach*.38+(front?-3:6)*side;
    set(name,'d',`M${x} ${y}L${knee} ${y*.63-rise}L${foot-3*side} ${-8-rise}L${foot} ${-2-rise}h${3*side}`);
  }
  leg('far-hind',false,false,.5);
  leg('far-front',true,false,.25);
  leg('near-front',true,true,.75);
  leg('near-hind',false,true,0);
  set('torso','d',`M${hip-12} ${rump} Q${hip-12} ${rump-13} ${hip+2} ${rump-13}
    L${shoulder} ${chest-12} Q${shoulder+14} ${chest-14} ${shoulder+11} ${chest+9}
    Q${hip+10} ${rump+9} ${hip-9} ${rump+7}Z`);
  set('bib','d',`M${shoulder+8} ${chest-8}q10 22 -12 20l-17 -5Q${shoulder} ${chest+10} ${shoulder+8} ${chest-8}`);
  set('bib','opacity',side);
  move('haunch',hip,rump);
  set('haunch','opacity',sit);
  move('brush',hip-9*side,rump-4+7*sit,-32*side+walk*5*Math.sin(phase*Math.PI*2));
  move('ruff',shoulder+4*side,chest-6,-side*18);
  const hx = 27*side+lift*4, hy = chest-16+lift*2;
  move('head',hx,hy,side*8+lift*12+rub*1.5);
  move('near-ear',-14*side,0,-side*18+rub*8);
  move('far-ear',20*side,0,side*10);
  move('muzzle',-10*turn,0);
  set('muzzle','opacity',1-ease(3.25,3.9));
  set('profile','opacity',1-ease(3.25,3.9));
  set('scratch','opacity',Math.min(lift*6,1));
  set('near-hind','opacity',1-lift);
  const px = 14+lift*6+12*Math.sin(lift*Math.PI);
  const py = -3-50*lift+rub*4;
  const path = `M10 -10Q${17+23*lift} ${-3-15*lift} ${px} ${py}`;
  set('shin','d',path);
  set('ankle','d',path);
  move('paw',px,py,-30);
}
let gaitFrame;
function syncGaits() {
  cancelAnimationFrame(gaitFrame);
  if (reduced.matches) {
    poseCoyote(9);
    runners.forEach(item => item.pose());
    return;
  }
  if (document.body.classList.contains('still')) return;
  const visible = runners.filter(({runner}) =>
    !runner.closest('.paused') && runner.ownerSVGElement.clientWidth);
  if (!visible.length) return;
  const showCoyote = !dunes.closest('.paused') && dunes.closest('.seen');
  let last = performance.now();
  function tick(now) {
    if (showCoyote && elapsed < 9) {
      elapsed += Math.min(.08,(now-last)/1000);
      poseCoyote(elapsed);
    }
    last = now;
    visible.forEach(item => item.pose());
    gaitFrame = requestAnimationFrame(tick);
  }
  tick(last);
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
