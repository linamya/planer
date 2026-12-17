const V=(()=>{

let tab='all',query='',scope='personal',month='',wallet='',cat='',pipeline=false,period='day',focusDay='',timer,drag,goalFilter='',calBiz='',onboard=0,answers={},lastNotif='',topicGroup='',profileSection='posts',contact='',bizFilter=''
const languages={ru:'Русский',en:'English',vi:'Tiếng Việt',ko:'한국어',de:'Deutsch',es:'Español',fr:'Français'}
const S=()=>db.settings,A=k=>db[k]??=[],F=(k,id)=>A(k).find(x=>String(x.id)===String(id)),key=()=>msId()
const currencies='USD EUR RUB VND GBP KRW CNY JPY THB CAD AUD CHF INR BRL MXN IDR AED TRY'.split(' ')
const lang=()=>S().lang||localStorage.getItem('lunora-language')||'ru'
const b=(a,t,id='',active=false)=>`<button type="button" class="btn btn-sm ${active?'vactive':'btn-light'}" data-luna="${a}" data-v="${esc(id)}">${t}</button>`
const link=(p,t)=>`<button class="btn btn-light btn-sm" data-go="${p}">${t}</button>`
const buttons=(a,list,v)=>`<div class="vbar">${list.map(x=>{let [id,s]=Array.isArray(x)?x:[x,x];return b(a,s,id,id===v)}).join('')}</div>`
const field=(id,label,value='',type='text',attrs='')=>`<label class="vf">${label}${Array.isArray(type)?`<select id="v-${id}" class="field" ${attrs}>${type.map(x=>{const [k,s]=Array.isArray(x)?x:[x,x];return `<option value="${esc(k)}" ${String(value)===String(k)?'selected':''}>${esc(s)}</option>`}).join('')}</select>`:type==='area'?`<textarea id="v-${id}" class="field" ${attrs}>${esc(value)}</textarea>`:`<input class="field" type="${type}" value="${esc(value)}" id="v-${id}" ${attrs}>`}</label>`
const val=id=>$('#v-'+id)?.value.trim()||'',num=id=>Number(val(id))||0,pan=(t,body,aside='')=>`<section class="card vcard"><div class="card-head"><h3>${t}</h3>${aside}</div>${body}</section>`,row=(a,c='')=>`<div class="vrow"><div>${a}</div><aside>${c}</aside></div>`,title=(s,actions='')=>`<header class="vhead"><h1 class="page-heading">${s}</h1><div class="vbar">${actions}</div></header>`
const opts=(k,label)=>[['',label],...A(k).map(x=>[x.id,x.name])],dirs=()=>['Личное',...businesses.map(x=>x.name)],business=()=>businesses.length?dirs().slice(1):['Работа']
function modal(t,body,ok,label='Сохранить'){
 openModal(t,`<form id="vform"><div class="vform">${body}</div><p id="verr" role="alert"></p><button class="btn">${label}</button></form>`)
 const f=$('#vform'),uid=currentUser.id
 f.onsubmit=async e=>{e.preventDefault();if(!f.isConnected||uid!==currentUser?.id)return;const button=f.lastElementChild;button.disabled=true
 try{const result=await ok();if(f.isConnected&&result!==false&&uid===currentUser?.id){closeModal();save();render()}}catch(err){if(f.isConnected)$('#verr').textContent=err.message}finally{button.disabled=false}}
}
const total=(xs,fn)=>xs.reduce((t,x)=>t+Number(fn(x)||0),0)
const days=(start,n)=>Array.from({length:n},(_,i)=>moveDate(start,i)),week=d=>moveDate(d,-((at(d).getDay()+7-Number(pref('firstDay',1)))%7))
function next(d,r){
 if(!r||!d)return ''
 if(r==='m'||r==='y')return moveDate(d,r==='m'?1:12,true)
 let date=moveDate(d,r==='w'?7:1);if(r==='wd')while([6,0].includes(at(date).getDay()))date=moveDate(date,1);return date
}
const repeats=[['','Один раз'],['d','Ежедневно'],['wd','По будням'],['w','Еженедельно'],['m','Ежемесячно'],['y','Ежегодно']]
function log(name){
 if(!workspaceReady||!pref('metrics',false))return
 const x=A('events').find(x=>x.day===TODAY&&x.name===name)
 if(x)x.count++;else db.events.push({day:TODAY,name,count:1})
}
function toast(message,reward=false){
 if(reward&&pref('play','yes')==='no')return
 const box=$('#lunaToast');box.hidden=false;box.innerHTML=`<img src="favicon.svg" width="42" alt=""><div>${esc(message)}</div>${b('dismiss','×')}`
 clearTimeout(timer);timer=setTimeout(()=>box.hidden=true,5500)
}
function points(id,amount){
 if(!pref('rewards',[]).includes(id)){
 S().rewards=[...pref('rewards',[]),id];let old=pref('xp',0);S().xp=old+amount
 toast(`${Math.floor(old/100)!==Math.floor((old+amount)/100)?'Новый уровень!':'Отличная работа!'} +${amount} XP · ${S().xp} XP`,true)
 }}
function task(name,date='',props={}){const t={id:key(),name,date,priority:'Средний',status:'В работе',biz:'Личное',done:false,steps:[],...props};db.tasks.unshift(t);log('task');return t}
function recordGoal(g){goalSync(g);const p=goalProgress(g);g.history??=[];if(g.history.at(-1)?.p!==p)g.history.push({date:TODAY,p});if(g.done){g.achieved??=TODAY;points('goal'+g.id,50)}}
function sync(){
 for(const t of db.tasks.slice()){
 if(t.goal){const g=F('goals',t.goal);if(g){g.steps??=[];let s=g.steps.find(x=>x.taskId===t.id)
 if(!s){s={id:key()};g.steps.push(s)}
 if(s.was===t.done&&s.was!==s.done)setTaskDone(t,!!s.done)
 Object.assign(s,{name:t.name,date:t.date,done:t.done,was:t.done,taskId:t.id})}}
 if(t.done&&!t.rewarded){t.rewarded=true;log('completed');points('task'+t.id,10)
 if(t.repeat&&t.date&&!t.spawn){const copy=task(t.name,'',{...t,id:key(),done:false,rewarded:false,completedOn:null,date:next(t.date,t.repeat),steps:(t.steps||[]).map(x=>({...x,done:false}))});t.spawn=copy.id;if(t.goal){const g=F("goals",t.goal);if(g)g.steps.push({id:key(),taskId:copy.id,name:copy.name,date:copy.date,done:false})}}}}
 for(const g of db.goals)recordGoal(g)
}
function taskFields(t={}){
 return `<div class="full vform">${field('repeat','Повтор',t.repeat,repeats)}${field('remind','Напомнить',t.remind??pref('lead',''),[['','Нет'],['0','В момент начала'],['10','За 10 минут'],['30','За полчаса'],['60','За час'],['1440','За сутки']])}${field('goal','Цель',t.goal,opts('goals','Без цели'))}${field('order','Заказ',t.order,opts('orders','Без заказа'))}${field('url','Ссылка',t.url,'url')}${field('attach','Вложение до 1 МБ','','file','accept="image/jpeg,image/png,application/pdf"')}${t.file?`<label><input type="checkbox" id="v-removeFile"> Убрать ${esc(t.file.name)}</label>`:''}${b('voice','Диктовка')}</div>`
}
const readFile=f=>new Promise((resolve,reject)=>{const fr=new FileReader();fr.onload=()=>resolve(fr.result);fr.onerror=()=>reject(Error('Ошибка чтения'));fr.readAsDataURL(f)})
async function taskExtra(t,old){
 const file=$('#v-attach')?.files[0]
 if(file&&file.size>1048576){alert('Файл больше 1 МБ');return false}
 Object.assign(t,{goal:val('goal'),order:val('order'),url:val('url'),remind:val('remind'),repeat:val('repeat')})
 if(t.remind&&!t.time||t.repeat&&!t.date||t.remind&&!t.date){alert('Для повтора укажи дату, для напоминания — дату и время.');return false}
 if($('#v-removeFile')?.checked)delete t.file
 if(file)t.file={name:file.name,data:await readFile(file)}
 if(old?.goal&&old.goal!==t.goal){const s=F('goals',old.goal)?.steps?.find(x=>x.taskId===old.id);if(s)delete s.taskId}
 if(!old)log('task');return true
}
function tools(t){return `<div class="vbar">${!t.done?b('tomorrow','Завтра',t.id):''}${t.repeat?'↻':''}${/^https?:\/\//.test(t.url)?`<a target="_blank" rel="noopener" href="${esc(t.url)}">Ссылка</a>`:''}${t.file&&/^data:(image\/(jpeg|png)|application\/pdf);base64,/.test(t.file.data)?`<a download="${esc(t.file.name)}" href="${esc(t.file.data)}">Файл</a>`:''}${t.goal?esc(F('goals',t.goal)?.name):''}${t.order?esc(F('orders',t.order)?.name):''}</div>`}
function list(){
 const xs=db.tasks.filter(t=>(!taskBizFilter||t.biz===taskBizFilter)&&(!query||[t.name,t.note,t.biz,...(t.steps||[]).map(s=>s.name)].join(' ').toLowerCase().includes(query.toLowerCase()))&&(!taskStatusFilter|| (taskStatusFilter==='done'?t.done:!t.done&&(taskStatusFilter==='waiting'?t.status==='Ожидает':t.status!=='Ожидает')))&&(tab==='all'?(taskStatusFilter==='done'||!isArchivedTask(t,TODAY)):!t.done&&({inbox:!t.date&&!t.goal&&!t.order,today:t.date===TODAY,next:t.date>TODAY,late:t.date&&t.date<TODAY,none:!t.date})[tab]))
 return xs.length?taskRows(xs):empty('Здесь пока нет задач.')
}
function fold(name,body,open=false){return '<details class="filters" style="margin:12px 0" '+(open?'open':'')+'><summary style="cursor:pointer;font-size:13px;font-weight:600">'+name+'</summary><div style="margin-top:12px">'+body+'</div></details>'}
function classic(html){
 const box=document.createElement('div');box.innerHTML=html
 const act=(a,k)=>{const el=box.querySelector('[data-action="'+a+'"]');el.removeAttribute('data-action');el.dataset.luna=k;el.dataset.v=''}
 if(page==='planner'){
 if(taskStatusFilter==='done')tab='all'
 act('add-task','new')
 const el=box.querySelector('#task-list');el.id='vlist';el.innerHTML=list()
 box.querySelector('.toolbar').insertAdjacentHTML('afterend',fold('Поиск и отбор по дате',field('search','Поиск',query,'search')+buttons('tab',[['all','Все'],['inbox','Входящие'],['today','Сегодня'],['next','Предстоящие'],['late','Просроченные'],['none','Без даты']],tab),query||tab!=='all'))
 box.querySelector('.toolbar').insertAdjacentHTML('beforeend','<button class="subtle-link" data-luna="fast">Быстрая задача</button>')
 }
 if(page==='habits'){
 act('add-habit','habit')
 box.querySelectorAll('.habit-card').forEach((el,i)=>{
 const h=db.habits[i],freq=h.weekdays?.length||h.freq||parseInt(h.frequency)||7
 const tags=el.querySelectorAll('.tag')
 if(h.freq||h.weekdays?.length)tags[1].textContent=freq===7?'Каждый день':freq+' дн. в неделю'
 tags[3].textContent='Неделя: '+days(week(TODAY),7).filter(d=>h.logs.includes(d)&&(!h.weekdays?.length||h.weekdays.includes(String((at(d).getDay()+6)%7)))).length+'/'+freq
 el.querySelectorAll('[data-toggle-habit]').forEach(x=>{x.dataset.luna='habitDay';x.dataset.v=x.dataset.toggleHabit.replace(':','|');delete x.dataset.toggleHabit})
 el.firstElementChild.insertAdjacentHTML('beforeend',fold('Цель и статистика',b('habit','Изменить',h.id)+habitStats(h)))
 })
 }
 if(page==='reflection'){
 act('add-reflection','review')
 box.querySelector('.toolbar').insertAdjacentHTML('afterend',fold('Прогресс и календарь настроения',diary(),showReview))
 box.querySelectorAll('.list-row-main').forEach((el,i)=>{let item=db.reflections[i];el.firstElementChild.append(' '+(item.mood||''));if(item.photo)el.insertAdjacentHTML('beforeend',fold('Фото',photoMarkup(item.photo)))})
 }
 return box.innerHTML
}
let showReview=false
const blocks={focus:'Главный фокус',day:'Сегодня',habits:'Привычки',work:'Работа',goals:'Цели',night:'Итоги дня'}

function balances(all){
 return pan('Мои счета',boxes().map(name=>{
 const transactions=all.filter(x=>(x.wallet||'Основной')===name&&x.date<=TODAY),account=A('accounts').find(x=>scoped(x)&&x.name===name),cc=[...new Set([...transactions.map(x=>x.currency),account?.currency||S().displayCurrency])]
 return row(esc(name),cc.map(c=>money((account?.currency===c?account.start:0)+total(transactions.filter(x=>x.currency===c),x=>(x.type==='Доход'?1:-1)*x.amount),c)).join(' · '))
 }).join(''))
}
function trend(all){
 const base=(month||TODAY.slice(0,7))+'-01',months=Array.from({length:6},(_,i)=>moveDate(base,i-5,true).slice(0,7))
 const series=months.map(m=>{let items=all.filter(x=>x.date<=TODAY&&x.date?.startsWith(m));return ['Доход','Расход'].map(k=>total(items.filter(x=>x.type===k),x=>x.currency===S().displayCurrency?x.amount:convertMoney(x.amount,x.currency,S().displayCurrency)))})
 const peak=Math.max(1,...series.flat())
 return pan('Последние 6 месяцев',`<div class="vchart">${series.map(([inc,exp],i)=>`<div title="${money(inc)} / ${money(exp)}"><div><i style="height:${inc/peak*100}%"></i><i style="height:${exp/peak*100}%"></i></div>${months[i].slice(-2)}</div>`).join('')}</div><small>Зелёный · доходы　 Персиковый · расходы</small>`)
}
function dailyGame(){
 if(pref('play','yes')==='no')return ''
 const done=[db.tasks.some(x=>x.completedOn===TODAY&&x.done),db.habits.some(x=>x.logs.includes(TODAY)),db.reflections.some(x=>x.date===TODAY)]
 return `<div class="quest">${b('challenge',`Задание дня · ${done.filter(Boolean).length}/3`)}<div>${done.map(x=>`<i class="${x?'earned':''}"></i>`).join('')}</div></div>`
}
function challenge(){
 const xs=[['planner','Заверши дело',db.tasks.some(x=>x.completedOn===TODAY&&x.done)],['habits','Отметь привычку',db.habits.some(x=>x.logs.includes(TODAY))],['reflection','Подведи итоги',db.reflections.some(x=>x.date===TODAY)]]
 openModal('Задание дня',`<div class="game"><img src="favicon.svg" width="86"><h2>Уровень ${1+Math.floor(pref('xp',0)/100)}</h2><p>${pref('xp',0)} XP · До нового уровня ${100-pref('xp',0)%100} XP</p></div>${xs.map(([p,l,ok])=>row(l,ok?'✓':b('page','Начать',p))).join('')}${xs.every(x=>x[2])?pref('rewards',[]).includes('bonus'+TODAY)?'Бонус получен':b('bonus','Забрать 25 XP','',true):'Три действия за день · бонус 25 XP'}`)
}
function historyPanel(){
 const list=db.tasks.filter(x=>x.done&&x.completedOn===TODAY).map(t=>esc(t.name))
 return list.length?`<details><summary>Готово · ${list.length}</summary>${list.join(' · ')}</details>`:''
}
function feedDialogs(){
 const feed=$('#feed-compose');if(feed){
 const sel=$('#feed-kind');if(sel){sel.parentElement.prepend(sel);sel.setAttribute('aria-label','Тема публикации')}
 }
 if(page==='profile'&&socialProfile){
 const nav=$('.ms-profile-tabs')
 if(nav)nav.insertAdjacentHTML('afterend',`<div class="vbar">${b('path','Мой путь')}${b('shelf','Цели')}</div>`)
 }
}
function personalPath(){
 const data=db.goals.flatMap(g=>(g.history||[]).map(x=>({...x,name:g.name}))).sort((a,b)=>b.date.localeCompare(a.date))
 openModal('Мой путь',data.map(x=>row(`${esc(x.name)} · ${x.p}%<br>${esc(x.date)} ${esc(x.note)}${photoMarkup(x.photo)}`,b('publish','Поделиться',x.name+' · '+x.p+'%'))).join('')||'История появится после первого шага.')
}

function home(original){
 const open=db.tasks.filter(t=>!t.done),today=db.tasks.filter(t=>t.date===TODAY).sort((a,b)=>(a.time||'z').localeCompare(b.time||'z')),priority=t=>(t.date<TODAY?0:10)+(t.priority==='Высокий'?0:2)
 const top=open.find(t=>t.id===S().pinned&&S().pinDay===TODAY)||open.filter(t=>t.date&&t.date<=TODAY).sort((a,b)=>priority(a)-priority(b)||(a.time||'z').localeCompare(b.time||'z'))[0]
 const xp=pref('xp',0),goals=db.goals.filter(g=>!g.done&&!g.paused&&(!S().starGoals?.length||S().starGoals.includes(String(g.id)))).slice(0,3)
 const data={focus:`<section class="hero vfocal"><div class="hero-copy"><div class="hero-kicker">${blocks.focus}</div><h2>${esc(top?.name||'Что сегодня важно?')}</h2>${top?b('edit','Открыть',top.id):b('new','Добавить задачу')}${b('pin','Выбрать фокус')}</div>${pref("play","yes")==="yes"?`<div class="hero-panel"><div class="hero-panel-label">MY SPACE · ${dateFmt(TODAY)}</div>${pref('play','yes')==='yes'?`<div class="hero-panel-title"><span>Уровень</span> ${1+Math.floor(xp/100)} · ${xp} XP</div><progress value="${xp%100}" max="100"></progress>${dailyGame()}`:''}</div>`:""}</section>`,
 day:pan(`Сегодня${today.length?' · '+today.filter(t=>t.done).length+' / '+today.length:''}`,today.length?(today.some(t=>!t.done)?taskRows(today.filter(t=>!t.done).slice(0,4)):'Все дела на сегодня выполнены')+historyPanel()+link('planner','Все задачи'):'На сегодня планов пока нет.',link('calendar','Календарь')),
 habits:db.habits.length?pan('Привычки',db.habits.filter(h=>!h.paused&&!(h.vacation>TODAY)).map(h=>row(esc(h.name),b('log',h.logs.includes(TODAY)?'✓':'＋',h.id))).join(''),link('habits','Все')):'',
 work:A('orders').length||db.clients.length?pan('Работа',[...A('orders'),...db.clients.filter(c=>c.amount||c.deadline)].filter(o=>!o.paid||!isClosedClient(o)).sort((a,b)=>(a.deadline||'z').localeCompare(b.deadline||'z')).slice(0,4).map(o=>row(esc(o.name)+' · '+dateFmt(o.deadline),o.paid?'✓':'Ждёт оплаты')).join('')||'Нет открытых заказов',link('crm','CRM')):'',
 goals:goals.length?pan('Цели',goals.map(g=>row(esc(g.name),`${goalProgress(g)}%`)).join(''),link('goals','Все')):'',
 night:pan('Итоги дня',summary(TODAY,TODAY),b('review','Подвести итоги'))}

 const fragment=document.createElement('template')
 fragment.innerHTML=original
 const root=fragment.content,hero=root.querySelector('.hero'),stats=root.querySelector('.stats'),columns=root.querySelector('.columns')
 hero.querySelector('.hero-panel-title').textContent=top?.name||(!db.tasks.length?'Добавь первую задачу':open.length?'На сегодня планов пока нет': 'Все задачи выполнены ✨')
 hero.querySelector('.hero-panel-label').insertAdjacentHTML('beforeend',' <button class="hero-habit-chip" data-luna="pin">✎ Выбрать</button>')
 hero.querySelectorAll('[data-toggle-habit]').forEach(el=>{el.dataset.luna='log';el.dataset.v=el.dataset.toggleHabit.split(':')[0];delete el.dataset.toggleHabit})
 hero.querySelector('.actions').insertAdjacentHTML('beforeend','<button class="btn btn-outline" data-luna="layout">Настроить</button>')
 const quick=hero.querySelector('.hero-quick-habits')
 if(pref('hidden',S().layout?[]:['work','goals','night']).includes('habits'))quick?.remove()
 let rhythm=columns.lastElementChild
 if(pref('play','yes')==='yes')rhythm.insertAdjacentHTML('beforeend','<div style="margin-top:18px">Уровень '+(1+Math.floor(xp/100))+' · '+xp+' XP'+dailyGame()+'</div>')
 const all=pref('layout',['focus','day','habits','work','goals','night']).filter(k=>!pref('hidden',S().layout?[]:['work','goals','night']).includes(k))
 if(root.lastElementChild?.querySelector('.business-tile')||root.lastElementChild?.querySelector('h3')?.textContent.trim()==='Мои направления')root.lastElementChild.remove();const first=columns.firstElementChild
 if(!today.length)first.querySelector('.empty')?.replaceChildren('На сегодня планов пока нет.')
 data.focus=hero.outerHTML+stats.outerHTML
 data.day=first.outerHTML
 data.habits=rhythm.outerHTML
 if(!all.includes('habits')&&pref('play','yes')==='yes')data.day+=dailyGame()
 if(all.join(',')==='focus,day,habits'){hero.querySelector('[data-luna=layout]')?.remove();return fragment.innerHTML+'<div class="actions">'+b('layout','Настроить')+b('quick','＋')+(!db.tasks.length?b('tour','Настроить пространство'):'')+'</div>'}
 const group=all.map(k=>k==='focus'?data[k]:'<div>'+data[k]+'</div>').join('')
 
 return '<div class="grid columns originalHome">'+group+'</div>'+'<div class="actions">'+b('layout','Настроить')+b('quick','＋')+(!db.tasks.length?b('tour','Настроить пространство'):'')+'</div>'

}
const stages=()=>pref('stages',['Запрос','Переговоры','В работе','Согласование','Завершён'])
const money=(x,c=S().displayCurrency)=>Number(x).toLocaleString(lang(),{maximumFractionDigits:2})+' '+esc(c)
const paid=o=>total(db.finance.filter(x=>x.receipt===o.id),x=>x.amount)
function client(id){
 const c=F('clients',id)||{}
 modal('Клиент',field('name','Имя',c.name,'text','required')+field('biz','Направление',c.biz,business())+field('contact','Контакты',c.contact)+field('social','Социальные сети',c.social)+field('source','Источник',c.source)+field('note','Заметки и история общения',c.note,'area'),()=>{
 if(!c.id){c.id=key();db.clients.push(c)}
 for(const k of ['name','biz','contact','social','source','note'])c[k]=val(k);contact=String(c.id)
 })
}
const amount=(id,t,v=0)=>field(id,t,v,'number','step="any" min="0" required')
function order(id,clientId){
 const o=F('orders',id)||{},c=F('clients',o.client||clientId)
 if(!db.clients.length){toast('Сначала создай клиента, затем добавь заказ');client();return}
 modal('Заказ',field('name','Услуга',o.name,'text','required')+field('client','Клиент',c?.id,opts('clients','Выбери клиента'),'required')+field('biz','Направление',o.biz||c?.biz,business())+field('stage','Этап',o.status,stages())+amount('price','Стоимость',o.amount)+amount('cost','Себестоимость',o.cost)+field('cur','Валюта',o.currency||S().displayCurrency,currencies)+field('deadline','Срок',o.deadline,'date')+field('note','Ссылки на файлы и комментарии',o.note,'area')+(!o.id?amount('deposit','Получено сейчас')+field('template','Шаблон','',opts('templates','Без шаблона'))+field('actions','Задачи по одной на строку','','area'):'')+field('file','Приложить файл до 1 МБ','','file'),async()=>{
 const file=$('#v-file').files[0];if(file?.size>1048576)throw Error('Файл больше 1 МБ')
 if((paid(o)&&o.currency!==val('cur'))||num('price')<paid(o)+num('deposit'))throw Error('Проверь валюту и сумму полученных оплат')
 const fresh=!o.id
 if(file)o.file={name:file.name,data:await readFile(file)}
 Object.assign(o,{id:o.id||key(),name:val('name'),client:val('client'),biz:val('biz'),status:val('stage'),amount:num('price'),cost:num('cost'),currency:val('cur'),deadline:val('deadline'),note:val('note'),date:o.date||TODAY})
 o.finished=o.status===stages().at(-1)?o.finished||TODAY:'';if(fresh){A('orders').push(o);log('order')
 const actions=val('actions')||F('templates',val('template'))?.body||''
 for(const x of actions.split('\n').filter(Boolean))task(x,o.deadline,{biz:o.biz,order:String(o.id)})
 if(num('deposit'))receipt(o,num('deposit'))}
 o.paid=paid(o)>=o.amount
 })
}
function receipt(o,amount){db.finance.unshift({id:key(),receipt:o.id,title:o.name,type:'Доход',amount,currency:o.currency,biz:o.biz,date:val('payday')||TODAY,scope:'business',category:'Заказы',wallet:val('paywallet')||'Основной'});o.paid=paid(o)>=o.amount;log('payment')}
function orderCard(o){
 const sum=paid(o),t=db.tasks.filter(t=>t.order==o.id)
 return `<article class="card vdeal" draggable="true" data-order="${o.id}"><small>${esc(F('clients',o.client)?.name)} · ${esc(o.status)} · ${dateFmt(o.deadline)}</small><h3>${esc(o.name)}</h3><p>${money(o.amount,o.currency)} · Прибыль ${money(o.amount-o.cost,o.currency)}</p><p>Получено ${money(sum,o.currency)} · Остаток ${money(o.amount-sum,o.currency)}</p><div class="vbar">${b('order','Изменить',o.id)}${sum<o.amount?b('pay','＋ Оплата',o.id,true):'✓'}${b('orderTask','＋ Задача',o.id)}</div><details><summary>Задачи ${t.filter(x=>x.done).length}/${t.length} · История</summary>${esc(o.note)}${o.file&&/^data:[a-z0-9.+-]+\/[a-z0-9.+-]+;base64,/i.test(o.file.data)?`<a download="${esc(o.file.name)}" href="${esc(o.file.data)}">Файл</a>`:''}${db.finance.filter(x=>x.receipt===o.id).map(x=>row(x.date,money(x.amount,x.currency))).join('')}${t.length?taskRows(t):''}</details></article>`
}
function crm(){
 const os=A('orders').filter(o=>!contact||contact==o.client),c=F('clients',contact)
 return title('Клиенты и заказы',b('client','＋ Клиент')+b('newOrder','＋ Заказ','',true))+`<div class="vbar">${b('template','＋ Шаблон')}${b('stages','Этапы')}${b('pipe',pipeline?'Список':'Доска')}${b('legacy','CRM 4 · старые сделки')}</div>`+field('contactFilter','История клиента',contact,opts('clients','Все клиенты'))+
 (c?pan(esc(c.name),`<p>${esc([c.contact,c.social,c.source,c.note].filter(Boolean).join(' · '))}</p>`+[...new Set(os.map(o=>o.currency))].map(k=>row('Всего заказов',money(total(os.filter(o=>o.currency===k),o=>o.amount),k))).join(''),b('client','Изменить',c.id)):'')+
 (!os.length?empty('Создай клиента и первый заказ. Можно применять шаблоны этапов.') :pipeline?`<div class="vpipe">${stages().map(stage=>`<div data-stage="${esc(stage)}"><h3>${esc(stage)}</h3>${os.filter(o=>o.status===stage).map(orderCard).join('')}</div>`).join('')}</div>`:os.sort((a,b)=>(a.deadline||'z').localeCompare(b.deadline||'z')).map(orderCard).join(''))
}
const categories=()=>scope==='personal'?['Продукты','Жильё','Транспорт','Отдых','Здоровье','Покупки','Зарплата','Другое']:['Заказы','Реклама','Производство','Доставка','Услуги','Налоги','Другое']
const scoped=x=>(x.scope==='personal'||x.biz==='Личное'?'personal':'business')===scope
const boxes=()=>[...new Set(['Основной',...A('accounts').filter(scoped).map(x=>x.name),...db.finance.filter(scoped).map(x=>x.wallet).filter(Boolean)])]
const accountField=(k='wallet')=>field(k,'Счёт',wallet,boxes())
function operation(type,id){
 const x=F('finance',id)||{}
 modal('Операция',field('name','Название',x.title,'text','required')+field('type','Тип',x.type||type,['Доход','Расход'])+amount('amount','Сумма',x.amount)+field('cur','Валюта',x.currency||S().displayCurrency,currencies)+field('when','Дата',x.date||(month&&month!==TODAY.slice(0,7)?month+'-01':TODAY),'date','required')+field('wallet','Счёт',x.wallet||wallet,boxes())+field('category','Категория',x.category||cat,'text','list="cats" required')+`<datalist id="cats">${categories().map(s=>`<option>${s}</option>`).join('')}</datalist>`+(scope==='business'?field('biz','Направление',x.biz||bizFilter,business()):'')+field('repeat','Повтор',x.repeat,repeats)+`<label class="full" id="oblig"><input type="checkbox" id="mandatory" ${x.essential?'checked':''}> Обязательный расход · жильё, связь, платежи по долгам</label>`,()=>{
 if(!num('amount'))throw Error('Укажи сумму')
 if(!x.id)db.finance.unshift(x)
 month=val('when').slice(0,7);Object.assign(x,{essential:val('type')==='Расход'&&$('#mandatory').checked,id:x.id||key(),title:val('name'),scope,type:val('type'),amount:num('amount'),currency:val('cur'),date:val('when'),wallet:val('wallet'),category:val('category'),biz:val('biz')||'Личное',repeat:val('repeat')});log('transaction')
 });$('#v-type').onchange=()=>$('#oblig').hidden=val('type')!=='Расход';$('#v-type').onchange()
}

const personalMonth=()=>month||TODAY.slice(0,7)
function monthPlan(){
 const m=personalMonth(),p=S().monthPlans?.[m]||{}
 modal('Бюджет на месяц',`<p class="full">Укажи суммы в ${esc(S().displayCurrency)}. Эти ориентиры не создают операции.</p>`+amount('expected','Ожидаемый доход',p.expected)+amount('must','Обязательные расходы',p.must)+amount('reserve','Хочу отложить',p.reserve)+`<div class="full notice" id="balanceExample"></div>`,()=>{
 if(!num('expected'))throw Error('Укажи ожидаемый доход')
 S().monthPlans??={};S().monthPlans[m]={expected:num('expected'),must:num('must'),reserve:num('reserve'),currency:S().displayCurrency}
 })
 const show=()=>{let free=num('expected')-num('must')-num('reserve');$('#balanceExample').textContent=(free<0?'План превышает доход на ':'На остальные покупки останется ')+money(Math.abs(free))}
 $('#vform').oninput=show;show()
}
function personal(html){
 scope='personal'
 const m=personalMonth(),cur=S().displayCurrency,all=db.finance.filter(scoped),records=all.filter(x=>x.date?.slice(0,7)===m),actual=records.filter(x=>x.date<=TODAY),expenses=actual.filter(x=>x.type==='Расход'),planMonth=S().monthPlans?.[m],rates=S().ratesToUSD
 const ready=c=>c===cur||Boolean(rates[c]>0&&rates[cur]>0)
 const valid=records.every(x=>ready(x.currency||'USD'))&&(!planMonth||ready(planMonth.currency))
 const cv=(n,c)=>c===cur?+n:convertMoney(n,c,cur),value=x=>cv(x.amount,x.currency||'USD')
 const earned=total(actual.filter(x=>x.type==='Доход'),value),spent=total(expenses,value),fixed=total(expenses.filter(x=>x.essential),value),other=spent-fixed
 const expected=planMonth?cv(planMonth.expected,planMonth.currency):earned,obligation=planMonth?cv(planMonth.must,planMonth.currency):0,reserve=planMonth?cv(planMonth.reserve,planMonth.currency):0
 const left=expected-Math.max(obligation,fixed)-reserve-other
 const end=new Date(Number(m.slice(0,4)),Number(m.slice(-2)),0).getDate(),remaining=m===TODAY.slice(0,7)?end-Number(TODAY.slice(-2))+1:m>TODAY.slice(0,7)?end:0
 const names=[...new Set(expenses.map(x=>x.category||'Другое'))]
 const budgets=A('plans').filter(p=>scoped(p)&&p.kind==='budget'&&p.month===m)
 const byCat=[...new Set([...names,...budgets.map(x=>x.name)])].map(name=>({name,sum:total(expenses.filter(x=>(x.category||'Другое')===name),value),limit:budgets.find(x=>x.name===name)})).sort((a,b)=>b.sum-a.sum)
 const bar=(a,z)=>`<div class="progress"><span style="width:${Math.min(100,z?100*a/z:0)}%;${a>z?'background:#bb6552':''}"></span></div>`
 const plans=A('plans').filter(p=>scoped(p)&&p.kind!=='budget')
 const actions=p=>b('planEdit','Изменить',p.id)+b('removePlan','×',p.id)
 const heading=at(m+'-01').toLocaleDateString(lang(),{month:'long',year:'numeric'})
 const tip=!actual.length?'Внеси доходы и расходы. План месяца поможет распределить деньги до первой покупки.':earned<spent?'Расходы выше поступлений на '+money(spent-earned)+'. Проверь, какие траты можно перенести.':!planMonth?'Задай сумму, которую хочешь отложить. Она вычтется из лимита на покупки.':left<0?'Перерасход по плану '+money(-left)+'. Проверь лимиты категорий и обязательные платежи.':earned<expected?'Часть запланированного дохода ещё не поступила. Ориентируйся и на фактический остаток.':'Деньги на обязательные расходы и накопления уже исключены из лимита на покупки.'
 return html.slice(0,html.indexOf('<div class="grid stats">'))+
 `<div class="toolbar"><div class="vbar">${b('monthShift','‹','-1')}<strong style="text-transform:capitalize">${esc(heading)}</strong>${b('monthShift','›','1')}</div>${b('monthPlan',planMonth?'Изменить бюджет':'Составить бюджет')}${b('income','＋ Доход')}${b('expense','＋ Расход','',true)}</div>`+
 (!valid?pan('Проверь курсы валют','Для расчёта бюджета нужны курсы всех валют месяца.',b('rates','Курсы')):`<div class="grid stats">${stat('Поступило',money(earned),'Фактически','')}${stat('Потрачено',money(spent),'За выбранный месяц','accent-strawberry')}${stat('Разница',money(earned-spent),'Доходы минус расходы','accent-lightblue')}${stat('На день',remaining&&planMonth?money(Math.floor(Math.max(0,left)/remaining)):'—',remaining?'По плану до конца месяца':'Месяц завершён','accent-coffee')}</div><div class="grid columns">`+
 pan('Бюджет месяца',planMonth?row('План доходов',money(expected))+row('Обязательные расходы',money(fixed)+' из '+money(obligation))+row('План накоплений',money(reserve))+row('Остальные покупки',money(other))+row('<b>Осталось на покупки</b>',`<b>${money(left)}</b>`)+`<small>Из дохода по плану вычитаются накопления, остальные покупки и большая из двух сумм обязательных расходов — план или факт.</small>`:'Начни с трёх сумм — ожидаемого дохода, обязательных расходов и цели накоплений.')+
 pan('Что показывают цифры',`<p>${esc(tip)}</p>`+(earned?`<p>Доля расходов в доходах — <b>${Math.round(spent/earned*100)}%</b>.</p>`:'')+(names.length?`<p>Больше всего ушло на категорию «${esc(byCat[0].name)}» — ${money(byCat[0].sum)}.</p>`:''))+'</div>'+
 pan('Куда уходят деньги',byCat.map(({name,sum,limit})=>{const z=limit&&ready(limit.currency)?cv(limit.amount,limit.currency):0;return row(`<b>${esc(name)}</b> · ${money(sum)}${z?' из '+money(z)+(sum>z?' · превышение '+money(sum-z):''):''}${bar(sum,z||spent)}`,limit?actions(limit):`${spent?Math.round(sum/spent*100):0}%`)}).join('')||'Здесь появятся расходы по категориям.',b('budget','＋ Лимит')))+
 pan('Накопления и долги',plans.map(p=>row(`${esc(p.name)} · ${p.kind==='debt'?'Погашено':'Накоплено'} ${money(p.current,p.currency)} из ${money(p.amount,p.currency)} ${p.until?'· '+dateFmt(p.until):''}${bar(p.current,p.amount)}`,actions(p))).join('')||'Отмечай, сколько уже удалось отложить или погасить.',`<div class="vbar">${b('fund','＋ Цель')}${b('debt','＋ Долг')}</div>`)+
 pan('История операций',records.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(x=>row(`<b>${esc(x.title)}</b><br><small>${dateFmt(x.date)} · ${esc(x.category||'Другое')}${x.essential?' · Обязательное':''}${x.date>TODAY?' · План':''}</small>`,(x.type==='Доход'?'+':'−')+money(x.amount,x.currency)+b('op','✎',x.id)+b('removeOp','×',x.id))).join('')||'За этот месяц операций нет.')+
 `<details class="filters"><summary>Счета и регулярные платежи</summary>${balances(all)}${b('account','＋ Счёт')}${b('csv','CSV')}${all.filter(x=>x.repeat&&!x.spawn&&x.date<=TODAY).map(x=>row(esc(x.title)+' · '+dateFmt(next(x.date,x.repeat)),b('recur','Записать следующий',x.id))).join('')}</details>`
}


function plan(kind,id){
 const p=F('plans',id)||{},label={budget:'Бюджет',fund:'Накопления',debt:'Долг'}[kind]
 modal(label,field('name',kind==='budget'?'Категория расходов':'Название',p.name||cat,'text','required list="cats"')+`<datalist id="cats">${categories().map(s=>`<option>${s}</option>`).join('')}</datalist>`+amount('amount','План · '+S().displayCurrency,p.amount)+(kind==='budget'?field('period','Месяц',p.month||month||TODAY.slice(0,7),'month','required'):amount('current',kind==='debt'?'Погашено':'Накоплено',p.current)+field('until','Срок',p.until,'date')+field('goal','Связать с числовой целью',p.goal,[['','—'],...db.goals.filter(g=>g.mode==='numeric').map(g=>[g.id,g.name])])),()=>{
 if(!num('amount'))throw Error('Укажи сумму')
 if(kind==='budget'&&A('plans').some(x=>x!==p&&scoped(x)&&x.kind==='budget'&&x.name===val('name')&&x.month===val('period')))throw Error('Лимит уже задан. Измени его в списке категорий.');if(kind==='budget')month=val('period');if(!p.id)A('plans').push(p)
 Object.assign(p,{kind,label,id:p.id||key(),scope,currency:S().displayCurrency,amount:num('amount'),current:num('current'),name:val('name'),month:val('period'),until:val('until'),goal:val('goal')})
 const g=F('goals',p.goal);if(g)g.current=p.current
 })
}
function habit(id){
 const h=F('habits',id)||{}
 modal('Привычка',field('name','Название',h.name,'text','required')+field('kind','Цель',h.kind,[['up','Не меньше'],['down','Не больше']])+amount('target','Цель на день',h.target??1)+field('unit','Единица',h.unit||'раз')+field('freq','Дней в неделю',h.freq||7,'number','min="1" max="7" required')+`<div class="full">Или выбери конкретные дни${checks('weekday',['Пн','Вт','Ср','Чт','Пт','Сб','Вс'],h.weekdays||[])}</div>`+field('vacation','Пауза до',h.vacation,'date'),()=>{
 if(!h.id)db.habits.push(h)
 Object.assign(h,{id:h.id||key(),name:val('name'),logs:h.logs||[],kind:val('kind'),unit:val('unit'),target:num('target'),freq:num('freq'),weekdays:checked('weekday'),vacation:val('vacation'),date:h.date||TODAY})
 })
}
function logHabit(id,d=TODAY){
 const h=F('habits',id)
 modal(esc(h.name),field('when','Дата',d,'date',`required max="${TODAY}"`)+amount('count',h.unit||'Раз',h.values?.[d]??h.target??1)+b('clearHabit','Снять отметку',id),()=>{
 const date=val('when');h.values??={};h.values[date]=num('count');h.logs=h.logs.filter(x=>x!==date)
 if(h.kind==='down'?num('count')<=h.target:num('count')>=(h.target??1)){h.logs.push(date);points('habit'+id+date,5)}log('habit')
 })
}
function habitStats(h){
 const year=TODAY.slice(0,4),dates=days(year+'-01-01',366).filter(d=>d.startsWith(year)&&d<=TODAY)
 const freq=h.weekdays?.length||h.freq||parseInt(h.frequency)||7
 const relevant=d=>!h.weekdays?.length||h.weekdays.includes(String((at(d).getDay()+6)%7))
 const score=d=>days(week(d),7).filter(x=>relevant(x)&&h.logs.includes(x)).length
 let streak=0;for(let d=score(TODAY)>=freq?TODAY:moveDate(TODAY,-7);streak<520&&score(d)>=freq;d=moveDate(d,-7))streak++
 return pan(esc(h.name),`<p>${h.vacation>TODAY?'Пауза до '+h.vacation+' · ':''}${h.kind==='down'?'≤':'≥'} ${h.target??1} ${esc(h.unit||'раз')} · Неделя ${score(TODAY)}/${freq} · Серия ${streak} нед.</p><div class="vbar">${days(moveDate(TODAY,-6),7).map(d=>b('habitDay',d.slice(-2)+(h.logs.includes(d)?' ✓':''),h.id+'|'+d,h.logs.includes(d))).join('')}</div><details><summary>Месяц · ${h.logs.filter(d=>d.startsWith(TODAY.slice(0,7))).length} / Год · ${h.logs.filter(d=>d.startsWith(year)).length}</summary><div class="vheat">${dates.map(d=>`<button title="${d} · ${esc(h.values?.[d]??'')}" data-luna="habitDay" data-v="${h.id}|${d}" class="${h.logs.includes(d)?'lit':relevant(d)?'':'rest'}"></button>`).join('')}</div></details>`)
}
function summary(start,end){
 const within=d=>d>=start&&d<=end
 return `Задачи · ${db.tasks.filter(t=>t.done&&within(t.completedOn)).length}　 Привычки · ${total(db.habits,h=>h.logs.filter(within).length)}　 Цели · ${db.goals.filter(g=>g.done&&within(g.achieved)).length}　 Заказы · ${A('orders').filter(o=>within(o.finished)).length}`
}
const questions=['Что получилось?','Чем горжусь?','Что отняло силы?','Что изменить завтра?','За что благодарна?']
function review(){
 modal('Итоги дня',field('mood','Настроение','🙂',['🤩','🙂','😐','😔','😣'])+questions.map((q,i)=>field('a'+i,q,'','area')).join('')+photoEditor(''),async()=>{
 const item={date:TODAY,id:key(),mood:val('mood'),answers:questions.map((_,i)=>val('a'+i)),summary:summary(TODAY,TODAY)}
 item.photo=await photoGetter();db.reflections.unshift(item);points('day'+TODAY,10);log('review')
 });const photoGetter=bindPhoto('',900)
}
function diary(){
 const start=({day:TODAY,week:week(TODAY),month:TODAY.slice(0,7)+'-01',year:TODAY.slice(0,4)+'-01-01'})[period]
 const result=summary(start,TODAY)
 return buttons('period',[['day','День'],['week','Неделя'],['month','Месяц'],['year','Год']],period)+`<div class="card vfocal"><small>${start} — ${TODAY}</small><h2>${period==='year'?'MY SPACE · Мой год':'Мой прогресс'}</h2>${result}<div class="vbar">${b('publish', 'Поделиться',result)}${b('card','Скачать карточку',result)}</div></div>`+pan('Календарь настроения',days(TODAY.slice(0,7)+'-01',31).filter(d=>d<=TODAY).map(d=>b('focusDay',d.slice(-2)+(db.reflections.find(x=>x.date===d)?.mood||''),d,d===focusDay)).join('')+b('focusDay','Все'))+(focusDay?db.reflections.filter(r=>r.date===focusDay):[]).map(r=>pan(esc(r.date)+' '+esc(r.mood),photoMarkup(r.photo)+(r.answers||[]).map((x,i)=>x?`<p><small>${r.mood?questions[i]:''}</small><br>${esc(x)}</p>`:'').join(''),`<button class="delete" data-delete="reflections" data-id="${r.id}">×</button>`)).join('')
}
function goalTools(g){
 return `<div class="vbar">${b('goalTask','＋ Задача',g.id)}${b('pause',g.paused?'Продолжить':'Пауза',g.id)}${b('journal','Дневник',g.id)}${b('publish','Поделиться',g.name+' · '+goalProgress(g)+'%')}</div><small>${esc(g.horizon)} · ${esc(g.why)}</small><details><summary>История прогресса</summary>${(g.history||[]).slice().reverse().map(x=>row(esc(x.date)+' '+esc(x.note)+photoMarkup(x.photo),x.p+'%')).join('')}</details>`
}
function convertWish(id){
 const w=F('vision',id)
 modal('Превратить в цель',field('why','Почему это важно?',w.description,'area')+field('deadline','Срок','','date')+amount('cost','Стоимость · 0 для цели по шагам')+amount('saved','Уже накоплено')+amount('monthly','Ежемесячный взнос')+field('actions','Первые действия по одному на строку','','area'),()=>{
 const g={id:key(),name:w.name,photo:w.photo,why:val('why'),mode:num('cost')?'numeric':'steps',target:num('cost'),current:num('saved'),start:0,deadline:val('deadline'),date:TODAY,category:w.category,steps:[],unit:S().displayCurrency}
 db.goals.unshift(g);w.goalId=String(g.id)
 if(g.target)A('plans').push({id:key(),kind:'fund',label:'Накопления · '+num('monthly')+'/мес',amount:g.target,current:g.current,goal:String(g.id),scope:'personal',currency:g.unit,name:g.name,until:g.deadline})
 for(const s of val('actions').split('\n').filter(Boolean))task(s,'',{goal:String(g.id)});log('goal');page='goals'
 })
}
function checks(k,items,values){return `<div class="vbar">${items.map((x,i)=>{const [v,t]=Array.isArray(x)?x:[String(i),x];return `<label><input type="checkbox" name="${k}" value="${esc(v)}" ${values.includes(v)?'checked':''}> ${esc(t)}</label>`}).join('')}</div>`}
const checked=k=>Array.from(document.querySelectorAll(`input[name="${k}"]:checked`),x=>x.value)
const pages={home:'Сегодня',planner:'Планы',calendar:'Календарь',goals:'Цели',vision:'Карта желаний',habits:'Привычки',notes:'Заметки',reflection:'Итоги дня',crm:'Клиенты',projects:'Проекты',finance:'Финансы',feed:'Лента',profile:'Профиль',people:'Люди',settings:'Настройки'}
const zones=()=>['UTC',...Intl.supportedValuesOf('timeZone')]
function tour(step=0){
 S().tourInProgress=true;onboard=step
 const steps=['Давай познакомимся','Что для тебя важно?','Чем ты занимаешься?','Твоё пространство','Первый шаг']
 const selectable=Object.entries(pages).filter(([k])=>!['settings','home'].includes(k))
 const body=[
 field('nick','Как тебя называть?',S().nick||currentUser.user_metadata?.ms_name)+field('lang','Язык',lang(),Object.entries(languages))+field('zone','Часовой пояс',S().zone||Intl.DateTimeFormat().resolvedOptions().timeZone,zones()),
 checks('needs',['Порядок в делах','Спорт','Бизнес','Финансы','Цели','Привычки','Единомышленники','Изменения'],[]),
 field('job','Занятие',S().job,['Учусь','Работаю по найму','Работаю на себя','Развиваю бизнес','Веду проекты','Ищу себя']),
 field('theme','Тема',S().theme,THEMES.map(t=>t.slice(0,2)))+field('currency','Валюта',S().displayCurrency,currencies)+`<div class="full">Разделы меню${checks('sections',selectable,selectable.map(x=>x[0]).filter(k=>!pref('omit',[]).includes(k)))}</div>`,
 field('first','Первая цель')+field('three','До трёх задач на сегодня','','area')+field('habit','Одна привычка')+`<label><input id="metricsConsent" type="checkbox"> Вести личную статистику использования без текста записей</label>`]
 modal(`${step+1} / 5 · ${steps[step]}`,`<progress max="5" value="${step+1}"></progress>${body[step]}${b('skip','Пропустить')}${b('finish','Завершить знакомство')}`,()=>{
 if(step===0)Object.assign(S(),{nick:val('nick'),lang:val('lang'),zone:val('zone')})
 if(step===1)S().needs=checked('needs')
 if(step===2){S().job=val('job');if(!S().nav2&&S().needs?.includes('2'))S().nav2='crm'}
 if(step===3){Object.assign(S(),{theme:val('theme'),displayCurrency:val('currency'),omit:selectable.map(x=>x[0]).filter(k=>!checked('sections').includes(k))});applyPreferences()}
 if(step===4){
 S().metrics=$('#metricsConsent').checked;if(S().metrics){log('registration');log('visit')}
 if(val('first')){db.goals.push({id:key(),name:val('first'),date:TODAY,mode:'steps',steps:[]});log('goal')}
 for(const s of val('three').split('\n').filter(Boolean).slice(0,3))task(s,TODAY)
 if(val('habit'))db.habits.push({id:key(),name:val('habit'),logs:[],freq:7,target:1})
 }
 advance()
 },step===4?'Начать':'Далее')
}
function advance(end=false){if(end||onboard===4){S().tour=true;S().tourInProgress=false;log('onboarding');closeModal();save();render();toast('Пространство готово!',true)}else{save();tour(onboard+1)}}


function extras(){
 const os=[...A('orders'),...db.clients].filter(x=>x.deadline&&(!calBiz||x.biz===calBiz)).map(o=>({date:o.deadline,name:'◆ '+o.name,id:o.id,kind:A('orders').includes(o)?'order':'crmEntry',done:isClosedClient(o)}))
 return [...os,...db.goals.filter(g=>g.deadline&&!g.paused).map(g=>({date:g.deadline,name:'◎ '+g.name,id:g.id,kind:'goals',done:g.done})),...db.goals.filter(g=>!g.paused).flatMap(g=>(g.steps||[]).filter(s=>s.date&&!s.taskId).map(s=>({date:s.date,name:s.name,id:g.id,kind:'goals',done:s.done})))]
}
const filtered=t=>!calBiz||t.biz===calBiz
function workload(d){
 const ts=db.tasks.filter(t=>t.date===d&&filtered(t)),mins=total(ts.filter(t=>t.time),t=>t.endTime?minutes(t.endTime)-minutes(t.time):Number(pref('duration',60))),untimed=ts.filter(t=>!t.time).length+extras().filter(x=>x.date===d).length
 const max=Math.max(1,(Number(pref('endHour',18))-Number(pref('startHour',7)))*60)
 return {mins,untimed,max,p:Math.min(100,mins/max*100)}
}
function cal(){return studioCalendar()}
function download(name,text,mime='text/plain'){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:mime}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function ics(){
 const stamp=d=>d.replaceAll('-',''),now=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
 download('myspace.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MY SPACE//Calendar//RU',...db.tasks.filter(t=>t.date).flatMap(t=>['BEGIN:VEVENT','UID:'+t.id+'@lunora','DTSTAMP:'+now,'SUMMARY:'+t.name.replace(/[\\;,]/g,'\\$&').replace(/\r?\n/g,'\\n'),t.time?'DTSTART:'+stamp(t.date)+'T'+t.time.replace(':','')+'00':'DTSTART;VALUE=DATE:'+stamp(t.date),t.time?'DURATION:PT'+(t.endTime?minutes(t.endTime)-minutes(t.time):pref('duration',60))+'M':'DURATION:P1D','END:VEVENT']),'END:VCALENDAR',''].join('\r\n'),'text/calendar')
}
function wire(){
 const cap=$('#capture');if(cap)cap.onsubmit=e=>{e.preventDefault();let name=$('#captureName').value.trim();if(name){task(name);query='';tab='inbox';taskStatusFilter='';taskBizFilter='';save();render()}}
 if($('#v-search'))$('#v-search').oninput=e=>{query=e.target.value;$('#vlist').innerHTML=list();dragUI()}
 if(page==='calendar'){
 const c=$('.diary');if(c)c.querySelectorAll('.column').forEach(el=>{
 el.querySelectorAll('[data-ux=slot]').forEach((x,i)=>x.classList.toggle('offhour',i<Number(pref('startHour',7))||i>=Number(pref('endHour',18))||!pref('working',['0','1','2','3','4']).includes(String((at(el.dataset.date).getDay()+6)%7))))
 el.querySelectorAll('.appt').forEach(el=>{
 const t=F('tasks',el.dataset.editTask);if(!t)return;el.style.setProperty('--paint',S().colors?.[t.biz]||tone(t));const handle=document.createElement('i');handle.className='resizeTask';el.append(handle)
 handle.onpointerdown=e=>{e.stopPropagation();e.preventDefault();handle.setPointerCapture(e.pointerId);el.draggable=false
 const origin=e.clientY,h=el.offsetHeight
 handle.onpointermove=e=>{el.style.height=Math.max(18,h+e.clientY-origin)+'px'}
 handle.onpointerup=()=>{handle.onpointermove=null;t.endTime=clock(Math.min(1439,minutes(t.time)+Math.max(15,Math.round(el.offsetHeight/18)*15)));save();render()}
 }
 handle.onclick=e=>e.stopPropagation()
 })
 })
 }
 dragUI()
 const nav=$('.ms-bottom-nav');if(nav)nav.innerHTML=['home',pref('nav1','calendar'),'quick',pref('nav2','feed'),'space'].map(k=>`<button ${['quick','space'].includes(k)?`data-luna="${k}"`:`data-page="${k}"`}><span>${({home:'⌂',calendar:'▦',quick:'＋',feed:'◈',space:'☷',finance:'$',crm:'◇'})[k]||'◎'}</span><small>${esc(pages[k]||({quick:'Создать',space:'Разделы'})[k])}</small></button>`).join('')
 document.querySelectorAll('.sidebar .nav').forEach(el=>el.hidden=pref('omit',[]).includes(el.dataset.page))
 feedDialogs()
 if(page!==previous){log('visit');previous=page;if(S().metrics&&workspaceReady&&!S().lastVisit||S().metrics&&S().lastVisit!==TODAY){S().lastVisit=TODAY;save()}}
}
let previous=''
function dragUI(){
 document.querySelectorAll('.task,.appt,[data-order]').forEach(el=>{
 const id=el.dataset.editTask||el.querySelector('[data-edit-task]')?.dataset.editTask
 if(!id&&!el.dataset.order)return;el.draggable=true
 el.ondragstart=e=>{drag={id,order:el.dataset.order};e.dataTransfer.setData('text/plain',id||el.dataset.order)}
 el.ondragend=()=>drag=null
 })
 document.querySelectorAll('.column,.task,[data-stage]').forEach(el=>{
 el.ondragover=e=>{if(drag)e.preventDefault()}
 el.ondrop=e=>{if(!drag)return;e.preventDefault()
 if(drag.order&&el.dataset.stage){const o=F('orders',drag.order);o.status=el.dataset.stage;o.finished=o.status===stages().at(-1)?TODAY:''}
 const t=F('tasks',drag.id)
 if(t&&el.dataset.date){let start=Math.min(1425,Math.max(0,Math.round((e.clientY-el.getBoundingClientRect().top)/18)*15)),len=t.endTime?minutes(t.endTime)-minutes(t.time):Number(pref('duration',60));t.date=el.dataset.date;t.time=clock(start);t.endTime=clock(Math.min(1439,start+len))}
 else if(t&&el.classList.contains('task')){const target=F('tasks',el.querySelector('[data-edit-task]')?.dataset.editTask);if(target&&t!==target){db.tasks.splice(db.tasks.indexOf(t),1);db.tasks.splice(db.tasks.indexOf(target),0,t)}}
 drag=null;save();render()}
 })
}
function quick(){
 openModal('Создать',`<div class="vform">${[['new','Добавить задачу'],['event','Событие'],['note','Заметка'],['client','Клиент'],['income','Доход'],['expense','Расход'],['newGoal','Цель'],['wish','Желание'],['publish','Публикация'],['habit','Привычка']].map(([a,t])=>b(a,t)).join('')}</div>`)
}
function settingsExtra(){
 const panel=(k,t,body)=>`<section data-setting-panel="${k}" class="card vcard"><h3>${t}</h3>${body}</section>`
 const options=Object.entries(pages).filter(x=>!['settings','home'].includes(x[0]))
 return panel('region','Язык и регион',b('region','Язык, часовой пояс и валюта')+b('tour','Повторить знакомство'))+
 panel('appearance','Пространство',b('layout','Вид и порядок блоков')+b('nav','Навигация'))+
 panel('planner','Рабочая неделя',b('hours','Часы и цвета')+b('ics','Экспорт .ics')+b('importIcs','Импорт .ics'))+
 panel('alerts','Игровой режим и напоминания',b('prefs','Настроить')+b('notify','Разрешить уведомления')+'<p>Напоминания работают при открытом приложении. Для фоновых сигналов используй календарь устройства.</p>')+
 panel('data','Статистика',b('metrics','Моя активность')+b('restore','Импорт JSON'))+
 panel('account','Безопасность',b('mfa','Двухэтапный вход')+b('sessions','Текущий сеанс'))+
 panel('privacy','Заблокированные',b('blocks','Управлять блокировками'))+
 panel('help','MY SPACE · 5 beta',b('support','Ошибка или предложение')+b('about','Данные и правила'))
}
function reminder(){
 if(!workspaceReady||!currentUser)return
 const today=localDate(),now=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:S().zone||undefined}).format(new Date())
 const due=db.tasks.filter(t=>!t.done&&t.time&&t.remind!==''&&t.remind!=null&&[today,moveDate(today,1)].includes(t.date)&&minutes(t.time)+(t.date===today?0:1440)-Number(t.remind)===minutes(now))
 if(due.length&&lastNotif!==today+now){lastNotif=today+now;const msg=due.map(t=>t.time+' '+t.name).join(' · ');toast(msg);if(window.Notification?.permission==='granted'&&pref('desktop','no')==='yes')try{new Notification('MY SPACE',{body:msg})}catch{}}
}
setInterval(reminder,20000)


