import {extraParts,renderExtraPart} from './extra-parts.js';

export const parts = {
  nav: {name:'ナビゲーション', group:'操作', icon:'layout', w:354, h:46, label:'メニュー'},
  tabs: {name:'タブバー', group:'操作', icon:'tabs', w:330, h:59, label:'ホーム / メニュー'},
  button: {name:'ボタン', group:'操作', icon:'button', w:170, h:48, label:'続ける'},
  search: {name:'検索フィールド', group:'操作', icon:'search', w:354, h:48, label:'検索'},
  toggle: {name:'スイッチ', group:'操作', icon:'toggle', w:354, h:48, label:'通知'},
  title: {name:'大見出し', group:'コンテンツ', icon:'text', w:354, h:52, label:'見出し'},
  caption: {name:'テキスト', group:'コンテンツ', icon:'align', w:354, h:28, label:'テキスト'},
  photo: {name:'画像', group:'コンテンツ', icon:'image', w:354, h:200, label:'コーヒーのイラスト'},
  list: {name:'リスト項目', group:'コンテンツ', icon:'list', w:354, h:62, label:'リスト項目'},
  divider: {name:'区切り線', group:'コンテンツ', icon:'minus', w:354, h:4, label:''},
  ...extraParts,
};

export const settingsGlyphs={bell:'ベル',moon:'月',sound:'サウンド',spark:'触覚'};
export const partAppearances={
  title:[['','標準'],['product','商品見出し'],['ios-title','iOS 大見出し']],
  caption:[['','標準'],['section','節見出し'],['ios-section','iOS 節見出し'],['ios-footnote','iOS 説明文']],
  photo:[['','標準'],['hero','角丸写真']],
  nav:[['','標準'],['backlink','戻るテキスト'],['ios-back','iOS 丸型戻るボタン']],
  search:[['','標準'],['searchfield','検索フィールド'],['ios-search','iOS システム検索欄']],
  list:[['','標準'],['first','グループ先頭'],['middle','グループ中間'],['last','グループ末尾'],['single','独立行'],['ios-first','iOS グループ先頭'],['ios-middle','iOS グループ中間'],['ios-last','iOS グループ末尾'],['ios-single','iOS 独立行']],
  toggle:[['','標準'],['ios-first','iOS グループ先頭'],['ios-middle','iOS グループ中間'],['ios-last','iOS グループ末尾'],['ios-single','iOS 独立行']],
};
const iosRows=['ios-first','ios-middle','ios-last','ios-single'];
const paths = {
  moon:'<path d="M19.5 15.7A9 9 0 0 1 8.3 4.5a9 9 0 1 0 11.2 11.2Z" fill="currentColor" stroke="none"/>',
  sound:'<path d="M4 9h4l5-4v14l-5-4H4zM16 8c2 2 2 6 0 8m3-11c4 4 4 10 0 14"/>',
  spark:'<path d="M12 3v18m-7-15 14 12M5 18 19 6"/>',

  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  calendar:'<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M4 10h16M8 3v4m8-4v4"/>',
  person:'<circle cx="12" cy="8" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
  star:'<path d="m12 3 2.6 5.7 6.3.8-4.6 4.3 1.2 6.2-5.5-3.1L6.5 20l1.2-6.2L3 9.5l6.4-.8z"/>',
  bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9zm-8 12a2 2 0 0 0 4 0"/>',
  label:'<path d="m3 4 8 0 10 10-7 7L3 10V4Z"/><circle cx="7.5" cy="7.5" r="1"/>',
  tray:'<path d="m3 14 3-8h12l3 8v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5h5l2 2h4l2-2h5"/>',
  progress:'<rect x="3" y="9" width="18" height="6" rx="3"/><path d="M6 12h7"/>',
  more:'<path d="M5 12h.01m7 0h.01m7 0h.01" stroke-width="2.9"/>',

  iris:'<path d="M12 3C10 8 8 10 3 12c5 2 7 4 9 9 2-5 4-7 9-9-5-2-7-4-9-9Z"/><circle cx="12" cy="12" r="3"/>',
  chevronDown:'<path d="m6 9 6 6 6-6"/>', chevron:'<path d="m9 6 6 6-6 6"/>', back:'<path d="m15 6-6 6 6 6"/>',
  undo:'<path d="M8 5 3 10l5 5M3 10h11a6 6 0 0 1 0 12" transform="translate(0 -2)"/>', redo:'<path d="M8 5 3 10l5 5M3 10h11a6 6 0 0 1 0 12" transform="translate(24 -2) scale(-1 1)"/>',
  upload:'<path d="M12 15V3m-4 4 4-4 4 4M5 13v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6"/>', download:'<path d="M12 3v12m-4-4 4 4 4-4M5 17v3h14v-3"/>',
  play:'<path d="m9 5 12 7-12 7z" fill="currentColor" stroke="none"/>', phone:'<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>',
  layout:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M8 5v14"/>', tabs:'<rect x="3" y="7" width="18" height="10" rx="5"/><path d="M9 12h.01m6 0h.01"/>',
  button:'<rect x="3" y="7" width="18" height="10" rx="5"/><path d="M9 12h6"/>', text:'<path d="m4 19 7-14 7 14M7 14h8m4 5h3"/>',
  align:'<path d="M4 6h16M4 12h16M4 18h10"/>', list:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  image:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1.3"/><path d="m4 17 5-4 4 4 4-6 4 5"/>',
  search:'<circle cx="10.5" cy="10.5" r="5.8"/><path d="m15 15 5 5"/>', toggle:'<rect x="3" y="7" width="18" height="10" rx="5"/><circle cx="15.5" cy="12" r="2"/>',
  home:'<path d="m3 11 9-7 9 7m-16-1v10h14V10m-9 10v-5h4v5"/>', cup:'<path d="M5 8h12v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4ZM17 9h2a2 2 0 0 1 0 4h-2M4 21h14M9 5V3m4 2V3"/>',
  code:'<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18"/>', check:'<path d="m5 12 4 4 10-10"/>', layers:'<path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5m-18 4 9 5 9-5"/>',
  settings:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="#fff"/><circle cx="16" cy="12" r="2" fill="#fff"/><circle cx="10" cy="18" r="2" fill="#fff"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  trash:'<path d="M4 7h16m-14 0 1 13h10l1-13M9 7V4h6v3m-5 3v7m4-7v7"/>'
};
export function el(tag, className='', text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}
export function icon(name) {
  const element = el('span');
  element.dataset.icon = name;
  fillIcon(element);
  return element;
}
export function fillIcon(element) {
  const path = paths[element.dataset.icon];
  if (path) element.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';
}

