import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { games } from '../dist/adventure-data.js';
import { environments } from '../dist/environments.js';
import { createAssets } from '../dist/world-assets.js';
import { createFoxMotion } from '../dist/fox-motion.js';
import * as THREE from '../dist/vendor/three.module.js';

test('every project has a sky and a ground color, including the summit', () => {
  assert.equal(environments.length, games.length);
  for (const theme of environments) {
    assert.ok(Number.isInteger(theme.ground), `${theme.name} would render with uncolored terrain`);
    if (theme.scene !== 'space') {
      assert.ok(existsSync(new URL(`../dist/assets/climb-${theme.scene}.jpg`, import.meta.url)), theme.name);
    }
  }
  assert.equal(new Set(environments.map(theme => theme.name)).size, games.length);
  assert.equal(new Set(environments.slice(-5).map(theme => theme.sky.join())).size, 5);
});

test('switching to reduced motion mid-blink leaves the fox looking at the visitor', () => {
  const rig = createAssets(THREE).fox(new THREE.Scene());
  const reduced = { matches: false };
  const motion = createFoxMotion(THREE, rig, reduced);
  for (let frame = 0; frame < 41; frame++) motion.update(.05,frame*50);
  assert.ok(rig.eyes[0].scale.y < .5);
  reduced.matches = true;
  motion.update(.05,2050);
  assert.equal(rig.eyes[0].scale.y, 1);
});

test('the head eases toward the mouse in both axes and recenters when it leaves', () => {
  const rig = createAssets(THREE).fox(new THREE.Scene());
  const motion = createFoxMotion(THREE, rig, { matches: false });
  const cursor = new THREE.Vector2(6, 4);
  const head = rig.head.rotation;
  motion.update(.016, 0);
  const forward = head.clone();
  motion.update(.016, 16, cursor);
  const first = head.clone();
  for (let i = 2; i <= 60; i++) motion.update(.016, i*16, cursor);
  assert.ok(forward.y < first.y && first.y < head.y && head.y < 1);
  assert.ok(forward.x > first.x && first.x > head.x && head.x > -.85);
  cursor.set(-6,-4);
  motion.update(.016, 976, cursor);
  assert.ok(head.y > 0, 'a fast reversal must not snap the head across');
  for (let i = 62; i <= 120; i++) motion.update(.016, i*16, cursor);
  assert.ok(head.y < -.35 && head.x > .1);
  for (let i = 121; i <= 180; i++) motion.update(.016, i*16);
  assert.ok(Math.abs(head.y-forward.y) < .01 && Math.abs(head.x-forward.x) < .01);
});

test('the ladder takes priority over the mouse, then tracking resumes on landing', () => {
  const rig = createAssets(THREE).fox(new THREE.Scene());
  const reduced = { matches: false };
  const motion = createFoxMotion(THREE,rig,reduced);
  const cursor = new THREE.Vector2(-8,2);
  motion.setTarget(6);
  for (let i = 0; i < 160; i++) {
    const {height} = motion.update(.025,i*25,cursor);
    if (height > .1 && height < 5.9) {
      assert.ok(Math.abs(rig.head.rotation.y) < .1);
      assert.ok(new THREE.Box3().setFromObject(rig.head,true).min.z > 1.08, 'face hits a rung');
    }
  }
  assert.ok(rig.head.rotation.y < -.35, 'cursor should still be followed after landing');
  reduced.matches = true;
  motion.update(.025,4000,cursor);
  assert.ok(Math.abs(rig.head.rotation.y) < .1, 'reduced motion restores the forward pose');
});

test('the open eyes read at game scale and both close with the lids', () => {
  const rig = createAssets(THREE).fox(new THREE.Scene());
  const bounds = new THREE.Box3();
  const size = object => bounds.setFromObject(object,true).getSize(new THREE.Vector3());
  const height = size(rig.root).y;
  for (const eye of rig.eyes) {
    assert.ok(size(eye).y > .08 * height, 'open eye spans less than 8% of the standing fox');
  }
  rig.setBlink(1);
  for (const eye of rig.eyes) {
    assert.ok(size(eye).y < .02 * height, 'an eye detail stayed visible through the blink');
    assert.equal(eye.visible, false, 'reflections should not shine through the closed lid');
  }
  rig.setBlink(0);
  assert.ok(rig.eyes.every(eye => eye.visible));
});

