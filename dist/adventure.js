import { createFoxMotion } from './fox-motion.js';
import { createAssets } from './world-assets.js';
import { games as catalog } from './adventure-data.js';
import { createEnvironment, environments } from './environments.js';
import { createCoinTrail } from './coin-trail.js';

const $ = id => document.getElementById(id);
const imageViewer = document.querySelector('.image-viewer');
const imageButton = document.querySelector('.board-image');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const step = 6;
let selected = 0;
let moveScene = () => {};
const visited = new Set([0]);
const games = [...catalog];
const featuredOrder = ['Flocking Simulation', 'ZIGIT', 'Jelly Tap Blast', 'Bubble Shooter', 'Animals & Coins'];
const featuredGames = featuredOrder.map(title => games.find(game => game.title === title)).filter(Boolean);
const firstFeaturedIndex = Math.min(...featuredGames.map(game => games.indexOf(game)));
for (const game of featuredGames) games.splice(games.indexOf(game), 1);
games.splice(firstFeaturedIndex, 0, ...featuredGames);

imageViewer.querySelector('button').addEventListener('click', () => imageViewer.close());
imageViewer.addEventListener('click', event => { if (event.target === imageViewer) imageViewer.close(); });
imageButton.addEventListener('click', () => {
  const game = games[selected];
  const enlarged = imageViewer.querySelector('img');
  enlarged.src = game.image;
  enlarged.alt = `${game.title} artwork`;
  imageViewer.showModal();
});

function showProject(game) {
  const title = $('game-title');
  title.textContent = game.title;
  title.classList.toggle('long-title', game.title.length > 18);
  $('category').textContent = game.category;
  const description = game.description.split(/(?<=\.)\s/)[0];
  document.querySelector('.board-description').textContent = description;
  $('platform').textContent = game.platform;
  $('platform').hidden = description.toLowerCase().includes(game.platform.toLowerCase());
  const links = document.querySelector('.board-links');
  links.replaceChildren();
  for (const [label,url] of game.links || []) {
    const link = document.createElement('a');
    link.textContent = `${label} ↗`;
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    links.append(link);
  }
  imageButton.setAttribute('aria-label', `Enlarge ${game.title} image`);
  imageButton.querySelector('img').src = game.image;
}
const buttons = games.map((game, i) => {
  const button = document.createElement('button');
  button.title = `${i + 1}. ${game.title}`;
  button.setAttribute('aria-label', `Climb to ${game.title}`);
  button.addEventListener('click', () => select(i, 'trail'));
  $('stops').append(button);
  return button;
});
function select(index, via='climb') {
  if (index < 0 || index >= games.length) return;
  selected = index;
  visited.add(selected);
  const game = games[selected];
  $('current-game').textContent = `${selected + 1} of ${games.length}: ${game.title}`;
  showProject(game);
  $('progress').textContent = `${String(selected + 1).padStart(2, '0')} / ${games.length}`;
  $('altitude').textContent = `${String(selected * step).padStart(2, '0')} M`;
  $('down').disabled = selected === 0;
  $('up').disabled = selected === games.length - 1;
  buttons.forEach((b, i) => { b.setAttribute('aria-current', String(i === selected)); b.classList.toggle('visited', visited.has(i) && i !== selected); });
  moveScene(selected, via);
}
$('up').addEventListener('click', () => select(selected + 1));
$('down').addEventListener('click', () => select(selected - 1));
// Vertical swipes on the world move one island; links and controls keep their taps.
let swipe = null;
const playArea = document.querySelector('main');
playArea.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'touch') return;
  if (!event.isPrimary) { swipe = null; return; }
  if (event.target.closest('a, .trail, .coin-quest')) return;
  swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