const horizons=['Месяц','Квартал','Год','Долгосрочная','Краткосрочная']
const formats=['Достижение','Цель','Прогресс','Мой день','Итоги месяца','До и после','Вдохновение','Вопрос','Совет','Челлендж']
const groups=['Бизнес','Фриланс','Финансы','Языки','Переезд','Спорт','Творчество','Обучение','Путешествия','Саморазвитие']
const newFields={handle:'Никнейм',city:'Город',country:'Страна',spoken:'Языки общения',website:'Ссылки',occupation:'Профессия'}
let profileData={},profileStatsMap={},blocked=[],selectedFormat='Достижение'
function extendedFields(p){
 if(!Object.hasOwn(p,'handle'))return ''
 return Object.entries(newFields).map(([k,t])=>`<div class="full">${field(k,t,k==='handle'?p.handle:profileData[k]?.value||'')}${k==='handle'?'':field(k+'aud','Кто видит',profileData[k]?.audience||'private',[['private','Только я'],['followers','Подписчики'],['community','Моё сообщество']])}</div>`).join('')
}
function handle(row){if($('#v-handle')){row.handle=val('handle').toLowerCase()||null;if(row.handle&&!/^[a-z0-9_]{3,30}$/.test(row.handle))throw Error('Никнейм · 3–30 символов a–z, 0–9 или _')}}
async function saveFields(uid){
 if(!$('#v-handle'))return
 const values=Object.keys(newFields).filter(k=>k!=='handle').map(k=>({owner:uid,field:k,value:val(k),audience:val(k+'aud')}))
 const r=await supabaseClient.from('lunora_fields').upsert(values,{onConflict:'owner,field'});if(r.error)throw r.error
}
async function socialInfo(id,own){
 const [data,stats]=await Promise.all([supabaseClient.from('lunora_fields').select('*').eq('owner',id),supabaseClient.rpc('lunora_counts',{person:id})])
 const fields=Object.fromEntries((data.data||[]).map(x=>[x.field,x]))
 if(own&&currentUser?.id===id){profileData=fields;profileStatsMap=stats.data||{};const r=await supabaseClient.from('lunora_blocks').select('target').eq('actor',id);if(currentUser?.id===id)blocked=(r.data||[]).map(x=>x.target)}
 return info(fields,stats.data||{})
}
function info(fields,stats){return `<div class="vbar"><b>Подписчики · ${stats.followers??'—'}</b><b>Подписки · ${stats.following??'—'}</b></div>`+Object.entries(fields).filter(([k,x])=>x.value).map(([k,x])=>row(esc(newFields[k]||k),esc(x.value))).join('')}
function postMeta(post){
 const m=post.body?.match(/^\[([^\]\n]+) · ([^\]\n]+)\]/)
 return {format:m?.[1]||post.kind,group:m?.[2]||''}
}
function rank(p){
 const tokens=[socialProfile?.interests,socialProfile?.learning,socialProfile?.focus_now,socialProfile?.specialty,...Object.values(profileData).map(f=>f.value)].join(' ').toLowerCase().split(/[^\p{L}]+/u).filter(w=>w.length>3)
 const text=[p.body,p.author?.interests,p.author?.learning,p.author?.specialty,p.author?.focus_now].join(' ').toLowerCase()
 return tokens.filter(w=>text.includes(w)).length+(mine('follow',p.author_id)?2:0)
}
function orderFeed(posts){
 return posts.filter(p=>!blocked.includes(p.author_id)&&(!topicGroup||mode!=='groups'||postMeta(p).group===topicGroup)).sort((a,b)=>mode==='all'&&!ranking&&pref('sortFeed','new')==='new'?rank(b)-rank(a):0)
}
function profileHead(p,own){
 return `<div class="vbar">${p.handle?'@'+esc(p.handle):''}${b('copyProfile','Ссылка на профиль',p.id||currentUser.id)}${own?b('saved','Сохранённое'):b('block','Заблокировать',p.id)}</div>`+(own?info(profileData,profileStatsMap):`<div id="visitorInfo"></div>`)
}
function composer(){return `<div class="vform">${field('format','Формат',selectedFormat,formats)}${field('group','Сообщество','',groups)}</div>`}
function postBody(body){return `[${val('format')} · ${val('group')}]\n`+body}
function share(text){
 closeModal();draftText=text;selectedFormat=text.includes('%')?'Прогресс':'Достижение';go('feed')
 setTimeout(()=>{if($('.composer'))$('.composer').open=true},20)
}
async function mfa(){
 const api=supabaseClient.auth.mfa,r=await api.listFactors();if(r.error)throw r.error
 const verified=r.data.totp.find(x=>x.status==='verified')
 if(verified){modal('Приложение-аутентификатор','Отключить второй фактор?',async()=>{const x=await api.unenroll({factorId:verified.id});if(x.error)throw x.error},'Отключить');return}
 const data=await api.enroll({factorType:'totp',friendlyName:'MY SPACE '+Date.now()});if(data.error)throw data.error
 modal('Двухэтапный вход',`<img width="190" src="${esc(data.data.totp.qr_code)}" alt="QR">${field('otp','Код из приложения')}`,async()=>{const z=await api.challengeAndVerify({factorId:data.data.id,code:val('otp')});if(z.error)throw z.error})
}
async function verify(){
 const api=supabaseClient.auth.mfa
 if(!api)return true
 const r=await api.getAuthenticatorAssuranceLevel()
 if(r.error)return false
 if(r.data.nextLevel==='aal2'&&r.data.currentLevel!=='aal2'){
 const f=await api.listFactors(),code=prompt('Код из приложения-аутентификатора')
 if(!code||!f.data?.totp?.length)return false
 const z=await api.challengeAndVerify({factorId:f.data.totp[0].id,code});if(z.error){alert('Не удалось подтвердить вход');return false}}
 return true
}
async function rates(){
 modal('Единиц за 1 USD',field('currency','Валюта отчётов',S().displayCurrency,currencies)+b('autoRates','Получить актуальные курсы')+currencies.slice(1).map(c=>field(c,c,S().ratesToUSD[c]||'','number','min="0.000001" step="any"')).join(''),()=>{
 for(const c of currencies.slice(1))if(num(c))S().ratesToUSD[c]=num(c)
 S().displayCurrency=val('currency')
 })
}
function layout(){
 const order=pref('layout',['focus','day','habits','work','goals','night'])
 modal('Главная',`<div class="full" id="orderList">${order.map(k=>`<div class="vrow" data-key="${k}"><label><input type="checkbox" ${pref('hidden',S().layout?[]:['work','goals','night']).includes(k)?'':'checked'}> ${blocks[k]}</label>${b('up','↑')}${b('down','↓')}</div>`).join('')}</div><div class="full">Цели на главной${checks('stars',db.goals.map(g=>[String(g.id),g.name]),S().starGoals||[])}</div>`,()=>{
 const xs=Array.from($('#orderList').children);S().layout=xs.map(x=>x.dataset.key);S().hidden=xs.filter(x=>!x.querySelector('input').checked).map(x=>x.dataset.key);S().starGoals=checked('stars').slice(0,3)
 })
}
function settingsActions(k,id){
 const options=Object.entries(pages).filter(x=>!['settings','home'].includes(x[0])),yn=[['yes','Да'],['no','Нет']]
 switch(k){
 case 'region':modal('Язык и регион',field('lang','Язык',lang(),Object.entries(languages))+field('zone','Часовой пояс',S().zone||Intl.DateTimeFormat().resolvedOptions().timeZone,zones())+field('currency','Валюта',S().displayCurrency,currencies)+field('dateFormat','Формат даты',S().dateFormat,['local','DD.MM.YYYY','MM/DD/YYYY','YYYY-MM-DD']),()=>{Object.assign(S(),{lang:val('lang'),zone:val('zone'),displayCurrency:val('currency'),dateFormat:val('dateFormat')});localStorage.setItem('lunora-language',S().lang)});break
 case 'nav':modal('Навигация',field('nav1','Вторая вкладка',pref('nav1','calendar'),options)+field('nav2','Четвёртая вкладка',pref('nav2','feed'),options)+checks('sections',options,options.map(x=>x[0]).filter(x=>!pref('omit',[]).includes(x))),()=>{if(val('nav1')===val('nav2'))throw Error('Выбери разные вкладки');S().nav1=val('nav1');S().nav2=val('nav2');S().omit=options.map(x=>x[0]).filter(k=>!checked('sections').includes(k))});break
 case 'prefs':modal('Напоминания и игра',field('play','Уровни и награды',S().play,yn)+field('desktop','Сигналы браузера',S().desktop||'no',yn)+field('lead','Напоминание по умолчанию',S().lead,[['','Нет'],['0','В момент начала'],['10','За 10 минут'],['60','За час']]),()=>{for(let k of ['play','desktop','lead'])S()[k]=val(k)});break
 case 'hours':modal('Рабочая неделя',field('start','Первый час',pref('startHour',7),'number','min="0" max="23"')+field('end','Конец дня',pref('endHour',18),'number','min="1" max="24"')+checks('working',['Пн','Вт','Ср','Чт','Пт','Сб','Вс'],pref('working',['0','1','2','3','4']))+dirs().map((x,i)=>field('color'+i,esc(x),S().colors?.[x]||tone({biz:x}),'color')).join(''),()=>{if(num('end')<=num('start'))throw Error('Проверь часы');S().startHour=val('start');S().endHour=val('end');S().working=checked('working');S().colors=Object.fromEntries(dirs().map((x,i)=>[x,val('color'+i)]));timeTop=null});break
 case 'restore':modal('Восстановить копию',field('json','JSON','','file','accept=".json" required'),async()=>{const x=JSON.parse(await $('#v-json').files[0].text()),data=x.data||x.db||x.workspace||x;if(!Array.isArray(data.tasks)||!Array.isArray(data.finance)||!data.settings)throw Error('Неверная копия');if(!confirm('Заменить текущий планер? Сначала скачай его копию.'))return false;db=mergeDB(structuredClone(defaultDB),data);applyPreferences()});break
 case 'metrics':{const events=A('events'),visits=[...new Set(events.filter(x=>x.name==='visit'||x.name==='onboarding').map(x=>x.day))].sort();modal('Моя активность',field('metric','Вести статистику без текстов',S().metrics?'yes':'no',yn)+`<div class="full">Дней активности · ${visits.length}${[1,7,30].map(n=>row('День +'+n,visits.length&&visits.includes(moveDate(visits[0],n))?'✓':'—')).join('')}${[...new Set(events.map(x=>x.name))].map(k=>row(esc(k),total(events.filter(e=>e.name===k),x=>x.count))).join('')}${b('exportStats','JSON')}${b('clearStats','Очистить')}</div>`,()=>S().metrics=val('metric')==='yes');break}
 case 'support':modal('Обратная связь',field('feedback','Опиши проблему или идею','','area','required'),()=>download('feedback.txt','MY SPACE 5\n'+val('feedback')),'Скачать для отправки');break
 case 'about':openModal('MY SPACE · Бета','<p>Личные записи хранятся в облаке. Публикуй только свои материалы и не раскрывай данные клиентов. Скрытие автора действует в ленте. Для удаления своих данных открой раздел «Данные».</p>');break
 case 'sessions':openModal('Текущий сеанс',esc(currentUser.email)+'<p>'+esc(navigator.userAgent)+'</p><button class="btn" data-ms22="logout-all">Выйти на всех устройствах</button>');break
 case 'importIcs':modal('Импорт локального времени',field('ics','События .ics без повторов','','file','required accept=".ics"'),async()=>{
 const src=await $('#v-ics').files[0].text();let count=0
 for(const ev of src.split('BEGIN:VEVENT').slice(1)){const m=ev.match(/DTSTART(?:;VALUE=DATE)?:(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d\d)?\s/),name=ev.match(/SUMMARY:(.+)/)?.[1]?.trim(),uid=ev.match(/UID:(.+)/)?.[1].trim()
 if(!m||!name||ev.includes('RRULE')||db.tasks.some(t=>uid&&(t.ics===uid||t.id+'@lunora'===uid)))continue
 const start=m[4]?m[4]+':'+m[5]:'',dur=Number(ev.match(/DURATION:PT(\d+)M/)?.[1]);task(name,m.slice(1,4).join('-'),{time:start,ics:uid,endTime:start&&dur?clock(Math.min(1439,minutes(start)+dur)):''});count++}
 toast('Добавлено · '+count)});break
 }
}