function control(label, target, navigate, className) {
  const active = target && navigate;
  const element = el(active ? 'button' : 'div', className);
  if (active) {
    element.type = 'button';
    element.setAttribute('aria-label', label);
    element.onclick = () => navigate(target);
  }
  return element;
}

export function renderPart(node, navigate, state) {
  const {kind, label, to} = node;
  if (Object.hasOwn(extraParts,kind)) return renderExtraPart(node,navigate,state,{el,icon,control});
  const toggle = kind === 'toggle' && state;
  const body = toggle ? el('button','node-body part-toggle') : control(label || parts[kind].name, kind === 'nav' || kind === 'tabs' ? '' : to, navigate, 'node-body part-'+kind);
  if (node.appearance) body.dataset.appearance = node.appearance;
  if(kind==='nav' && node.appearance==='ios-back'){
    const back=control((label?label+'に':'前の画面に')+'戻る',to,navigate,'ios-back');
    back.append(icon('back'));body.append(back);
  } else if(kind==='list' && iosRows.includes(node.appearance)){
    if(Object.hasOwn(settingsGlyphs,node.glyph)){
      const badge=el('span','ios-list-glyph');badge.append(icon(node.glyph));body.append(badge);
    }
    body.append(el('span','list-text line-clamp',label));
    if(node.detail)body.append(el('small','ios-list-detail',node.detail));
    if(to)body.append(icon('chevron'));
  } else if (kind === 'nav' && node.appearance === 'backlink') {
    const back=control(label, to, navigate, 'back-link');
    back.append(icon('back'),el('span','',label));
    body.append(back);
  } else if (kind === 'list' && ['first','middle','last','single'].includes(node.appearance)) {
    body.append(el('span','list-text line-clamp',label));
    if (node.detail) body.append(el('small','price',node.detail));
    if (to) body.append(icon('chevron'));
  } else if (kind === 'search' && ['searchfield','ios-search'].includes(node.appearance) && state) {
    const field = el('input');
    field.type='search';field.placeholder=label;field.setAttribute('aria-label',label);
    field.value=state.text||'';
    field.oninput=()=>{state.text=field.value;filterPreview(body.closest('.device'),field.value);};
    body.append(icon('search'),field);
  } else if (kind === 'nav') {
    const leading = control('前の画面', to, navigate, 'nav-cap phone-glass');
    leading.append(icon('back'));
    body.append(leading, el('span','nav-title',label), el('span','nav-cap'));
  } else if (kind === 'tabs') {
    body.classList.add('phone-glass');
    const labels = label.split('/').map(s => s.trim()).slice(0,5);
    labels.forEach((name, index) => {
      const tab = control(name, node.tabs?.[index], navigate, 'tab');
      if ((node.activeTab || 0) === index) tab.classList.add('active');
      tab.append(icon(index === 0 ? 'home' : index === 1 ? 'cup' : 'list'), el('span','',name));
      body.append(tab);
    });
  } else if (kind === 'list') {
    const glyph = el('span','list-icon');
    glyph.append(icon('cup'));
    const copy = el('span','list-text line-clamp',label);
    if (node.detail) copy.append(el('small','',node.detail));
    body.append(glyph,copy,icon('chevron'));
  } else if (kind === 'search') {
    body.append(icon('search'),el('span','line-clamp',label));
  } else if (kind === 'toggle') {
    body.setAttribute('role','switch');
    body.setAttribute('aria-label',label);
    body.setAttribute('aria-checked', String(Boolean(toggle ? state.checked : node.checked)));
    if (toggle) body.onclick = () => {
      state.checked = !state.checked;
      body.setAttribute('aria-checked', String(state.checked));
      if (to) navigate(to);
    };
    body.append(el('span','line-clamp',label),el('span','switch'));
  } else if (kind === 'photo') {
    if (!navigate || !to) body.setAttribute('role','img');
    body.setAttribute('aria-label',label || '画像');
    if (node.image) body.style.backgroundImage = 'url('+JSON.stringify(node.image)+')';
  } else if (kind !== 'divider') {
    body.append(el('span','line-clamp',label));
  }
  return body;
}