playArea.addEventListener('pointerup', event => {
  if (!swipe || swipe.id !== event.pointerId) return;
  const dx = event.clientX - swipe.x, dy = event.clientY - swipe.y;
  swipe = null;
  if (Math.abs(dy) >= 40 && Math.abs(dy) > Math.abs(dx) * 1.4) select(selected + (dy < 0 ? 1 : -1));
});
playArea.addEventListener('pointercancel', () => { swipe = null; });
const touchControls = matchMedia('(pointer: coarse)');
const narrowScreen = matchMedia('(max-width:700px)');
function updateControlHint() {
  document.querySelector('.controls small').textContent = touchControls.matches || narrowScreen.matches ? 'Swipe to climb' : 'Scroll to climb';
}
touchControls.addEventListener('change', updateControlHint);
narrowScreen.addEventListener('change', updateControlHint);
updateControlHint();
let lastKey = 0;
let wheelTotal = 0;
let wheelLock = false;
let wheelDirection = 0;
let wheelTimer = 0;
window.addEventListener('keydown', event => {
  if (imageViewer.open) return;
  if (event.altKey || event.ctrlKey || event.metaKey || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
  const direction = ['ArrowUp', 'w', 'W'].includes(event.key) ? 1 : ['ArrowDown', 's', 'S'].includes(event.key) ? -1 : 0;
  if (!direction) return;
  event.preventDefault();
  if (event.repeat && performance.now() - lastKey < 350) return;
  lastKey = performance.now(); select(selected + direction);
});
window.addEventListener('wheel', event => {
  if (imageViewer.open) return;
  if (event.ctrlKey || event.metaKey || event.shiftKey || !event.deltaY) return;
  const direction = event.deltaY > 0 ? -1 : 1;
  // Trackpad momentum keeps scrolling the same way after a step, so ignore that while locked. Scrolling the other
  // way is a real change of mind and is never locked out.
  if (wheelLock && direction === wheelDirection) return;
  // Count movement only in the current direction, so a reversal is not first spent cancelling leftover movement.
  // A small amount is needed before changing level, which stops one natural gesture skipping several islands.
  if (Math.sign(wheelTotal) !== Math.sign(event.deltaY)) wheelTotal = 0;
  wheelTotal += event.deltaY;
  if (Math.abs(wheelTotal) < 42) return;
  wheelTotal = 0;
  event.preventDefault();
  wheelLock = true;
  wheelDirection = direction;
  select(selected + direction);
  window.clearTimeout(wheelTimer);
  wheelTimer = window.setTimeout(() => { wheelLock = false; }, 420);
}, { passive: false });
select(0);

try {
  startWorld(await import('./vendor/three.module.js'));
} catch (error) {
  console.warn('3D woodland unavailable', error);
  showFallback();
}

function showFallback() {
  document.body.classList.remove('world-ready');
  document.body.classList.add('world-failed');
  $('scene-status').textContent = '3D view unavailable. Explore the projects with the arrows.';
  $('coin-quest').hidden = true;
  imageButton.removeAttribute('style');
  imageButton.hidden = false;
}

function startWorld(T) {
  const host = $('world');
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, touchControls.matches ? 1.65 : 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  host.append(renderer.domElement);

  // Only animate continuously when motion is enabled. Resizes, navigation and
  // late-loading artwork can each request a single frame for a still scene.
  let lastTime = 0, paused = false, frameId = null;
  function requestFrame() {
    if (!paused && frameId === null) frameId = requestAnimationFrame(frame);
  }

  const scene = new T.Scene();
  scene.fog = new T.Fog(0x173847,17.8,24);
  const environment = createEnvironment(playArea, reduced, requestFrame);
  const camera = new T.OrthographicCamera(-6,6,4,-4,.1,70);
  const sun = new T.DirectionalLight(0xffe0ad,3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.radius = 4.5;
  sun.shadow.intensity = .62;
  Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.5,far:32});
  sun.shadow.normalBias = .018;
  sun.shadow.bias = -.00015;
  const rim = new T.DirectionalLight(0x7bdfff,4.2);
  rim.position.set(-7.5,3,-5);
  const lanternLight = new T.PointLight(0xffa22e,2.25,4.6,1.7);
  scene.add(new T.HemisphereLight(0xcde6ff,0x998577,1.84),sun,sun.target,rim,lanternLight);

  const assets = createAssets(T);
  const islands = games.map((game,i) => {
    const group = new T.Group();
    const side = i%2 === 0 ? -1 : 1;
    group.position.y = i*step;
    scene.add(group);
    const land = new T.Group();
    group.add(land);
    assets.island(land,side*1.28,i,environments[i].ground);
    if (i < games.length-1) assets.ladder(group,step);
    assets.lantern(land,-side*.98,.48);
    const island = {group,land};
    // Only load art when its island approaches the camera.
    island.loadArt = () => {
      const image = new Image();
      image.onload = () => {
        island.art = assets.sign(land, side, new T.Texture(image));
        requestFrame();
      };
      image.src = game.image;
      island.loadArt = null;
    };
    return island;
  });
  const fox = assets.fox(scene);
  const motes = assets.fireflies(scene);
  const motion = createFoxMotion(T,fox,reduced);
  const coins = createCoinTrail(T,scene,games.length,step,reduced);
  $('coin-replay').addEventListener('click', () => {
    coins.restart();
    select(0, 'replay');
    // Reset the swept route even if the next move arrives before a paint.
    coins.update(0, 0, 0);
    $('up').focus();
  });
  moveScene = (index, via) => {
    imageButton.hidden = !paused;
    const jumped = motion.setTarget(index*step, via);
    if (jumped && !paused && !reduced.matches) host.animate([{opacity: 0}, {opacity: 1}], {duration: 320, easing: 'ease-out'});
    requestFrame();
  };
  moveScene(selected);

  // The same camera positions the painted sign and its keyboard-accessible hit target.
  const center = new T.Vector3();
  const size = new T.Vector3();
  const bounds = new T.Box3();
  const mouse = new T.Vector2();
  const gaze = new T.Vector2();
  let hasMouse = false, viewport;
  window.addEventListener('pointermove', event => {
    hasMouse = event.pointerType === 'mouse';
    if (hasMouse) mouse.set(event.clientX, event.clientY);
  });
  function releaseMouse() { hasMouse = false; }
  document.documentElement.addEventListener('pointerleave', releaseMouse);
  window.addEventListener('blur', releaseMouse);

  function cursorOffset() {
    if (!hasMouse || !lastTime || !viewport.height || reduced.matches || imageViewer.open) return null;
    // Use the last rendered pose so a stationary pointer stays meaningful
    // when the camera follows the fox to the other side of the ladder.
    center.setFromMatrixPosition(fox.head.matrixWorld).project(camera);
    const x = viewport.left + (center.x+1)*viewport.width/2;
    const y = viewport.top + (1-center.y)*viewport.height/2;
    return gaze.set(mouse.x-x, y-mouse.y).multiplyScalar((camera.top-camera.bottom)/viewport.height);
  }

  function positionButton(art) {
    bounds.setFromObject(art);
    bounds.getCenter(center).project(camera);
    bounds.getSize(size);
    const pixels = host.clientHeight / (camera.top - camera.bottom);
    imageButton.style.left = `${(center.x+1)*50}%`;
    imageButton.style.top = `${(1-center.y)*50}%`;
    imageButton.style.width = `${size.x*pixels}px`;
    imageButton.style.height = `${size.y*pixels}px`;
    imageButton.hidden = false;
  }

  function resize() {
    viewport = host.getBoundingClientRect();
    const width = Math.max(1,host.clientWidth);
    const height = Math.max(1,host.clientHeight);
    const stacked = host.offsetLeft === 0;
    const span = Math.max(8, 6.5 * height / width);
    const across = span * width / height;
    camera.left = -Math.max(3.24,across * (stacked ? .5 : .4));
    camera.right = camera.left + across;
    camera.top = span / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    motes.material.size = T.MathUtils.clamp(height / 51,8,22);
    renderer.setSize(width,height,false);
    if (!paused) imageButton.hidden = true;
    requestFrame();
  }
  new ResizeObserver(resize).observe(host);
  resize();

  function frame(time) {
    frameId = null;
    if (paused) return;
    const dt = Math.min((time-lastTime)/1000,.05);
    const {height,moving} = motion.update(dt,time,cursorOffset());
    lastTime = time;
    const position = height/step;
    const side = -Math.cos(position*Math.PI);
    const lookY = height + 1.53;
    const centerX = 1.28*side;
    camera.position.set(centerX+1.45,lookY+3.7,16);
    camera.lookAt(centerX,lookY,0);
    sun.intensity = environment.draw(position,time);
    sun.position.set(3.2,height+7,7.3);
    sun.target.position.set(0,height,0);
    lanternLight.position.set(-side*.78,height+.78,1.14);
    const drift = reduced.matches ? 0 : time * .001;
    motes.position.set(Math.sin(drift*.45)*.14,height+Math.sin(drift)*.1,0);
    motes.rotation.z = Math.sin(drift*.35)*.055;
    coins.update(height,dt,time);
    islands.forEach(({group,land,loadArt},i) => {
      const distance = i-position;
      group.visible = distance > -1.55 && distance < 1.25;
      // Float distant islands back into the mist. The ladder stays fixed under the paws.
      const distant = T.MathUtils.smoothstep(Math.abs(distance),.43,1);
      land.position.z = -4.6*distant;
      land.position.y = distance < 0 ? -3.85*distant : 0;
      land.visible = distance > -1 && distance < 1.15;
      if (group.visible && loadArt) loadArt();
    });
    renderer.render(scene,camera);
    host.classList.toggle('climbing',moving);
    const art = islands[selected].art;
    if (!moving && art && imageButton.hidden) positionButton(art);
    if (!document.body.classList.contains('world-ready')) {
      document.body.classList.remove('world-failed');
      document.body.classList.add('world-ready');
      $('scene-status').textContent = '';
      $('coin-quest').hidden = false;
    }
    if (!reduced.matches) requestFrame();
  }
  renderer.domElement.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    paused = true;
    host.classList.remove('climbing');
    showFallback();
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    paused = false;
    resize();
  });
}
