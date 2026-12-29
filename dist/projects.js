import {parts,partAppearances,settingsGlyphs} from './parts.js?v=4';

const key = 'iris-canvas.projects.v1';
export const uid = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);
export const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
const number = (value,fallback) => typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : fallback;
const string = (value,fallback='') => typeof value === 'string' ? value.slice(0,300) : fallback;
const color = (value,fallback) => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value) ? value : fallback;
function imageURL(value) {
  if (typeof value !== 'string') return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch {return '';}
}
export function newScreen(name='新しい画面') {
  return {id:uid(),name,w:390,h:844,bg:'#f2f2f7',nodes:[]};
}
export function newProject(name='新しいプロジェクト') {
  return {format:'iris-canvas',version:1,id:uid(),name,screens:[newScreen('ホーム')]};
}
export function newNode(kind,x=18,y=120) {
  const spec = parts[kind];
  const node={id:uid(),kind,label:spec.label,x,y,w:spec.w,h:spec.h};
  if(spec.detail!==undefined)node.detail=spec.detail;
  if(spec.value)node.value=spec.value.initial;
  if(spec.checked!==undefined)node.checked=spec.checked;
  if(spec.tint)node.tint='#0088FF';
  return node;
}
export function fitNode(node,screen) {
  node.w = clamp(node.w,12,screen.w);
  node.h = clamp(node.h,4,screen.h);
  node.x = clamp(node.x,0,screen.w-node.w);
  node.y = clamp(node.y,0,screen.h-node.h);
  return node;
}

export function sample() {
  const project = newProject('設定');
  const home=project.screens[0], notifications=newScreen('通知'), focus=newScreen('集中モード');
  home.name='設定';
  project.screens.push(notifications,focus);
  const add=(screen,kind,x,y,label,extra={})=>screen.nodes.push({...newNode(kind,x,y),label,...extra});
  const title=(screen,y,label)=>add(screen,'title',20,y,label,{w:350,h:47,appearance:'ios-title'});
  const section=(screen,y,label)=>add(screen,'caption',32,y,label,{w:326,h:23,appearance:'ios-section'});
  const foot=(screen,y,label)=>add(screen,'caption',32,y,label,{w:326,h:48,appearance:'ios-footnote'});
  const row=(screen,y,label,glyph,tint,to,edge)=>add(screen,'list',16,y,label,{w:358,h:54,glyph,tint,to,appearance:'ios-'+edge});
  const toggle=(screen,y,label,checked,edge)=>add(screen,'toggle',16,y,label,{w:358,h:52,checked,tint:'#34C759',appearance:'ios-'+edge});
  const back=(screen)=>add(screen,'nav',16,54,'設定',{w:48,h:46,to:home.id,appearance:'ios-back',tint:'#0088FF'});
  title(home,64,'設定');
  add(home,'search',16,125,'検索',{w:358,h:44,appearance:'ios-search'});
  section(home,203,'通知と集中');
  row(home,235,'通知','bell','#FF383C',notifications.id,'first');
  row(home,289,'集中モード','moon','#6155F5',focus.id,'last');
  section(home,388,'操作の反応');
  toggle(home,419,'システムの触覚',true,'first');
  toggle(home,471,'キーボードのサウンド',false,'last');
  foot(home,531,'操作したときのサウンドや触覚の動作を調整します。');
  back(notifications);
  title(notifications,117,'通知');
  section(notifications,194,'通知の表示');
  toggle(notifications,225,'ロック画面',true,'first');
  toggle(notifications,277,'通知センター',true,'middle');
  toggle(notifications,329,'バナー',true,'last');
  section(notifications,423,'通知の反応');
  toggle(notifications,454,'サウンド',true,'first');
  toggle(notifications,506,'バッジ',true,'last');
  foot(notifications,566,'通知の表示場所と、通知を受信したときの動作を選びます。');
  back(focus);
  title(focus,117,'集中モード');
  section(focus,194,'おやすみモード');
  toggle(focus,225,'集中モードをオン',false,'single');
  foot(focus,285,'必要なときに通知を消音して、目の前の作業に集中できます。');
  section(focus,376,'オプション');
  toggle(focus,407,'通知を消音',true,'first');
  toggle(focus,459,'ロック画面を暗くする',false,'middle');
  toggle(focus,511,'集中モード状況を共有',false,'last');
  foot(focus,571,'通知を抑えていることを相手に伝えられます。');
  return project;
}

