import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { extraParts, renderExtraPart } from '../dist/extra-parts.js';
import { parts } from '../dist/parts.js';
import { newNode, newProject, readProject } from '../dist/projects.js';
import { iosColors, monoColors, normalizeHex, paletteValue } from '../dist/palette.js';
import { anchorCorrection, clampZoom, keepPanBounded, locateAnchor, zoomFromWheel } from '../dist/viewport.js';

function fakeElement(tag,className='',textContent='') {
  const classes=new Set(className.split(' ').filter(Boolean));
  const attrs=new Map();
  return {tag,className,textContent,children:[],value:'',type:'',
    get options(){return this.children;},
    classList:{toggle:(value,state)=>state?classes.add(value):classes.delete(value),add:value=>classes.add(value),contains:value=>classes.has(value)},
    setAttribute:(key,value)=>attrs.set(key,value),getAttribute:key=>attrs.get(key),
    append(...next){this.children.push(...next);},
  };
}
const rendering={
  el:fakeElement, icon:name=>fakeElement('svg',name),
  control:(_label,target,action,className)=>fakeElement(target&&action?'button':'div',className),
};

test('the Apple color palette is reproducible and supports all four documented variants',()=>{
  assert.equal(iosColors.length,12);
  const blue=iosColors.find(({id})=>id==='blue');
  assert.equal(paletteValue(blue,'light',false),'#0088FF');
  assert.equal(paletteValue(blue,'dark',false),'#0091FF');
  assert.equal(paletteValue(blue,'light',true),'#1E6EF4');
  assert.equal(paletteValue(blue,'dark',true),'#5CB8FF');
  assert.equal(paletteValue(monoColors[0],'dark',true),'#FFFFFF');
  for(const swatch of iosColors)for(const tone of ['light','dark'])for(const contrast of [false,true]){
    const hex=paletteValue(swatch,tone,contrast);
    assert.equal(normalizeHex(hex.toLowerCase()),hex);
  }
  assert.equal(normalizeHex('  FFa012  '),'#FFA012');
  assert.equal(normalizeHex('#f0a'),null);
});

test('all 32 parts are registered and every new part renders without a missing placeholder',()=>{
  assert.equal(Object.keys(parts).length,32);
  for(const kind of Object.keys(extraParts)){
    const node=newNode(kind);
    const result=renderExtraPart(node,undefined,undefined,rendering);
    assert.ok(result.className.includes('part-'+kind),kind);
    assert.ok(result.children.length,kind);
  }
});

test('preview slider and stepper change only transient state',()=>{
  const slider=newNode('slider');
  const values={};
  const rendered=renderExtraPart(slider,()=>{},values,rendering);
  const [row,input]=rendered.children;
  assert.equal(input.valueAsNumber,55);
  input.valueAsNumber=88;input.oninput();
  assert.equal(values.number,88);
  assert.equal(row.children[1].textContent,'88%');
  assert.equal(slider.value,55);
  const stepper=newNode('stepper');
  const stepState={number:98};
  const step=renderExtraPart(stepper,()=>{},stepState,rendering);
  const [minus,readout,plus]=step.children[1].children;
  plus.onclick();plus.onclick();assert.equal(stepState.number,99);
  minus.onclick();assert.equal(readout.textContent,'98');assert.equal(stepper.value,1);
});

test('checkbox and call-to-action preview links keep separate accessible controls',()=>{
  const checkbox=newNode('checkbox');
  checkbox.to='second';
  const events=[];
  const state={checked:false};
  const rendered=renderExtraPart(checkbox,id=>events.push(id),state,rendering);
  const input=rendered.children[1];
  input.checked=true;input.onchange();
  assert.equal(state.checked,true);
  assert.deepEqual(events,['second']);
  assert.equal(checkbox.checked,false);
  const node=newNode('segmented');
  node.tabs=['first','second'];
  const selected={selection:0};
  const part=renderExtraPart(node,id=>events.push(id),selected,rendering);
  part.children[1].onclick();
  assert.equal(part.children[1].getAttribute('aria-pressed'),'true');
  assert.equal(part.children[0].getAttribute('aria-pressed'),'false');
  assert.equal(selected.selection,1);
  assert.equal(events.at(-1),'second');
});

test('the old JSON format retains new node values and remaps their links',()=>{
  const project=newProject('互換テスト');
  const second=newProject().screens[0];
  project.screens.push(second);
  const segment=newNode('segmented');segment.tabs=[project.screens[0].id,second.id];segment.activeTab=1;
  const slider=newNode('slider');slider.value=73;slider.tint='#FF383C';
  project.screens[0].nodes.push(segment,slider);
  const read=readProject(JSON.stringify(project)).project;
  assert.equal(read.format,'iris-canvas');
  assert.equal(read.version,1);
  assert.equal(read.screens[0].nodes[0].tabs[1],read.screens[1].id);
  assert.equal(read.screens[0].nodes[0].activeTab,1);
  assert.equal(read.screens[0].nodes[1].value,73);
  assert.equal(read.screens[0].nodes[1].tint,'#FF383C');
});

test('a wheel zoom anchors the same logical point, and extreme input stays bounded',()=>{
  assert.ok(zoomFromWheel(.55,-100)>.55);
  assert.ok(zoomFromWheel(.55,100)<.55);
  assert.equal(clampZoom(99),2.5);
  assert.equal(clampZoom(-90),.25);
  const before={left:100,top:50,width:200,height:400};
  const after={left:80,top:30,width:400,height:800};
  const anchor=locateAnchor(before,150,250);
  const shift=anchorCorrection(after,anchor,150,250);
  assert.equal(after.left+after.width*anchor.x+shift.x,150);
  assert.equal(after.top+after.height*anchor.y+shift.y,250);
  assert.deepEqual(keepPanBounded({x:Number.MAX_SAFE_INTEGER,y:-Number.MAX_SAFE_INTEGER}),{x:48000,y:-48000});
});

test('public entry uses the requested product name and exposes the keyboard canvas menu',async()=>{
  const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
  assert.match(html,/<title>iOS Canvas<\/title>/);
  assert.match(html,/<button id="canvas-options"[^>]*aria-haspopup="menu"/);
  assert.match(html,/<div id="canvas-menu"[^>]*role="menu"/);
  assert.match(html,/部品を検索/);
});
