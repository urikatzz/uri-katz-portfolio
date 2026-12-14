// One seamless height tile shared by the entire coat. Tapered, slightly
// curved strands catch light up close and mipmaps soften them at game scale.
function strandMap(T) {
  const size=256;
  const heights=new Float32Array(size*size);
  let seed=127;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<6000;i++){
    const x=random()*size, y=Math.floor(random()*size);
    const length=9+Math.floor(random()*42);
    const bend=(random()-.5)*3, lean=(random()-.5)*5, h=random()-.5;
    for(let j=0;j<length;j++){
      const t=j/length, weight=Math.sin(t*Math.PI);
      const u=x+t*lean+weight*bend+size;
      const col=Math.floor(u), f=u-col, row=(y+j)%size*size;
      heights[row+col%size]+=weight*h*(1-f);
      heights[row+(col+1)%size]+=weight*h*f;
    }
  }
  const pixels=new Uint8Array(heights.length);
  for(let i=0;i<heights.length;i++) pixels[i]=Math.min(255,Math.max(0,128+heights[i]*137));
  const tile=new T.DataTexture(pixels,size,size,T.RedFormat);
  tile.wrapS=tile.wrapT=T.RepeatWrapping;
  tile.magFilter=T.LinearFilter;
  tile.minFilter=T.LinearMipmapLinearFilter;
  tile.generateMipmaps=true;
  tile.needsUpdate=true;
  return tile;
}

export function createFur(T) {
  const material=new T.MeshStandardMaterial({
    vertexColors:true, roughness:1, toneMapped:false, bumpMap:strandMap(T), bumpScale:.47
  });
  // Keep the island's lights and shadows. Warm scattered light fills the
  // underside of the coat, with a soft velvet sheen at grazing angles.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
      float strand = texture2D(bumpMap, vBumpMapUv).r - .5;
      float rim = pow(1.0 - saturate(dot(normal, geometryViewDir)), 3.0);
      vec3 bounce = diffuseColor.rgb * vec3(.18, .085, .045);
      float backlight = smoothstep(-.24, .82, normal.y);
      vec3 sheen = rim * (.018 + .72 * backlight) * vec3(1.0, .66, .35);
      outgoingLight = totalDiffuse * vec3(1.08, 1.02, .97) + .26 * totalSpecular + bounce + sheen;
      outgoingLight *= 1.0 + .56 * strand;
      // Roll off bright fibers instead of losing their texture to clipping.
      outgoingLight = min(outgoingLight, vec3(.78)) + .22 * (1.0 - exp(-4.55 * max(outgoingLight - .78, vec3(0.0))));
      #include <opaque_fragment>
    `);
  };
  return material;
}
