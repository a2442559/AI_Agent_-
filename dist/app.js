'use strict';
const courses = window.COURSES;
const main = document.querySelector('main');
const nav = [['home','▦','学习概览'],['catalog','▤','课程目录'],['interview','◫','模拟面试'],['review','▧','复习清单']];
const groups = [...new Set(courses.map(c => c.group))];
const key = 'agent-qa-lab.v1';
let state = {done:[], saved:[], last:null, drafts:{}};
let storageOK = true;
try {
  const old = JSON.parse(localStorage.getItem(key) || '{}');
  for (const field of ['done','saved']) if (Array.isArray(old[field])) state[field] = [...new Set(old[field])].filter(id => courses.some(c => c.id === id));
  if (old.drafts && typeof old.drafts==='object') state.drafts=old.drafts;
  state.last=old.last;
} catch { storageOK=false; }
function persist() {
  try {localStorage.setItem(key,JSON.stringify(state));}
  catch {storageOK=false; showStorageWarning();}
}
function showStorageWarning() {
  if (!document.querySelector('.storage')) {
    const warning=document.createElement('div'); warning.className='storage';warning.setAttribute('role','status');
    warning.textContent='当前浏览器无法保存记录。本次学习进度仅在页面打开期间保留。';
    main.before(warning);
  }
}
const pad=n=>String(n).padStart(2,'0');
const href=(c,tab='read')=>'#lesson/'+c.id+'/'+tab;
const esc=value=>String(value).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const link=(label,url,cls='textlink')=>'<a class="'+cls+'" href="'+url+'">'+label+'</a>';
const title=(name,desc)=>'<div class="intro"><div><h1>'+name+'</h1><p>'+desc+'</p></div></div>';
function rows(list) {
  return '<div class="panel">'+list.map(c=>'<a class="course" href="'+href(c)+'"><span class="number">'+pad(c.id)+'</span><div class="name"><h3>'+c.title+'</h3><p>'+c.desc+'</p></div><span class="tag">'+(state.done.includes(c.id)?'已学完':c.group)+'</span><span class="stamp">'+c.date.slice(5).replace('-',' / ')+'</span></a>').join('')+'</div>';
}
function home(){
  const next=courses.find(c=>c.id===state.last&&!state.done.includes(c.id))||courses.find(c=>!state.done.includes(c.id))||courses.at(-1);
  const first=state.last==null&&!state.done.length;
  const action=first?'开始学习':state.done.length===courses.length?'回顾课程':'继续学习';
  const focus=next.group==='RAG 入门'?['资料准备','检索证据','生成回答']:next.group==='模型基础'?['构造输入','观察输出','核验约束']:next.group==='检索工程'?['构造查询','召回资料','核验证据']:['定义标准','批量评测','错误归因'];
  main.innerHTML='<div class="intro"><div><h1>学习工作台</h1><p>AI Agent 测试工程师 · 知识学习与面试准备</p></div><span class="stamp">课程更新 '+courses.at(-1).date.replaceAll('-','.')+'</span></div>'+
    '<section class="hero"><div><div class="kicker">第 '+pad(next.id)+' 课 / '+next.group+'</div><h2>'+next.title+'</h2><p>'+next.desc+'</p>'+link(action,href(next),'primary')+'</div><div class="schematic" aria-label="本课学习流程"><strong>'+next.group+'</strong><div class="branches">'+focus.map(x=>'<span>'+x+'</span>').join('')+'</div></div></section>'+
    '<div class="stats">'+[[state.done.length+' / '+courses.length,'已学完课程'],[courses.reduce((n,c)=>n+c.questions.length,0),'模拟面试题'],[state.saved.length,'待复习课程']].map(([n,s])=>'<div class="stat"><strong>'+n+'</strong><span>'+s+'</span></div>').join('')+'</div>'+
    '<div class="secHead"><h2>最近更新</h2>'+link('查看全部课程','#catalog')+'</div>'+rows([...courses].reverse().slice(0,4));
}
function catalog(){
  main.innerHTML=title('课程目录','按学习顺序浏览完整课程，或按主题查找知识点。')+'<div class="toolbar"><input aria-label="搜索课程" placeholder="搜索课程或知识点"><select aria-label="课程模块"><option value="">全部模块</option>'+groups.map(g=>'<option>'+g+'</option>').join('')+'</select></div><div id="results"></div>';
  const input=main.querySelector('input'),select=main.querySelector('select');
  function filter(){
    const q=input.value.trim().toLowerCase();
    const list=courses.filter(c=>(!select.value||c.group===select.value)&&[c.title,c.desc,c.group,c.theory.replace(/<[^>]+>/g,'')].join(' ').toLowerCase().includes(q));
    main.querySelector('#results').innerHTML='<div class="secHead"><h2>全部课程</h2><span class="hint" role="status">'+list.length+' 节课程</span></div>'+(list.length?'<div class="cards">'+list.map(c=>'<a class="card" href="'+href(c)+'"><div class="row"><span class="number">'+pad(c.id)+'</span><span class="tag">'+c.group+'</span></div><h3>'+c.title+'</h3><p>'+c.desc+'</p>'+(state.done.includes(c.id)?'<span class="statusText">已学完</span>':'')+'</a>').join('')+'</div>':'<div class="empty">没有匹配的课程，试试其他关键词。</div>');
  }
  input.addEventListener('input',filter);select.addEventListener('change',filter);filter();
}
function qa(c,q,num){
  return '<details class="question"><summary><small>第 '+pad(c.id)+' 课 · 模拟题 '+num+'</small>'+esc(q.title)+'</summary><div class="prose">'+q.answer+'</div></details>';
}
function bank(){
  main.innerHTML=title('模拟面试','先口述你的回答，再展开对照参考回答与追问。题目根据课程设计。')+'<div class="toolbar"><input aria-label="搜索面试题" placeholder="搜索题目，如：召回、JSON"><select aria-label="选择课程"><option value="">全部课程</option>'+courses.map(c=>'<option value="'+c.id+'">'+c.title+'</option>').join('')+'</select></div><div id="results"></div>';
  const input=main.querySelector('input'),select=main.querySelector('select');
  function filter(){
    const list=courses.filter(c=>!select.value||c.id===Number(select.value)).flatMap(c=>c.questions.map((q,i)=>({c,q,i}))).filter(({q})=>q.title.toLowerCase().includes(input.value.trim().toLowerCase()));
    main.querySelector('#results').innerHTML='<p class="hint" role="status">共 '+list.length+' 道模拟题</p>'+list.map(({c,q,i})=>qa(c,q,i+1)).join('')+(list.length?'':'<p class="empty">未找到匹配题目。</p>');
  }
  input.oninput=filter;select.onchange=filter;filter();
}
function review(){
  const list=courses.filter(c=>state.saved.includes(c.id));
  main.innerHTML=title('复习清单','在课程页点「加入复习」，即可在这里集中回顾。')+(list.length?rows(list):'<div class="empty panel">还没有加入复习的课程。<br>'+link('浏览课程目录','#catalog','btn')+'</div>');
}
function lesson(c,tab){
  state.last=c.id;persist();
  const tabs=[['read','知识讲解'],['interview','面试问答'],['exercise','课后练习']];
  const active=tabs.some(([k])=>k===tab)?tab:'read';
  main.innerHTML='<div class="readerTop"><span class="stamp">'+c.date+' · 第 '+pad(c.id)+' 课 · '+c.group+'</span><h1>'+c.title+'</h1><p>'+c.desc+'</p><div class="readerActions"><button class="primary" data-toggle="done"></button><button class="btn" data-toggle="saved"></button></div></div><div class="filters readerTabs">'+tabs.map(([k,s])=>link(s,href(c,k),active===k?'active':'')).join('')+'</div><section class="article">'+(active==='read'?'<div class="prose">'+c.theory+'</div>':active==='interview'?'<p class="hint">点击题目查看参考回答和追问答案。</p>'+c.questions.map((q,i)=>qa(c,q,i+1)).join(''):'<div class="prose">'+c.exercise+'</div><p><label for="draft">我的作答</label></p><textarea id="draft" placeholder="写下判断、依据和计算过程"></textarea><p class="hint" id="saveNote">作答保存在当前浏览器。</p><details class="answer"><summary>查看完整答案与推导</summary><div class="prose">'+c.solution+'</div></details>')+'</section><div class="row readerEnd">'+link('课程目录','#catalog','btn')+(active==='read'?link('进入模拟面试',href(c,'interview'),'primary'):active==='interview'?link('进入课后练习',href(c,'exercise'),'primary'):c.id<courses.at(-1).id?link('学习下一课',href(courses[courses.indexOf(c)+1]),'primary'):link('返回学习概览','#home','primary'))+'</div>';
  for(const b of main.querySelectorAll('[data-toggle]')){
    const field=b.dataset.toggle;
    function update(){const on=state[field].includes(c.id);b.setAttribute('aria-pressed',String(on));b.textContent=field==='done'?(on?'已学完 · 撤销':'标记为学完'):(on?'已加入复习 · 移除':'加入复习');}
    b.onclick=()=>{state[field]=state[field].includes(c.id)?state[field].filter(id=>id!==c.id):[...state[field],c.id];persist();update();};update();
  }
  const draft=main.querySelector('textarea');
  if(draft){draft.value=state.drafts[c.id]||'';draft.oninput=()=>{state.drafts[c.id]=draft.value;persist();main.querySelector('#saveNote').textContent=storageOK?'作答已保存在当前浏览器。':'作答仅保留在本次页面中。';};}
}
function render(){
  const [route='home',id,tab]=location.hash.slice(1).split('/');
  const entry=courses.find(c=>c.id===Number(id));
  const page=route==='lesson'&&entry?'lesson':nav.some(([k])=>k===route)?route:'home';
  const current=page==='lesson'?'catalog':page;
  document.querySelector('nav').innerHTML=nav.map(([k,icon,label])=>'<a href="#'+k+'" '+(k===current?'class="on" aria-current="page"':'')+'><span class="ico" aria-hidden="true">'+icon+'</span>'+label+'</a>').join('');
  const label=page==='lesson'?entry.title:nav.find(([k])=>k===current)[2];
  document.querySelector('#crumb').textContent=label;document.title=label+' · 研习台';
  if(page==='lesson')lesson(entry,tab);else ({home,catalog,interview:bank,review})[page]();
  if(!storageOK)showStorageWarning();
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',()=>{render();main.focus({preventScroll:true});});render();
