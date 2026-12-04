const fs = require('node:fs');
const path = require('node:path');
const md = require('markdown-it')({html:false, linkify:false});
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root,'lessons',name),'utf8');
const catalog = JSON.parse(read('catalog.json'));
const splitAt = (value, pattern) => {
  const index = value.search(pattern);
  if (index < 0) throw new Error('Missing section: '+pattern);
  return [value.slice(0,index), value.slice(index)];
};
const stripHeading = s => s.slice(s.indexOf('\n')+1).trim();
const lessons = catalog.map(entry => {
  const raw = read(entry.file);
  const [theory, rest] = splitAt(raw,/^## .*模拟面试/m);
  const [interview, practice] = splitAt(rest,/^## .*练习/m);
  const questions = [...interview.matchAll(/^### 问题\s*\d+：(.*)\n([\s\S]*?)(?=^### 问题|(?![\s\S]))/gm)].map(m => ({
    title:m[1].replaceAll('`',''), answer:md.render(m[2].replace(/---\s*$/,''))
  }));
  if (questions.length!==3) throw new Error(entry.title+' interview questions');
  const [exercise,solution]=splitAt(stripHeading(practice),/^\*\*(?:参考)?答案(?:与推导)?[：:]/m);
  const {file,...meta}=entry;
  return {...meta,theory:md.render(theory),questions,exercise:md.render(exercise),solution:md.render(solution)};
});
fs.mkdirSync(path.join(root,'dist'),{recursive:true});
fs.writeFileSync(path.join(root,'dist','lessons.js'),'window.COURSES = '+JSON.stringify(lessons)+';\n');
console.log(lessons.length+' lessons / '+lessons.reduce((n,l)=>n+l.questions.length,0)+' questions');
