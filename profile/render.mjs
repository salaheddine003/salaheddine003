import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const dir=new URL('./',import.meta.url);
const c=JSON.parse(await readFile(new URL('config.json',dir),'utf8'));
const d=JSON.parse(await readFile(new URL('data.json',dir),'utf8'));
const portrait=c.avatar==='portrait.json'?JSON.parse(await readFile(new URL(c.avatar,dir),'utf8')):null;
const cardDir=new URL('cards/',dir);
await mkdir(cardDir,{recursive:true});
const palettes={
 dark:{bg:'#0D1526',panel:'#101F32',border:'#27425C',ink:'#F1F7FF',muted:'#A4B8CF',sub:'#7C9AB5',grid:['#192A40','#18384A','#1A6170','#219FA8','#54F0D8'],accent:'#54F0D8',accent2:'#B9A6FF',warn:'#FFC78C'},
 light:{bg:'#F4FAFD',panel:'#FFFFFF',border:'#C9DDE9',ink:'#152A40',muted:'#37566E',sub:'#5A7288',grid:['#E0EDF4','#C4ECEC','#8FDFD6','#35B8AB','#087D83'],accent:'#087D83',accent2:'#6946C6',warn:'#A45D20'}
};
const xml=s=>String(s??'').replace(/[<>&"']/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[x]));
const number=x=>x==null?'—':Number(x).toLocaleString('en-US');
const pixelFont={
 S:['11111','10000','10000','11111','00001','00001','11111'],A:['01110','11011','10001','11111','10001','10001','10001'],
 L:['10000','10000','10000','10000','10000','10000','11111'],H:['10001','10001','10001','11111','10001','10001','10001']
};
const css=`<style>
@keyframes pixel {0%,4%{opacity:.12} 17%,82%{opacity:1} 92%{opacity:.25} 100%{opacity:.12}}
@keyframes appear {0%,4%{opacity:.12} 17%,85%{opacity:1} 95%,100%{opacity:.28}}
@keyframes glow {0%,18%,86%,100%{opacity:.45} 45%,70%{opacity:1}}
.px{animation:pixel 12s infinite;animation-delay:var(--delay,0s)}
.reveal{animation:appear 12s infinite;animation-delay:var(--delay,0s)}
.glow{animation:glow 12s infinite}
@media (prefers-reduced-motion:reduce){.px,.reveal,.glow{animation:none!important;opacity:1!important}}
</style>`;
const text=(x,y,msg,size,fill,weight=400,more='')=>`<text x="${x}" y="${y}" font-family="ui-monospace, SFMono-Regular, Consolas, monospace" font-size="${size}" font-weight="${weight}" fill="${fill}" ${more}>${xml(msg)}</text>`;
const sans=(x,y,msg,size,fill,weight=400,more='')=>`<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}" ${more}>${xml(msg)}</text>`;
const rect=(x,y,w,h,fill,rx=4,more='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${more}/>`;
const px=(x,y,s,fill,i=0)=>rect(x,y,s,s,fill,Math.min(3,s/4),`class="px" style="--delay:${(i*.017%1.7).toFixed(2)}s"`);
function frame(w,h,p,content,label=''){
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${xml(label)}"><title>${xml(label)}</title>${css}
 ${rect(1,1,w-2,h-2,p.bg,18,`stroke="${p.border}" stroke-width="2"`)}
 ${content}</svg>\n`;
}
function section(p,label,num='',w=1280){
 return `${rect(32,32,12,12,p.accent,2)}${rect(48,32,12,12,p.grid[2],2)}${rect(64,32,12,12,p.grid[1],2)}${text(90,45,label,19,p.accent,700)}${num?text(w-34,45,num,16,p.sub,400,'text-anchor="end"'):''}`;
}
function hero(p){
 let s='';
 // Personalized contribution-grid portrait, sampled from the user's supplied illustration.
 if(portrait){
  const n=portrait.size,step=286/n,groups=new Map();
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const pixel=portrait.rows[y][x],shade=pixel||p.grid[(x+y)%11===0?1:0];
   const pulse=Boolean(pixel&&(x+y)%9===0),key=shade+(pulse?'|1':'|0');
   const path=groups.get(key)||[];
   path.push('M'+x+' '+y+'h.87v.87h-.87z');
   groups.set(key,path);
  }
  s+='<g transform="translate(34 39) scale('+step.toFixed(5)+')">';
  for(const [key,paths] of groups){
   const [shade,pulse]=key.split('|');
   s+='<path fill="'+shade+'" d="'+paths.join('')+'"'+(pulse==='1'?' class="glow"':'')+'/>';
  }
  s+='</g>';
 }else{
  // Fallback for users without a supplied portrait.
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
   const lit=(x>=3&&x<8&&y>=3&&y<8)||(x>=24&&x<29&&y>=3&&y<8)||(x>=13&&x<19&&y>=8&&y<19)||(x>=3&&x<8&&y>=19&&y<29)||(x>=24&&x<29&&y>=19&&y<29);
   s+=lit?px(34+x*9,39+y*9,7,p.grid[3+(x+y)%2],x+y*16):rect(34+x*9,39+y*9,7,7,p.grid[(x+y)%5===0?1:0],1.6);
  }
 }
 s+=text(351,52,'@'+c.username,18,p.sub,600);
 const glyphs=c.shortName.toUpperCase().split('');
 let index=0;
 for(let a=0;a<glyphs.length;a++)for(let y=0;y<7;y++)for(let x=0;x<5;x++){
   const on=pixelFont[glyphs[a]]?.[y]?.[x]==='1';
   const cx=355+(a*6+x)*22,cy=79+y*22;
   s+=rect(cx,cy,19,19,p.grid[0],3);
   if(on) s+=px(cx,cy,19,p.grid[3+(x+y)%2],index++);
 }
 s+=sans(350,265,c.name,31,p.ink,700);
 s+=sans(350,301,c.role,23,p.accent,600);
 s+=sans(350,332,c.tagline,20,p.muted);
 s+=text(1240,52,'●  '+c.location,16,p.sub,400,'text-anchor="end"');
 for(let i=0;i<8;i++)s+=px(1035+i*24,137,19,p.grid[i%5],i);
 return frame(1280,370,p,s,c.name+' — '+c.role);
}
function about(p){
 let s=section(p,'git log --profile','CAREER / SELECTED MILESTONES');
 s+=`<path d="M56 96 V342" stroke="${p.border}" stroke-width="3"/>`;
 c.about.forEach((v,i)=>{
   const y=95+i*81, hash=createHash('sha1').update(v.title+v.date).digest('hex').slice(0,7);
   s+=`<g class="reveal" style="--delay:${i*.21}s">`+rect(47,y-10,18,18,i===0?p.accent:p.grid[3],4)+text(84,y+4,hash,17,p.accent2,600)+sans(198,y+4,v.title,25,p.ink,700)+sans(198,y+34,v.detail,20,p.muted)+text(1236,y+5,v.date,18,p.sub,600,'text-anchor="end"')+(i===0?text(820,y+4,'(HEAD → profile)',17,p.accent,600):'')+'</g>';
 });
 return frame(1280,409,p,s,'Career milestones: generations of AI and data engineering experience');
}
function stack(p){
 let s=section(p,'Technology stack','16 CORE TOOLS');
 c.stack.forEach(([abbr,name,category],i)=>{
   const x=32+(i%8)*153,y=77+Math.floor(i/8)*123;
   s+=`<g class="reveal" style="--delay:${(i*.07).toFixed(2)}s">`;
   s+=rect(x,y,144,111,p.panel,12,`stroke="${p.border}"`);
   for(let j=0;j<4;j++)s+=rect(x+13+j*9,y+13,6,6,p.grid[j+1],2);
   s+=text(x+72,y+55,abbr,30,i%3===0?p.accent2:p.accent,700,'text-anchor="middle"');
   s+=sans(x+72,y+82,name,19,p.ink,700,'text-anchor="middle"');
   s+=text(x+72,y+101,category,13,p.sub,400,'text-anchor="middle"')+'</g>';
 });
 return frame(1280,334,p,s,'Technology stack: '+c.stack.map(v=>v[1]).join(', '));
}
function stats(p){
 let s=section(p,'Public activity','ROLLING YEAR',630);
 const metrics=[['Repos',d.publicRepos],['Stars',d.stars],['Commits',d.commits],['PRs',d.pullRequests],['Issues',d.issues]];
 const max=Math.max(1,...metrics.map(m=>m[1]||0));
 metrics.forEach(([name,val],i)=>{
   const x=37+i*113, blocks=val==null?0:Math.max(val===0?0:1,Math.round(8*Math.log1p(val)/Math.log1p(max)));
   for(let j=0;j<8;j++){
    const cy=244-j*19; s+=rect(x+27,cy,57,15,p.grid[0],3);
    if(j<blocks) s+=px(x+27,cy,15,p.grid[4],i*8+j)+rect(x+46,cy,38,15,p.grid[3],3,'class="px"');
   }
   s+=text(x+55,84,number(val),28,val==null?p.sub:p.accent,700,'text-anchor="middle"');
   s+=sans(x+55,285,name,18,p.ink,600,'text-anchor="middle"');
 });
 s+=text(34,323,`${number(d.followers)} followers · ${number(d.following)} following`,15,p.muted,500);
 s+=sans(34,347,d.stars==null?'— awaits the first data refresh':'Repo/stars: public totals · activity: rolling year',14,p.sub);
 return frame(630,370,p,s,'Public GitHub statistics');
}
function langs(p){
 const raw=Array.isArray(d.languages)?d.languages:[];
 const total=raw.reduce((a,l)=>a+l.bytes,0);
 const grouped=raw.slice(0,5).map(x=>({...x})); 
 if(raw.length>5)grouped.push({name:'Other',bytes:raw.slice(5).reduce((a,l)=>a+l.bytes,0)});
 const colors=[p.accent,p.accent2,'#E7A449','#53A1EE','#E58D9F',p.sub];
 // Largest-remainder allocation makes exactly 100 cells for non-empty data.
 let parts=grouped.map((l,i)=>({name:l.name,percent:l.bytes/total*100,count:Math.floor(l.bytes/total*100),idx:i}));
 if(total){let missing=100-parts.reduce((a,x)=>a+x.count,0);[...parts].sort((a,b)=>(b.percent-b.count)-(a.percent-a.count)).slice(0,missing).forEach(x=>x.count++);}
 const cells=parts.flatMap(x=>Array(x.count||0).fill(colors[x.idx]));
 let s=section(p,'Code languages','BY BYTES',630);
 for(let i=0;i<100;i++){const x=37+i%10*24,y=77+Math.floor(i/10)*24;s+=rect(x,y,20,20,p.grid[0],3);if(total)s+=px(x,y,20,cells[i],i);}
 if(total){
  parts.forEach((m,i)=>{
   const y=92+i*40;s+=rect(314,y-13,13,13,colors[i],3)+sans(338,y,m.name,18,p.ink,600)+text(598,y,`${m.percent.toFixed(1)}%`,18,p.muted,600,'text-anchor="end"');
  });
  s+=sans(37,346,'Public, non-fork repositories · one square = 1%',15,p.sub);
 }else{
  s+=sans(315,120,'Language breakdown',22,p.ink,700)+sans(315,152,'awaiting live sync.',21,p.muted)+sans(37,346,'No estimated or sample percentages.',15,p.sub);
 }
 return frame(630,370,p,s,'Language distribution by public non-fork repository code bytes');
}
function calendar(p){
 let s=section(p,'Contribution history','LAST 12 MONTHS');
 const days=d.days||[], valid=days.length>0;
 let longest=0,current=0,run=0,start=null,end=null,maxstart=null,maxend=null;
 for(const day of days){if(day.contributionCount>0){if(!run)start=day.date;run++;if(run>longest){longest=run;maxstart=start;maxend=day.date;}}else{run=0;}}
 if(valid){for(let i=days.length-1;i>=0;i--){if(days[i].contributionCount>0) current++;else if(i===days.length-1)continue;else break;}}
 const max=Math.max(1,...days.map(v=>v.contributionCount));
 const offset=valid?days[0].weekday||0:0;
 for(let idx=0;idx<371;idx++){
   const week=Math.floor(idx/7),dy=idx%7,x=36+week*15,y=88+dy*17;
   if(week>=53)break;
   const day=days[idx-offset]; const val=day?.contributionCount||0;
   const level=val?Math.min(4,Math.max(1,Math.ceil(4*Math.log1p(val)/Math.log1p(max)))):0;
   s+=rect(x,y,12,14,p.grid[0],2);
   if(val)s+=px(x,y,12,p.grid[level],idx);
   if(day&&day.contributionCount>0&&day.date>=maxstart&&day.date<=maxend)s+=rect(x-1,y-1,14,16,'none',2,`stroke="${p.accent2}" opacity=".75" class="glow"`);
 }
 s+=text(36,238,valid?`${days[0].date}  →  ${days.at(-1).date}`:'Calendar will populate on the first GitHub data refresh.',17,p.sub);
 s+=`<path d="M850 73 V270" stroke="${p.border}"/>`;
 const stats=[['Contributions',valid?(d.totalContributions??days.reduce((a,v)=>a+v.contributionCount,0)):null],['Current streak',valid?current:null],['Longest streak',valid?longest:null]];
 stats.forEach(([name,n],i)=>{const y=104+i*68;s+=sans(884,y,name,18,p.muted,500)+text(1242,y+5,number(n)+(i>0&&n!=null?'d':''),29,p.accent,700,'text-anchor="end"');});
 s+=sans(36,268,valid&&maxstart?`Longest streak: ${maxstart} – ${maxend}`:'Contribution activity is loaded from GitHub, never fabricated.',15,p.sub);
 return frame(1280,300,p,s,'Contribution calendar and streaks');
}
function wrapWords(str,n){let lines=[''];for(const word of str.split(' ')){if((lines.at(-1)+' '+word).trim().length>n&&lines.at(-1))lines.push(word);else lines[lines.length-1]=(lines.at(-1)+' '+word).trim();}return lines;}
function project(p,o,i){
 let s=rect(28,27,32,32,p.grid[1],8)+text(44,50,'<>',18,p.accent,700,'text-anchor="middle"')+text(600,48,'REPO 0'+(i+1),14,p.sub,500,'text-anchor="end"');
 s+=sans(29,91,o.title,26,p.ink,700);
 wrapWords(o.description,48).slice(0,2).forEach((line,j)=>s+=sans(29,127+j*27,line,20,p.muted));
 let x=29;
 for(const tag of o.tags){let w=tag.length*9+22;s+=rect(x,187,w,31,p.grid[1],8)+text(x+w/2,207,tag,15,p.accent,600,'text-anchor="middle"'); x+=w+9;}
 s+=rect(29,242,10,10,p.accent2,3)+sans(49,252,o.language,16,p.sub,600)+text(599,252,'Open repo →',16,p.accent,700,'text-anchor="end"');
 return frame(630,278,p,s,o.title+': '+o.description);
}
function link(p,l){
 let s=rect(16,16,49,49,p.grid[1],12)+text(40,47,l.icon,20,p.accent,700,'text-anchor="middle"')+sans(78,48,l.label,23,p.ink,700)+text(373,48,'↗',20,p.accent,700,'text-anchor="end"');
 return frame(397,82,p,s,l.label);
}
function footer(p){
 let s=text(32,48,'$ git push origin main',20,p.muted,600);
 for(let i=0;i<25;i++)s+=px(33+i*25,71,20,p.grid[3+i%2],i);
 s+=text(1250,85,'Everything up-to-date ✓',20,p.accent,700,'text-anchor="end"');
 return frame(1280,118,p,s,'Git push: everything up-to-date');
}
for(const [theme,p] of Object.entries(palettes)){
 const cards={hero:hero(p),about:about(p),stack:stack(p),stats:stats(p),languages:langs(p),calendar:calendar(p),footer:footer(p)};
 c.projects.forEach((v,i)=>cards['project-'+(i+1)]=project(p,v,i));
 c.links.forEach((v,i)=>cards['link-'+(i+1)]=link(p,v));
 for(const [name,svg] of Object.entries(cards))await writeFile(new URL(`${name}-${theme}.svg`,cardDir),svg);
}
const pic=(name,alt,w='100%')=>`<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><img src="profile/cards/${name}-light.svg" alt="${xml(alt)}" width="${w}"></picture>`;
const linked=(name,alt,url,w)=>`<a href="${xml(url)}">${pic(name,alt,w)}</a>`;
const readme=`<!-- Generated by profile/render.mjs. Edit profile/config.json to customize. -->
<div align="center">

${pic('hero',c.name+' — '+c.role)}

<strong><a href="${xml(c.links.find(link=>link.label==='LinkedIn').url)}">Connect with me on LinkedIn</a></strong>

</div>

${pic('about','Career milestones: Agentic AI, RAG, Computer Vision, AI research and data systems')}

${pic('stack','Technology stack: Python, SQL, LLMs, LangChain, LangGraph, MCP, PyTorch, OpenCV, PySpark, Airflow, dbt, FastAPI, Azure, Docker, Kubernetes and Git')}

<div align="center">

${pic('stats','Public GitHub activity','49%')} ${pic('languages','Code language distribution','49%')}

</div>

${pic('calendar','Public GitHub contribution calendar and streaks')}

## Selected projects

<div align="center">

${c.projects.map((o,i)=>linked('project-'+(i+1),o.title+' — '+o.description,'https://github.com/'+c.username+'/'+o.repo,'49%')).join('\n')}

</div>

[Explore my complete project catalogue](${c.catalogue}) · [Browse all repositories](https://github.com/${c.username}?tab=repositories)

## Connect

<div align="center">

${c.links.map((o,i)=>linked('link-'+(i+1),o.label,o.url,'31%')).join(' ')}

</div>

${pic('footer','Git push: everything up-to-date')}

<sub>Animated contribution-grid cards · public GitHub data · light/dark mode · reduced-motion support</sub>
`;
await writeFile(new URL('../README.md',dir),readme);
console.log('Rendered SVG cards and README.md.');
