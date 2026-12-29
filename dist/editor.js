import {parts,el,icon,fillIcon,placeNode,renderDevice,partAppearances,settingsGlyphs} from './parts.js?v=4';
import {iosColors, monoColors, paletteValue, normalizeHex} from './palette.js';
import {splitOptions} from './extra-parts.js';
import {clampZoom,zoomFromWheel,locateAnchor,anchorCorrection,keepPanBounded} from './viewport.js';
import {uid,clamp,newScreen,newProject,newNode,fitNode,sample,loadWorkspace,saveWorkspace,readProject,projectPrompt} from './projects.js?v=5';

const $ = id => document.getElementById(id);
const workspace = loadWorkspace();
let project = workspace.projects.find(p=>p.id===workspace.current) || workspace.projects[0];
let screenId = project.screens[0].id;
let nodeId = project.screens[0].nodes.find(n=>n.kind==='button')?.id;
let zoom;
let pan = {x:0,y:0};
let spaceHeld = false;
let panDrag = null;
let copiedNode = null;
let contextReturn = null;
let paletteTone = 'light';
let paletteContrast = false;
let motion;

let panel = 'canvas';
let glassSnapshot;
let previewLenses = [];
let transitionGlass=[];
const glassListeners = new Set();
function updateGlassState() {
  glassSnapshot = {
    projectId: project.id,
    projectName: project.name,
    projects: workspace.projects.map(({id,name})=>({id,name})),
    panel,
    previewLenses,
    transitionGlass,
  };
  for (const notify of glassListeners) notify();
}

