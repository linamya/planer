
const action=(a,title,id='',on=false)=>`<button type="button" class="btn btn-light btn-sm" data-x="${a}" data-key="${esc(id)}" aria-pressed="${on}">${title}</button>`
function stepField(s={}){return `<div class="step"><input type="checkbox" class="check" aria-label="Готово" ${s.done?'checked':''}><input class="field" placeholder="Название шага" value="${esc(s.name)}">${action('remove','×')}</div>`}
function stepList(t){return t.steps?.length?`<div class="subtasks"><small>Шаги · ${t.steps.filter(s=>s.done).length} / ${t.steps.length}</small>${t.steps.map((s,i)=>`<label><input type="checkbox" class="check" data-part="${t.id}" data-index="${i}" ${s.done?'checked':''}><span>${esc(s.name)}</span></label>`).join('')}</div>`:''}
document.addEventListener('change',e=>{
 const b=e.target;if(!workspaceReady||!b.dataset.part)return
 const t=msFind('tasks',b.dataset.part);t.steps[b.dataset.index].done=b.checked
 const done=t.steps.every(s=>s.done)
 if(t.done!==done){t.done=done;if(done)t.completedOn=localDate();else delete t.completedOn}
 save();render()
})
let selected=TODAY
const at=d=>new Date(d+'T12:00:00')
function moveDate(d,n,month){let a=at(d);if(month){let day=a.getDate();a.setDate(1);a.setMonth(a.getMonth()+n);a.setDate(Math.min(day,new Date(a.getFullYear(),a.getMonth()+1,0).getDate()))}else a.setDate(a.getDate()+n);return localDate(a)}
function agenda(){
 const month=calendarView!=='week',d=at(selected),first=month?selected.slice(0,8)+'01':selected,start=moveDate(first,-((at(first).getDay()+7-Number(pref('firstDay',1)))%7))
 const by=new Map()
 for(const t of db.tasks.filter(V.filtered)){if(!by.has(t.date))by.set(t.date,[]);by.get(t.date).push(t)}
 const tasks=by.get(selected)||[],days=Array.from({length:month?42:7},(_,i)=>moveDate(start,i))
 const cells=days.map(day=>{
 const load=V.workload(day),list=[...(by.get(day)||[]),...V.extras().filter(x=>x.date===day)],n=list.length,done=list.filter(t=>t.done).length
 return `<button class="${day===TODAY?'now':''} ${day.slice(0,7)!==selected.slice(0,7)?'outside':''}" data-x="day" data-key="${day}" aria-pressed="${selected===day}" aria-label="${day}, задач ${n}, выполнено ${done}">${Number(day.slice(-2))}<small>${n?(done===n?'✓ ':'')+n:' '}</small><i style="width:${load.p}%"></i></button>`}).join('')
 const sorted=tasks.slice().sort((a,b)=>(a.time||'z').localeCompare(b.time||'z'))
 return `<section class="card schedule"><div class="step">${action('shift','‹',-1)}<strong>${d.toLocaleDateString(V.lang(),{year:'numeric',month:'long'})}</strong>${action('shift','›',1)}${action('day','Сегодня',TODAY)}</div><div class="dates">${(Number(pref('firstDay',1))?'Пн Вт Ср Чт Пт Сб Вс':'Вс Пн Вт Ср Чт Пт Сб').split(' ').map(x=>`<small>${x}</small>`).join('')}${cells}</div><small>Число под датой — всего задач · ✓ всё выполнено · шкала по длительности</small></section>
 <section class="card schedule"><div class="actions"><h3>${d.toLocaleDateString(V.lang(),{weekday:'long',day:'numeric',month:'long'})}</h3>${msButton('week-add','＋ Задача',selected)}</div><p>${tasks.filter(t=>t.done).length} из ${tasks.length} выполнено</p>${sorted.map(t=>`<div class="slot"><b>${esc(t.time||'Без времени')}</b>${taskRows([{...t,time:''}])}</div>`).join('')||empty('День свободен')}</section>`
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-x]');if(!workspaceReady||!b)return
 const id=b.dataset.key,a=b.dataset.x
 switch(a){
 case 'step':$('#steps').insertAdjacentHTML('beforeend',stepField());$('#steps').lastElementChild.children[1].focus();break
 case 'remove':b.parentElement.remove();break
 case 'shift':selected=moveDate(selected,+id*(calendarView==='week'?7:1),calendarView!=='week');render();break
 case 'day':selected=id;render();break
 case 'board':studioBoard();break
 case 'preferences':case 'privacy':if(!socialLoaded&&!socialBusy)await loadSocial();if(workspaceReady)profileModal(a==='privacy'?'discovery':'');break
 default:await interact(a,id,b)
 }
})

