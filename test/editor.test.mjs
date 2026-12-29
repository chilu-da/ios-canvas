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
  assert.deepEqual(paths, ['./favicon.svg?v=2','./favicon.ico?v=714e2ef982','./favicon-714e2ef982-16.png','./favicon-714e2ef982-32.png','./favicon-714e2ef982-64.png','./favicon-714e2ef982-128.png','./apple-touch-icon.png?v=714e2ef982','style.css?v=7','glass-ui.css','editor.js?v=5']);
  for (const path of paths) assert.ok((await readFile(new URL(path,root))).byteLength);
  const editor = await readFile(new URL('editor.js',root),'utf8');
  assert.ok(editor.includes("import('./glass-ui.js')"));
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

for(const version of [0,1])test('only an exact unedited earlier sample v'+version+' is upgraded with a separate fresh project, once',async()=>{
  const original=JSON.parse(await readFile(new URL('fixtures/legacy-coffee-v'+version+'.json',import.meta.url),'utf8'));
  const {upgradeDefaultSample}=await import('../dist/projects.js');
  const upgraded=upgradeDefaultSample(original);
  assert.equal(upgraded.defaultSampleRevision,2);
  assert.equal(upgraded.projects.length,2);
  assert.deepEqual(upgraded.projects[0],original.projects[0]);
  assert.equal(upgraded.projects.find(p=>p.id===upgraded.current).name,'設定');
  assert.equal(upgradeDefaultSample(upgraded),upgraded);
  const openedOld={...upgraded,current:original.current};
  assert.equal(upgradeDefaultSample(openedOld),openedOld);
  for(const mutate of [
    p=>p.name='変更済み',p=>p.screens[0].bg='#222222',p=>p.screens[0].nodes[1].x+=1,
    p=>p.screens[0].nodes[2].detail='変更',p=>p.screens[0].nodes[1].id=p.screens[0].nodes[0].id,
    p=>p.screens[0].nodes.find(n=>n.to).to='screen:1',
    p=>p.screens[0].nodes.reverse()
  ]){
    const changed=structuredClone(original);mutate(changed.projects[0]);
    assert.equal(upgradeDefaultSample(changed),changed);
  }
  const custom=newProject('利用者のプロジェクト');
  const mixed={...original,current:custom.id,projects:[...original.projects,custom]};
  assert.equal(upgradeDefaultSample(mixed),mixed);
  const existing=sample(), already={...original,projects:[...original.projects,existing]};
  const result=upgradeDefaultSample(already);
  assert.equal(result.projects.length,2);assert.equal(result.current,existing.id);
});