const past = [];
const future = [];
const board = $('board');
const activeScreen = () => project.screens.find(s=>s.id===screenId) || project.screens[0];
const activeNode = () => activeScreen().nodes.find(n=>n.id===nodeId);
const snap = value => Math.round(value/4)*4;
const buttons = (text,glyph,action,className='subtle') => {
  const btn = el('button',className);
  btn.type = 'button';
  if (glyph) btn.append(icon(glyph));
  btn.append(el('span','',text));
  btn.onclick = action;
  return btn;
};
function showImportNote(message) {
  $('edit-menu').open=true;$('import-note').textContent=message;$('import-note').hidden=false;
}
function persist() {
  workspace.current = project.id;
  const success = saveWorkspace(workspace);
  $('status').hidden=success;
  $('status').textContent=success?'':'自動保存できません。編集メニューからプロジェクトを書き出せます。';
}
function checkpoint() {
  past.push(structuredClone(project));
  if (past.length>60) past.shift();
  future.length = 0;
}
function commit(change,refresh=true) {
  checkpoint();
  change();
  persist();
  render(refresh);
}
function travel(from,to) {
  if (!from.length) return;
  to.push(structuredClone(project));
  const previous = project;
  project = from.pop();
  workspace.projects[workspace.projects.indexOf(previous)] = project;
  screenId = activeScreen().id;
  if (!activeNode()) nodeId = null;
  persist();
  render();
}
function openProject(target) {
  $('edit-menu').open=false;
  project = target;
  screenId = target.screens[0].id;
  nodeId = null;
  past.length = future.length = 0;
  persist();
  closeMenus();
  render();
  resetViewport();
}
function closeMenus() {
  for (const name of ['projects','export']) {
    $(name+'-menu').hidden = true;
    $(name+'-button').setAttribute('aria-expanded','false');
  }
}
function toggleMenu(name) {
  const menu = $(name+'-menu');
  const open = menu.hidden;
  closeMenus();
  menu.hidden = !open;
  $(name+'-button').setAttribute('aria-expanded',String(open));
  if (open) {
    menu.firstElementChild?.focus({preventScroll:true});
  }
}
function createProject() {
  const fresh = newProject();
  workspace.projects.push(fresh);
  openProject(fresh);
  $('project-name-field')?.select();
}
function importProject() {
  $('import-note').hidden=true;closeMenus();
  $('import-file').click();
}
function renderProjects() {
  const menu = $('projects-menu');
  const controls = workspace.projects.map(p=>buttons(p.name,p===project?'check':'layers',()=>openProject(p),''));
  controls.push(el('hr'),buttons('新規プロジェクト','plus',createProject,''),
    buttons('JSONを開く','upload',importProject,''),
    buttons('新しいサンプルを追加','plus',()=>{const p=sample();workspace.projects.push(p);openProject(p);},''));
  menu.replaceChildren(...controls);
  $('project-title').textContent = project.name;
  updateGlassState();
}
function renderScreens() {
  const list = $('screens');
  list.replaceChildren(...project.screens.map(screen=>{
    const row = el('button','screen-row');
    row.setAttribute('aria-pressed',String(screen.id===screenId));
    const glyph = el('span','screen-glyph');
    glyph.append(icon('phone'));
    row.append(glyph,el('strong','',screen.name),el('small','',screen.nodes.length+'部品'));
    row.onclick = ()=>selectScreen(screen.id,true);
    return row;
  }));
}
function renderPalette() {
  const zones = new Map();
  for (const [kind,spec] of Object.entries(parts)) {
    if (!zones.has(spec.group)) {
      const group = el('div','palette-group');
      group.append(el('h3','',spec.group));
      $('palette').append(group);
      zones.set(spec.group,group);
    }
    const btn = buttons(spec.name,spec.icon,()=>addNode(kind),'part');
    btn.dataset.partSearch=([kind,spec.name,spec.group].join(' ')).toLowerCase();
    btn.draggable = true;
    btn.addEventListener('dragstart',event=>{
      event.dataTransfer.setData('application/x-iris-part',kind);
      event.dataTransfer.effectAllowed = 'copy';
    });
    zones.get(spec.group).append(btn);
  }
}
function addNode(kind,screen=activeScreen(),x,y) {
  if (screen.nodes.length>=500) return;
  commit(()=>{
    const node = fitNode(newNode(kind,x,y),screen);
    if (x===undefined && y===undefined) {
      while (screen.nodes.some(n=>n.x===node.x && n.y===node.y) && node.y+24+node.h<=screen.h) node.y+=24;
    }
    screen.nodes.push(node);
    screenId = screen.id;
    nodeId = node.id;
  });
}
function selectScreen(id,scroll=false) {
  screenId = id;
  nodeId = null;
  render();
  if (scroll) {
    const target = [...board.querySelectorAll('.artboard')].find(item=>item.dataset.screen===id);
    target?.scrollIntoView({block:'nearest',inline:'nearest'});
    setPanel('');
  }
}
function smartScale() {
  const frame = activeScreen();
  const phoneFit = Math.min((board.clientWidth-42)/frame.w,(board.clientHeight-155)/frame.h);
  return Math.max(.31,Math.min(.77,phoneFit));
}
function renderBoard() {
  const scale = zoom ?? smartScale();
  $('zoom-value').textContent = Math.round(scale*100)+'%';
  const artboards = el('div','artboards');
  for (const screen of project.screens) {
    const tile = el('article','artboard'+(screen.id===screenId?' current':''));
    tile.dataset.screen = screen.id;
    const label = el('button','artboard-label');
    label.append(el('b','',screen.name),el('small','',screen.w+' × '+screen.h));
    label.onclick = ()=>selectScreen(screen.id);
    const device = renderDevice(screen,scale,{edit:true,selected:screen.id===screenId ? nodeId : null});
    device.addEventListener('pointerdown',event=>beginMove(event,screen,scale));
    device.addEventListener('dragover',event=>{
      if (event.dataTransfer.types.includes('application/x-iris-part')) {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
      }
    });
    device.addEventListener('drop',event=>{
      const kind = event.dataTransfer.getData('application/x-iris-part');
      if (!Object.hasOwn(parts,kind)) return;
      event.preventDefault();
      const rect = device.getBoundingClientRect();
      addNode(kind,screen,snap((event.clientX-rect.left)/scale),snap((event.clientY-rect.top)/scale));
    });
    tile.append(label,device);
    artboards.append(tile);
  }
  const offset = [board.scrollLeft,board.scrollTop];
  board.replaceChildren(artboards);
  applyPan();
  board.scrollTo(...offset);
}
function beginMove(event,screen,scale) {
  if (event.button!==0 || motion) return;
  const item = event.target.closest('.editor-node');
  if (!item) {selectScreen(screen.id);return;}
  const node = screen.nodes.find(n=>n.id===item.dataset.node);
  if (!node) return;
  event.preventDefault();
  if (document.activeElement!==board) board.focus({preventScroll:true});
  screenId = screen.id;
  nodeId = node.id;
  for (const element of board.querySelectorAll('.selected')) element.classList.remove('selected');
  for (const element of board.querySelectorAll('.current')) element.classList.remove('current');
  item.classList.add('selected');
  item.closest('.artboard').classList.add('current');
  renderScreens();
  renderInspector();
  item.setPointerCapture(event.pointerId);
  motion = {item,node,screen,x:event.clientX,y:event.clientY,last:node};
  const move = e=>{
    const dx = (e.clientX-motion.x)/scale;
    const dy = (e.clientY-motion.y)/scale;
    if (Math.abs(dx)+Math.abs(dy)<4 && motion.last===node) return;
    motion.last = fitNode({...node,x:snap(node.x+dx),y:snap(node.y+dy)},screen);
    placeNode(item,motion.last);
  };
  const end = e=>{
    const last = motion.last;
    item.removeEventListener('pointermove',move);
    item.removeEventListener('pointerup',end);
    item.removeEventListener('pointercancel',end);
    motion = null;
    if (e.type==='pointerup' && (last.x!==node.x || last.y!==node.y)) {
      commit(()=>{node.x=last.x;node.y=last.y;});
    } else {
      placeNode(item,node);
    }
  };
  item.addEventListener('pointermove',move);
  item.addEventListener('pointerup',end);
  item.addEventListener('pointercancel',end);
}
function section(title,heading='h3') {
  const box = el('section','inspector-section');
  box.append(el(heading,'',title));
  $('inspector').append(box);
  return box;
}
function field(title,value,change,{type='text',id,options,refresh=false,min,max}={}) {
  const label = el('label','',title);
  const input = el(options?'select':'input');
  if (id) input.id = id;
  if (options) {
    input.append(...options.map(([key,text])=>{
      const option = el('option','',text);
      option.value = key;
      return option;
    }));
  } else {
    input.type = type;
    if (type==='text'||type==='url') input.maxLength = type==='url'?2048:300;
    if (min!==undefined) input.min = min;
    if (max!==undefined) input.max = max;
    if (type==='checkbox') input.checked = Boolean(value);
  }
  input.value = value ?? '';
  input.onchange = ()=>{
    if (!input.checkValidity() || (type==='number' && !Number.isFinite(input.valueAsNumber))) {input.value=value;return;}
    const next = type==='number' ? input.valueAsNumber : type==='checkbox' ? input.checked : input.value;
    commit(()=>change(next),refresh);
  };
  label.append(input);
  return label;
}
function colorField(title, value, change) {
  const section = el('fieldset','color-field');
  section.append(el('legend','',title));
  const mode = el('div','color-mode'); mode.setAttribute('role','group'); mode.setAttribute('aria-label','パレットの外観');
  const light = buttons('ライト',null,()=>{paletteTone='light';paint();},'');
  const dark = buttons('ダーク',null,()=>{paletteTone='dark';paint();},'');
  mode.append(light,dark);
  const contrast = el('label','palette-contrast');
  const toggle = el('input'); toggle.type='checkbox'; toggle.checked=paletteContrast;
  toggle.onchange=()=>{paletteContrast=toggle.checked;paint();};
  contrast.append(toggle,el('span','','コントラストを上げる'));
  const group = el('div','color-swatches'); group.setAttribute('role','group'); group.setAttribute('aria-label','iOSカラーパレット');
  const custom = el('div','color-custom');
  const native = el('input'); native.type='color';native.setAttribute('aria-label',title+'を選ぶ');
  const hex = el('input'); hex.type='text';hex.maxLength=7;hex.spellcheck=false;hex.autocomplete='off';hex.setAttribute('aria-label',title+'のHEX値');
  custom.append(native,hex);
  const source = el('a','color-source','Appleの色のガイド');
  source.href='https://developer.apple.com/design/human-interface-guidelines/color#System-colors';
  source.target='_blank';source.rel='noreferrer';
  let current = normalizeHex(value) || '#0088FF';
  const entries = [...iosColors,...monoColors].map(swatch=>{
    const tile = buttons('',null,()=>apply(paletteValue(swatch,paletteTone,paletteContrast)),'color-tile');
    const sample=el('span','swatch-preview'); sample.setAttribute('aria-hidden','true');
    tile.replaceChildren(sample,el('span','swatch-name',swatch.label));
    group.append(tile);
    return {swatch,tile,sample};
  });
  function paint() {
    light.setAttribute('aria-pressed',String(paletteTone==='light'));
    dark.setAttribute('aria-pressed',String(paletteTone==='dark'));
    native.value=current.toLowerCase();hex.value=current;
    for (const {swatch,tile,sample} of entries) {
      const color = paletteValue(swatch,paletteTone,paletteContrast);
      sample.style.backgroundColor=color;
      tile.title=swatch.label+' '+color;
      tile.setAttribute('aria-label',swatch.label+' '+color);
      tile.setAttribute('aria-pressed',String(current===color));
    }
  }
  function apply(value) {
    if(!value) {hex.setAttribute('aria-invalid','true');return;}
    hex.removeAttribute('aria-invalid');
    if(current!==value){current=value;commit(()=>change(value),false);}
    paint();
  }
  native.onchange=()=>apply(normalizeHex(native.value));
  hex.onchange=()=>apply(normalizeHex(hex.value));
  hex.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();apply(normalizeHex(hex.value));}};
  section.append(mode,contrast,group,custom,source);
  paint();
  return section;
}
function linkChoices() {
  return [['','遷移なし'],...project.screens.map(s=>[s.id,s.name])];
}
function removeNode() {
  if (!activeNode()) return;
  const node = nodeId;
  const screen = activeScreen();
  commit(()=>{screen.nodes=screen.nodes.filter(item=>item.id!==node);nodeId=null;});
}
function renderInspector() {
  $('inspector').replaceChildren();
  const screen = activeScreen();
  const node = activeNode();
  const root = section('プロパティ','h2');
  if (node) {
    const spec = parts[node.kind];
    const caption = el('div','inspector-title');
    caption.append(icon(spec.icon),el('strong','',spec.name));
    root.append(caption);
    const segmented = node.kind==='tabs'||spec.segments;
    if (node.kind!=='divider') root.append(field(segmented?'タブ名（ / 区切り）':node.kind==='photo'?'代替テキスト':'ラベル',node.label,v=>node.label=v,{refresh:segmented}));
    if (node.kind==='list'||spec.detail!==undefined) root.append(field(spec.choice?'候補（ / 区切り）':'補足・プレースホルダー',node.detail||'',v=>node.detail=v,{refresh:!!spec.choice}));
    if (node.kind==='photo') root.append(field('画像URL（HTTPS）',node.image,v=>{node.image=v.startsWith('https://')?v:'';},{type:'url',refresh:true}));
    if(partAppearances[node.kind])root.append(field('スタイル',node.appearance||'',v=>{if(v)node.appearance=v;else delete node.appearance;},{options:partAppearances[node.kind],refresh:true}));
    if(node.kind==='list'&&node.appearance?.startsWith('ios-'))root.append(field('行のアイコン',node.glyph||'',v=>{if(v)node.glyph=v;else delete node.glyph;},{options:[['','なし'],...Object.entries(settingsGlyphs)],refresh:true}));
    if (spec.tint||['button','tabs','nav','toggle'].includes(node.kind)||node.kind==='list'&&node.glyph) root.append(colorField('アクセント色',node.tint||'#69432e',v=>node.tint=v));
    if (['toggle','checkbox'].includes(node.kind)) root.append(field('初期状態をオンにする',node.checked,v=>node.checked=v,{type:'checkbox'}));
    if (spec.value) root.append(field('初期値',node.value??spec.value.initial,v=>node.value=v,{type:'number',min:0,max:spec.value.max,refresh:true}));
    if (spec.choice) {
      const choices=splitOptions(node.detail||'項目 1 / 項目 2');
      root.append(field('初期選択',String(Math.min(node.activeTab||0,choices.length-1)),v=>node.activeTab=Number(v),{options:choices.map((s,i)=>[String(i),s])}));
    }
    const geometry = section('位置とサイズ');
    const grid = el('div','geometry');
    for (const [key,title,min,max] of [['x','X',0,screen.w-node.w],['y','Y',0,screen.h-node.h],['w','幅',12,screen.w-node.x],['h','高さ',4,screen.h-node.y]]) {
      grid.append(field(title,node[key],v=>node[key]=v,{type:'number',min,max,refresh:true}));
    }
    geometry.append(grid);
    const links = section('画面遷移');
    if (segmented) {
      const labels = splitOptions(node.label,5);
      links.append(field('選択中のタブ',String(Math.min(node.activeTab||0,labels.length-1)),v=>node.activeTab=Number(v),{options:labels.map((t,i)=>[String(i),t||'タブ '+(i+1)])}));
      for (const [i,name] of labels.entries()) links.append(field(name||'タブ '+(i+1),node.tabs?.[i]||'',v=>{
        node.tabs ||= Array(labels.length).fill('');
        node.tabs[i] = v;
      },{options:linkChoices()}));
    } else {
      links.append(field('タップしたとき',node.to||'',v=>node.to=v,{options:linkChoices()}));
    }
    const actions = section('部品の操作');
    const row = el('div','inspector-actions');
    row.append(buttons('複製','copy',duplicateNode),buttons('削除','trash',removeNode,'subtle danger'));
    actions.append(row);
  } else {
    root.append(field('画面名',screen.name,v=>screen.name=v.trim()||'新しい画面',{refresh:true}));
    root.append(colorField('背景色',screen.bg,v=>screen.bg=v));
    if (project.screens.length>1) root.append(buttons('画面を削除','trash',()=>{
      commit(()=>{
        project.screens=project.screens.filter(s=>s!==screen);
        for (const s of project.screens) for (const n of s.nodes) {
          if (n.to===screen.id) n.to='';
          if (n.tabs) n.tabs=n.tabs.map(id=>id===screen.id?'':id);
        }
        screenId = project.screens[0].id;
      });
    },'subtle danger'));
    const settings = section('プロジェクト');
    settings.append(field('名前',project.name,v=>project.name=v.trim()||'新しいプロジェクト',{id:'project-name-field',refresh:true}));
  }
  const layers = section('この画面の部品');
  const list = el('div','node-list');
  if (!screen.nodes.length) list.append(el('p','muted','左のパネルから部品を追加できます。'));
  for (const item of [...screen.nodes].reverse()) {
    const btn = buttons(item.label||parts[item.kind].name,parts[item.kind].icon,()=>{
      nodeId=item.id;
      render();
    },'');
    btn.setAttribute('aria-pressed',String(nodeId===item.id));
    list.append(btn);
  }
  layers.append(list);
}
function render(refresh=true) {
  renderProjects();
  renderScreens();
  renderBoard();
  if (refresh) renderInspector();
  $('add-screen').disabled=project.screens.length>=60;
  for(const btn of $('palette').querySelectorAll('[data-part-search]')) btn.disabled=activeScreen().nodes.length>=500;
  $('undo').disabled = !past.length;
  $('redo').disabled = !future.length;
  $('details').textContent = project.screens.length+'画面 · '+activeScreen().name;
}

