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
// Fit the lizard's path to the visible width of the footer.
const dunes = document.querySelector('.desert');
new ResizeObserver(() => {
  const visibleWidth = dunes.parentElement.clientWidth / dunes.getBoundingClientRect().width;
  const span = visibleWidth * dunes.viewBox.baseVal.width;
  dunes.style.setProperty('--span',span+'px');
  // Follow the height of the curved sand line under the two cacti.
  const rise = 8 + 12*Math.cos((span-279)*Math.PI/320);
  dunes.style.setProperty('--rise',rise+'px');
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
const parts = Object.fromEntries(Array.from(coyote?.querySelectorAll('[id]') ?? []).map(node => [node.id,node]));
let elapsed = 0;
const scentPause = 2;
const coyoteDuration = 9 + scentPause;
function poseCoyote(seconds) {
  // Ease the stride clock to a stop while the nose keeps investigating.
  const slow = Math.max(0,Math.min(.4,seconds-1.36));
  const resume = Math.max(0,Math.min(.4,seconds-1.36-scentPause));
  const t = Math.min(seconds,1.36)+slow-slow*slow/.8+resume*resume/.8
    +Math.max(0,seconds-1.76-scentPause);
  const ease = (a,b) => {
    const u = Math.min(1,Math.max(0,(t-a)/(b-a)));
    return u*u*(3-2*u);
  };
  const set = (name,attr,value) => parts[name].setAttribute(attr,value);
  const move = (name,x,y,angle=0) => set(name,'transform',`translate(${x} ${y}) rotate(${angle})`);
  const smooth = u => u*u*(3-2*u);
  const ramp = (a,b,time=t) => smooth(Math.max(0,Math.min(1,(time-a)/(b-a))));
  const mix = (a,b,u) => a+(b-a)*u;
  // Project the spine and all four footprints through the same turn.
  function frame(time) {
    const brake = Math.max(0,Math.min(1.5,time-2.85));
    const angle = ramp(2.85,4.28,time)*Math.PI/2;
    return {
      x:48*(Math.min(time,2.85)+brake-brake*brake/3)-172.8,
      y:13*(1-ramp(2.7,4.48,time)),
      side:Math.cos(angle), away:Math.sin(angle)
    };
  }
  const center = frame(t);
  const {side,away} = center;
  const turn = 1-side;
  const walk = 1-ease(3.7,4.56);
  const searching = 1-ramp(3.25,4.23,seconds);
  const stopped = (slow-resume)/.4;
  const sniff = Math.sin(seconds*13.3)*.65+Math.sin(seconds*8.4)*.35;
  const follow = Math.sin(seconds*4.3)*searching;
  const sit = ease(4.36,5.19);
  const settle = Math.sin(sit*Math.PI);
  const lift = ease(6.26,6.86)-ease(7.88,8.43);
  const tilt = ease(6.05,6.68)-ease(8.11,8.7);
  const rub = (ease(6.82,6.98)-ease(7.74,7.94))*Math.sin((t-6.8)*23.6);
  const stride = .78;
  const phase = t/stride*2*Math.PI;
  const roll = Math.sin(phase)*walk;
  const hip = -19*side+away*roll-2.5*tilt;
  const shoulder = 17*side-away*roll-2*tilt+searching*2+follow;
  const rump = -32+20*sit+walk*Math.cos(phase*2)*1.25+settle*2;
  const chest = -34-3*sit-walk*Math.cos(phase*2-.5)*.95+settle*2+tilt*1.8+searching*4;
  coyote.setAttribute('transform',`translate(${center.x} ${center.y})`);
  set('shade','rx',34-12*turn);
  // Each paw holds a fixed sand coordinate for 62% of its stride.
  // During recovery the hock folds and the toes clear the ground.
  function leg(name,front,near,offset) {
    const step = t/stride-offset;
    const u = step-Math.floor(step);
    const mid = t+(.31-u)*stride;
    const swing = Math.max(0,(u-.62)/.38);
    const lateral = (near?1:-1)*(front?8:12);
    function print(time) {
      const f = frame(time);
      const along = front?18:-21;
      return [f.x+along*f.side+lateral*f.away,
        f.y+(lateral*f.side-along*f.away)*.19-3];
    }
    const start = print(mid), end = print(mid+stride);
    const rise = Math.sin(swing*Math.PI)*walk*(1-stopped);
    const foot = mix(start[0],end[0],smooth(swing))-center.x;
    const sole = mix(start[1],end[1],smooth(swing))-center.y-5*rise;
    const x = (front?shoulder:hip)+lateral*.72*away;
    const y = front?chest:rump;
    const ankleX = foot-(front?1:4)*side-2*side*rise;
    const ankleY = sole-(front?5:8)+sit*(front?0:6)-rise;
    // Opposing bends at the elbow and stifle, with a separate lower joint.
    const dx=ankleX-x, dy=ankleY-y;
    const length=Math.max(1,Math.hypot(dx,dy));
    const bend=Math.sqrt(Math.max(0,(front?15:14)**2-(length/2)**2));
    const flex=(front?-1:1)*bend*side+away*lateral*.18;
    const kneeX=x+dx*.5+flex*dy/length;
    const kneeY=y+dy*.5-flex*dx/length;
    const upper=`M${x} ${y}L${kneeX} ${kneeY}`;
    set(name,'d',upper+`L${ankleX} ${ankleY}L${foot} ${sole}l${4*side} ${-away}`);
    if(near) {
      const muscle=front?'near-shoulder':'thigh';
      set(muscle,'d',upper);
      set(muscle,'opacity',1-turn);
    }
  }
  leg('far-hind',false,false,.5);
  leg('far-front',true,false,.75);
  leg('near-front',true,true,.25);
  leg('near-hind',false,true,0);
  set('torso','d',`M${hip-12} ${rump} Q${hip-12} ${rump-13} ${hip+2} ${rump-13}
    L${shoulder} ${chest-12} Q${shoulder+14} ${chest-14} ${shoulder+11} ${chest+9}
    Q${hip+10} ${rump+9} ${hip-9} ${rump+7}Z`);
  set('bib','d',`M${shoulder+8} ${chest-8}q10 22 -12 20l-17 -5Q${shoulder} ${chest+10} ${shoulder+8} ${chest-8}`);
  set('bib','opacity',side);
  move('haunch',hip,rump);
  set('haunch','opacity',sit);
  // The brush trails the pelvis and settles on the sand after the hips.
  const sweep = ease(4.4,5.42);
  move('brush',hip-9*side,rump-4+7*sweep,
    -28+32*sweep+walk*4*Math.sin(phase-.8)-4*Math.sin(Math.PI*sweep));
  move('ruff',shoulder+4*side+9*searching,chest-6+8*searching,-side*18+tilt*4+searching*56);
  // Look toward the horizon before rotating the shoulders.
  const glance = ease(2.55,3.87);
  const headSide = Math.cos(glance*Math.PI/2);
  const gaze = ease(4.65,5.5)-ease(6,6.6)+ease(8.35,9);
  const hx = shoulder+10*headSide+tilt*5+gaze*2+searching*12+follow*(2+3*stopped);
  const hy = mix(chest-16+tilt*2+walk*.65*Math.sin(phase*2-.4)-gaze*2,
    -28+stopped+sniff*1.25,searching);
  const angle = headSide*4+tilt*15+rub*1.8-gaze*5+searching*(48+sniff*3);
  move('head',hx,hy,angle);
  const twitch = ease(5.48,5.6)-ease(5.6,5.88);
  move('near-ear',-14*headSide,0,-headSide*18+rub*6+tilt*5-32*searching);
  move('far-ear',20*headSide,-5*Math.sin(glance*Math.PI),headSide*10-12*twitch-40*searching);
  move('muzzle',-16*glance,0);
  set('muzzle','opacity',1-ease(3.28,3.65));
  set('profile','opacity',1-ease(3.24,3.48));
  move('profile',4*glance,0);
  // Fold the right hind leg out, then rub just below the tilted ear.
  const radians = angle*Math.PI/180;
  const targetX = hx+13*Math.cos(radians)+4*Math.sin(radians);
  const targetY = hy+13*Math.sin(radians)-4*Math.cos(radians);
  const arc = Math.sin(lift*Math.PI);
  const px = mix(12,targetX,lift)+13*arc+1.4*rub;
  const py = mix(-1,targetY,lift)+rub*3.3;
  const jointX = 13+15*lift+6*arc;
  const jointY = -6-18*lift+rub*1.5;
  set('scratch','opacity',Math.min(lift*8,1));
  set('near-hind','opacity',1-Math.min(lift*8,1));
  set('shin','d',`M${hip+9} -10Q${jointX+3} ${jointY+9} ${jointX} ${jointY}`);
  set('ankle','d',`M${jointX} ${jointY}Q${jointX-1} ${py+10} ${px} ${py}`);
  move('paw',px,py,-25+rub*12);
}
// Swivel the ears at their bases and lift the tail without moving the seated body.
const restingParts = ['near-ear','far-ear','brush','head'].map(name => parts[name]);
let restingPose;
function idleCoyote(time) {
  const t = time % 14;
  function pulse(start,rise,fall) {
    const u = t-start;
    if (u <= 0 || u >= rise+fall) return 0;
    const p = u < rise ? u/rise : (rise+fall-u)/fall;
    return p*p*(3-2*p);
  }
  function turn(i,angle,x,y) {
    const node = restingParts[i];
    const transform = restingPose[i] + (angle ? ` rotate(${angle} ${x} ${y})` : '');
    if (node.getAttribute('transform') !== transform) node.setAttribute('transform',transform);
  }
  const listenRight = pulse(2.7,.52,1.18);
  const listenLeft = pulse(7.35,.68,1.42);
  turn(0,26*pulse(2.54,.22,.64)+13*pulse(3.32,.15,.46)+21*pulse(12,.2,.57),8,-4);
  turn(1,-28*pulse(7.2,.24,.81)-14*pulse(8.29,.16,.48)-12*pulse(12.25,.24,.49),-8,-4);
  turn(3,13*listenRight-14*listenLeft,0,9);
  turn(2,31*pulse(.45,.53,.91)+14*pulse(1.8,.32,.56)
    +24*pulse(5.12,.67,.94)+32*pulse(9.83,.5,1.1),0,0);
}
let gaitFrame;
function syncGaits() {
  cancelAnimationFrame(gaitFrame);
  if (reduced.matches) {
    if (coyote) poseCoyote(coyoteDuration);
    runners.forEach(item => item.pose());
    return;
  }
  if (document.body.classList.contains('still')) return;
  const visible = runners.filter(({runner}) =>
    !runner.closest('.paused') && runner.ownerSVGElement.clientWidth);
  const showCoyote = coyote && !dunes.closest('.paused') && dunes.closest('.seen');
  if (!visible.length && !showCoyote) return;
  let last = performance.now();
  function tick(now) {
    if (showCoyote) {
      elapsed += Math.min(.08,(now-last)/1000);
      if (elapsed < coyoteDuration) poseCoyote(elapsed);
      else {
        if (!restingPose) {
          poseCoyote(coyoteDuration);
          restingPose = restingParts.map(node => node.getAttribute('transform'));
        }
        idleCoyote(elapsed-coyoteDuration);
      }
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
