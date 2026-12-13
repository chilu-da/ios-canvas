import {parts,el,icon,fillIcon,placeNode,renderDevice} from './parts.js';
import {uid,clamp,newScreen,newProject,newNode,fitNode,loadWorkspace,saveWorkspace,readProject,projectPrompt} from './projects.js';

const $ = id => document.getElementById(id);
const workspace = loadWorkspace();
let project = workspace.projects.find(p=>p.id===workspace.current) || workspace.projects[0];
let screenId = project.screens[0].id;
let nodeId = project.screens[0].nodes.find(n=>n.kind==='button')?.id;
let zoom;
let motion;
let toastTimeout;
let panel = 'canvas';
let glassSnapshot;
let previewLenses = [];
const glassListeners = new Set();
function updateGlassState() {
  glassSnapshot = {
    projectId: project.id,
    projectName: project.name,
    projects: workspace.projects.map(({id,name})=>({id,name})),
    panel,
    previewLenses,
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
function toast(message) {
  clearTimeout(toastTimeout);
  $('toast').textContent = message;
  $('toast').hidden = false;
  toastTimeout = setTimeout(()=>$('toast').hidden=true,4000);
}
function persist() {
  workspace.current = project.id;
  const success = saveWorkspace(workspace);
  $('status').lastElementChild.textContent = success ? 'このブラウザに保存' : '自動保存できません';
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
  project = target;
  screenId = target.screens[0].id;
  nodeId = null;
  past.length = future.length = 0;
  persist();
  closeMenus();
  render();
  board.scrollTo(0,0);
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
  closeMenus();
  $('import-file').click();
}
function renderProjects() {
  const menu = $('projects-menu');
  const controls = workspace.projects.map(p=>buttons(p.name,p===project?'check':'layers',()=>openProject(p),''));
  controls.push(el('hr'),buttons('新規プロジェクト','plus',createProject,''),
    buttons('JSONを開く','upload',importProject,''));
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
    btn.draggable = true;
    btn.addEventListener('dragstart',event=>{
      event.dataTransfer.setData('application/x-iris-part',kind);
      event.dataTransfer.effectAllowed = 'copy';
    });
    zones.get(spec.group).append(btn);
  }
}
function addNode(kind,screen=activeScreen(),x,y) {
  if (screen.nodes.length>=500) {toast('この画面の部品数が上限に達しました');return;}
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
    if (node.kind!=='divider') root.append(field(node.kind==='tabs'?'タブ名（ / 区切り）':node.kind==='photo'?'代替テキスト':'ラベル',node.label,v=>node.label=v,{refresh:node.kind==='tabs'}));
    if (node.kind==='list') root.append(field('補足',node.detail,v=>node.detail=v));
    if (node.kind==='photo') root.append(field('画像URL（HTTPS）',node.image,v=>{node.image=v.startsWith('https://')?v:'';},{type:'url',refresh:true}));
    if (['button','tabs','nav','toggle'].includes(node.kind)) root.append(field('アクセント色',node.tint||'#69432e',v=>node.tint=v,{type:'color'}));
    if (node.kind==='toggle') root.append(field('初期状態をオンにする',node.checked,v=>node.checked=v,{type:'checkbox'}));
    const geometry = section('位置とサイズ');
    const grid = el('div','geometry');
    for (const [key,title,min,max] of [['x','X',0,screen.w-node.w],['y','Y',0,screen.h-node.h],['w','幅',12,screen.w-node.x],['h','高さ',4,screen.h-node.y]]) {
      grid.append(field(title,node[key],v=>node[key]=v,{type:'number',min,max,refresh:true}));
    }
    geometry.append(grid);
    const links = section('画面遷移');
    if (node.kind==='tabs') {
      const labels = node.label.split('/').map(s=>s.trim()).slice(0,5);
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
    row.append(buttons('複製','copy',()=>commit(()=>{
      const duplicate = fitNode({...structuredClone(node),id:uid(),x:node.x+16,y:node.y+16},screen);
      screen.nodes.push(duplicate);
      nodeId = duplicate.id;
    })),buttons('削除','trash',removeNode,'subtle danger'));
    actions.append(row);
  } else {
    root.append(field('画面名',screen.name,v=>screen.name=v.trim()||'新しい画面',{refresh:true}));
    root.append(field('背景色',screen.bg,v=>screen.bg=v,{type:'color'}));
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
  $('undo').disabled = !past.length;
  $('redo').disabled = !future.length;
  $('details').textContent = project.screens.length+'画面 · '+activeScreen().name;
}

let previewStart;
let previewIds = [];
const previewToggles = new Map();
function renderPreview() {
  const dialog = $('preview-dialog');
  if (!dialog.open) return;
  const screen = project.screens.find(s=>s.id===previewIds.at(-1));
  const scale = Math.min(1,(innerHeight-158)/screen.h,(innerWidth-65)/screen.w,470/screen.w);
  $('preview-name').textContent = screen.name;
  $('preview-back').disabled = previewIds.length<2;
  const phone = renderDevice(screen,scale,{
    navigate:id=>{
      if (id===screen.id || !project.screens.some(s=>s.id===id)) return;
      previewIds.push(id);
      renderPreview();
    },
    states:node=>{
      if (!previewToggles.has(node.id)) previewToggles.set(node.id,{value:node.checked});
      return previewToggles.get(node.id);
    }
  });
  previewLenses = [...phone.querySelectorAll('.part-button,.nav-cap.phone-glass,.part-tabs')].slice(0, 10).map(control=>{
    const host = el('span','device-glass-lens');
    host.dataset.glassHost = '';
    host.setAttribute('aria-hidden','true');
    control.prepend(host);
    return {host,tinted:control.classList.contains('part-button')};
  });
  $('preview-phone').replaceChildren(phone);
  updateGlassState();
}
function setZoom(value) {
  zoom = value===undefined ? undefined : clamp(value,.25,1.4);
  renderBoard();
}
function setPanel(name) {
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
});
$('add-screen').onclick = ()=>{
  if (project.screens.length>=60) {toast('画面数が上限に達しました');return;}
  const screen = newScreen('画面 '+(project.screens.length+1));
  commit(()=>{project.screens.push(screen);screenId=screen.id;nodeId=null;});
  selectScreen(screen.id,true);
};
$('undo').onclick = ()=>travel(past,future);
$('redo').onclick = ()=>travel(future,past);
$('zoom-out').onclick = ()=>setZoom((zoom??smartScale())-.1);
$('zoom-in').onclick = ()=>setZoom((zoom??smartScale())+.1);
$('zoom-value').onclick = ()=>setZoom(undefined);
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
    toast(m3 ? 'M3E Canvasから変換しました。'+(skipped?' 未対応の部品 '+skipped+'件を省略しました。':'') : 'プロジェクトを読み込みました');
  } catch (error) {
    toast(error instanceof SyntaxError ? '有効なJSONファイルを選択してください' : error.message);
  }
};
$('play').onclick = ()=>{
  closeMenus();
  previewStart = activeScreen().id;
  previewIds = [previewStart];
  previewToggles.clear();
  $('preview-dialog').showModal();
  renderPreview();
};
$('preview-reset').onclick = ()=>{
  previewIds=[previewStart];
  previewToggles.clear();
  renderPreview();
};
$('preview-back').onclick = ()=>{if (previewIds.length>1) previewIds.pop();renderPreview();};
$('close-preview').onclick = ()=>$('preview-dialog').close();
$('preview-dialog').addEventListener('close',()=>{
  previewLenses = [];
  updateGlassState();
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
for (const btn of document.querySelectorAll('[data-panel]')) btn.onclick = ()=>setPanel(btn.getAttribute('aria-expanded')==='true'?'':btn.dataset.panel);
document.addEventListener('keydown',event=>{
  if (event.key==='Escape') {closeMenus();setPanel('');return;}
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
for (const item of document.querySelectorAll('[data-icon]')) fillIcon(item);
setPanel('');
renderPalette();
persist();
render();
new ResizeObserver(()=>{if (!motion) renderBoard();}).observe(board);
window.addEventListener('resize',renderPreview);


// A failed optional renderer must not stop editing or hide the native toolbar.
import('./glass-ui.js').then(({attachGlassToolbar})=>attachGlassToolbar({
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
  play: ()=>$('play').click(),
  setPanel: name=>setPanel(name==='canvas'?'':name),
})).catch(()=>{});