let previewStart;
let previewIds = [];
const previewToggles = new Map();
let navigationAnimations = [];
let shellAnimation=null;
let previewClosing=false;
let previewLeaving=false;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let previewMotion=null;
let previewMotionLoading=true;
let queuedPreview=null;
let shellMorph=null;
let previewAnchor=null;
let shellGlassFrame=null,shellGlass=null,slideGlass=null;
function addTransitionGlass(container,kind){
  const host=el('div','preview-glass-surface preview-glass-'+kind);
  host.dataset.glassHost='';host.setAttribute('aria-hidden','true');host.inert=true;
  container.append(host);transitionGlass=[...transitionGlass,{host,kind}];updateGlassState();return host;
}
function removeTransitionGlass(host){
  if(!host)return;
  transitionGlass=transitionGlass.filter(item=>item.host!==host);host.remove();updateGlassState();
}
function clearShellGlass(){
  if(shellGlass){removeTransitionGlass(shellGlass);shellGlass=null;}
  shellGlassFrame?.remove();shellGlassFrame=null;
}
function shellGlassHost(){
  if(shellGlass?.isConnected)return shellGlass;
  clearShellGlass();
  shellGlassFrame=el('div','preview-shell-glass-frame');
  shellGlassFrame.setAttribute('aria-hidden','true');shellGlassFrame.inert=true;
  document.body.append(shellGlassFrame);shellGlass=addTransitionGlass(shellGlassFrame,'shell');return shellGlass;
}
function clearNavigationMotion(){
  navigationAnimations.forEach(animation=>animation.cancel()); navigationAnimations=[];
  if(slideGlass){removeTransitionGlass(slideGlass);slideGlass=null;}
  const frame=$('preview-phone').querySelector('.preview-frame');
  if(!frame)return;
  frame.querySelectorAll('.preview-outgoing,.preview-transition-chrome').forEach(node=>node.remove());
  frame.classList.remove('transitioning');
  for(const node of frame.children){node.style.zIndex='';if(node.classList.contains('device-wrap'))node.style.transform='';}
}
function keepPreviewChrome(frame,incoming){
  const device=incoming.querySelector('.device');
  if(!device)return;
  const overlay=el('div','device preview-transition-chrome');
  overlay.style.cssText=device.style.cssText;
  overlay.setAttribute('aria-hidden','true');overlay.inert=true;
  if(device.querySelector('[data-appearance="ios-title"]'))overlay.classList.add('native-ios-chrome');
  for(const element of device.querySelectorAll('.device-status,.home-indicator'))overlay.append(element.cloneNode(true));
  frame.append(overlay);frame.classList.add('transitioning');
}
function slideScreens(frame,previous,incoming,direction){
  previous.classList.add('preview-outgoing');
  previous.inert=true;previous.setAttribute('aria-hidden','true');
  keepPreviewChrome(frame,incoming);
  const offset=direction==='push';
  if(!offset){previous.style.zIndex=2;incoming.style.zIndex=1;}
  slideGlass=addTransitionGlass(frame,'slide');
  const motion=previewMotion.animatePreviewSlide(previous,incoming,offset,slideGlass);
  navigationAnimations=[motion];
  motion.finished.then(()=>{
    if(navigationAnimations[0]!==motion)return;
    clearNavigationMotion();
  });
}
function changeScreen(id) {
  if(previewClosing||previewLeaving||navigationAnimations.length)return;
  const current=previewIds.at(-1);
  if(id===current||!project.screens.some(s=>s.id===id))return;
  const back=previewIds.at(-2)===id;
  if(back)previewIds.pop();else previewIds.push(id);
  renderPreview(back?'pop':'push');
  $('preview-phone').focus({preventScroll:true});
}
function renderPreview(direction) {
  if ($('preview-screen').hidden||previewClosing||previewLeaving) return;
  clearNavigationMotion();
  const screen = project.screens.find(s=>s.id===previewIds.at(-1));
  const stage=$('preview-phone');
  if(!screen || !stage.clientWidth || !stage.clientHeight) return;
  const scale=Math.min(stage.clientWidth/screen.w,stage.clientHeight/screen.h);
  stage.style.background=screen.bg;
  $('preview-name').textContent = screen.name;
  $('preview-back').disabled = previewIds.length<2;
  const phone = renderDevice(screen,scale,{
    navigate:changeScreen,
    states:node=>{
      if (!previewToggles.has(node.id)) previewToggles.set(node.id,{checked:node.checked,number:node.value,selection:node.activeTab,text:''});
      return previewToggles.get(node.id);
    }
  });
  previewLenses = [...phone.querySelectorAll('.part-button,.nav-cap.phone-glass,.part-tabs,.part-actionButton,.part-bottomBar,.part-segmented,.ios-back,.part-search[data-appearance=ios-search]')].slice(0, 10).map(control=>{
    const host = el('span','device-glass-lens');
    host.dataset.glassHost = '';
    host.setAttribute('aria-hidden','true');
    control.prepend(host);
    return {host,tinted:control.classList.contains('part-button'),system:control.matches('.ios-back,.part-search[data-appearance=ios-search]')};
  });
  let frame=stage.querySelector('.preview-frame');
  if(!frame){frame=el('div','preview-frame');stage.replaceChildren(frame);}
  frame.style.width=phone.style.width;frame.style.height=phone.style.height;
  const previous=frame.firstElementChild;
  if(previous&&['push','pop'].includes(direction)&&!reducedMotion.matches&&previewMotion){
    frame.append(phone);slideScreens(frame,previous,phone,direction);
  }else frame.replaceChildren(phone);
  updateGlassState();
}
function applyPan() {
  board.querySelector('.artboards')?.style.setProperty('transform',`translate(${pan.x}px,${pan.y}px)`);
}
function updatePan(value) {
  pan = keepPanBounded(value);
  applyPan();
}
function resetViewport() {
  zoom = undefined;
  pan = {x:0,y:0};
  renderBoard();
  board.scrollTo(0,0);
}
function setZoom(value, point) {
  const bounds=board.getBoundingClientRect();
  const x=point?.x??bounds.left+bounds.width/2;
  const y=point?.y??bounds.top+bounds.height/2;
  const devices=[...board.querySelectorAll('.artboard .device-wrap')];
  const distance=r=>Math.hypot(Math.max(r.left-x,x-r.right,0),Math.max(r.top-y,y-r.bottom,0));
  const target=devices.reduce((best,item)=>!best||distance(item.getBoundingClientRect())<distance(best.getBoundingClientRect())?item:best,null);
  const id=target?.closest('.artboard').dataset.screen;
  const anchor=target&&locateAnchor(target.getBoundingClientRect(),x,y);
  zoom=clampZoom(value);
  renderBoard();
  const next=[...board.querySelectorAll('.artboard')].find(item=>item.dataset.screen===id)?.querySelector('.device-wrap');
  if(next&&anchor){
    const correction=anchorCorrection(next.getBoundingClientRect(),anchor,x,y);
    updatePan({x:pan.x+correction.x,y:pan.y+correction.y});
  }
}
function beginPan(event) {
  if (panDrag || motion || !(event.button===1 || (event.button===0&&spaceHeld))) return;
  event.preventDefault(); event.stopImmediatePropagation();
  closeContext(false);board.focus({preventScroll:true});
  board.setPointerCapture(event.pointerId);
  panDrag={id:event.pointerId,x:event.clientX,y:event.clientY,start:{...pan}};
  board.classList.add('panning');
}
function movePan(event) {
  if (panDrag?.id!==event.pointerId) return;
  event.preventDefault();event.stopImmediatePropagation();
  updatePan({x:panDrag.start.x+event.clientX-panDrag.x,y:panDrag.start.y+event.clientY-panDrag.y});
}
function endPan(event) {
  if (panDrag?.id!==event.pointerId) return;
  panDrag=null;board.classList.remove('panning');
}
function chooseAt(event) {
  const screen=project.screens.find(s=>s.id===event.target.closest('.artboard')?.dataset.screen);
  if(!screen) {nodeId=null;board.querySelectorAll(".editor-node.selected").forEach(el=>el.classList.remove("selected"));renderInspector();return;}
  const node=screen.nodes.find(n=>n.id===event.target.closest('.editor-node')?.dataset.node);
  screenId=screen.id;
  nodeId=node?.id??null;
  board.querySelectorAll('.artboard').forEach(item=>item.classList.toggle('current',item.dataset.screen===screenId));
  board.querySelectorAll('.editor-node').forEach(item=>item.classList.toggle('selected',item.dataset.node===nodeId&&item.closest('.artboard')?.dataset.screen===screenId));
  renderScreens();renderInspector();
}
function copyNode() {
  if(activeNode()) {copiedNode=structuredClone(activeNode());}
}
function pasteNode() {
  const screen=activeScreen();
  if(!copiedNode||screen.nodes.length>=500)return;
  const links=new Set(project.screens.map(s=>s.id));
  commit(()=>{
    const node=fitNode({...structuredClone(copiedNode),id:uid(),x:copiedNode.x+16,y:copiedNode.y+16},screen);
    if(node.to&&!links.has(node.to))node.to='';
    if(node.tabs)node.tabs=node.tabs.map(id=>links.has(id)?id:'');
    screen.nodes.push(node);nodeId=node.id;
  });
}
function duplicateNode() {
  const screen=activeScreen(), node=activeNode();
  if(!node||screen.nodes.length>=500)return;
  commit(()=>{
    const duplicate=fitNode({...structuredClone(node),id:uid(),x:node.x+16,y:node.y+16},screen);
    screen.nodes.push(duplicate);nodeId=duplicate.id;
  });
}
function moveLayer(direction) {
  const screen=activeScreen(), node=activeNode();
  if(!node)return;
  const index=screen.nodes.indexOf(node);
  if(direction>0&&index===screen.nodes.length-1||direction<0&&index===0)return;
  commit(()=>{screen.nodes.splice(index,1);direction>0?screen.nodes.push(node):screen.nodes.unshift(node);});
}
function closeContext(restore=false) {
  const menu=$('canvas-menu');
  if(menu.hidden)return;
  menu.hidden=true;
  $('canvas-options').setAttribute('aria-expanded','false');
  if(restore) (contextReturn?.isConnected?contextReturn:board).focus({preventScroll:true});
  contextReturn=null;
}
function openContext(x,y,trigger=board) {
  closeMenus();closeContext(false);
  const menu=$('canvas-menu');
  const selected=activeNode();
  const entries=[
    ...(selected?[
      ['コピー','copy',copyNode],['切り取り','copy',()=>{copyNode();removeNode();}],
      ['複製','copy',duplicateNode],['最前面へ','layers',()=>moveLayer(1)],['最背面へ','layers',()=>moveLayer(-1)],
      ['削除','trash',removeNode,'danger'],
    ]:[]),
    ['貼り付け','copy',pasteNode,'',!copiedNode],
    ['表示をリセット','layout',resetViewport],['拡大','plus',()=>setZoom((zoom??smartScale())*1.15)],
    ['縮小','minus',()=>setZoom((zoom??smartScale())/1.15)],
  ];
  menu.replaceChildren(...entries.map(([label,glyph,action,style,disabled])=>{
    const button=buttons(label,glyph,()=>{closeContext(true);action();},style||'');
    button.type='button';button.setAttribute('role','menuitem');button.disabled=Boolean(disabled);
    button.tabIndex=-1;
    return button;
  }));
  contextReturn=trigger;
  menu.hidden=false;
  $('canvas-options').setAttribute('aria-expanded','true');
  const bounds=menu.getBoundingClientRect();
  menu.style.left=Math.max(8,Math.min(x,innerWidth-bounds.width-8))+'px';
  menu.style.top=Math.max(8,Math.min(y,innerHeight-bounds.height-8))+'px';
  menu.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
}
function setPanel(name) {
  $('edit-menu').open=false;
  panel = name || 'canvas';
  for (const btn of document.querySelectorAll('[data-panel]')) {
    const open = btn.dataset.panel===name;
    document.querySelector('.sidebar.'+btn.dataset.panel).classList.toggle('open',open);
    btn.setAttribute('aria-expanded',String(open));
  }
  updateGlassState();
}
function download() {
  closeMenus();
  const url = URL.createObjectURL(new Blob([JSON.stringify(project,null,2)],{type:'application/json'}));
  const anchor = el('a');
  anchor.href = url;
  anchor.download = project.name.replace(/[\\/:*?"<>|]/g,'_')+'.json';
  anchor.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$('projects-button').onclick = ()=>toggleMenu('projects');
$('export-button').onclick = ()=>toggleMenu('export');
$('export-button').setAttribute('aria-label','書き出す');
$('play').setAttribute('aria-label','プレビュー');
document.addEventListener('click',event=>{
  if (!event.target.closest('.project-control,.top-actions')) closeMenus();
  if (!event.target.closest('#edit-menu')) $('edit-menu').open=false;
  if (!event.target.closest('#canvas-menu,#canvas-options')) closeContext(false);
});
$('add-screen').onclick = ()=>{
  if (project.screens.length>=60) return;
  const screen = newScreen('画面 '+(project.screens.length+1));
  commit(()=>{project.screens.push(screen);screenId=screen.id;nodeId=null;});
  selectScreen(screen.id,true);
};
$('undo').onclick = ()=>travel(past,future);
$('redo').onclick = ()=>travel(future,past);
$('zoom-out').onclick = ()=>setZoom((zoom??smartScale())/1.15);
$('zoom-in').onclick = ()=>setZoom((zoom??smartScale())*1.15);
$('zoom-value').onclick = resetViewport;
$('canvas-options').onclick = event=>{
  if(!$('canvas-menu').hidden){closeContext(true);return;}
  const b=event.currentTarget.getBoundingClientRect();
  openContext(b.left,b.bottom+8,event.currentTarget);
};
$('palette-search').oninput=event=>{
  const query=event.currentTarget.value.trim().toLowerCase();
  let found=false;
  for(const group of $('palette').children){
    let any=false;
    for(const item of group.querySelectorAll('[data-part-search]')){
      item.hidden=!item.dataset.partSearch.includes(query);
      any||=!item.hidden;
    }
    group.hidden=!any;found||=any;
  }
  $('palette-empty').hidden=found;
};
board.addEventListener('contextmenu',event=>{
  if(panDrag||motion)return;
  if(event.button===0&&!(event.clientX||event.clientY))return;
  event.preventDefault();chooseAt(event);openContext(event.clientX,event.clientY);
});
board.addEventListener('wheel',event=>{
  if(!(event.ctrlKey||event.metaKey)||motion||panDrag)return;
  event.preventDefault();
  setZoom(zoomFromWheel(zoom??smartScale(),event.deltaY,event.deltaMode),{x:event.clientX,y:event.clientY});
},{passive:false});
board.addEventListener('pointerdown',beginPan,true);
board.addEventListener('pointermove',movePan,true);
board.addEventListener('pointerup',endPan,true);
board.addEventListener('pointercancel',endPan,true);
board.addEventListener('lostpointercapture',endPan,true);
board.addEventListener('auxclick',event=>{if (event.button===1)event.preventDefault();});
$('canvas-menu').addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeContext(true);return;}
  if(event.key==='Tab'){closeContext(true);return;}
  const items=[...$('canvas-menu').querySelectorAll('[role=menuitem]:not(:disabled)')];
  const i=items.indexOf(document.activeElement);
  if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
  event.preventDefault();
  const next=event.key==='Home'?0:event.key==='End'?items.length-1:event.key==='ArrowDown'?(i+1)%items.length:(i-1+items.length)%items.length;
  items[next]?.focus({preventScroll:true});
});
$('download').onclick = download;
$('import-file').onchange = async event=>{
  const input = event.currentTarget;
  const file = input.files[0];
  input.value = '';
  if (!file) return;
  try {
    if (file.size>12*1024*1024) throw new Error('12 MB以下のJSONを選択してください');
    const {project:imported,skipped,m3} = readProject(await file.text());
    workspace.projects.push(imported);
    openProject(imported);
    if (m3 && skipped) showImportNote('読み込み時に、未対応の部品 '+skipped+'件を省略しました。');
  } catch (error) {
    showImportNote(error instanceof SyntaxError ? '有効なJSONファイルを選択してください' : error.message);
  }
};
function clearShellMotion(view) {
  for(const property of ['transform','transform-origin','opacity','border-radius','overflow'])view.style.removeProperty(property);
}
function anchorForPreview(trigger) {
  const node=trigger?.isConnected?trigger:(document.querySelector('.iris-preview-command')||$('play'));
  const rect=node.getBoundingClientRect();
  if(rect.width&&rect.height)return {x:rect.left,y:rect.top,width:rect.width,height:rect.height,radius:Math.min(rect.width,rect.height)/2};
  const prior=previewAnchor;
  if(prior)return prior;
  return {x:innerWidth/2,y:0,width:1,height:1,radius:0};
}
function shellMotion(entering,complete){
  const view=$('preview-screen');
  shellAnimation?.cancel();shellAnimation=null;
  if(reducedMotion.matches||!previewMotion){
    shellMorph=previewMotion?.newPreviewMorph(entering?1:0)||null;
    clearShellMotion(view);clearShellGlass();complete();return;
  }
  shellMorph??=previewMotion.newPreviewMorph(entering?0:1);
  const animation=previewMotion.animatePreviewMorph(view,previewAnchor||anchorForPreview(),shellMorph,entering,shellGlassHost());
  shellAnimation=animation;
  animation.finished.then(()=>{
    if(shellAnimation!==animation)return;
    shellAnimation=null;clearShellMotion(view);clearShellGlass();complete();
  });
}
function startPreview(recordHistory=true,trigger,anchor) {
  const view=$('preview-screen');
  if(!view.hidden&&!previewClosing&&!previewLeaving)return;
  if(view.hidden){
    previewAnchor=anchor||anchorForPreview(trigger);
    shellMorph=previewMotion?.newPreviewMorph(0)||null;
  }
  closeMenus();closeContext(false);$('edit-menu').open=false;
  shellAnimation?.cancel();shellAnimation=null;
  clearNavigationMotion();
  previewClosing=false;previewLeaving=false;
  previewStart=activeScreen().id;
  previewIds=[previewStart];
  previewToggles.clear();
  $('app').inert=true;$('app').setAttribute('aria-hidden','true');
  view.inert=false;view.hidden=false;
  if(recordHistory)history.pushState({...history.state,irisCanvasPreview:true},'');
  renderPreview();
  $('close-preview').focus({preventScroll:true});
  shellMotion(true,()=>{});
}
function clearQueuedPreview(){
  const queued=queuedPreview;
  if(!queued)return null;
  queuedPreview=null;
  clearTimeout(queued.timer);
  $('play').removeAttribute('aria-busy');
  return queued;
}
function flushQueuedPreview(){
  const queued=clearQueuedPreview();
  if(queued&&history.state?.irisCanvasPreview)startPreview(false,null,queued.anchor);
}
function requestPreview(recordHistory=true,trigger){
  if(queuedPreview||(recordHistory&&previewLeaving))return;
  if(!previewMotionLoading||reducedMotion.matches)return startPreview(recordHistory,trigger);
  if(!$('preview-screen').hidden)return startPreview(recordHistory,trigger);
  const anchor=anchorForPreview(trigger);
  // Reserve the history entry once while the preloaded module resolves. Back/Escape
  // can cancel it before anything opens; an actual failed/stalled bundle falls back.
  if(recordHistory)history.pushState({...history.state,irisCanvasPreview:true},'');
  $('play').setAttribute('aria-busy','true');
  queuedPreview={anchor,timer:setTimeout(flushQueuedPreview,5000)};
}
$('play').onclick=event=>requestPreview(true,event.currentTarget);
$('preview-reset').onclick=()=>{
  if(previewClosing||previewLeaving)return;
  const moved=previewIds.length>1;
  previewIds=[previewStart];previewToggles.clear();
  renderPreview(moved?'pop':undefined);
};
$('preview-back').onclick=()=>{
  if(previewIds.length<2||previewClosing||previewLeaving||navigationAnimations.length)return;
  previewIds.pop();renderPreview('pop');$('preview-phone').focus({preventScroll:true});
};
function finishPreview() {
  const view=$('preview-screen');
  if(view.hidden||previewClosing)return;
  previewClosing=true;
  clearNavigationMotion();
  view.inert=true;
  shellMotion(false,()=>{
    view.hidden=true;view.inert=false;
    $('app').inert=false;$('app').removeAttribute('aria-hidden');
    previewLenses=[];$('preview-phone').replaceChildren();updateGlassState();
    previewClosing=false;previewLeaving=false;
    $('play').focus({preventScroll:true});
  });
}
function leavePreview() {
  if(previewClosing||previewLeaving)return;
  previewLeaving=true;
  if(history.state?.irisCanvasPreview) history.back();
  else finishPreview();
}
if(history.state?.irisCanvasPreview){const state={...history.state};delete state.irisCanvasPreview;history.replaceState(state,'');}
$('close-preview').onclick=leavePreview;
window.addEventListener('popstate',event=>{
  if(event.state?.irisCanvasPreview)requestPreview(false);
  else{
    clearQueuedPreview();
    if($('preview-screen').hidden)previewLeaving=false;
    else finishPreview();
  }
});
reducedMotion.addEventListener?.('change',()=>{
  if(reducedMotion.matches){flushQueuedPreview();for(const animation of navigationAnimations)animation.finish();shellAnimation?.finish();}
});
$('prompt').onclick = ()=>{
  closeMenus();
  $('prompt-text').value = projectPrompt(project);
  $('copy-prompt').textContent = 'コピー';
  $('prompt-dialog').showModal();
};
$('close-prompt').onclick = ()=>$('prompt-dialog').close();
$('copy-prompt').onclick = async ()=>{
  const input = $('prompt-text');
  try {
    await navigator.clipboard.writeText(input.value);
    $('copy-prompt').textContent = 'コピー済み';
  } catch {
    input.select();
    if (document.execCommand('copy')) $('copy-prompt').textContent = 'コピー済み';
    else $('copy-prompt').textContent = '選択した文章をコピー';
  }
};
for(const close of document.querySelectorAll('.panel-close')) close.onclick=()=>{
  const from=panel;setPanel('');document.querySelector('[data-panel='+from+']')?.focus({preventScroll:true});
};
$('edit-menu').addEventListener('toggle',()=>{if(!$('edit-menu').open)closeMenus();});
for (const btn of document.querySelectorAll('[data-panel]')) btn.onclick = ()=>setPanel(btn.getAttribute('aria-expanded')==='true'?'':btn.dataset.panel);
document.addEventListener('keydown',event=>{
  if(queuedPreview&&event.key==='Escape'){
    event.preventDefault();clearQueuedPreview();
    if(history.state?.irisCanvasPreview){previewLeaving=true;history.back();}
    return;
  }
  if (!$('preview-screen').hidden) {if(event.key==='Escape'){event.preventDefault();leavePreview();}return;}
  if (event.key==='Escape') {
    if($('edit-menu').open){closeMenus();$('edit-menu').open=false;$('edit-menu').querySelector('summary').focus();return;}
    if(panel!=='canvas'){const from=panel;setPanel('');document.querySelector('[data-panel='+from+']')?.focus();return;}
    if(!$('canvas-menu').hidden){closeContext(true);return;}
    closeMenus();setPanel('');return;
  }
  if (!document.querySelector('dialog[open]')&&event.target===board&&(event.key==='ContextMenu'||(event.shiftKey&&event.key==='F10'))) {
    event.preventDefault();
    const r=board.querySelector('.selected')?.getBoundingClientRect()||board.getBoundingClientRect();
    openContext(Math.min(r.left+18,innerWidth-12),Math.min(r.top+20,innerHeight-12));
    return;
  }
  if (!document.querySelector('dialog[open]')&&event.code==='Space'&&(event.target===board||event.target===document.body)) {
    event.preventDefault();spaceHeld=true;board.classList.add('can-pan');return;
  }
  if (document.querySelector('dialog[open]') || /INPUT|SELECT|TEXTAREA/.test(event.target.tagName)) return;
  if ((event.metaKey || event.ctrlKey) && ['z','y'].includes(event.key.toLowerCase())) {
    event.preventDefault();
    if (event.shiftKey || event.key.toLowerCase()==='y') travel(future,past);
    else travel(past,future);
  }
  const node = activeNode();
  if (event.target!==board || !node) return;
  if (event.key==='Delete' || event.key==='Backspace') {event.preventDefault();removeNode();}
  const delta = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
  if (delta) {
    event.preventDefault();
    const step=event.shiftKey?16:4;
    commit(()=>{
      node.x+=delta[0]*step;
      node.y+=delta[1]*step;
      fitNode(node,activeScreen());
    });
  }
});
const clearSpace=()=>{spaceHeld=false;board.classList.remove('can-pan');};
document.addEventListener('keyup',event=>{if(event.code==='Space')clearSpace();});
window.addEventListener('blur',()=>{clearSpace();panDrag=null;board.classList.remove('panning');closeContext(false);});
window.addEventListener('resize',()=>closeContext(false));
for (const item of document.querySelectorAll('[data-icon]')) fillIcon(item);
setPanel('');
renderPalette();
persist();
render();
new ResizeObserver(()=>{if (!motion) renderBoard();}).observe(board);
let previewSize='';
new ResizeObserver(()=>{const stage=$('preview-phone'),size=stage.clientWidth+'x'+stage.clientHeight;if(size!==previewSize){previewSize=size;renderPreview();}}).observe($('preview-phone'));


// A failed optional renderer must not stop editing or hide the native toolbar.
import('./glass-ui.js?v=4').then(module=>{
  previewMotion=module;previewMotionLoading=false;flushQueuedPreview();
  return module.attachGlassToolbar({
  getSnapshot: ()=>glassSnapshot,
  subscribe: notify=>{
    glassListeners.add(notify);
    return ()=>glassListeners.delete(notify);
  },
  chooseProject: id=>{
    const target = workspace.projects.find(p=>p.id===id);
    if (target && target!==project) openProject(target);
  },
  createProject,
  importProject,
  exportProject: download,
  openPrompt: ()=>$('prompt').click(),
  play: trigger=>requestPreview(true,trigger),
  setPanel: name=>setPanel(name==='canvas'?'':name),
});
}).catch(()=>{previewMotionLoading=false;flushQueuedPreview();});
