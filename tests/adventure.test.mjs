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
