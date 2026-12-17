
const pref=(k,d)=>db.settings[k]??d
const ux=(key,label,id='',active=false)=>`<button type="button" class="ux" data-ux="${key}" data-val="${esc(id)}" aria-pressed="${active}">${label}</button>`
const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3))
const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
const tone=t=>['#efb5bf','#efc2a6','#c6d9c6','#c9c6ec','#b8d8ef','#f4db99'][Math.max(0,['Личное',...businesses.map(b=>b.name)].indexOf(t.biz))%6]
function lanes(list){
 let end=-1,cluster=[],ends=[]
 for(const ev of list){
 if(ev.start>=end){cluster=[];ends=[]}
 let lane=ends.findIndex(x=>x<=ev.start);if(lane<0)lane=ends.length
 ev.lane=lane;ends[lane]=ev.stop;cluster.push(ev);for(const x of cluster)x.count=ends.length
 end=Math.max(end,ev.stop)
 }
 return list
}
let timeTop=null
function studioCalendar(){
 if(calendarView==='list')return agenda()
 const single=calendarView==='day',start=moveDate(selected,-((at(selected).getDay()+7-Number(pref('firstDay',1)))%7)),week=Array.from({length:7},(_,i)=>moveDate(start,i)),days=single?[selected]:week
 const lists=days.map(day=>db.tasks.filter(t=>V.filtered(t)&&t.date===day&&(!t.done||pref('showDone','yes')==='yes')))
 const event=(t,label,style='')=>`<button class="appt ${t.done?'finished':''}" style="--paint:${tone(t)};${style}" data-edit-task="${t.id}" title="${esc(t.name+' · '+(t.biz||''))}">${t.done?'✓ ':''}${label}</button>`
 const inlineDays=days.map((day,i)=>[...lists[i].filter(t=>!t.time),...V.extras().filter(t=>t.date===day&&(!t.done||pref('showDone','yes')==='yes'))])
 const floating=inlineDays.some(xs=>xs.length)?'<div class="inlineDays"><small></small>'+inlineDays.map(xs=>'<div>'+xs.map(x=>x.kind?'<button class="dueTag" data-luna="'+x.kind+'" data-v="'+esc(x.id)+'">'+esc(x.name)+'</button>':event(x,esc(x.name))).join('')+'</div>').join('')+'</div>':''
 const bands=lists.map(arr=>lanes(arr.filter(t=>t.time).map(t=>{const start=minutes(t.time);return {t,start,stop:Math.min(1440,t.endTime?minutes(t.endTime):start+Number(pref('duration',60)))}}).sort((a,b)=>a.start-b.start)))
 const head=days.map(day=>ux('day',`${at(day).toLocaleDateString(V.lang(),{weekday:'short'})}<b class="${day===TODAY?'today':''}">${+day.slice(-2)}</b>`,day,selected===day)).join('')
 const times=Array.from({length:24},(_,i)=>clock(i*60))
 const now=new Date()
 return `<section class="diary card" style="--days:${days.length}"><div class="caltools">${ux('date','Сегодня',TODAY)}${ux('prev','‹')}${ux('next','›')}<strong>${at(selected).toLocaleDateString(V.lang(),{month:'long',year:'numeric'})}</strong><input type="date" aria-label="К дате" id="jumpDate" value="${selected}">${msButton('week-add','＋ Задача',selected)}</div>
 <div class="scrolltime"><div class="gridtime"><div class="tophours"><small>Время</small>${head}</div>${floating}
 <div class="axis">${times.map(t=>`<small>${t}</small>`).join('')}</div>${bands.map((events,i)=>`<div class="column ${days[i]===TODAY?'current':''}" data-date="${days[i]}">${times.map(t=>`<button data-ux="slot" data-val="${days[i]} ${t}" aria-label="${days[i]} ${t}"></button>`).join('')}${events.map(({t,start,stop,count,lane})=>event(t,`<b>${esc(t.name)}</b><span>${t.time}–${clock(stop)}</span>`,`top:${start*1.2}px;height:${Math.max(15,(stop-start)*1.2-2)}px;left:${100*lane/count}%;width:calc(${100/count}% - 2px)`)).join('')}${days[i]===TODAY?`<i style="top:${(now.getHours()*60+now.getMinutes())*1.2}px"></i>`:''}</div>`).join('')}</div></div>
 <div class="keyline">${['Личное',...businesses.map(b=>b.name)].map(biz=>`<span><i style="background:${tone({biz})}"></i>${esc(biz)}</span>`).join('')}</div></section>`
}
function positionGrid(){
 const sc=$('.scrolltime');if(!sc)return
 sc.scrollTop=timeTop??Number(pref('startHour',7))*72
 if(innerWidth<=600&&calendarView==="week")sc.style.setProperty("--cell",((sc.clientWidth-54)/2)+"px");const col=sc.querySelector(`[data-date="${selected}"]`)
 if(col&&sc.scrollWidth>sc.clientWidth)sc.scrollLeft=innerWidth<=600?col.offsetLeft-54:col.offsetLeft-sc.clientWidth/2+col.clientWidth/2
 sc.onscroll=()=>timeTop=sc.scrollTop
}
function moreSettings(){
 const panel=(k,title,body)=>`<section class="card" data-setting-panel="${k}"><h3>${title}</h3>${body}</section>`
 const row=(k,title,sub,opts,d)=>settingRow(title,sub,settingSelect(k,opts,d).replace(`aria-label="Валюта"`,`aria-label="${title}"`))
 const yes=[['yes','Да'],['no','Нет']]
 return panel('planner','Расписание',row('firstDay','Начало недели','Для недели и месяца',[['1','Понедельник'],['0','Воскресенье']],'1')+row('startHour','Начало дня','Час, с которого открывается расписание',Array.from({length:24},(_,i)=>[String(i),clock(i*60)]),'7')+row('duration','Длительность','Если время окончания не указано',[15,30,45,60,90,120].map(n=>[String(n),n+' мин']),'60')+row('showDone','Показывать выполненные','В расписании дня и недели',yes,'yes'))+
 panel('privacy','Конфиденциальность',settingRow('Видимость профиля','Управляй поиском по имени, доступом к ленте и видимостью счётчиков.',action('privacy','Настроить'))+settingRow('Личные данные','CRM, задачи, доска и финансы хранятся в личном пространстве. В сообществе видны опубликованные записи, комментарии и реакции.',ux('review','Мой профиль'))+settingRow('Скрытые авторы','Скрываются только в твоей ленте. Это не блокирует доступ к твоим публикациям.',(pref('muted',[]).map(x=>ux('unmute','Вернуть · '+esc(x.name),x.id)).join('')||'Нет')))+
 panel('social','Моя лента',row('stream','При открытии','Выбери первую подборку',[['all','Все'],['follow','Подписки'],['success','Успехи'],['save','Сохранённое']],'all')+row('photos','Показывать фото','В публикациях ленты',yes,'yes')+row('sortFeed','Сортировка','Среди загруженных публикаций',[['new','По дате'],['popular','По реакциям']],'new'))+
 panel('alerts','Уведомления в приложении',row('noticeLikes','Лайки','Показывать реакции на мои публикации',yes,'yes')+row('noticeReplies','Комментарии','Показывать ответы под моими публикациями',yes,'yes')+settingRow('Активность','Обновляется при загрузке ленты. Без push-уведомлений.',ux('alerts','Открыть')))+
 panel('appearance','Доступность',row('fontScale','Размер текста','Текст задач, публикаций и заметок',[['normal','Обычный'],['large','Крупный']],'normal')+row('motion','Сократить анимацию','Уменьшить движение элементов',yes,'no'))+
 panel('account','Сеанс',settingRow('На этом устройстве','Остальные устройства останутся подключены.',ux('localout','Выйти здесь')))+
 panel('help','Помощь и данные',`<details open><summary>Как запланировать встречу?</summary>В календаре нажми на свободный час. Выбери время окончания. В расписании можно открыть задачу нажатием на цветной блок.</details><details><summary>Как подготовить доску к печати?</summary>Выбери ориентацию, перемести элементы и скачай PDF. Печатай на A3 в масштабе 100%.</details><details><summary>Что делать при ошибке синхронизации?</summary>Не закрывай окно. Скачай копию в разделе «Данные», проверь подключение и повтори сохранение.</details>${settingRow('Сохранить изменения','Повторная синхронизация с облаком',ux('sync','Сохранить'))}`)
}