let legacy=false
async function click(e){
 const el=e.target.closest('[data-luna]');if(!el||!workspaceReady)return
 const id=el.dataset.v,k=el.dataset.luna,o=F('orders',id),g=F('goals',id)
 const commit=()=>{save();render()}
 switch(k){
 case 'challenge':challenge();break
 case 'bonus':points('bonus'+TODAY,25);closeModal();commit();break
 case 'path':personalPath();break
 case 'up':case 'down':{const r=el.parentNode;if(k==='up')r.previousElementSibling?.before(r);else r.nextElementSibling?.after(r);break}
 case 'layout':layout();break
 case 'fast':modal('Быстрая задача',field('quickname','Название','','text','required'),()=>{if(!val('quickname'))throw Error('Введи название');task(val('quickname'));query='';tab='inbox';taskStatusFilter='';taskBizFilter=''},'Во входящие');$('#v-quickname').focus();break
 case 'new':addTask(taskBizFilter||'Личное');break
 case 'monthShift':month=moveDate(personalMonth()+'-01',+id,true).slice(0,7);render();break
 case 'monthPlan':monthPlan();break
 case 'crmEntry':addClientModal(Number(id));break
 case 'event':addTask();$('#taskTime').value='09:00';break
 case 'note':addNote();break
 case 'wish':wishModal();break
 case 'newGoal':goalModal();break
 case 'space':openModal('Разделы',`<div class="vform">${Object.entries(pages).map(([k,v])=>b('page',v,k)).join('')}</div>`);break
 case 'page':closeModal();go(id);break
 case 'quick':quick();break
 case 'dismiss':$('#lunaToast').hidden=true;break
 case 'tour':tour();break
 case 'skip':advance();break
 case 'finish':advance(true);break
 case 'voice':{const Api=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Api)return toast('Используй диктовку клавиатуры')
 const r=new Api(),input=$('#f-name')||$('#captureName');r.lang=lang();r.onresult=e=>input.value=e.results[0][0].transcript;r.onerror=()=>toast('Проверь доступ к микрофону');r.start();break}
 case 'edit':editTask(id);break
 case 'tomorrow':F('tasks',id).date=moveDate(TODAY,1);commit();break
 case 'pin':modal('Фокус дня',field('pin','Задача',S().pinned,[['','Автоматически'],...db.tasks.filter(t=>!t.done).map(t=>[t.id,t.name])]),()=>{S().pinned=num('pin');S().pinDay=TODAY});break
 case 'tab':tab=id;if(id!=='all'&&taskStatusFilter==='done')taskStatusFilter='';render();break
 case 'legacy':go('crm');break
 case 'modern':legacy=false;render();break
 case 'client':addClientModal();break
 case 'order':order(id);break
 case 'newOrder':addClientModal();break
 case 'pipe':pipeline=!pipeline;render();break
 case 'template':modal('Шаблон заказа',field('name','Название','','text','required')+field('actions','Шаги','Получить материалы\nСогласовать макет\nПередать заказ','area','required'),()=>A('templates').push({id:key(),name:val('name'),body:val('actions')}));break
 case 'stages':modal('Этапы',field('stages','По одному на строку. Последний завершает заказ.',stages().join('\n'),'area'),()=>{const xs=[...new Set(val('stages').split('\n').map(x=>x.trim()).filter(Boolean))];if(xs.length<2)throw Error('Добавь два этапа');for(const o of A('orders'))if(!xs.includes(o.status))o.status=xs[Math.max(0,stages().indexOf(o.status))]||xs[0];S().stages=xs});break
 case 'orderTask':case 'goalTask':addTask();$('#v-'+(o?'order':'goal')).value=id;$('#f-date').value=(o||g).deadline||TODAY;$('#f-biz').value=(o||g).biz||'Личное';break
 case 'pay':modal('Оплата',amount('pay','Сумма · '+o.currency,o.amount-paid(o))+field('payday','Дата',TODAY,'date','required')+field('paywallet','Рабочий счёт','Основной',['Основной',...A('accounts').filter(x=>x.scope==='business').map(x=>x.name)]),()=>{if(num('pay')<=0||num('pay')>o.amount-paid(o)||val('payday')>TODAY)throw Error('Проверь платёж');receipt(o,num('pay'))});break
 case 'scope':scope=id;cat=wallet=bizFilter='';render();break
 case 'income':case 'expense':case 'op':if(page!=='finance'){scope='personal';financeScopeTab='personal';month='';closeModal();go('finance')}operation(k==='income'?'Доход':'Расход',id);break
 case 'rates':rates();break
 case 'autoRates':{const r=await fetch('https://open.er-api.com/v6/latest/USD');const data=await r.json();if(!data.rates)throw Error('Источник курсов недоступен');for(const c of currencies.slice(1))if(data.rates[c])$('#v-'+c).value=data.rates[c];$('#verr').textContent='ExchangeRate-API · '+data.time_last_update_utc;break}
 case 'account':modal('Новый счёт',field('name','Название','','text','required')+amount('start','Начальный остаток')+field('cur','Валюта',S().displayCurrency,currencies),()=>{if(boxes().includes(val('name')))throw Error('Счёт уже есть');A('accounts').push({name:val('name'),scope,id:key(),start:num('start'),currency:val('cur')})});break
 case 'fund':case 'debt':case 'budget':plan(k);break
 case 'planEdit':plan(F('plans',id).kind,id);break
 case 'removePlan':if(confirm('Удалить план?')){db.plans=db.plans.filter(x=>x.id!=id);commit()}break
 case 'removeOp':if(confirm('Удалить операцию?')){const x=F('finance',id);db.finance=db.finance.filter(z=>z!==x);if(x.receipt){const o=F('orders',x.receipt);if(o)o.paid=paid(o)>=o.amount}commit()}break
 case 'recur':{const x=F('finance',id);if(!x.spawn){const y={...x,id:key(),date:next(x.date,x.repeat)};x.spawn=y.id;db.finance.unshift(y);commit()}break}
 case 'csv':download('finance.csv','\uFEFF'+[['Date','Title','Type','Amount','Currency','Account','Category'],...db.finance.filter(scoped).map(x=>[x.date,x.title,x.type,x.amount,x.currency,x.wallet,x.category])].map(xs=>xs.map(x=>'"'+String(x??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(';')).join('\r\n'),'text/csv');break
 case 'habit':habit(id);break
 case 'log':logHabit(id);break
 case 'habitDay':logHabit(...id.split('|'));break
 case 'clearHabit':{const h=F('habits',id);h.logs=h.logs.filter(x=>x!==val('when'));if(h.values)delete h.values[val('when')];closeModal();commit();break}
 case 'period':showReview=true;period=id;render();break
 case 'review':review();break
 case 'focusDay':showReview=true;focusDay=id;render();break
 case 'card':{const c=document.createElement('canvas');c.width=1080;c.height=1350;const ctx=c.getContext('2d');ctx.fillStyle='#243d36';ctx.fillRect(0,0,1080,1350);ctx.fillStyle='#ffeec9';ctx.font='56px Georgia';['MY SPACE',TODAY,...id.split('　')].forEach((x,i)=>ctx.fillText(x,100,180+i*175));const a=document.createElement('a');a.href=c.toDataURL();a.download='my-progress.png';a.click();break}
 case 'publish':share(id);break
 case 'convert':convertWish(id);break
 case 'pause':g.paused=!g.paused;commit();break
 case 'goals':go('goals');break
 case 'horizon':goalFilter=id;render();break
 case 'journal':{modal('Дневник цели',field('note','Что изменилось?','','area')+photoEditor(''),async()=>{g.history??=[];g.history.push({p:goalProgress(g),photo:await get(),date:TODAY,note:val('note')})});const get=bindPhoto('',900);break}
 case 'stepTask':{let [gid,sid]=id.split(':'),goal=F('goals',gid),s=goal.steps.find(x=>x.id==sid);if(!F('tasks',s.taskId))s.taskId=task(s.name,s.date,{goal:gid,done:s.done,biz:goal.biz||'Личное'}).id;commit();editTask(s.taskId);break}
 case 'now':selected=TODAY;timeTop=Math.max(0,new Date().getHours()-1)*72;if(calendarView==='list')calendarView='day';render();break
 case 'ics':ics();break
 case 'notify':if(window.Notification&&await Notification.requestPermission()==='granted'){S().desktop='yes';commit();toast('Уведомления включены')}else toast('Уведомления недоступны');break
 case 'exportStats':downloadJSON(A('events'),'events.json');break
 case 'clearStats':if(confirm('Удалить статистику?')){db.events=[];closeModal();commit()}break
 case 'mfa':await mfa();break
 case 'group':topicGroup=id;render();break
 case 'saved':go('feed');mode='save';await loadSocial();break
 case 'shelf':openModal('Мой путь',db.goals.map(x=>row(esc(x.name)+' · '+goalProgress(x)+'%',b('publish','Поделиться',x.name+' · '+goalProgress(x)+'%'))).join('')||'Нет целей');break
 case 'pinPost':S().pinPost=S().pinPost===id?'':id;commit();break
 case 'copyProfile':await navigator.clipboard.writeText(location.origin+location.pathname+'#person='+encodeURIComponent(id));toast('Ссылка скопирована');break
 case 'blocks':{const r=await supabaseClient.from('lunora_blocks').select('target').eq('actor',currentUser.id);if(r.error)throw r.error;openModal('Заблокированные',r.data.map(x=>row(esc(x.target),b('unblock','Разблокировать',x.target))).join('')||'Нет блокировок');break}
 case 'block':case 'unblock':{const t=supabaseClient.from('lunora_blocks');const r=await(k==='block'?t.insert({actor:currentUser.id,target:id}):t.delete().eq('actor',currentUser.id).eq('target',id));if(r.error)throw r.error;closeModal();await loadSocial();break}
 default:settingsActions(k,id)
 }
}
function before(html){
 if(page==='home')return home(html)
 if(['planner','habits','reflection'].includes(page))return classic(html)
 if(page==='crm')return html+(A('orders').length?'<details class="filters"><summary>Ранее созданные заказы · '+A('orders').length+'</summary>'+A('orders').map(orderCard).join('')+'</details>':'')
 if(page==='finance'){scope=financeScopeTab;if(scope==='personal')return personal(html);return html}


 if(page==='goals'){const box=document.createElement('div');box.innerHTML=html;const head=box.querySelector('.toolbar')||box.firstElementChild;head.insertAdjacentHTML('afterend',fold('Период цели',buttons('horizon',[['','Все'],...horizons],goalFilter),!!goalFilter));return box.innerHTML}
 return html
}
function start(fresh){
 previous='';tab='all';query=contact=cat=wallet=month=goalFilter=calBiz=bizFilter=focusDay='';legacy=false;scope='personal';profileData={};profileStatsMap={};blocked=[]
 for(const t of db.tasks)if(t.done)t.rewarded=true
 if(!fresh&&S().metrics)log('visit')
 if(!S().initialized5){for(const g of db.goals)if(g.done)S().rewards=[...pref('rewards',[]),'goal'+g.id];S().initialized5=true}
 if(!S().lang)S().lang=localStorage.getItem('lunora-language')||'ru'
 if((fresh||S().tourInProgress)&&!S().tour)setTimeout(()=>{if(workspaceReady)tour()},100)
 if(location.hash.startsWith('#person='))setTimeout(()=>personView(decodeURIComponent(location.hash.slice(8))),900)
}
document.addEventListener('click',e=>click(e).catch(err=>toast(err.message||'Не удалось сохранить')))
document.addEventListener('change',e=>{
 const v=e.target.value
 switch(e.target.id){
 case 'v-month':month=v;break
 case 'v-dir':taskBizFilter=v;break
 case 'v-contactFilter':contact=v;break
 case 'v-walletFilter':wallet=v;break
 case 'v-categoryFilter':cat=v;break
 case 'v-bizFilter':bizFilter=v;break
 case 'v-calBiz':calBiz=v;break
 case 'loginLang':localStorage.setItem('lunora-language',v);location.reload();return
 case 'v-template':if($('#v-actions'))$('#v-actions').value=F('templates',v)?.body||'';return
 default:return
 }
 render()
})
return {notBlocked:p=>!blocked.includes(p.id),resetLegacy:()=>legacy=false,filtered,before,wire,sync,start,verify,taskFields,taskExtra,tools,cal,workload,extras,goalTools,field,b,horizons,goalVisible:g=>!goalFilter||g.horizon===goalFilter,settingsExtra,log,extendedFields,handle,saveFields,socialInfo,profileHead,orderFeed,postMeta,composer,postBody,formats,groups,buttons,group:()=>topicGroup,lang,languages,toast}


})()

