import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { loadWorkspace, sample, newNode, newProject, projectPrompt, readProject, saveWorkspace } from '../dist/projects.js';

describe('Iris Canvas project persistence', () => {
  test('continues to use the previously deployed storage key and format', () => {
    const data = new Map();
    globalThis.localStorage = { getItem: key => data.get(key) ?? null, setItem: (key,value) => data.set(key,value) };
    try {
      const workspace = loadWorkspace();
      assert.equal(workspace.projects[0].name, '設定');
      const project = newProject('編集中');
      project.screens[0].nodes.push(newNode('title',20,95));
      workspace.projects.push(project);
      workspace.current = project.id;
      assert.equal(saveWorkspace(workspace), true);
      assert.ok(data.has('iris-canvas.projects.v1'));
      assert.deepEqual(loadWorkspace(), workspace);
    } finally { delete globalThis.localStorage; }
  });
  test('JSON export/import keeps the sample preview round-trip linked both ways', () => {
    const { projects:[sample] } = loadWorkspace();
    const { project, skipped, m3 } = readProject(JSON.stringify(sample));
    const [home, notices, focus] = project.screens;
    assert.equal(skipped,0);assert.equal(m3,false);
    assert.notEqual(home.id,sample.screens[0].id);
    assert.equal(home.nodes.find(n=>n.label==='通知').to,notices.id);
    assert.equal(home.nodes.find(n=>n.label==='集中モード').to,focus.id);
    assert.equal(notices.nodes.find(n=>n.kind==='nav').to,home.id);
    assert.equal(focus.nodes.find(n=>n.kind==='nav').to,home.id);
    assert.equal(home.nodes.find(n=>n.kind==='search').appearance,'ios-search');
    assert.equal(home.nodes.find(n=>n.label==='通知').glyph,'bell');
    assert.equal(focus.nodes.find(n=>n.kind==='toggle').tint,'#34C759');
    assert.match(projectPrompt(project),/通知.*遷移先 通知/);
    assert.match(projectPrompt(project),/ベルのアイコン/);
  });
  test('supported M3E parts convert and unknown parts are counted', () => {
    const {project,skipped,m3} = readProject(JSON.stringify({
      title:'試作', frames:[{id:'h',name:'ホーム',x:0,y:0,w:390,h:844},{id:'m',name:'メニュー',x:400,y:0,w:390,h:844}],
      groups:[{x:12,y:83,items:[{kind:'button',label:'進む',action:{to:'m'}},{kind:'unknown'}]}],
    }));
    assert.equal(m3,true);
    assert.equal(skipped,1);
    assert.equal(project.screens[0].nodes[0].to,project.screens[1].id);
  });
});

