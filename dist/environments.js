// Keep the sky, island surface and light together in climbing order.
export const environments = [
  { name: 'CONSTELLATION SKY', scene: 'forest', sky: ['#092137','#278599'], ground: 0x91ad45, light: 3.0, moon: true, weather: 'stars' },
  { name: 'SNOWY SUMMIT', scene: 'dawn', sky: ['#34578e','#bae8ff'], ground: 0xe0f2fc, light: 3.2, weather: 'snow' },
  { name: 'RAINY AFTERNOON', scene: 'forest', sky: ['#405364','#8ba6ae'], ground: 0x659473, light: 2.4, weather: 'rain' },
  { name: 'AUTUMN WOODS', scene: 'forest', sky: ['#6f434b','#ffb150'], ground: 0xc99749, light: 3.4, sun: true, weather: 'leaves' },
  { name: 'MISTY MOUNTAINS', scene: 'dawn', sky: ['#476f79','#b2d6c5'], ground: 0x78a58b, light: 2.7 },
  { name: 'DEEP SPACE', scene: 'space', sky: ['#090f2b','#563a79'], ground: 0x897da9, light: 2.5, weather: 'stars' },
  { name: 'ABOVE THE CLOUDS', scene: 'dawn', sky: ['#4d78aa','#f6dbe8'], ground: 0x9db390, light: 3.6, sun: true },
  { name: 'OCEAN MORNING', scene: 'coast', sky: ['#12779e','#89e5da'], ground: 0x7bba8e, light: 3.3, sun: true },
  { name: 'TROPICAL SUNSET', scene: 'coast', sky: ['#854576','#ff9061'], ground: 0xbcb058, light: 3.1, sun: true },
  { name: 'NEON NIGHT', scene: 'forest', sky: ['#2a175b','#ba54c5'], ground: 0x698b9a, light: 2.7, moon: true, weather: 'stars' },
  { name: 'SUNLIT MEADOW', scene: 'forest', sky: ['#3498aa','#f8e487'], ground: 0xa3c450, light: 3.4, sun: true },
  { name: 'CRYSTAL BAY', scene: 'coast', sky: ['#363e87','#20bfcb'], ground: 0x74c2b0, light: 3.0, moon: true },
  { name: 'GOLDEN GROVE', scene: 'forest', sky: ['#7d3741','#ffcb56'], ground: 0xb1b747, light: 3.3, weather: 'leaves' },
  { name: 'FIRST LIGHT', scene: 'dawn', sky: ['#23274b','#af7690'], ground: 0x99b14b, light: 3.0, moon: true, weather: 'stars' },
  { name: 'SUNRISE SUMMIT', scene: 'dawn', sky: ['#4275aa','#ffbd66'], ground: 0x9dc656, light: 3.7, sun: true },
  { name: 'QUIET LAGOON', scene: 'coast', sky: ['#3d3f8f','#a9b8f5'], ground: 0x86b87a, light: 3.2, sun: true },
  { name: 'PLAYFUL MORNING', scene: 'forest', sky: ['#2f86d6','#bfe9ff'], ground: 0x8fc94f, light: 3.6, sun: true },
  { name: 'BATTLEFIELD DUSK', scene: 'dawn', sky: ['#3a2f45','#e8793f'], ground: 0xa89a6b, light: 3.0, sun: true },
  { name: 'MIDNIGHT HARBOR', scene: 'coast', sky: ['#061d2b','#2b7d86'], ground: 0x5f9c8c, light: 2.9, moon: true, weather: 'stars' },
  { name: 'ORBITAL WORKSHOP', scene: 'space', sky: ['#0a1838','#226c82'], ground: 0x779e84, light: 3.1, weather: 'stars' }
];

