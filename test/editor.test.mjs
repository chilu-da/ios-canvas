import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { loadWorkspace, newNode, newProject, projectPrompt, readProject, saveWorkspace } from '../dist/projects.js';

describe('Iris Canvas project persistence', () => {
  test('continues to use the previously deployed storage key and format', () => {
    const data = new Map();
    globalThis.localStorage = { getItem: key => data.get(key) ?? null, setItem: (key,value) => data.set(key,value) };
    try {
      const workspace = loadWorkspace();
      assert.equal(workspace.projects[0].name, '北窓コーヒー');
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
    const [home, menu] = project.screens;
    assert.equal(skipped, 0);
    assert.equal(m3, false);
    assert.notEqual(home.id, sample.screens[0].id);
    assert.equal(home.nodes.find(node=>node.label==='メニューを見る').to, menu.id);
    assert.equal(menu.nodes.find(node=>node.kind==='nav').to, home.id);
    assert.deepEqual(menu.nodes.find(node=>node.kind==='tabs').tabs, [home.id,menu.id]);
    assert.match(projectPrompt(project), /メニューを見る.*遷移先 メニュー/);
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
  assert.deepEqual(paths, ['./favicon.svg?v=2','./favicon.ico?v=714e2ef982','./favicon-714e2ef982-16.png','./favicon-714e2ef982-32.png','./favicon-714e2ef982-64.png','./favicon-714e2ef982-128.png','./apple-touch-icon.png?v=714e2ef982','style.css?v=4','glass-ui.css','editor.js?v=2','./favicon.svg?v=2']);
  for (const path of paths) assert.ok((await readFile(new URL(path,root))).byteLength);
  const editor = await readFile(new URL('editor.js',root),'utf8');
  assert.ok(editor.includes("import('./glass-ui.js')"));
  const bundle = await readFile(new URL('glass-ui.js',root),'utf8');
  assert.ok(bundle.includes('data-glass-ready'));
  assert.ok(bundle.includes('編集パネル'));
  assert.doesNotMatch(bundle, /(?:^|;|\n)\s*import\s+(?:[^"'(]+ +from +)?["']https?:/);
});