function studioBoard(){
 const wishes=db.vision||[],legacy=db.artboard||{},uid=currentUser.id
 let doc=structuredClone(db.studio||{wide:false,paper:'#f5efe5',nodes:[]}),pick=0,undo=[],redo=[],cache=new Map(),drag=null
 const valid=()=>currentUser?.id===uid&&canvas.isConnected
 function node(text,photo='',source=''){return {text,photo,source,x:.18,y:.22,w:.55,h:photo?.25:.1,size:32,color:'#263e32',font:'Georgia',fill:photo?'#e0d4c3':'',zoom:1,dx:50,dy:50,angle:0}}
 function wish(w){return node(w.name||'',safePhoto(w.photo),String(w.id))}
 function arrange(){
 let list=doc.nodes.filter(n=>!n.title),cols=Math.max(1,Math.ceil(Math.sqrt(list.length*(doc.wide?1.6:.72)))),rows=Math.ceil(list.length/cols)
 doc.nodes.filter(n=>n.title).forEach(n=>Object.assign(n,{x:.04,y:.015,w:.92,h:.1}))
 list.forEach((n,i)=>{let row=Math.floor(i/cols),count=Math.min(cols,list.length-row*cols);Object.assign(n,{x:.04+i%cols*.92/count,y:.13+row*.84/rows,w:.92/count-.012,h:.84/rows-.014,angle:0})})
 }
 if(!db.studio){
 const seq=legacy.sequence||legacy.order||[]
 doc.nodes=[{...node('Моя карта желаний'),title:true,size:54},...[...wishes,...(legacy.extra||[])].filter(w=>!legacy.hidden?.includes(String(w.id))).sort((a,b)=>(seq.indexOf(String(a.id))+1||Infinity)-(seq.indexOf(String(b.id))+1||Infinity)).map(wish)]
 arrange()
 }
 openModal('Доска желаний',`<section id="studio"><div class="bar">${[['portrait','Вертикально'],['wide','Горизонтально'],['layout','Авторазмещение'],['undo','↶'],['redo','↷'],['pdf','Скачать PDF']].map(([a,b])=>ux(a,b)).join('')}<label>Бумага <input type="color" id="paper" value="${doc.paper}"></label></div><div class="worktable"><div class="paper"><canvas></canvas></div><aside><div class="bar">${ux('text','＋ Текст')}${ux('photo','＋ Фото')}<input type="file" id="pic" accept="image/*" hidden></div><select class="field" id="source"><option value="">＋ Из желаний</option>${wishes.map((w,i)=>`<option value="${i}">${esc(w.name)}</option>`).join('')}</select><div id="inspector"></div></aside></div><small>Перетащи элемент или потяни за угол. Изменения доски сохраняются отдельно от желаний. Синяя рамка не печатается.</small></section>`)
 const root=$('#studio'),canvas=$('#studio canvas'),panel=$('#inspector'),pic=$('#pic')
 const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
 const current=()=>doc.nodes[pick]
 
const sizes={A3:[3508,4961],A4:[2480,3508],Телефон:[1440,3200],Компьютер:[1440,2560],Публикация:[1080,1350],Квадрат:[1440,1440]}
const palettes=[
 ['Минимализм','#fbfaf6','#223832','Arial'],['Pinterest','#f6eddd','#853c32','Georgia'],['Pink lifestyle','#f7d9e1','#692e45','Georgia'],['Luxury','#1e1b19','#e7c996','Times New Roman'],['Matcha','#e2e8d1','#2b503a','Georgia'],['Fashion magazine','#fffdfa','#202020','Times New Roman'],['Dark feminine','#311527','#ffc9d9','Georgia'],['Scrapbook','#ebe0cd','#5a382b','Courier New'],['Плёнка','#202222','#f2eee1','Courier New'],['Old money','#eee8cf','#203f36','Georgia']]
root.querySelector('.bar').insertAdjacentHTML('beforeend',`<select class="field" id="boardSize">${Object.keys(sizes).map(x=>`<option>${x}</option>`).join('')}</select><select class="field" id="boardLook"><option value="">Оформление</option>${palettes.map(([n],i)=>`<option value="${i}">${n}</option>`).join('')}</select>${ux('png','PNG')} ${ux('sticker','＋ Декор')} ${ux('frame','Рамка')}`)
const pixels=()=>{const [a,b]=sizes[doc.format]||sizes.A3;return doc.wide?[b,a]:[a,b]}
const dims=()=>{const [w,h]=pixels();return [Math.round(w*990/Math.min(w,h)),Math.round(h*990/Math.min(w,h))]}
$('#boardSize').onchange=e=>{record();doc.format=e.target.value;doc.wide=doc.format==='Компьютер';commit()}
$('#boardLook').onchange=e=>{
 if(!e.target.value)return
 record();let idx=+e.target.value
 const [name,color,ink,font]=palettes[idx];doc.paper=color
 arrange()
 doc.nodes.forEach((n,i)=>{n.color=ink;n.font=font;n.bold=idx===5||idx===9;n.angle=[1,2,7].includes(idx)&&!n.title?(i%2?3:-4):0;n.frame=[1,2,7,8,9].includes(idx);n.fill=n.photo?color:'';if(n.title)n.size=idx===5?92:54})
 commit();e.target.value=''
}

 function draw(c=canvas,full=false){
 const [W,H]=dims(),g=c.getContext('2d')
 c.width=full?pixels()[0]:W;c.height=full?pixels()[1]:H
 g.scale(c.width/W,c.height/H);g.fillStyle=doc.paper;g.fillRect(0,0,W,H)
 doc.nodes.forEach((n,i)=>{
 const w=n.w*W,h=n.h*H
 g.save();g.translate(n.x*W+w/2,n.y*H+h/2);g.rotate(n.angle*Math.PI/180);g.translate(-w/2,-h/2)
 if(n.fill){g.fillStyle=n.fill;g.fillRect(0,0,w,h)}
 let size=+n.size,lines=[]
 function wrap(){
 lines=[];g.font=`${n.bold?'bold ':''}${size}px ${n.font}`
 for(const para of n.text.split('\n')){let s='';for(const word of para.split(' ')){if(s&&g.measureText(s+' '+word).width>w*.94){lines.push(s);s=''}s+=(s?' ':'')+word}lines.push(s)}
 }
 wrap();while(size>5&&lines.length*size*1.16>h*(n.photo?.57:.95)){size--;wrap()}
 const caption=n.text?Math.min(h,lines.length*size*1.16+size*.4):0,ph=n.photo?h-caption:0
 if(n.photo&&ph>0){
 let im=cache.get(n.photo)
 if(!im){im=new Image();cache.set(n.photo,im);im.onload=()=>{if(valid())draw()};im.src=safePhoto(n.photo)}
 if(im.naturalWidth){let z=Math.max(w/im.width,ph/im.height)*n.zoom;g.save();g.beginPath();g.rect(0,0,w,ph);g.clip();g.drawImage(im,(w-im.width*z)*n.dx/100,(ph-im.height*z)*n.dy/100,im.width*z,im.height*z);g.restore()}
 }
 g.fillStyle=n.color;g.textAlign='center';g.textBaseline='middle'
 if(n.text)lines.forEach((s,j)=>g.fillText(s,w/2,ph+(h-ph)/2+(j-(lines.length-1)/2)*size*1.16,w*.94))
 if(n.frame){g.strokeStyle='#fffaf0';g.lineWidth=14;g.strokeRect(0,0,w,h)}if(!full&&i===pick){g.strokeStyle='#2766dd';g.lineWidth=4;g.strokeRect(0,0,w,h);g.fillStyle='#2766dd';g.fillRect(w-14,h-14,28,28)}
 g.restore()
 })
 }
 function record(){undo.push(structuredClone(doc));if(undo.length>24)undo.shift();redo=[]}
 function commit(){db.studio=structuredClone(doc);save();paintUI()}
 function paintUI(){ $('#boardSize').value=doc.format||'A3';
 root.querySelector('[data-ux=wide]').setAttribute('aria-pressed',doc.wide);root.querySelector('[data-ux=portrait]').setAttribute('aria-pressed',!doc.wide)
 $('#paper').value=doc.paper
 const n=current()
 const range=(key,name,min,max,step=1)=>`<label>${name}<input data-prop="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${n[key]}"></label>`
 panel.innerHTML=n?`<textarea class="field" rows="2" placeholder="Подпись или текст" data-prop="text">${esc(n.text)}</textarea><div class="bar"><select data-prop="font" class="field">${['Georgia','Arial','Courier New','Verdana','Times New Roman','cursive'].map(f=>`<option ${f===n.font?'selected':''}>${f}</option>`).join('')}</select>${ux('bold','Ж', '',n.bold)}<label>Текст <input type="color" data-prop="color" value="${n.color}"></label><label>Фон <input type="color" data-prop="fill" value="${n.fill||'#ffffff'}"></label>${ux('clear','Без фона')}</div>${range('size','Шрифт',10,120)}${range('w','Ширина',.05,1,.005)}${range('h','Высота',.03,1,.005)}${range('angle','Поворот',-180,180)}<div class="bar">${ux('replace',n.photo?'Заменить фото':'Добавить фото')}${n.photo?ux('erase','Убрать фото'):''}</div>${n.photo?range('zoom','Масштаб',1,4,.05)+range('dx','Кадр по X',0,100)+range('dy','Кадр по Y',0,100):''}<div class="bar">${ux('up','На передний план')}${ux('down','Назад')}${ux('copy','Копия')}${ux('drop','Удалить')}</div>`:'Выбери элемент на доске'
 draw()
 }
 const point=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]}
 canvas.onpointerdown=e=>{
 const [x,y]=point(e),[W,H]=dims();let resize=false
 pick=doc.nodes.findLastIndex((n,i)=>{
 const a=-n.angle*Math.PI/180,X=(x-n.x-n.w/2)*W,Y=(y-n.y-n.h/2)*H,u=(X*Math.cos(a)-Y*Math.sin(a))/W+n.w/2,v=(Y*Math.cos(a)+X*Math.sin(a))/H+n.h/2
 resize=i===pick&&Math.abs(u-n.w)<.034&&Math.abs(v-n.h)<.034
 return resize||u>=0&&u<=n.w&&v>=0&&v<=n.h})
 if(current()){canvas.setPointerCapture(e.pointerId);drag={x,y,n:{...current()},resize}}paintUI()
 }
 function bounds(n){n.x=clamp(n.x,0,1-n.w);n.y=clamp(n.y,0,1-n.h)}
 canvas.onpointermove=e=>{if(!drag)return;const [x,y]=point(e),n=current(),d=drag.n;if(!drag.moved){record();drag.moved=true}
 if(drag.resize){n.w=clamp(d.w+x-drag.x,.05,1);n.h=clamp(d.h+y-drag.y,.03,1)}else{n.x=d.x+x-drag.x;n.y=d.y+y-drag.y}bounds(n);draw()}
 canvas.onpointerup=canvas.onpointercancel=()=>{if(drag?.moved)commit();drag=null}
 root.oninput=e=>{
 const el=e.target,k=el.dataset.prop;if(!k&&el.id!=='paper')return
 if(!el.dataset.edit){record();el.dataset.edit='1'}
 if(k){let n=current();n[k]=el.type==='range'?+el.value:el.value;bounds(n)}else doc.paper=el.value
 draw();db.studio=structuredClone(doc);save()
 }
 root.onchange=e=>{delete e.target.dataset.edit;if(e.target.id==='source'&&e.target.value!==''){record();doc.nodes.push(wish(wishes[+e.target.value]));pick=doc.nodes.length-1;e.target.value='';commit()}}
 let target
 pic.onchange=async()=>{const f=pic.files[0];if(!f)return
 try{const im=await createImageBitmap(f),c=document.createElement('canvas'),s=Math.min(1,2400/Math.max(im.width,im.height));c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close();if(!valid())return
 const data=c.toDataURL('image/jpeg',.9);record();if(target&&doc.nodes.includes(target))Object.assign(target,{photo:data,zoom:1,dx:50,dy:50});else{doc.nodes.push(node('',data));pick=doc.nodes.length-1}commit()
 }catch{alert('Не удалось загрузить фото. Попробуй JPEG или PNG.')}pic.value=''}
 root.onclick=async e=>{
 const b=e.target.closest('[data-ux]');if(!b)return;e.stopPropagation()
 const a=b.dataset.ux,n=current()
 if(a==='pdf'||a==='png'){b.disabled=true;try{await Promise.all(doc.nodes.filter(x=>x.photo).map(x=>cache.get(x.photo)?.decode()));if(valid()){const c=document.createElement('canvas');draw(c,true);if(a==='png'){const x=document.createElement('a');x.download='MY-SPACE.png';x.href=c.toDataURL();x.click()}else downloadPDF(c,doc.format||'A3')}}catch{alert('Не удалось сформировать PDF. Проверь фотографии.')}finally{b.disabled=false}return}
 if(a==='photo'||a==='replace'){target=a==='replace'?n:null;pic.click();return}
 if(a==='undo'||a==='redo'){let [from,to]=a==='undo'?[undo,redo]:[redo,undo];if(!from.length)return;to.push(doc);doc=from.pop();pick=doc.nodes.length-1;commit();return}
 record()
 switch(a){
 case 'wide':case 'portrait':doc.wide=a==='wide';break
 case 'frame':if(n)n.frame=!n.frame;break;case 'sticker':{const text=prompt('Звезда, дата, скотч или цитата','✦');if(!text)return;doc.nodes.push({...node(text),font:'cursive',size:78,w:.32,h:.14,angle:-6});pick=doc.nodes.length-1;break}case 'layout':arrange();break
 case 'text':doc.nodes.push(node('Новый текст'));pick=doc.nodes.length-1;break
 case 'drop':doc.nodes.splice(pick,1);pick=doc.nodes.length-1;break
 case 'bold':n.bold=!n.bold;break
 case 'clear':n.fill='';break
 case 'erase':n.photo='';break
 case 'copy':doc.nodes.push({...n,x:n.x+.03,y:n.y+.03});pick=doc.nodes.length-1;bounds(current());break
 case 'up':doc.nodes.splice(pick,1);doc.nodes.push(n);pick=doc.nodes.length-1;break
 case 'down':doc.nodes.splice(pick,1);doc.nodes.unshift(n);pick=0;break
 }
 commit()
 }
 paintUI()
}

