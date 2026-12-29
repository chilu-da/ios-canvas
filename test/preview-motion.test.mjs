import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {stepSpring,SPRINGS,MORPH} from '../src/components/liquid-glass/engine.ts';
import {newPreviewMorph,stepPreviewMorph,stepPreviewSlide} from '../dist/glass-ui.js';

test('preview push/pop use the bundled GlassTabs lens spring, frame for frame',()=>{
  const actual={x:0,v:0},reference={x:0,v:0};
  let max=0;
  for(let i=0;i<180;i++){
    const dt=i%2?1/60:1/90;
    assert.equal(stepPreviewSlide(actual,1,dt),stepSpring(reference,1,SPRINGS.slide,dt));
    assert.deepEqual(actual,reference);
    max=Math.max(max,actual.x);
  }
  assert.ok(max>1);assert.deepEqual(actual,{x:1,v:0});
  for(let i=0;i<180;i++){
    assert.equal(stepPreviewSlide(actual,0,1/60),stepSpring(reference,0,SPRINGS.slide,1/60));
    assert.deepEqual(actual,reference);
  }
  assert.deepEqual(actual,{x:0,v:0});
});
test('full-screen morph reuses each native GlassPopup spring, including velocity-continuous reverse and soft close',()=>{
  const actual=newPreviewMorph(0),reference=newPreviewMorph(0);
  const advance=(target,dt)=>{
    const back={omega:MORPH.closeSpeed,zeta:1};
    const moves=[
      stepSpring(reference.open,target,target?{omega:MORPH.openSpeed,zeta:MORPH.openDamping}:back,dt),
      stepSpring(reference.cross,target,target?{omega:MORPH.crossSpeed,zeta:MORPH.crossDamping}:back,dt),
      stepSpring(reference.calm,target,target?{omega:MORPH.calmSpeed,zeta:1}:back,dt)
    ];
    assert.equal(stepPreviewMorph(actual,target,dt),moves.some(Boolean));
    assert.deepEqual(actual,reference);
  };
  for(let i=0;i<8;i++)advance(1,1/60);
  assert.notEqual(actual.open.v,0);assert.notEqual(actual.cross.v,0);
  for(let i=0;i<5;i++)advance(0,1/60);
  for(let i=0;i<180;i++)advance(1,1/60);
  assert.deepEqual(actual,newPreviewMorph(1));
  for(let i=0;i<180;i++)advance(0,1/60);
  assert.deepEqual(actual,newPreviewMorph(0));
});
test('preview delegates to the same bundled spring engine, preserving clipping and reduced motion',async()=>{
  const js=await readFile(new URL('../dist/editor.js',import.meta.url),'utf8');
  const css=await readFile(new URL('../dist/style.css',import.meta.url),'utf8');
  const adapter=await readFile(new URL('../src/canvas-motion.ts',import.meta.url),'utf8');
  assert.match(js,/previewMotion\.animatePreviewSlide\(/);
  assert.match(js,/previewMotion\.animatePreviewMorph\(/);
  assert.doesNotMatch(js,/cubic-bezier\(\.22,\.75,\.26,1\)|duration:300/);
  assert.match(js,/prefers-reduced-motion: reduce/);
  assert.match(js,/preview-transition-chrome/);
  assert.match(css,/\.preview-frame\{[^}]*overflow:hidden/);
  assert.match(adapter,/engine\.drive\(tick\)/);assert.match(adapter,/stepSpring\(state,target,SPRINGS\.slide,dt\)/);
});

test('preview uses the real GlassLayer optics and removes temporary hosts',async()=>{
  const editor=await readFile(new URL('../dist/editor.js',import.meta.url),'utf8');
  const bridge=await readFile(new URL('../src/glass-ui.tsx',import.meta.url),'utf8');
  const adapter=await readFile(new URL('../src/canvas-motion.ts',import.meta.url),'utf8');
  assert.match(bridge,/SURFACE_CARD.*bendMode:'bezel'/);assert.match(bridge,/state.transitionGlass.map/);assert.match(bridge,/<GlassLayer \{\.\.\.SURFACE_CARD\} material="clear"/);
  assert.match(editor,/removeTransitionGlass\(slideGlass\)/);assert.match(editor,/clearShellGlass\(\)/);assert.match(adapter,/glass-measure/);assert.match(adapter,/Math.max\(dt,\(now-lastTick\)\/1000\)/);assert.match(adapter,/setTimeout\(finish,1800\)/);
});