// Only pristine, exact older templates may change the active demo. Never overwrite a project.
function legacyCoffeeSample() {
  const p = newProject('北窓コーヒー');
  const home = p.screens[0];
  const menu = newScreen('メニュー');
  p.screens.push(menu);
  const add = (s,kind,x,y,label,other={}) => s.nodes.push({...newNode(kind,x,y),label,...other});
  home.bg = menu.bg = '#f2f2f7';
  add(home,'title',20,77,'今日の一杯',{h:48});
  add(home,'photo',16,141,'カフェラテのイラスト',{w:358,h:246,appearance:'hero'});
  add(home,'title',20,404,'カフェラテ',{h:40,appearance:'product'});
  add(home,'caption',20,449,'香ばしいエスプレッソと、まろやかなミルク。',{h:48});
  add(home,'list',16,530,'メニューを見る',{w:358,h:58,detail:'4種',to:menu.id,appearance:'single'});
  add(menu,'nav',12,48,'ホーム',{w:135,h:44,to:home.id,appearance:'backlink'});
  add(menu,'title',20,97,'メニュー',{h:46});
  add(menu,'search',16,158,'ドリンクを検索',{w:358,h:38,appearance:'searchfield'});
  add(menu,'caption',28,228,'コーヒー',{h:23,appearance:'section'});
  add(menu,'list',16,257,'カフェラテ',{w:358,h:54,detail:'¥550',appearance:'first'});
  add(menu,'list',16,311,'ドリップコーヒー',{w:358,h:54,detail:'¥480',appearance:'middle'});
  add(menu,'list',16,365,'カプチーノ',{w:358,h:54,detail:'¥580',appearance:'last'});
  add(menu,'caption',28,449,'その他のドリンク',{h:23,appearance:'section'});
  add(menu,'list',16,478,'チャイラテ',{w:358,h:54,detail:'¥600',appearance:'single'});
  return p;
}

function legacyOriginalCoffeeSample() {
  const project = newProject('北窓コーヒー'), home=project.screens[0], menu=newScreen('メニュー');
  project.screens.push(menu); home.bg=menu.bg='#f9f6f1';
  const add=(s,kind,x,y,label,other={})=>s.nodes.push({...newNode(kind,x,y),label,...other});
  const tabs=[home.id,menu.id];
  add(home,'caption',20,71,'KITAMADO COFFEE',{h:24});
  add(home,'title',19,106,'北窓コーヒー');
  add(home,'caption',20,163,'一杯ずつ、ゆっくり淹れる。',{h:32});
  add(home,'photo',18,222,'ラテのイラスト',{h:277});
  add(home,'title',19,524,'今日の一杯',{h:44});
  add(home,'caption',20,578,'香ばしいエスプレッソと、まろやかなミルク。',{h:33});
  add(home,'button',18,642,'メニューを見る',{w:354,h:52,to:menu.id});
  add(home,'tabs',30,748,'ホーム / メニュー',{tabs});
  add(menu,'nav',18,55,'メニュー',{to:home.id});
  add(menu,'title',19,124,'メニュー');
  add(menu,'search',18,189,'ドリンクを検索');
  add(menu,'caption',20,261,'COFFEE',{h:24});
  add(menu,'list',18,300,'カフェラテ',{detail:'¥550'});
  add(menu,'list',18,369,'ドリップコーヒー',{detail:'¥480'});
  add(menu,'list',18,438,'カプチーノ',{detail:'¥580'});
  add(menu,'caption',20,532,'OTHER DRINKS',{h:24});
  add(menu,'list',18,569,'チャイラテ',{detail:'¥600'});
  add(menu,'tabs',30,748,'ホーム / メニュー',{tabs,activeTab:1});
  return project;
}
function sortedShape(value) {
  if(Array.isArray(value))return value.map(sortedShape);
  if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(key=>[key,sortedShape(value[key])]));
  return value;
}
function fingerprint(project) {
  const keys=project.screens.flatMap(screen=>[screen.id,...screen.nodes.map(node=>node.id)]);
  if(keys.some(key=>typeof key!=='string'||!key)||new Set(keys).size!==keys.length)return null;
  const ids=new Map(project.screens.map((screen,i)=>[screen.id,i]));
  const link=id=>ids.has(id)?{screen:ids.get(id)}:id;
  const {id,...shape}=project;
  shape.screens=project.screens.map(({id,nodes,...screen})=>({...screen,nodes:nodes.map(({id,...node})=>{
    if(Object.hasOwn(node,'to'))node.to=link(node.to);
    if(Array.isArray(node.tabs))node.tabs=node.tabs.map(link);
    return node;
  })}));
  return JSON.stringify(sortedShape(shape));
}
export function upgradeDefaultSample(workspace) {
  // Only the two exact, unedited built-in coffee templates may be removed.
  // Revision 2 kept each old template beside the new sample, so check every project on every load.
  try {
    const all=workspace?.projects;
    if(!Array.isArray(all)||!all.length||!all.some(p=>p?.name==='北窓コーヒー'))return workspace;
    const ids=all.map(p=>p?.id);
    if(ids.some(id=>typeof id!=='string'||!id)||new Set(ids).size!==ids.length||!ids.includes(workspace.current))return workspace;
    if(all.some(p=>p.format!=='iris-canvas'||p.version!==1||!Array.isArray(p.screens)||!p.screens.length||
      p.screens.some(screen=>!screen||!Array.isArray(screen.nodes)||screen.nodes.some(node=>!node))))return workspace;
    const shapes=all.map(fingerprint);
    if(shapes.some(shape=>!shape))return workspace;
    const legacy=new Set([legacyCoffeeSample(),legacyOriginalCoffeeSample()].map(fingerprint));
    const remove=all.map((project,i)=>project.name==='北窓コーヒー'&&legacy.has(shapes[i]));
    if(!remove.some(Boolean))return workspace;
    let remaining=all.filter((_,i)=>!remove[i]);
    const newest=sample(), newestShape=fingerprint(newest);
    if(!newestShape)return workspace;
    const existing=all.find((_,i)=>!remove[i]&&shapes[i]===newestShape);
    const target=existing||newest;
    if(!existing){
      if(ids.includes(newest.id))return workspace;
      remaining=[...remaining,newest];
    }
    const current=remove[ids.indexOf(workspace.current)]?target.id:workspace.current;
    return {...workspace,defaultSampleRevision:3,current,projects:remaining};
  }catch{return workspace;}
}

