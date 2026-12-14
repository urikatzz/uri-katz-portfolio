import { createFur } from './fox-fur.js';

// The standing fox faces +Z. Keep all moving parts local to the rig so the
// same surfaces can turn, blink and reach for the ladder in either direction.
const step = (a,b,x) => {
  const t = Math.max(0, Math.min(1, (x-a)/(b-a)));
  return t*t*(3-2*t);
};
const bell = x => Math.exp(-x*x);
const tau = 2*Math.PI;
const ground = -.035;

export function createFox(T,parent) {
  const vector = (x,y,z) => new T.Vector3(x,y,z);
  const color = hex => new T.Color(hex);
  const orange = color(0xff7400), gold = color(0xff9a09), russet = color(0xc83200);
  const ivory = color(0xfff1dc), honey = color(0xffb655), cocoa = color(0x502112);
  const shadow = color(0x38130d), ink = color(0x210c0c);
  const fur = createFur(T);
  const satin = new T.MeshStandardMaterial({vertexColors:true,roughness:.55});
  const glint = new T.MeshBasicMaterial({color:0xfffdfa,toneMapped:false});

  function place(parent,object,name,x=0,y=0,z=0) {
    object.name=name;
    object.position.set(x,y,z);
    parent.add(object);
    return object;
  }
  function mesh(parent,name,geometry,material) {
    const object=place(parent,new T.Mesh(geometry,material),name);
    object.castShadow=material===fur;
    object.receiveShadow=material===fur;
    return object;
  }
  const group = (parent,name,...position) => place(parent,new T.Group(),name,...position);
  const root=group(parent,'Fox');
  root.scale.setScalar(1.2);
  const body=group(root,'Body');
  const head=group(body,'Head',0,1.126,.03);
  const eyes=[], lids=[], ears=[], paws=[];

  // A surface is a stack of rings, or an open grid for the smile. Share
  // vertices within each ring and stitch the lighting across the UV seam.
  function surface(parent,name,columns,rows,sample,material=fur,closed=true) {
    const positions=[], colors=[], uvs=[], indices=[];
    for(let i=0;i<=rows;i++) for(let j=0;j<=columns;j++){
      const u=j/columns, v=i/rows;
      const [x,y,z,tint,s=u*2,t=v]=sample(u,v,i);
      positions.push(x,y,z);
      colors.push(tint.r,tint.g,tint.b);
      uvs.push(s,t);
      if(i<rows && j<columns){
        const a=i*(columns+1)+j, b=a+columns+1;
        indices.push(a,a+1,b,b,a+1,b+1);
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    geometry.setIndex(indices);
    smooth(geometry,columns,rows,closed);
    return mesh(parent,name,geometry,material);
  }
  function smooth(geometry,columns,rows,closed=true) {
    geometry.computeVertexNormals();
    if(closed){
      const start=vector(), end=vector();
      const normals=geometry.attributes.normal;
      for(let i=0;i<=rows;i++){
        const a=i*(columns+1), b=a+columns;
        const n=start.fromBufferAttribute(normals,a).add(end.fromBufferAttribute(normals,b)).normalize();
        normals.setXYZ(a,n.x,n.y,n.z);
        normals.setXYZ(b,n.x,n.y,n.z);
      }
    }
  }

  // Build the cheeks into the skull. Their outer corners flare out below
  // the eyes. The muzzle and the two whisker pads slope out of the face.
  const skullRadius = t => .418*Math.sqrt(Math.max(0,1-t*t))*(1-.14*t);
  const cheek = y => .059*bell((y+.088)/(y<-.088 ? .117 : .076))+.012*bell((y+.088)/.025);
  const eyeX=.197, eyeY=.014;
  const eyeRadius = (x,y) => Math.hypot(x/.091,y/.096);
  const eyeSeat = (x,y) => .321-.45*x-.68*x*x-.11*y-.92*y*y;
  function faceZ(x,y) {
    const t=y/.33, w=skullRadius(t);
    const depth=.355*Math.sqrt(Math.max(0,1-t*t))*Math.sqrt(Math.max(0,1-(x/(w||1))**2));
    const d=Math.abs(x);
    const snout=.063*bell(x/.15)*bell((y+.118)/.116);
    const chin=.046*bell(x/.22)*bell((y+.242)/.077);
    const ruff=.031*bell((d-.228)/.128)*bell((y+.147)/.119);
    const jaw=depth*(1+.32*step(0,-.32,y))+step(0,.17,depth)*(snout+chin+ruff);
    const ex=d-eyeX, ey=y-eyeY, r=eyeRadius(ex,ey);
    return jaw+(eyeSeat(ex,ey)-jaw-.011)*step(1.4,.94,r);
  }
  surface(head,'Cheeks and forehead',96,58,(u,v)=>{
    const angle=(u-.5)*tau, t=Math.sin(Math.PI*(v-.5)), y=.33*t;
    const s=Math.sin(angle), c=Math.cos(angle), base=s*skullRadius(t);
    const x=base+cheek(y)*s**7;
    const z=c>0 ? faceZ(base,y) : .36*c*Math.sqrt(1-t*t);
    const d=Math.abs(x);
    const line=-.078+.035*bell(d/.11)-.012*bell((d-.203)/.079)+.034*bell((d-.36)/.091);
    const coat=orange.clone().lerp(gold,step(-.1,.24,y)).lerp(russet,step(.008,-.275,y)*.82);
    coat.lerp(ivory,step(line+.016,line-.015,y)*step(-.125,.03,z));
    const orbit=eyeRadius(d-eyeX,y-eyeY);
    coat.lerp(russet,.53*step(1.34,.91,orbit)*step(.16,.26,z)*step(-.085,.032,y));
    // Soft contact under the pads, around the smile and at the ear roots.
    const mouth=bell(x/.142)*bell((y+.156)/.094)*step(.24,.35,z);
    const earRoot=bell((d-.292)/.18)*step(.02,.23,y)*step(.26,.07,z);
    coat.multiplyScalar(1-.59*mouth-.35*earRoot);
    const flow=bell((y+.091)/.144)*s;
    return [x,y,z,coat,5*u-.47*flow,2.2*v+.09*flow];
  });

  // Raised, tapered strokes follow the cheek curvature all the way to the ends.
  function stroke(name,points,radius,tint) {
    const curve=new T.CatmullRomCurve3(points.map(([x,y,h])=>vector(x,y,faceZ(x,y)+h)));
    const rings=20, frames=curve.computeFrenetFrames(rings,false);
    return surface(head,name,10,rings,(u,t,i)=>{
      const r=radius(t), p=curve.getPointAt(t);
      p.addScaledVector(frames.normals[i],r*Math.cos(u*tau));
      p.addScaledVector(frames.binormals[i],r*Math.sin(u*tau));
      return [p.x,p.y,p.z,tint];
    },satin);
  }

  // Nested rings on a single cornea give the iris a dark upper edge and
  // amber lower crescent. The highlights travel with both the gaze and blink.
  const pupil=color(0x140c0b), amber=color(0xec7820), white=color(0xfff8ef);
  const cornea = new T.MeshPhysicalMaterial({vertexColors:true,roughness:.46,specularIntensity:.32});
  const shine=new T.SphereGeometry(1,16,10);
  function makeEye(side) {
    const cx=side*eyeX, cy=eyeY, cz=eyeSeat(0,0);
    const eye=group(head,'Eye',cx,cy,cz);
    eyes.push(eye);
    // Radii, inward offset, vertical offset, color at top and bottom.
    const rings=[
      [0,0,.01,0,pupil,pupil],
      [.026,.03,.01,0,pupil,pupil],
      [.048,.054,.01,-.003,pupil,pupil],
      [.051,.057,.01,-.003,ink,shadow],
      [.055,.062,.01,-.004,ink,amber],
      [.064,.071,.01,-.008,ink,amber],
      [.068,.075,.01,-.009,ink,amber],
      [.069,.076,.01,-.009,ink,cocoa],
      [.07,.077,.01,-.009,white,white],
      [.083,.085,0,-.005,white,white],
      [.084,.086,0,-.005,ink,honey],
      [.091,.094,0,.002,ink,honey],
      [.094,.098,0,.004,cocoa,ivory]
    ];
    const dome=(x,y)=>eyeSeat(side*x,y)-cz+.035*(1-eyeRadius(x,y)**2);
    surface(eye,'Iris and eyelid',48,rings.length-1,(u,v,i)=>{
      const [rx,ry,inset,lift,top,bottom]=rings[i];
      const x=rx*Math.sin(u*tau)-side*inset, y=ry*Math.cos(u*tau)+lift;
      const z=dome(x,y)-(i===rings.length-1 ? .016 : 0);
      const tint=top.clone().lerp(bottom,step(.015,-.077,y));
      if(i===9) tint.multiplyScalar(1-.56*step(.005,.083,y));
      return [x,y,z,tint];
    },cornea);
    for(const [dx,y,r] of [[-.023,.034,.0195],[.032,.012,.009]]){
      const spot=mesh(eye,'Catchlight',shine,glint), x=dx*side;
      spot.position.set(x,y,dome(x,y)-.002);
      spot.scale.set(r,r,r*.58);
      spot.rotation.y=side*.47;
    }
    stroke('Brow',[[side*.143,.171,.003],[side*.165,.179,.006],
      [side*.202,.177,.006],[side*.238,.159,.004],[side*.25,.15,.001]],
      t=>.012*Math.sin(Math.PI*t)**.5*(1.35-t),cocoa);
    const lid=stroke('Closed eyelid',[[side*.118,.003,.004],[side*.161,.025,.004],
      [side*.203,.029,.004],[side*.244,.02,.004],[side*.277,.003,.003]],
      t=>.008*Math.sin(Math.PI*t)**.5,ink);
    lid.visible=false;
    lids.push(lid);
  }
  for(const side of [-1,1]) makeEye(side);
  function setBlink(closed) {
    eyes.forEach((eye,i)=>{
      eye.scale.y=1-.96*closed;
      eye.visible=closed<.81;
      lids[i].visible=!eye.visible;
    });
  }

  // The mouth is a curved patch on the muzzle. Both corners pinch to a
  // point under the cheeks and the tongue follows the lower lip.
  const lipTop = x => -.108-.036*Math.sin(Math.abs(x)*Math.PI)**.78;
  const lipBottom = x => -.108-.13*Math.sqrt(1-x*x)*(1-.52*x*x);
  const throat=color(0x3a0a0a),lip=color(0x9a3222);
  surface(head,'Smile',44,14,(u,v)=>{
    const t=u*2-1, x=t*.123, y=lipBottom(t)*(1-v)+lipTop(t)*v;
    return [x,y,faceZ(x,y)+.003,lip.clone().lerp(throat,step(0,.35,v))];
  },satin,false);
  const pink=color(0xff977d),red=color(0xbc2026);
  surface(head,'Tongue',32,10,(u,v)=>{
    const t=u*2-1, x=.061*t;
    const bottom=lipBottom(x/.123)+.004;
    const y=bottom+(.072-.005*bell(t/.19))*Math.sqrt(1-t*t)*v;
    const shade=Math.min(1,v**1.6+.19*bell(t/.07)*v+.2*t*t);
    return [x,y,faceZ(x,y)+.006+.005*(1-t*t)*Math.sin(Math.PI*v),pink.clone().lerp(red,shade)];
  },new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),false);
  for(const s of [-1,1]){
    stroke('Smile crease',[[0,-.099,.003],[s*.02,-.129,.003],[s*.061,-.144,.004],
      [s*.099,-.13,.003],[s*.125,-.105,.002]],t=>.003+.002*t,shadow);
    surface(head,'Muzzle',32,16,(u,v)=>{
      const a=u*tau, t=Math.sin((v-.5)*Math.PI), r=Math.sqrt(1-t*t);
      const x=s*.056+.064*r*Math.sin(a), y=-.099+.045*t;
      const tint=ivory.clone().multiplyScalar(1-.44*bell(x/.06)*step(-.13,-.083,y));
      return [x,y,faceZ(x,y)+.041*r*Math.cos(a)-.004,tint,u,.42*v];
    });
  }
  const noseZ=faceZ(0,-.079)+.036;
  surface(head,'Nose',48,24,(u,v)=>{
    const n=Math.sin((v-.5)*Math.PI), r=Math.sqrt(1-n*n);
    const x=.061*r*(1+.32*n)*Math.sin(u*tau);
    const nostril=bell((Math.abs(x)-.035)/.011)*bell((n+.23)/.29);
    return [x,-.073+.043*n,noseZ+.044*r*Math.cos(u*tau)-.011*nostril,
      shadow.clone().lerp(cocoa,v).lerp(ink,step(.18,.64,nostril))];
  },new T.MeshStandardMaterial({vertexColors:true,roughness:.34}));

  // Trace a rounded triangle, then sweep from the ear cup over the rolled
  // rim and around the back. The tips lean outward from a low flick pivot.
  const outline=new T.CatmullRomCurve3([
    [.36,.608],[.405,.597],[.463,.487],[.502,.335],[.502,.193],[.467,.079],
    [.411,.004],[.284,.016],[.098,.143],[.069,.28],[.113,.395],[.197,.495],[.30,.579]
  ].map(([x,y])=>vector(x,y,0)),true);
  const earProfile=[
    [0,.027],[.34,.038],[.56,.054],[.68,.073],[.75,.108],[.79,.13],
    [.86,.139],[.93,.127],[.98,.092],[1,.054],[.99,.012],[.94,-.023],
    [.8,-.062],[.56,-.092],[.3,-.106],[0,-.111]
  ];
  for(const s of [-1,1]){
    const ear=group(head,'Ear',s*.29,.164,-.08);
    ears.push({ear,earZ:0});
    surface(ear,'Ear cup',56,earProfile.length-1,(u,v,i)=>{
      const edge=outline.getPointAt(s>0?u:1-u);
      const [r,h]=earProfile[i];
      const x=.304+(edge.x-.304)*r, y=.277+(edge.y-.277)*r;
      const rim=orange.clone().lerp(cocoa,step(.17,.398,y)).lerp(shadow,.64*step(.37,.58,y));
      const inside=honey.clone().lerp(orange,step(.35,.87,r));
      const coat=inside.lerp(rim,step(3.5,5.2,i)).lerp(orange,step(10,15,i)*.59);
      coat.multiplyScalar(1-.4*step(.31,.1,y));
      return [s*(x-.29),y-.164,h+.14*(x-.3),coat,3*u,v*1.85];
    });
    surface(ear,'Inner fluff',32,38,(u,v)=>{
      const a=(u-.5)*tau, t=v*2-1, outer=Math.max(0,Math.sin(a)*s);
      const r=(1-t*t)**.68*(1-.23*t), wave=Math.sin(10*Math.PI*v);
      const barb=outer**3*(.5+.5*wave)**2;
      const x=.285+.068*t+.015*v**4+.1*r*(Math.sin(a)*s+.32*barb);
      const y=.292+.221*t+r*(.046*outer+.038*barb);
      const z=.077+.061*r*Math.cos(a)+.14*(x-.3)-.009*barb;
      const fluff=honey.clone().lerp(ivory,step(-.96,.53,t)).multiplyScalar(.86+.1*outer*wave-.37*t*t);
      return [s*(x-.29),y-.164,z,fluff,2*u-.14*Math.sin(a)*t,1.08*v];
    });
  }

  // The cream bib narrows under the chin and wraps around a pear-shaped belly.
  surface(body,'Chest',64,40,(u,v)=>{
    const angle=(u-.5)*tau, t=Math.sin((v-.5)*Math.PI), r=Math.sqrt(1-t*t);
    const x=.326*r*(1-.185*t)*Math.sin(angle), y=.538+.338*t;
    const z=.274*r*(1-.123*t)*Math.cos(angle)+.034-.032*t;
    const bib=Math.hypot(x/(.205-.025*t),(y-.531)/.311);
    const coat=russet.clone().lerp(orange,step(-.9,.22,t)).lerp(ivory,step(1.09,.92,bib)*step(.04,.17,z));
    const armpit=bell((Math.abs(x)-.314)/.079)*bell((y-.58)/.228);
    const thigh=bell((Math.abs(x)-.208)/.14)*step(.45,.23,y);
    coat.multiplyScalar((1-.72*step(.51,.88,t))*(1-.6*armpit-.48*thigh));
    return [x,y,z,coat,5*u+.25*t*Math.sin(angle),v*2.16];
  });

  // Sweep a full plume outward from the rump. Local -Z is the centerline
  // so one yaw rotation can carry it around to either side of the fox.
  const tail=group(body,'Tail',0,.285,-.125);
  tail.rotation.y=-1.08;
  const sweep=new T.CatmullRomCurve3([
    [0,0,0],[.198,.041,.16],[.407,.125,.24],[.578,.242,.269],
    [.67,.412,.233],[.71,.566,.121],[.667,.728,0]
  ].map(p=>vector(...p)));
  surface(tail,'Brush',48,46,(u,v)=>{
    const {x:run,y,z:radius}=sweep.getPoint(v);
    const tangent=sweep.getTangent(v), angle=u*tau;
    const cross=radius*Math.cos(angle)/Math.hypot(tangent.x,tangent.y);
    const edge=v+.031*Math.sin(5*angle+.7)+.023*Math.sin(11*angle+v*5);
    const tint=russet.clone().lerp(orange,step(.29,.58,v)).lerp(ivory,step(.548,.637,edge));
    tint.multiplyScalar(.54+.46*step(.16,.59,v));
    return [radius*Math.sin(angle),y+cross*tangent.x,-run+cross*tangent.y,tint,
      4*u+.055*Math.sin(3*angle+6*v),v*2.25];
  });

  function foot() {
    const paw=group(body,'Hind paw');
    surface(paw,'Toes',56,20,(u,v)=>{
      const a=(u-.5)*tau, t=Math.sin((v-.5)*Math.PI), r=Math.sqrt(1-t*t);
      const groove=bell((Math.abs(a)-.337)/.06)*step(.33,.91,r);
      const x=.134*r*Math.sin(a)*(1+.12*Math.cos(a));
      const y=t>0 ? t*.087-.007*groove : .064*((1+t)**3-1);
      const z=.04+.161*r*Math.cos(a)-.011*groove;
      const tint=shadow.clone().lerp(cocoa,step(-.58,.29,t));
      return [x,y,z,tint.multiplyScalar((1-.72*groove)*(.57+.43*step(-.4,.015,t)))];
    });
    return paw;
  }

  // Each moving limb has one skin. The shoulder/hip, elbow/knee and paw
  // define a curved centerline. Round caps keep the joints and mitts soft.
  const sides=24, rings=20, cap=5;
  for(const side of [-1,1]) for(const upper of [false,true]){
    const start=upper?vector(side*.198,.735,.029):vector(side*.189,.355,-.02);
    const rest=upper?vector(side*.358,.459,.207):vector(side*.228,ground+.065,.016);
    const tip=upper?group(body,'Forepaw'):foot();
    const restBend=upper?vector(side*.8,0,-.55):vector(side*.14,0,1);
    const climbBend=upper?vector(side*.62,-.8,-.3):vector(side*.65,.79,.27);
    const radius = t => upper ? .101-.017*step(.12,.93,t) :
      .131+.021*bell((t-.26)/.44)-.039*step(.22,1,t);
    const skin=surface(body,upper?'Arm and paw':'Haunch',sides,rings+cap*2,(u,v,i)=>{
      const t=(i-cap)/rings;
      const tint=orange.clone().lerp(russet,.72*step(.47,-.13,t));
      if(upper) tint.lerp(cocoa,step(.822,.857,t)).lerp(shadow,step(.94,1.28,t));
      tint.multiplyScalar(.59+.41*step(-.078,.41,t));
      if(!upper){
        const inner=step(-.6,.62,side*Math.sin(u*tau));
        tint.multiplyScalar(1-.54*inner*step(.91,.31,t)-.31*step(.76,1,t));
      }
      return [0,0,0,tint];
    });
    skin.frustumCulled=false;
    const geometry=skin.geometry, pos=geometry.attributes.position;
    pos.setUsage(T.DynamicDrawUsage);
    geometry.attributes.normal.setUsage(T.DynamicDrawUsage);
    const axis=vector(),bend=vector(),normal=vector(),binormal=vector(),tangent=vector(),center=vector();
    function pose(target,grip=0) {
      const reach=upper ? .201+.15*grip : .171+.13*grip;
      axis.subVectors(target,start);
      const distance=Math.min(axis.length(),2*reach+.042);
      axis.normalize();
      tip.position.copy(start).addScaledVector(axis,distance);
      if(!upper) tip.rotation.set(grip*.4,side*.26*(1-grip),0);
      bend.copy(restBend).lerp(climbBend,grip);
      bend.addScaledVector(axis,-bend.dot(axis)).normalize();
      binormal.crossVectors(axis,bend).normalize();
      const bendHeight=Math.sqrt(Math.max(0,reach*reach-.25*distance*distance));
      const arc=(upper ? .108 : .044)*(1-grip)+bendHeight*grip;
      for(let i=0;i<=rings+2*cap;i++){
        const row=(i-cap)/rings, t=Math.min(1,Math.max(0,row));
        const phi=(row-t)*rings/cap*Math.PI/2;
        const r=radius(t);
        center.copy(start).addScaledVector(axis,distance*t).addScaledVector(bend,3*arc*t*(1-t));
        tangent.copy(axis).multiplyScalar(distance).addScaledVector(bend,3*arc*(1-2*t)).normalize();
        // Terminate the ankle inside the shoe, above the sole.
        const length=!upper && i>=cap+rings ? .03 : r;
        center.addScaledVector(tangent,length*Math.sin(phi));
        if(!upper) center.y+=.043*t;
        normal.crossVectors(binormal,tangent);
        for(let j=0;j<=sides;j++){
          const a=j/sides*tau, x=r*Math.cos(phi)*Math.cos(a), z=r*Math.cos(phi)*Math.sin(a);
          pos.setXYZ(i*(sides+1)+j,center.x+normal.x*x+binormal.x*z,
            center.y+normal.y*x+binormal.y*z,center.z+normal.z*x+binormal.z*z);
        }
      }
      pos.needsUpdate=true;
      smooth(geometry,sides,rings+2*cap);
    }
    pose(rest);
    paws.push({side,upper,rest,tip,pose});
  }

  // Contact shadow, separate from the rig so it stays on the island.
  let setSit=()=>{};
  if(typeof document!=='undefined'){
    const blob=document.createElement('canvas');
    blob.width=blob.height=128;
    const context=blob.getContext('2d');
    const gradient=context.createRadialGradient(64,64,4,64,64,62);
    gradient.addColorStop(0,'rgba(28,22,12,.55)');
    gradient.addColorStop(1,'rgba(28,22,12,0)');
    context.fillStyle=gradient;
    context.fillRect(0,0,128,128);
    const shade=new T.Mesh(new T.PlaneGeometry(1.7,1.5).rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({map:new T.CanvasTexture(blob),transparent:true,depthWrite:false,
        polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    shade.renderOrder=-1;
    parent.add(shade);
    setSit=(sit,at)=>{
      shade.visible=sit>.02;
      shade.material.opacity=sit;
      shade.position.set(at.x,at.y+.028,at.z+.06);
    };
  }
  return {root,body,head,tail,paws,eyes,ears,setBlink,setSit};
}