let searchText='',topic='',ranking='',draftText=''
const prompts=['Какой маленький шаг сегодня приблизил тебя к цели?','Какой совет сэкономил тебе больше всего времени?','Что ты пробуешь впервые на этой неделе?','Что помогло тебе закончить сложный проект?']
function visiblePosts(){
 const hidden=pref('muted',[]),q=searchText.trim().toLowerCase()
 let rows=socialPosts.filter(p=>!hidden.some(x=>x.id===p.author_id)&&(!topic||p.kind===topic)&&[p.author?.display_name,p.kind,p.body].join(' ').toLowerCase().includes(q))
 const score=p=>matches('like',p.id).length+matches('comment',p.id).length
 if((ranking||pref('sortFeed','new'))==='popular')rows.sort((a,b)=>score(b)-score(a))
 return rows
}
function newFeed(){
 const authors=[...new Map(V.orderFeed(socialPosts.slice()).filter(p=>p.author_id!==currentUser.id&&!pref('muted',[]).some(x=>x.id===p.author_id)&&!mine('follow',p.author_id)).map(p=>[p.author_id,p.author])).entries()].slice(0,4)
 const prompt=prompts[new Date().getDate()%prompts.length]
 return `<section class="club ${pref('photos','yes')==='no'?'noimages':''}"><div class="clubtop"><div><small>MY SPACE / СООБЩЕСТВО</small><h1>Лента новостей</h1></div><div class="bar">${ux('alerts','Отклики')}<button class="btn btn-light" data-go="people">Найти людей</button>${msButton('social-refresh','↻ Обновить')}</div></div>
 <div class="streams"><main class="central"><section class="invitation"><small>ВОПРОС ДНЯ</small><h2>${prompt}</h2>${ux('prompt','Написать пост ↗')}</section>
 <details class="composer" ${draftText?'open':''}><summary>＋ Поделиться достижением или идеей</summary>${feedComposer()}</details>
 ${feedFilters()}${mode==="groups"?V.buttons("group",[["","Все"],...V.groups],V.group()):""}<div class="tools"><input class="field" id="lookup" type="search" placeholder="Поиск по автору и тексту" value="${esc(searchText)}"><select class="field" id="topic"><option value="">Все темы</option>${['Успех','Совет','Вдохновение','Интересы','Обучение','Другое'].map(k=>`<option ${topic===k?'selected':''}>${k}</option>`).join('')}</select><select class="field" id="ranking">${[['new','Новые'],['popular','Популярные']].map(([k,v])=>`<option value="${k}" ${(ranking||pref('sortFeed','new'))===k?'selected':''}>${v}</option>`).join('')}</select></div><small>Поиск и рекомендации по загруженным записям</small>
 <div id="river">${socialError?socialNotice(socialError):feedError?socialNotice(feedError):socialBusy?empty('Загружаем…'):!socialProfile?.is_public?`<div class="card">Чтобы открыть ленту, сделай профиль видимым в своём сообществе. ${action('privacy','Приватность')}</div>`:river()}</div></main>
 <aside class="sideclub"><div class="card">${profileAvatar(socialProfile||profilePlaceholder())}<h3>${esc(socialProfile?.display_name||'Мой профиль')}</h3><p>${esc(socialProfile?.focus_now||'Добавь цель, чтобы познакомиться с единомышленниками.')}</p><button class="btn btn-light btn-sm" data-go="profile">Мой профиль →</button></div><div class="card"><h3>Авторы ленты</h3>${authors.map(([id,p])=>`<div class="person">${profileAvatar(p)}<button class="ms-name-link" data-ms="person-view" data-mid="${esc(id)}">${esc(p.display_name)}</button>${follow(id)}</div>`).join('')||'<p>Найди людей по общим интересам.</p>'}<button class="btn btn-light btn-sm" data-go="people">Поиск по интересам</button></div></aside></div></section>`
}
function initStudio(){
 if(page==='settings'){
 const nav=$('.ms-settings-nav')
 const picker=document.createElement('select');picker.className='field prefPicker';picker.setAttribute('aria-label','Раздел настроек')
 picker.innerHTML=SETTINGS_TABS.map(([id,ico,label])=>'<option value="'+id+'" '+(settingsTab===id?'selected':'')+'>'+label+'</option>').join('')
 picker.onchange=()=>{settingsTab=picker.value;render()};nav.before(picker)
 }
 
 document.body.classList.toggle('lessmotion',pref('motion','no')==='yes')
 document.body.classList.toggle('bigletters',pref('fontScale','normal')==='large')
 if(page==='calendar')positionGrid()
 if(page==='feed'){
 if($('#feed-body')){$('#feed-body').value=draftText;$('#feed-body').oninput=e=>draftText=e.target.value}
 const refresh=()=>{if(!socialBusy&&socialProfile?.is_public&&!feedError)$('#river').innerHTML=river()}
 $('#lookup').oninput=e=>{searchText=e.target.value;refresh()}
 $('#topic').onchange=e=>{topic=e.target.value;refresh()}
 $('#ranking').onchange=e=>{ranking=e.target.value;refresh()}
 }
}
document.addEventListener('change',e=>{
 if(e.target.id==='jumpDate'&&e.target.value){selected=e.target.value;render()}
})
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-ux]');if(!b||!workspaceReady||b.closest('#studio'))return
 const v=b.dataset.val,k=b.dataset.ux
 switch(k){
 case 'prev':case 'next':selected=moveDate(selected,(k==='prev'?-1:1)*(calendarView==='day'?1:7));render();break
 case 'day':calendarView='day'
 case 'date':selected=v;render();break
 case 'slot':{const [day,t]=v.split(' ');addTask();$('#f-date').value=day;$('#taskTime').value=t;break}
 case 'review':go('profile');break
 case 'alerts':await notices();break
 case 'sync':await saveToCloudImmediate();break
 case 'localout':await handleLogout('local');break
 case 'prompt':$('.composer').open=true;$('#feed-body')?.focus();break
 case 'mute':{const p=socialPosts.find(x=>x.author_id===v);if(!p||!confirm('Скрыть публикации автора? Вернуть их можно в настройках приватности.'))return;db.settings.muted=[...pref('muted',[]),{name:p.author.display_name,id:v}];save();render();break}
 case 'unmute':db.settings.muted=pref('muted',[]).filter(x=>x.id!==v);save();render();break
 }
})