function normalizeProject(value) {
  if (value?.format !== 'iris-canvas' || value.version !== 1 || !Array.isArray(value.screens) || !value.screens.length) throw new Error('対応するプロジェクトJSONを選択してください');
  const screenIds = new Map();
  const screens = value.screens.slice(0,60).map(raw => {
    const id = uid();
    if (typeof raw?.id === 'string' && !screenIds.has(raw.id)) screenIds.set(raw.id,id);
    return {id,name:string(raw?.name).trim() || '新しい画面',w:clamp(number(raw?.w,390),240,1800),h:clamp(number(raw?.h,844),360,2400),bg:color(raw?.bg,'#f9f6f1'),nodes:[]};
  });
  screens.forEach((screen,index) => {
    const rawNodes = value.screens[index]?.nodes;
    if (!Array.isArray(rawNodes)) return;
    screen.nodes = rawNodes.slice(0,500).flatMap(raw => {
      if (!raw || !Object.hasOwn(parts,raw.kind)) return [];
      const node = newNode(raw.kind);
      Object.assign(node,{label:string(raw.label,node.label),detail:string(raw.detail),image:imageURL(raw.image),tint:color(raw.tint,'#69432e'),x:number(raw.x,node.x),y:number(raw.y,node.y),w:number(raw.w,node.w),h:number(raw.h,node.h),checked:raw.checked===true,to:screenIds.get(raw.to)||'',activeTab:clamp(number(raw.activeTab,0),0,4)});
      if (partAppearances[node.kind]?.some(([value])=>value===raw.appearance) && raw.appearance) node.appearance=raw.appearance;
      if (node.kind==='list' && Object.hasOwn(settingsGlyphs,raw.glyph)) node.glyph=raw.glyph;
      if (parts[node.kind].value) node.value=clamp(number(raw.value,node.value),0,parts[node.kind].value.max);
      if (Array.isArray(raw.tabs)) node.tabs = raw.tabs.slice(0,5).map(to => screenIds.get(to)||'');
      return [fitNode(node,screen)];
    });
  });
  return {...newProject(string(value.name).trim()||'読み込んだプロジェクト'),screens};
}