function downloadPDF(c,format){let w=format==='A4'?595.28:format==='A3'?841.89:Math.min(c.width,c.height)*.24,h=format==='A4'?841.89:format==='A3'?1190.55:Math.max(c.width,c.height)*.24;if(c.width>c.height)[w,h]=[h,w];
 const jpg=atob(c.toDataURL('image/jpeg',.95).split(',')[1]),cmd='q ' + (w+' 0 0 '+h) + ' 0 0 cm /Im Do Q\n'
 let data='%PDF-1.4\n',offsets=[]
 for(const obj of ['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + (w+' '+h) + '] /Resources << /XObject << /Im 4 0 R >> >> /Contents 5 0 R >>',`<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n${jpg}\nendstream`,`<< /Length ${cmd.length} >>\nstream\n${cmd}endstream`]){
 offsets.push(data.length);data+=offsets.length+' 0 obj\n'+obj+'\nendobj\n'}
 const pos=data.length;data+='xref\n0 6\n0000000000 65535 f \n'+offsets.map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+pos+'\n%%EOF'
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([Uint8Array.from(data,ch=>ch.charCodeAt(0))],{type:'application/pdf'}));a.download='MY-SPACE-'+format+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}

let network=null,mode='all',limit=30
const fields={specialty:'Чем занимаюсь',focus_now:'Моя цель сейчас',looking_for:'С кем хочу познакомиться'}
function extraFields(p){return Object.hasOwn(p,'specialty')?Object.entries(fields).map(([k,v])=>`<div class="full">${msField(v,k,p[k],'text','maxlength="140"')}</div>`).join(''):''}
function aboutExtra(p){return Object.entries(fields).filter(([k])=>p[k]).map(([k,v])=>`<p class="ms-pre"><b>${v}</b><br>${esc(p[k])}</p>`).join('')}
function profileTabs(focus){
 const g=$('#modalBody .form-grid'),nav=document.createElement('div');nav.className='actions';g.before(nav)
 const groups=Array.from(g.children).map(el=>el.querySelector('#ms-public')?2:el.querySelector('#ms-cover,.ms-photo-editor')||el.classList.contains('ms-edit-photos')?1:0)
 function show(i){Array.from(g.children).forEach((el,j)=>el.style.display=groups[j]===i?'':'none');Array.from(nav.children).forEach((b,j)=>b.setAttribute('aria-pressed',i===j))}
 ;['О себе','Фото и обложка','Приватность'].forEach((s,i)=>{const b=document.createElement('button');b.className='btn btn-light btn-sm';b.textContent=s;b.onclick=()=>show(i);nav.append(b)})
 show(focus==='discovery'?2:['avatar','cover'].includes(focus)?1:0)
}
async function readNetwork(uid,valid){
 let all=[]
 for(let start=0;;start+=500){
 const r=await supabaseClient.from('ms_activity_v3').select('*').order('created_at',{ascending:false}).order('id').range(start,start+499)
 if(!valid())return
 if(r.error){network=null;return}
 all.push(...r.data)
 if(r.data.length<500)break
 }
 network=all
}
const matches=(type,id)=>network?.filter(r=>r.kind===type&&r.target===String(id))||[]
const mine=(type,id)=>matches(type,id).find(r=>r.actor===currentUser.id)
function follow(id){return !network||!id||id===currentUser.id?'':action('follow',mine('follow',id)?'✓ Отписаться':'+ Подписаться',id,!!mine('follow',id))}
function feedFilters(){
 if(!network)return socialLoaded&&!socialBusy?'<p class="ms-muted">Взаимодействия недоступны. Проверь подключение и обновление базы MY SPACE 3.</p>':''
 return `<div class="actions">${[['all','Для тебя'],['follow','Подписки'],['success','Достижения'],['groups','Сообщества']].map(([k,v])=>action('mode',v,k,k===mode)).join('')}</div>`
}
function river(){
 const rows=V.orderFeed(visiblePosts()).filter(p=>mode==='all'||mode==='groups'||(mode==='success'?p.kind==='Успех':mine(mode,mode==='follow'?p.author_id:p.id)))
 return (rows.map(postCard).join('')||empty(mode==='follow'?'Здесь появятся публикации авторов, на которых ты подпишешься.':'В этой подборке пока нет публикаций.'))+(socialPosts.length>=limit?action('morePosts','Показать ещё'):'')
}
function postActions(p){
 if(!network)return ''
 const id=p.id,comments=matches('comment',id)
 return `<div class="reactions" data-thread="${esc(id)}" data-writer="${esc(p.author_id)}"><div class="actions">${action('like',(mine('like',id)?'♥':'♡')+' '+matches('like',id).length,id,!!mine('like',id))}${action('save',mine('save',id)?'✓ Сохранено':'Сохранить',id,!!mine('save',id))}${follow(p.author_id)}</div><details><summary>Комментарии · ${comments.length}</summary>${comments.reverse().map(r=>`<p class="ms-pre"><button class="ms-name-link" data-ms="person-view" data-mid="${esc(r.actor)}">${esc(r.author_name)}</button> ${esc(r.body)} ${r.actor===currentUser.id?action('uncomment','Удалить',r.id):''}</p>`).join('')}<textarea class="field" maxlength="600" placeholder="Написать комментарий"></textarea>${action('comment','Отправить',id)}</details></div>`
}
async function interact(a,id,b){
 if(a==='mode'){mode=id;limit=30;await loadSocial();return}
 if(a==='morePosts'){limit+=30;await loadSocial();return}
 if(!network||!['like','save','follow','comment','uncomment'].includes(a))return
 const uid=currentUser.id,box=b.closest('.reactions'),input=box?.querySelector('textarea'),body=a==='comment'?input.value.trim():''
 if(a==='comment'&&!body)return
 const prev=a==='uncomment'?{id}:a==='comment'?null:mine(a,id)
 b.disabled=true
 try{
 const table=supabaseClient.from('ms_activity_v3')
 const res=await(prev?table.delete().eq('actor',uid).eq('id',prev.id):table.insert({kind:a,target:id,actor:uid,body,author_name:socialProfile.display_name}).select().single())
 if(res.error)throw res.error
 if(currentUser?.id!==uid||!network)return
 network=prev?network.filter(x=>String(x.id)!==String(prev.id)):[res.data,...network]
 if(a==='follow'){if(!prev){V.log('follow');save()}document.querySelectorAll('[data-x="follow"]').forEach(x=>{if(x.dataset.key===id)x.outerHTML=follow(id)})}
 else if(box){
 const wrap=document.createElement('div');wrap.innerHTML=postActions({id:box.dataset.thread,author_id:box.dataset.writer})
 const el=wrap.firstChild;el.querySelector('details').open=box.querySelector('details').open
 if(a!=='comment')el.querySelector('textarea').value=input.value
 box.replaceWith(el)
 }
 if((a===mode)&&prev&&$('#river'))$('#river').innerHTML=river()
 }catch{alert('Изменение не сохранено. Обнови ленту и проверь доступ.')}finally{b.disabled=false}
}