test('the plume stays visible on the ladder side, clear of the project art on either island', () => {
  const rig = createAssets(THREE).fox(new THREE.Scene());
  const motion = createFoxMotion(THREE, rig, { matches: true });
  for (const height of [0, 6, 12]) {
    motion.setTarget(height);
    motion.update(.05, 0);
    const tail = new THREE.Box3().setFromObject(rig.tail,true);
    const hip = rig.root.position.x;
    assert.ok(Math.abs(tail.getCenter(new THREE.Vector3()).x) < Math.abs(hip));
    const reach = hip < 0 ? tail.max.x - hip : hip - tail.min.x;
    assert.ok(reach > .8, 'tail hidden behind the body');
    assert.ok(tail.min.z > 1.08, 'a rung cuts through the resting plume');
  }
});

test('both soles touch the island and cover the lower legs', () => {
  const rig = createAssets(THREE).fox(new THREE.Scene());
  const motion = createFoxMotion(THREE, rig, { matches: false });
  const bottom = object => new THREE.Box3().setFromObject(object,true).min.y;
  for (const time of [0, 785, 2356, 3927]) {
    motion.update(.05, time);
    const lowest = bottom(rig.root);
    for (const paw of rig.paws.filter(p => !p.upper)) {
      const sole = bottom(paw.tip);
      assert.ok(Math.abs(sole + .04) < .01, 'foot floats above or sinks into the turf');
      assert.ok(sole - lowest < .01, 'lower leg protrudes through the foot');
    }
  }
});

test('replay resets immediately even when the fox is one island from the start', () => {
  const rig = createAssets(THREE).fox(new THREE.Scene());
  const motion = createFoxMotion(THREE, rig, { matches: false });
  motion.setTarget(6);
  for (let frame = 0; frame < 80; frame++) motion.update(.05,frame*50);
  motion.setTarget(0, 'replay');
  assert.deepEqual(motion.update(.05,4000), {height: 0, moving: false});
});

test('a distant trail jump settles immediately, then the next single climb still uses the ladder', () => {
  const rig = createAssets(THREE).fox(new THREE.Scene());
  const motion = createFoxMotion(THREE, rig, { matches: false });
  motion.setTarget(6);
  for (let frame = 0; frame < 16; frame++) motion.update(.05,frame*50);
  motion.setTarget(84, 'trail');
  assert.deepEqual(motion.update(.05,800), { height: 84, moving: false });
  motion.setTarget(78, 'trail');
  assert.equal(motion.update(.05,850).moving, true);
  for (let frame = 0; frame < 80; frame++) motion.update(.05,900+frame*50);
  assert.deepEqual(motion.update(.05,4900), { height: 78, moving: false });
  motion.setTarget(0, 'trail');
  assert.deepEqual(motion.update(.05,4950), { height: 0, moving: false });
});

test('portrait, square and wide artwork fit beside the fox on either side of the ladder', () => {
  const assets = createAssets(THREE);
  for (const side of [-1, 1]) {
    for (const [width, height] of [[383,829],[512,512],[878,493]]) {
      const island = new THREE.Group();
      const texture = new THREE.Texture({width,height});
      const image = assets.sign(island,side,texture);
      island.updateMatrixWorld();
      const bounds = new THREE.Box3().setFromObject(image);
      const size = new THREE.Vector3();
      image.geometry.computeBoundingBox();
      image.geometry.boundingBox.getSize(size).multiply(image.scale);
      assert.ok(Math.abs(size.x / size.y - width / height) < .001);
      assert.ok(Math.min(bounds.min.x*side, bounds.max.x*side) > 1.9, 'image overlaps the idle fox');
      assert.ok(Math.max(bounds.min.x*side, bounds.max.x*side) < 4, 'image extends past island edge');
      assert.ok(bounds.min.y > .5, 'image intersects ground');
    }
  }
});