test('the static build serves locally bundled scripts from a GitHub Pages repo subpath', async () => {
  const root = new URL('../dist/', import.meta.url);
  const index = await readFile(new URL('index.html',root),'utf8');
  const paths = [...index.matchAll(/(?:src|href)="([^"]+)"/g)].map(match=>match[1]);
  assert.deepEqual(paths, ['./favicon.svg?v=2','./favicon.ico?v=714e2ef982','./favicon-714e2ef982-16.png','./favicon-714e2ef982-32.png','./favicon-714e2ef982-64.png','./favicon-714e2ef982-128.png','./apple-touch-icon.png?v=714e2ef982','style.css?v=9','glass-ui.css','./glass-ui.js?v=4','editor.js?v=10']);
  for (const path of paths) assert.ok((await readFile(new URL(path,root))).byteLength);
  const editor = await readFile(new URL('editor.js',root),'utf8');
  assert.ok(editor.includes("import('./glass-ui.js?v=4')"));
  const bundle = await readFile(new URL('glass-ui.js',root),'utf8');
  assert.ok(bundle.includes('data-glass-ready'));
  assert.ok(bundle.includes('編集パネル'));
  assert.doesNotMatch(bundle, /(?:^|;|\n)\s*import\s+(?:[^"'(]+ +from +)?["']https?:/);
});


test('adding a current sample preserves saved projects and uses independent screen links', () => {
  const first=sample();
  first.name='自分の保存内容';
  first.screens[0].bg='#13579b';
  const persisted={current:first.id,projects:[first]};
  globalThis.localStorage={getItem:()=>JSON.stringify(persisted)};
  try {
    const second=sample();
    assert.deepEqual(loadWorkspace(),persisted);
    assert.notEqual(first.id,second.id);
    assert.notEqual(first.screens[0].id,second.screens[0].id);
    assert.equal(second.screens[0].nodes.find(n=>n.label==='通知').to,second.screens[1].id);
    assert.equal(second.screens[1].nodes.find(n=>n.kind==='nav').to,second.screens[0].id);
  }finally{delete globalThis.localStorage;}
});

test('preview is its own screen, not a modal or a permanent brand header',async()=>{
  const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
  assert.match(html,/<main id="preview-screen"/);
  assert.doesNotMatch(html,/<dialog[^>]*id="preview|class="brand"/);
  assert.match(html,/<details id="edit-menu"/);
  assert.match(html,/id="close-preview"/);
});

const legacyFixture=async version=>JSON.parse(await readFile(new URL('fixtures/legacy-coffee-v'+version+'.json',import.meta.url),'utf8'));
const snapshotFixture=async version=>(await legacyFixture(version)).projects[0];
for(const version of [0,1])test('removes only the exact built-in older sample v'+version+' even after revision 2',async()=>{
  const original=await legacyFixture(version);
  const {upgradeDefaultSample}=await import('../dist/projects.js');
  const before=structuredClone(original);
  const upgraded=upgradeDefaultSample(original);
  assert.deepEqual(original,before);
  assert.equal(upgraded.defaultSampleRevision,3);
  assert.equal(upgraded.projects.length,1);
  assert.equal(upgraded.projects.find(p=>p.id===upgraded.current).name,'設定');
  assert.equal(upgradeDefaultSample(upgraded),upgraded);
  const existing=sample(), already={...original,defaultSampleRevision:2,projects:[...original.projects,existing],current:existing.id};
  const result=upgradeDefaultSample(already);
  assert.deepEqual(result.projects,[existing]);assert.equal(result.current,existing.id);
  const fromOld={...already,current:before.current};
  assert.equal(upgradeDefaultSample(fromOld).current,existing.id);
  for(const mutate of [
    p=>p.name='変更済み',p=>p.screens[0].bg='#222222',p=>p.screens[0].nodes[1].x+=1,
    p=>p.screens[0].nodes[2].detail='変更',p=>p.screens[0].nodes[1].id=p.screens[0].nodes[0].id,
    p=>p.screens[0].nodes.find(n=>n.to).to='screen:1',
    p=>p.screens[0].nodes.reverse(),p=>p.screens[0].nodes.pop(),
    p=>p.screens[0].nodes[0].extra='ユーザー独自内容',p=>p.metadata={projectNotes:'keep'}
  ]){
    const changed=structuredClone(original);mutate(changed.projects[0]);
    assert.equal(upgradeDefaultSample(changed),changed);
  }
  const custom=newProject('利用者のプロジェクト');
  const mixed={...original,current:custom.id,projects:[...original.projects,custom]};
  const cleaned=upgradeDefaultSample(mixed);
  assert.equal(cleaned.current,custom.id);assert.deepEqual(cleaned.projects[0],custom);
  assert.equal(cleaned.projects.length,2);assert.equal(cleaned.projects[1].name,'設定');
});

test('removes all pristine copies from both generations, retaining edited names, selection and order',async()=>{
  const {upgradeDefaultSample}=await import('../dist/projects.js');
  const base=await snapshotFixture(0), old=await snapshotFixture(1);
  const duplicate=structuredClone(old);duplicate.id='duplicate-old-project';
  const edited=structuredClone(old);edited.id='edited-coffee-project';edited.screens[0].nodes[0].x+=1;
  const custom=newProject('北窓コーヒー'), other=newProject('別の制作'), settings=sample();
  const source={defaultSampleRevision:2,current:edited.id,projects:[base,custom,old,edited,settings,duplicate,other],meta:'保持'};
  const before=structuredClone(source);
  const cleaned=upgradeDefaultSample(source);
  assert.deepEqual(cleaned.projects,[custom,edited,settings,other]);assert.equal(cleaned.current,edited.id);
  assert.equal(cleaned.meta,'保持');assert.deepEqual(source,before);assert.equal(upgradeDefaultSample(cleaned),cleaned);
});

test('invalid or ambiguous workspace data never triggers deletion',async()=>{
  const {upgradeDefaultSample}=await import('../dist/projects.js');
  const original=await legacyFixture(1);
  for(const alter of [
    w=>w.current='missing',w=>w.projects.push(structuredClone(w.projects[0])),
    w=>w.projects[0].id='',w=>w.projects[0].screens[0].nodes=null,
    w=>w.projects[0].screens[0].nodes[0]=null,w=>w.projects.push({id:'other',screens:[],version:1}),
    w=>w.projects[0].screens[1].id=w.projects[0].screens[0].id
  ]){
    const invalid=structuredClone(original);alter(invalid);
    const before=structuredClone(invalid);
    assert.equal(upgradeDefaultSample(invalid),invalid);assert.deepEqual(invalid,before);
  }
});

test('regular workspace and newly created Settings sample are unchanged',async()=>{
  const {upgradeDefaultSample}=await import('../dist/projects.js');
  const custom=newProject('制作中'), settings=sample();
  const existing={current:custom.id,defaultSampleRevision:2,projects:[custom,settings]};
  assert.equal(upgradeDefaultSample(existing),existing);
  assert.equal(loadWorkspace().defaultSampleRevision,3);
});