async function notices(){
 const uid=currentUser.id
 openModal('Отклики на мои публикации','<div id="notices">Загрузка…</div>')
 const box=$('#notices')
 try{
 const {data,error}=await supabaseClient.from('ms_posts').select('id,body').eq('author_id',uid).order('created_at',{ascending:false}).limit(100)
 if(error)throw error
 const ids=data.map(x=>String(x.id))
 let rows=[]
 if(ids.length){
 const q=await supabaseClient.from('ms_activity_v3').select('*').in('target',ids).in('kind',['like','comment']).neq('actor',uid).order('created_at',{ascending:false}).limit(100)
 if(q.error)throw q.error
 rows=q.data.filter(x=>pref(x.kind==='like'?'noticeLikes':'noticeReplies','yes')==='yes')
 }
 if(uid!==currentUser?.id||!box.isConnected)return
 box.innerHTML='<small>Последние отклики к 100 недавним записям</small>'+(rows.map(r=>`<div class="notice"><b>${esc(r.author_name)}</b> · ${esc(new Date(r.created_at).toLocaleString('ru-RU'))}<p>${r.kind==='like'?'♥ Нравится публикация':esc(r.body)}</p><small>${esc(data.find(p=>String(p.id)===r.target)?.body?.slice(0,85))}</small></div>`).join('')||empty('Пока нет откликов для показа.'))
 }catch{if(box.isConnected)box.textContent='Не удалось загрузить отклики. Проверь соединение и настройку базы.'}
}

