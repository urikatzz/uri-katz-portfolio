import { createFox } from './fox-model.js';

// Original procedural models: a miniature, hand-crafted woodland diorama.
export function createAssets(T) {
  const materials = new Map(), geometries = new Map();
  const mat = (color, smooth=false) => {
    const key=`${color}/${smooth}`;
    if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color,roughness:.82,flatShading:!smooth}));
    return materials.get(key);
  };
  function shape(geometry,color,p,x=0,y=0,z=0,smooth=false){const m=new T.Mesh(geometry,mat(color,smooth));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;p.add(m);return m;}
  const ico = new T.IcosahedronGeometry(1,1);
  function pebble(p,color,x,y,z,sx,sy,sz){const m=shape(ico,color,p,x,y,z,true);m.scale.set(sx,sy,sz);return m;}
  function beam(p,color,x,y,z,w,h,d,r=.04){
    const key=[w,h,d,r].join('/');
    if(!geometries.has(key)){
      const s=new T.Shape(),a=-w/2,b=-h/2;
      s.moveTo(a+r,b);s.lineTo(a+w-r,b);s.quadraticCurveTo(a+w,b,a+w,b+r);s.lineTo(a+w,b+h-r);s.quadraticCurveTo(a+w,b+h,a+w-r,b+h);s.lineTo(a+r,b+h);s.quadraticCurveTo(a,b+h,a,b+h-r);s.lineTo(a,b+r);s.quadraticCurveTo(a,b,a+r,b);
      const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r*.45,bevelSegments:2,steps:1,curveSegments:3});g.translate(0,0,-d/2+r);g.computeVertexNormals();geometries.set(key,g);
    }
    return shape(geometries.get(key),color,p,x,y,z,true);
  }
  function rod(p,color,a,b,r=.05){const dir=new T.Vector3(...b).sub(new T.Vector3(...a));const m=shape(new T.CylinderGeometry(r*.8,r,dir.length(),7),color,p);m.position.copy(new T.Vector3(...a).addScaledVector(dir,.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return m;}
  const random=n=>{const v=Math.sin(n*93.27+13.4)*43758.54;return v-Math.floor(v);};
  // Flared boughs with uneven tips catch the cool backlight along each tier.
  const bough = new T.LatheGeometry([
    new T.Vector2(0,-.42),new T.Vector2(.94,-.5),
    new T.Vector2(1,-.435),new T.Vector2(.65,-.18),new T.Vector2(0,.54)
  ],10);
  const tips = bough.attributes.position;
  for (let j=0;j<tips.count;j++) {
    const a = Math.atan2(tips.getX(j),tips.getZ(j));
    const wave = Math.cos(a*5)*.036+Math.sin(a*3)*.043;
    if (tips.getY(j)<-.43) tips.setY(j,tips.getY(j)+wave);
  }
  bough.computeVertexNormals();
  function pine(p,x,z,size,snow=false) {
    const g = new T.Group();
    g.position.set(x,0,z);
    g.scale.setScalar(size);
    p.add(g);
    rod(g,0x785338,[0,0,0],[.06,2.9,0],.17);
    const greens = [0x163a34,0x1c463c,0x255440,0x326246,0x487851];
    for (let i=0; i<5; i++) {
      const radius = 1.02-i*.125;
      const height = i===4 ? 1.21 : 1.38;
      const canopy = shape(bough,greens[i],g,.014*i,1+i*.465,0);
      canopy.scale.set(radius,height,radius);
      canopy.rotation.y = i*.58;
      if (snow) {
        const cap = shape(bough,0xe6f4ff,g,.014*i,1.16+i*.465,0);
        cap.scale.copy(canopy.scale).multiplyScalar(.84);
        cap.rotation.y = canopy.rotation.y;
      }
    }
  }
  function broadleaf(p,x,z,size,autumn=false){
    const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(size);p.add(g);
    rod(g,0x75513c,[0,0,0],[.12,1.7,0],.14);
    for(let i=0;i<5;i++){
      const a=i*2.4,dx=Math.cos(a)*.55,dz=Math.sin(a)*.5;
      rod(g,0x75513c,[.05,.8,0],[dx,1.7,dz],.06);
      pebble(g,(autumn?[0xb56b38,0xcc8744,0xe4a856]:[0x497455,0x638a58,0x86a66a])[i%3],dx,1.8+random(i)*.6,dz,.66,.75,.62);
    }
  }
  const rockGeometry = new T.DodecahedronGeometry(1);
  const tuftGeometry = new T.ConeGeometry(1,1,4);
  function island(p,cx,index,color) {
    const snowy=index===1, autumn=index===3 || index===12, space=index===5;
    const n=22, positions=[], colors=[];
    const ring=(radius,y,variation) => Array.from({length:n},(_,j)=>{
      const a=j/n*Math.PI*2, r=radius*(.93+random(j+index*19)*.13);
      const x=cx+Math.cos(a)*r;
      // Leave the rungs clear where the ladder passes through the island lip.
      const z=Math.sin(a)*r*.69;
      return [x,y+variation*(random(j+index+radius)-.5), Math.abs(x)<.8 ? Math.min(z,.72) : z];
    });
    const rings=[ring(2.78,-.045,0),ring(2.8,-.26,.12),ring(2.45,-.72,.26),ring(1.66,-1.36,.36),ring(.71,-1.87,.32)];
    const layers=[snowy?0xc3deed:color,0x696b50,0x485b56,0x374e50];
    function triangle(a,b,c,tint) {
      positions.push(...a,...b,...c);
      for(let k=0;k<3;k++) colors.push(tint.r,tint.g,tint.b);
    }
    for(let j=0;j<n;j++) {
      const k=(j+1)%n;
      const grass=new T.Color(color).multiplyScalar(.93+random(j)*.12);
      triangle([cx,-.04,0],rings[0][k],rings[0][j],grass);
      for(let i=0;i<layers.length;i++) {
        const rock=new T.Color(layers[i]).multiplyScalar(.76+random(j+i*31)*.48);
        triangle(rings[i][j],rings[i][k],rings[i+1][j],rock);
        triangle(rings[i][k],rings[i+1][k],rings[i+1][j],rock.multiplyScalar(.87+random(j+i)*.23));
      }
      triangle(rings[4][j],rings[4][k],[cx+.23,-2.16,0],new T.Color(0x2a4144));
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    const terrain=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true}));
    terrain.castShadow=true;
    terrain.receiveShadow=true;
    p.add(terrain);

    const side=Math.sign(cx);
    if(autumn) broadleaf(p,side*1.88,-.84,1.26,true);
    else pine(p,side*1.96,-.98,1.16,snowy);
    if(index%3===1) pine(p,side*2.95,-.69,.72,snowy);
    // Set a short, warm path in the turf between the ladder and the fox.
    for(let j=0;j<4;j++) {
      const stone=pebble(p,snowy?0xd9edf6:0xd3b97a,side*(.62+j*.39),-.036,.82+j*.12,.38,.055,.39);
      stone.rotation.y=Math.sin(j)*.26;
    }
    for(let j=0;j<35;j++) {
      const angle=j*2.399+index*.63, r=1.64+random(j+index)*.93;
      const x=cx+Math.cos(angle)*r, z=Math.sin(angle)*r*.66;
      if (z>-.15 && Math.abs(x)<2.25 && x*side>-.63) continue;
      if (j%3===0 || snowy || space) {
        const scale=.11+random(j+5)*.18;
        const stone=shape(rockGeometry,snowy?0xd0e5ed:0x808079,p,x,0,z);
        stone.scale.set(scale*1.25,scale*.8,scale);
        stone.rotation.y=angle;
        if(space) {
          const crystal=shape(tuftGeometry,0x9bb7ff,p,x,.25,z);
          crystal.scale.set(.14,.72,.14);
          crystal.rotation.z=.24;
        }
      } else {
        for(let k=-1;k<=1;k++) {
          const blade=shape(tuftGeometry,autumn?0xd29239:k?0x739425:0xaccf3c,p,x+k*.07,.09,z);
          blade.scale.set(.055,.2+random(j+k)*.32,.05);
          blade.rotation.z=-k*.52;
          blade.castShadow=false;
        }
      }
    }
    // Moss pads and vines follow the irregular front edge of the terrain.
    for(let j=1;j<11;j++) {
      const [x,y,z]=rings[1][j];
      if (Math.abs(x)<.78) continue;
      const moss=snowy?0xe5effb:autumn?0xa58832:0x608326;
      if((j+index)%3!==0) {
        const cover=shape(rockGeometry,moss,p,x,y+.13,z);
        cover.scale.set(.23+random(j+index)*.15,.11+random(j)*.08,.17);
        cover.rotation.set(.14,j*.42,.08);
        const tips=shape(rockGeometry,moss,p,x-.17,y+.06,z-.015);
        tips.scale.set(.22,.12,.14);
        tips.rotation.set(.38,j,-.25);
      }
      if(snowy || space || (j+index)%3!==2) continue;
      const drop=.46+random(j+index)*.72;
      rod(p,0x4c6c29,[x,y,z],[x-.11,y-drop,z-.16],.022);
      for(let k=0;k<5;k++) {
        const leaf=pebble(p,k%2?0x81a13a:0x63883b,x-.02*k+(k%2?.05:-.065),y-k*drop/5,z-k*.02,.068,.117,.054);
        leaf.rotation.z=k%2?.43:-.54;
      }
    }
  }

  function ladder(p,height) {
    for(const x of [-.4,.4]) {
      beam(p,0xb56a32,x,height/2,.91,.143,height,.16,.025);
    }
    for(let j=1;j<=14;j++) {
      const y=j*height/14;
      beam(p,j%2===0?0xdf9950:0xe2a55a,0,y,.98,.97,.119,.17,.032);
      for(const x of [-.4,.4]) pebble(p,0x644028,x,y,1.076,.032,.032,.017);
    }
  }

  function sign(p,side,texture) {
    const ratio=texture.image.width/texture.image.height;
    const w=Math.min(1.78,1.78*ratio), h=w/ratio;
    const frame=new T.Group();
    frame.position.set(side*3.04,.94+h/2,.53);
    frame.rotation.y=-side*.14;
    p.add(frame);
    for(const x of [-w*.41,w*.41]) {
      beam(frame,0x966036,x,-h/2-.48,-.05,.133,1.12,.156,.019);
      beam(frame,0xad946c,x,-h/2-.91,-.05,.26,.16,.29,.03);
    }
    beam(frame,0x79401d,0,0,0,w+.37,h+.37,.16,.068);
    beam(frame,0xdba86a,0,0,.083,w+.31,h+.31,.095,.042);
    beam(frame,0x623819,0,0,.13,w+.042,h+.042,.038,.015);
    for(const x of [-1,1]) for(const y of [-1,1]) {
      pebble(frame,0x694732,x*(w/2+.082),y*(h/2+.082),.14,.032,.032,.02);
    }
    texture.colorSpace=T.SRGBColorSpace;
    texture.needsUpdate=true;
    const art=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
    art.position.z=.155;
    frame.add(art);
    return art;
  }

  let glowMaterial;
  function lantern(p,x,z) {
    const brass=0x29201c;
    const y=.83;
    rod(p,brass,[x,-.08,z],[x,.61,z],.055);
    beam(p,brass,x,.59,z,.43,.085,.43,.026);
    const bulb=beam(p,0xffed9a,x,y,z,.32,.42,.32,.036);
    bulb.material=new T.MeshBasicMaterial({color:0xffcf58,toneMapped:false});
    for(const dx of [-.18,.18]) for(const dz of [-.18,.18]) {
      rod(p,brass,[x+dx,.60,z+dz],[x+dx,1.06,z+dz],.033);
    }
    shape(new T.ConeGeometry(.355,.24,4),brass,p,x,1.16,z).rotation.y=Math.PI/4;
    pebble(p,brass,x,1.3,z,.046,.067,.046);
    if(!glowMaterial) {
      const halo=document.createElement('canvas');
      halo.width=halo.height=128;
      const ctx=halo.getContext('2d');
      const gradient=ctx.createRadialGradient(64,64,0,64,64,64);
      gradient.addColorStop(0,'#ffdc7ba6');
      gradient.addColorStop(.28,'#ffa13245');
      gradient.addColorStop(1,'#ff870000');
      ctx.fillStyle=gradient;
      ctx.fillRect(0,0,128,128);
      glowMaterial=new T.SpriteMaterial({map:new T.CanvasTexture(halo),transparent:true,blending:T.AdditiveBlending,depthWrite:false});
    }
    const glow=new T.Sprite(glowMaterial);
    glow.position.set(x,y,z+.29);
    glow.scale.set(1.45,1.45,1);
    p.add(glow);
  }

  function fireflies(parent) {
    // Keep the lights behind the sign and the fox, with a single draw call.
    const positions = [];
    for (let i=0; i<32; i++) {
      positions.push(random(i)*10-5, random(i+41)*6-1, -random(i+93)*2.5-.6);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    const light = document.createElement('canvas');
    light.width = light.height = 64;
    const ctx = light.getContext('2d');
    const glow = ctx.createRadialGradient(32,32,0,32,32,32);
    glow.addColorStop(0,'#fffdd0');
    glow.addColorStop(.13,'#ffce62');
    glow.addColorStop(.23,'#ffad2944');
    glow.addColorStop(1,'#ff7e1200');
    ctx.fillStyle = glow;
    ctx.fillRect(0,0,64,64);
    const motes = new T.Points(geometry,new T.PointsMaterial({
      map:new T.CanvasTexture(light), transparent:true, blending:T.AdditiveBlending,
      depthWrite:false, toneMapped:false, opacity:.86
    }));
    parent.add(motes);
    return motes;
  }
  return {island,ladder,lantern,sign,fireflies,fox: parent => createFox(T,parent)};
}
