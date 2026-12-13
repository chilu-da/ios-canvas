// The same components render on the canvas and in preview. Form interactions are
// available only in preview, and keep their transient values out of project history.
export const extraParts = {
  actionButton:{name:'アイコンボタン',group:'操作',icon:'plus',w:52,h:52,label:'追加',tint:true},
  segmented:{name:'セグメント',group:'操作',icon:'tabs',w:350,h:42,label:'一覧 / グリッド',segments:true,tint:true},
  bottomBar:{name:'ツールバー',group:'操作',icon:'layout',w:354,h:52,label:'戻る / 追加 / 設定',segments:true,tint:true},
  textField:{name:'テキストフィールド',group:'フォーム',icon:'text',w:354,h:49,label:'名前',detail:'入力してください'},
  secureField:{name:'パスワード欄',group:'フォーム',icon:'lock',w:354,h:49,label:'パスワード',detail:'パスワードを入力'},
  textEditor:{name:'複数行テキスト欄',group:'フォーム',icon:'align',w:354,h:99,label:'メモ',detail:'メモを入力'},
  checkbox:{name:'チェックボックス',group:'フォーム',icon:'check',w:354,h:48,label:'選択する',checked:false,tint:true},
  picker:{name:'ピッカー',group:'フォーム',icon:'chevronDown',w:354,h:48,label:'並べ替え',detail:'新しい順 / 古い順 / 名前順',choice:true},
  dateField:{name:'日付ピッカー',group:'フォーム',icon:'calendar',w:354,h:48,label:'日付'},
  stepper:{name:'ステッパー',group:'フォーム',icon:'plus',w:354,h:47,label:'数量',value:{initial:1,max:99},tint:true},
  slider:{name:'スライダー',group:'フォーム',icon:'settings',w:354,h:52,label:'音量',value:{initial:55,max:100},tint:true},
  rating:{name:'星評価',group:'フォーム',icon:'star',w:210,h:45,label:'評価',value:{initial:3,max:5},tint:true},
  disclosure:{name:'開閉リスト',group:'コンテンツ',icon:'chevronDown',w:354,h:84,label:'詳細を見る',detail:'この欄を開くと補足が表示されます。'},
  keyValue:{name:'ラベルと値',group:'コンテンツ',icon:'align',w:354,h:47,label:'バージョン',detail:'1.0'},
  avatar:{name:'アバター',group:'コンテンツ',icon:'person',w:66,h:66,label:'森',tint:true},
  badge:{name:'バッジ',group:'コンテンツ',icon:'bell',w:80,h:32,label:'新着',tint:true},
  labelChip:{name:'タグ',group:'コンテンツ',icon:'label',w:116,h:36,label:'お気に入り',tint:true},
  card:{name:'カード',group:'コンテンツ',icon:'layout',w:354,h:110,label:'タイトル',detail:'補足テキスト'},
  banner:{name:'通知バナー',group:'ステータス',icon:'bell',w:354,h:74,label:'お知らせ',detail:'通知の内容',tint:true},
  emptyState:{name:'空の状態',group:'ステータス',icon:'tray',w:354,h:176,label:'まだ項目がありません',detail:'新しい項目を追加すると、ここに表示されます。'},
  progress:{name:'進捗バー',group:'ステータス',icon:'progress',w:354,h:51,label:'ダウンロード',value:{initial:60,max:100},tint:true},
  activity:{name:'読み込み表示',group:'ステータス',icon:'progress',w:210,h:48,label:'読み込み中'},
};

export const splitOptions = (text, limit=8) => text.split('/').map(s=>s.trim()).slice(0,limit).map((s,i)=>s || '項目 '+(i+1));
const bounded = (v,max) => Math.max(0,Math.min(max,v));