function random(n) {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function skyDetails(c, theme, w, h, index) {
  const x = w * (w < h ? .81 : .835);
  const y = h * (w < h ? .26 : .215);
  const radius = Math.min(w, h) * .043;
  if (theme.weather === 'stars') {
    c.fillStyle = '#fff9db';
    for (let i = 0; i < 155; i++) {
      const sx = random(i + index * 123) * w;
      const sy = random(i + 700) * h * (theme.scene === 'space' ? 1 : .45);
      if (Math.hypot(sx - x, sy - y) < radius * 1.3) continue;
      c.globalAlpha = .2 + random(i + 80) * .65;
      c.beginPath();
      c.arc(sx, sy, i % 9 === 0 ? 1.3 : .7, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    const stars = [[.38,.218],[.396,.174],[.435,.159],[.45,.114],[.487,.126]];
    c.strokeStyle = '#ffe6af50';
    c.beginPath();
    for (const [a,b] of stars) c.lineTo(a*w,b*h);
    c.stroke();
    c.shadowColor = '#ffcd77';
    c.shadowBlur = 8;
    for (const [a,b] of stars) {
      c.beginPath();
      c.arc(a*w,b*h,w < 700 ? 1.2 : 1.8,0,Math.PI*2);
      c.fill();
    }
    c.shadowBlur = 0;
  }
  if (theme.scene === 'space') {
    c.save();
    c.translate(x,y*1.35);
    c.rotate(-.36);
    const planet = c.createLinearGradient(0,-radius*2,0,radius*2);
    planet.addColorStop(0,'#ffbcaf');
    planet.addColorStop(1,'#6040ab');
    c.fillStyle = planet;
    c.beginPath();
    c.arc(0,0,radius*1.85,0,Math.PI*2);
    c.fill();
    c.strokeStyle = '#ffdeca9c';
    c.lineWidth = radius*.15;
    c.beginPath();
    c.ellipse(0,0,radius*3.5,radius*.67,0,-.96,Math.PI+.96);
    c.stroke();
    c.restore();
  }
  if (!theme.moon && !theme.sun) return;

  const glow = c.createRadialGradient(x,y,radius*.6,x,y,radius*4);
  glow.addColorStop(0, theme.moon ? '#ffdf9e40' : '#ffbf6cb0');
  glow.addColorStop(1,'#ffdc9400');
  c.fillStyle = glow;
  c.fillRect(x-radius*4,y-radius*4,radius*8,radius*8);
  c.save();
  c.translate(x,y);
  c.scale(radius,radius);
  c.fillStyle = '#fff4cd';
  c.shadowColor = '#ffcd7a';
  c.shadowBlur = 12;
  c.beginPath();
  if (theme.moon) {
    c.moveTo(-.18,-1);
    c.bezierCurveTo(1.39,-.63,.88,1.38,-.86,.91);
    c.bezierCurveTo(.12,.81,.46,-.31,-.18,-1);
  } else {
    c.arc(0,0,1,0,Math.PI*2);
  }
  c.fill();
  c.restore();
}

export function createEnvironment(host, reduced, requestFrame) {
  const canvas = document.createElement('canvas');
  canvas.className = 'environment';
  canvas.setAttribute('aria-hidden','true');
  host.prepend(canvas);
  const ctx = canvas.getContext('2d', { alpha: false });
  const art = new Map();
  const layers = new Map();
  let width, height, horizon, active = -1, lastPosition = -1;
  function invalidate() {
    layers.clear();
    lastPosition = -1;
    requestFrame();
  }
  function resize() {
    width = host.clientWidth;
    height = host.clientHeight;
    horizon = Math.min(height, host.querySelector('#world').clientHeight * 1.4);
    const ratio = Math.min(devicePixelRatio, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    invalidate();
  }
  reduced.addEventListener('change', invalidate);
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  resizeObserver.observe(host.querySelector('#world'));
  resize();

  function landscape(index) {
    if (layers.has(index)) return layers.get(index);
    const theme = environments[index];
    const layer = document.createElement('canvas');
    layer.width = canvas.width;
    layer.height = canvas.height;
    const c = layer.getContext('2d');
    c.scale(canvas.width / width, canvas.height / height);
    const sky = c.createLinearGradient(0,0,0,horizon);
    sky.addColorStop(0, theme.sky[0]);
    sky.addColorStop(.45, theme.sky[1]);
    sky.addColorStop(1, '#061c2b');
    c.fillStyle = sky;
    c.fillRect(0,0,width,height);

    if (theme.scene !== 'space') {
      if (!art.has(theme.scene)) {
        const img = new Image();
        img.onload = invalidate;
        img.src = `assets/climb-${theme.scene}.jpg`;
        art.set(theme.scene, img);
      }
      const img = art.get(theme.scene);
      if (img.naturalWidth) {
        const w = Math.max(width, horizon * img.naturalWidth / img.naturalHeight);
        const h = w * img.naturalHeight / img.naturalWidth;
        c.drawImage(img,(width-w)*.61,(horizon-h)*.34,w,h);
        // Grade the distant landscape separately from the lit 3D foreground.
        c.globalCompositeOperation = 'color';
        c.globalAlpha = index === 0 ? .25 : .8;
        c.fillRect(0,0,width,horizon);
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = index === 0 ? .15 : .32;
        c.fillRect(0,0,width,horizon);
        c.globalAlpha = 1;
      }
    }
    skyDetails(c,theme,width,horizon,index);
    layers.set(index,layer);
    return layer;
  }

  function weather(theme,time) {
    if (!['rain','snow','leaves'].includes(theme.weather)) return;
    const rain = theme.weather === 'rain', leaves = theme.weather === 'leaves';
    ctx.save();
    ctx.scale(canvas.width / width, canvas.height / height);
    const t = reduced.matches ? 0 : time * .001;
    for (let i=0; i<(rain ? 110 : 48); i++) {
      const x = (random(i+3)*width+t*(rain ? -55 : 10)%width+width)%width;
      const y = (random(i+72)*horizon+t*(rain ? 230 : leaves ? 33 : 23))%horizon;
      ctx.beginPath();
      if (rain) {
        ctx.strokeStyle = '#d0e4e95c';
        ctx.moveTo(x,y);
        ctx.lineTo(x-5,y+18);
        ctx.stroke();
      } else {
        ctx.fillStyle = leaves ? ['#e88c46','#ffb54b','#c56f39'][i%3] : '#ffffffbb';
        ctx.ellipse(x+Math.sin(t+i)*9,y,leaves ? 5 : 2,2,t+i,0,Math.PI*2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  return {
    draw(position,time) {
      const p = Math.max(0,Math.min(environments.length-1,position));
      const low = Math.floor(p), high = Math.min(low+1,environments.length-1);
      const blend = p-low, nearest = Math.round(p);
      const theme = environments[nearest];
      if (active !== nearest) {
        active = nearest;
        document.getElementById('environment-name').textContent = theme.name;
      }
      if (p !== lastPosition || (!reduced.matches && ['rain','snow','leaves'].includes(theme.weather))) {
        lastPosition = p;
        // Retain at most the two paintings visible during the current climb.
        for (const key of layers.keys()) if (key !== low && key !== high) layers.delete(key);
        ctx.drawImage(landscape(low),0,0);
        if (blend) {
          ctx.globalAlpha = blend;
          ctx.drawImage(landscape(high),0,0);
          ctx.globalAlpha = 1;
        }
        weather(theme,time);
      }
      return environments[low].light * (1-blend) + environments[high].light * blend;
    }
  };
}