const m3Kinds = {
  topAppBar:'nav', bottomNav:'tabs', tabs:'tabs', toolbar:'bottomBar', segmentedButton:'segmented', slider:'slider', checkbox:'checkbox', progressIndicator:'progress', card:'card', button:'button', iconButton:'actionButton', fab:'button', extendedFab:'button', splitButton:'button', chip:'labelChip', searchBar:'search', textField:'textField', listItem:'list', switch:'toggle', text:'caption', image:'photo', divider:'divider'
};
function convertM3(value) {
  if (!Array.isArray(value.frames) || !value.frames.length || !Array.isArray(value.groups)) throw new Error('対応するプロジェクトJSONを選択してください');
  const frames = value.frames.slice(0,60).filter(f => f && typeof f.id === 'string').map(f => ({id:f.id,name:string(f.name),w:clamp(number(f.w,412),240,1800),h:clamp(number(f.h,892),360,2400),x:number(f.x,0),y:number(f.y,0),bg:'#f9f6f1',nodes:[]}));
  const result = {format:'iris-canvas',version:1,name:string(value.title,'M3E Canvas'),screens:frames};
  let skipped = 0;
  for (const group of value.groups) {
    if (!Array.isArray(group?.items)) continue;
    let x = number(group.x,0);
    let y = number(group.y,0);
    const frame = [...frames].reverse().find(f => x>=f.x && y>=f.y && x<f.x+f.w && y<f.y+f.h);
    for (const item of group.items) {
      const kind = item && Object.hasOwn(m3Kinds,item.kind) ? m3Kinds[item.kind] : '';
      if (!frame || !kind || frame.nodes.length>=500) {skipped++;continue;}
      const spec = parts[kind];
      const w = item.kind==='topAppBar' ? frame.w-36 : number(item.size,spec.w);
      const h = item.kind==='image' ? number(item.size,spec.h) : number(item.size2,spec.h);
      const tabLabels = Array.isArray(item.tabs) ? item.tabs.slice(0,5).map(t => string(t?.label)) : [];
      const label = (kind==='tabs'||parts[kind].segments) && tabLabels.length ? tabLabels.join(' / ') : string(item.label,spec.label);
      const to = item.action?.to || (kind==='nav' ? item.actions?.icon?.to : '');
      frame.nodes.push({kind,label,w:item.kind==='text'?spec.w:w,h,x:x-frame.x,y:Math.max(44,y-frame.y),detail:string(item.supporting),image:kind==='photo'?imageURL(item.src):'',checked:item.checked,to,activeTab:item.selected,tabs:tabLabels.map((_,i) => item.actions?.['tab:'+i]?.to || '')});
      if (group.axis==='y') y+=h+4;
      else x+=w+4;
    }
  }
  return {project:normalizeProject(result),skipped,m3:true};
}

export function readProject(text) {
  const doc = JSON.parse(text);
  return doc?.format==='iris-canvas' ? {project:normalizeProject(doc),skipped:0,m3:false} : convertM3(doc);
}
export function loadWorkspace() {
  try {
    const stored = JSON.parse(localStorage.getItem(key)||'null');
    if (stored?.projects?.length && stored.projects.every(p=>p?.version===1 && p?.screens?.length)) return upgradeDefaultSample(stored);
  } catch {}
  const project = sample();
  return {current:project.id,projects:[project],defaultSampleRevision:3};
}
export function saveWorkspace(workspace) {
  try {localStorage.setItem(key,JSON.stringify(workspace));return true;}
  catch {return false;}
}
export function projectPrompt(project) {
  const appearances={hero:'角丸の写真',product:'左揃えの商品見出し',single:'独立したiOSリスト行（値は末尾）',first:'iOSグループリストの先頭行（値は末尾）',middle:'iOSグループリストの中間行（値は末尾）',last:'iOSグループリストの末尾行（値は末尾）',backlink:'前の画面へ戻るテキストリンク',searchfield:'リストを絞り込むiOS検索欄',section:'リストの節見出し'};
  const names = new Map(project.screens.map(screen=>[screen.id,screen.name]));
  return [
    'iOS 26のデザイン指針に沿うレスポンシブWebアプリ「'+project.name+'」を実装してください。',
    '本文には読みやすい不透明な面を使い、フローティングタブバーやナビゲーション操作に限定してLiquid Glass風の表現を使ってください。キーボード操作と視認性を確保してください。',
    '起動画面は「'+project.screens[0].name+'」です。以下の座標は基準画面上の値です。端末サイズに合わせてレイアウトしてください。',
    ...project.screens.flatMap(screen=>[
      '', '## '+screen.name+'（'+screen.w+' × '+screen.h+'、背景 '+screen.bg+'）',
      ...screen.nodes.map(node=>{
        const links = (node.kind==='tabs'||parts[node.kind].segments) ? (node.tabs||[]).map((id,i)=>names.has(id)?'タブ'+(i+1)+' → '+names.get(id):'').filter(Boolean) : names.has(node.to)?['遷移先 '+names.get(node.to)]:[];
        const properties = [partAppearances[node.kind]?.find(([value])=>value===node.appearance)?.[1]||appearances[node.appearance],node.glyph?settingsGlyphs[node.glyph]+'のアイコン':'',node.detail,node.image,node.tint?'色 '+node.tint:'',['toggle','checkbox'].includes(node.kind)?'初期状態 '+(node.checked?'オン':'オフ'):'',parts[node.kind].value?'初期値 '+(node.value??parts[node.kind].value.initial):'',(node.kind==='tabs'||parts[node.kind].segments)?'選択タブ '+((node.activeTab||0)+1):'',...links].filter(Boolean);
        return '- '+parts[node.kind].name+(node.label?'「'+node.label+'」':'')+' — x='+node.x+', y='+node.y+', 幅='+node.w+', 高さ='+node.h+(properties.length?'、'+properties.join('、'):'');
      })
    ])
  ].join('\n');
}