function filterPreview(device,query) {
  if (!device) return;
  const text=query.trim().toLocaleLowerCase('ja');
  const iosSearch=device.querySelector('.part-search[data-appearance="ios-search"]');
  if(iosSearch){
    const root=iosSearch.closest('.node');
    const rows=[...device.querySelectorAll('.node:has(.part-list[data-appearance^="ios-"],.part-toggle[data-appearance^="ios-"])')];
    let y=parseInt(root.style.top)+parseInt(root.style.height)+24;
    for(const row of rows){
      row.dataset.originalY??=row.style.top;
      const match=!text||row.textContent.toLocaleLowerCase('ja') .includes(text);
      row.hidden=!match;
      row.style.top=text?y+'px':row.dataset.originalY;
      row.classList.toggle('ios-search-result',!!text);
      if(match&&text)y+=parseInt(row.style.height)+5;
    }
    for(const caption of device.querySelectorAll('.node:has([data-appearance="ios-section"],[data-appearance="ios-footnote"])'))caption.hidden=!!text;
    const empty=device.querySelector('.search-empty');
    if(empty){empty.hidden=!text||rows.some(row=>!row.hidden);empty.style.top=(parseInt(root.style.top)+parseInt(root.style.height)+28)+'px';}
    return;
  }
  const amounts = [...device.querySelectorAll('.node:has(.part-list[data-appearance])')];
  let index=0;
  for (const row of amounts) {
    row.hidden=!!text&&!row.textContent.toLocaleLowerCase('ja').includes(text);
    row.dataset.originalY??=row.style.top;
    row.style.top=text?(215+index*54)+'px':row.dataset.originalY;
    if(!row.hidden)index++;
  }
  for(const caption of device.querySelectorAll('.node:has([data-appearance="section"])')) caption.hidden=!!text;
  const empty=device.querySelector('.search-empty');
  if(empty) empty.hidden=!text||amounts.some(row=>!row.hidden);
}

export function placeNode(element,node) {
  Object.assign(element.style,{left:node.x+'px',top:node.y+'px',width:node.w+'px',height:node.h+'px'});
}
export function renderDevice(screen,scale,options={}) {
  const wrap = el('div','device-wrap');
  wrap.style.cssText = 'width:'+screen.w*scale+'px;height:'+screen.h*scale+'px;--device-radius:'+Math.min(50*scale,screen.w*scale/5)+'px';
  const device = el('div','device');
  device.style.cssText = 'width:'+screen.w+'px;height:'+screen.h+'px;transform:scale('+scale+');--phone-bg:'+screen.bg;
  const status = el('div','device-status');
  status.setAttribute('aria-hidden','true');
  status.innerHTML = '<span>9:41</span><span></span><svg viewBox="0 0 48 15" fill="currentColor"><path d="M1 11h2v3H1zm3-2h2v5H4zm3-3h2v8H7zm3-2h2v10h-2zM17 6a8 8 0 0 1 11 0l-1.5 2a6 6 0 0 0-8 0zm3 3a4 4 0 0 1 5 0l-2.5 3z"/><rect x="31" y="4" width="14" height="9" rx="2" fill="none" stroke="currentColor"/><rect x="32.5" y="5.5" width="11" height="6" rx="1"/><path d="M46 7h1v3h-1z"/></svg>';
  device.append(status);
  for (const node of screen.nodes) {
    const item = el('div','node'+(options.edit ? ' editor-node' : ''));
    item.dataset.node = node.id;
    if (options.selected === node.id) item.classList.add('selected');
    placeNode(item,node);
    item.style.setProperty('--node-tint',node.tint || '#69432e');
    item.append(renderPart(node,options.navigate,options.states?.(node)));
    device.append(item);
  }
  const search = device.querySelector('.part-search:is([data-appearance="searchfield"],[data-appearance="ios-search"]) input');
  if(search){
    const empty=el('p','search-empty',search.closest('[data-appearance=ios-search]')?'該当する設定はありません':'該当するドリンクはありません');empty.hidden=true;
    device.append(empty);filterPreview(device,search.value);
  }
  device.append(el('div','home-indicator'));
  wrap.append(device);
  return wrap;
}