export function renderExtraPart(node,navigate,state,{el,icon,control}) {
  const spec=extraParts[node.kind];
  if (!spec) return null;
  const {kind,label,to}=node;
  const name=label || spec.name;
  const value=Math.round(bounded(state?.number ?? node.value ?? spec.value?.initial ?? 0,spec.value?.max ?? 100));
  const staticLinked=new Set(['actionButton','avatar','badge','labelChip','card','banner','keyValue','emptyState']);
  const inner=control(name,staticLinked.has(kind)?to:'',navigate,'node-body part-'+kind);
  const described=(glyph)=>{
    const copy=el('span','extra-stack');
    copy.append(el('strong','',label));
    if (node.detail) copy.append(el('small','',node.detail));
    if(glyph) inner.append(icon(glyph));
    inner.append(copy);
  };
  const nativeBtn=(title,glyph,action)=>{
    const control=el(state?'button':'span','extra-control');
    if(state) {
      control.type='button';control.setAttribute('aria-label',title);
      control.onclick=action;
    }
    control.append(icon(glyph));
    return control;
  };
  if (kind==='actionButton') {
    inner.classList.add('phone-glass');inner.append(icon('plus'));
  } else if (spec.segments) {
    const labels=splitOptions(label,5);
    const selected=bounded(state?.selection ?? node.activeTab ?? 0,labels.length-1);
    const options=labels.map((text,index)=>{
      const item=el(state?'button':'span','extra-segment',text);
      const choose=()=>{
        state.selection=index;
        options.forEach((option,i)=>setSelected(option,i===index));
        if(node.tabs?.[index]) navigate?.(node.tabs[index]);
      };
      if(state) {item.type='button';item.onclick=choose;}
      setSelected(item,index===selected);
      return item;
    });
    if(state) {inner.setAttribute('role','group');inner.setAttribute('aria-label',spec.name);}
    inner.append(...options);
    function setSelected(item,selected) {
      item.classList.toggle('chosen',selected);
      if(state)item.setAttribute('aria-pressed',String(selected));
    }
  } else if (['textField','secureField','textEditor','dateField','picker'].includes(kind)) {
    const field=el(kind==='textEditor'?'textarea':kind==='picker'?'select':'input','extra-field');
    field.setAttribute('aria-label',name);
    if (kind==='textEditor') field.rows=3;
    if (kind==='dateField') field.type='date';
    if (kind==='secureField') field.type='password';
    if (kind==='textField') field.type='text';
    field.autocomplete='off';
    if (kind==='picker') {
      for(const [i,text] of splitOptions(node.detail || '項目 1 / 項目 2').entries()) {
        const option=el('option','',text);option.value=String(i);field.append(option);
      }
      field.value=String(bounded(state?.selection ?? node.activeTab ?? 0,field.options.length-1));
      if(state)field.onchange=()=>{state.selection=Number(field.value);if(to)navigate?.(to);};
    } else {
      field.placeholder=node.detail || '';
      // Password values are never persisted, including in preview state.
      if(kind!=='secureField') {
        field.value=state?.text ?? '';
        if(state && kind!=='dateField')field.oninput=()=>{state.text=field.value;};
        if(state && kind==='dateField')field.onchange=()=>{state.text=field.value;};
      }
    }
    if (!state) {field.tabIndex=-1; field.setAttribute('aria-hidden','true');}
    inner.append(el('span','extra-field-label',label),field);
  } else if (kind==='checkbox') {
    const checkbox=el('input','extra-check');
    checkbox.type='checkbox';checkbox.checked=Boolean(state?.checked ?? node.checked);
    checkbox.setAttribute('aria-label',name);
    if(state)checkbox.onchange=()=>{state.checked=checkbox.checked;if(to)navigate?.(to);};
    else checkbox.tabIndex=-1;
    inner.append(el('span','',label),checkbox);
  } else if (kind==='slider' || kind==='progress') {
    const readout=el('output','extra-readout',value+'%');
    const scale=el(kind==='slider'?'input':'progress','extra-scale');
    if(kind==='slider') {
      scale.type='range';scale.min='0';scale.max='100';scale.valueAsNumber=value;
      if(state)scale.oninput=()=>{state.number=scale.valueAsNumber;readout.textContent=state.number+'%';};
      else scale.tabIndex=-1;
    } else {scale.max=100;scale.value=value;}
    scale.setAttribute('aria-label',name);
    const line=el('span','extra-row');line.append(el('span','',label),readout);
    inner.append(line,scale);
  } else if (kind==='stepper') {
    const readout=el('output','extra-quantity',String(value));
    let current=value;
    const bump=n=>{current=bounded(current+n,99);state.number=current;readout.textContent=String(current);};
    const tools=el('span','extra-stepper');
    tools.append(nativeBtn('減らす','minus',()=>bump(-1)),readout,nativeBtn('増やす','plus',()=>bump(1)));
    inner.append(el('span','',label),tools);
  } else if (kind==='rating') {
    const stars=[];
    if(state){inner.setAttribute('role','group');inner.setAttribute('aria-label',name);}
    const update=n=>stars.forEach((star,i)=>{
      star.classList.toggle('on',i<n);
      if(state)star.setAttribute('aria-pressed',String(i+1===n));
    });
    for(let i=1;i<=5;i++)stars.push(nativeBtn(i+'つ星','star',()=>{state.number=i;update(i);}));
    update(value);inner.append(...stars);
  } else if (kind==='disclosure') {
    const details=el('details','extra-details');
    details.open=!!state?.checked;
    if(state)details.ontoggle=()=>{state.checked=details.open;};
    const header=el('summary','',label);
    if(!state)header.tabIndex=-1;
    details.append(header,el('small','',node.detail));inner.append(details);
  } else if (kind==='activity') {
    if(state)inner.setAttribute('role','status');
    inner.append(el('span','extra-spinner'),el('span','',label));
  } else if (kind==='card') {
    described();
  } else if (kind==='banner') {
    described('bell');
  } else if (kind==='emptyState') {
    described('tray');
  } else if (kind==='keyValue') {
    inner.append(el('span','',label),el('span','extra-secondary',node.detail));
  } else if (kind==='avatar') {
    inner.append(el('span','',Array.from(label).slice(0,2).join('') || '—'));
  } else {
    inner.append(el('span','line-clamp',label));
  }
  return inner;
}
