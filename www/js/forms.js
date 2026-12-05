/* forms.js — أكتر من محضر لنفس العقار (٧) + الوارد (٨) + الكشوف (١٢) + النماذج الفاضية (١٣)
   يتحمّل بعد docs.js وقبل app.js. */
'use strict';

/* ============ (٧) أكتر من محضر لنفس العقار ============ */
/* البيانات الأساسية = كل حاجة ما عدا نوع المخالفة والمنطوق والأدوار والمساحات والقيد والقرارات */
const BASIC_KEYS=['region','plot','street','area','composed','licNo','licYear','licDate','licType','licWorks','execDate','ownerName','ownerNid','capacity',
 'addrNo','addrStreet','addrDistrict','addrArea','addrGov','engName','engNid','contrName','contrNid'];
function copyBasics(dst,src,onlyEmpty){let n=0;for(const k of BASIC_KEYS){if(blankish(src[k]))continue;if(onlyEmpty&&!blankish(dst[k])&&!(k==='capacity'&&dst[k]==='مالك')&&!(k==='addrGov'&&dst[k]==='الجيزة'))continue;if(dst[k]!==src[k]){dst[k]=src[k];n++}}return n}
/* محاضر سابقة بنفس الاسم أو نفس العقار (رقم القطعة + المنطقة) */
function prevRecords(c){const nm=normQ(c.ownerName).replace(/\s+/g,' ').trim();const pk=!blankish(c.plot)?propKeyOf(c):null;
 return CASES.filter(r=>r.id!==c.id&&((nm&&normQ(r.ownerName).replace(/\s+/g,' ').trim()===nm)||(pk&&propKeyOf(r)===pk))).slice(0,3)}
function newReportFrom(src,site){const c=newCase();if(src)copyBasics(c,src,false);else if(site){c.plot=site.plot||'';c.street=site.street||'';c.area=site.area||'';c.region=site.region||c.region}
 startForm('report',c)}
/* تاريخ المحضر/القرار للكشوف: بيتسجل يوم الإنشاء وبيتعدّل — القديم بياخد يوم الحفظ */
const kDateOf=(c,form)=>(c.kDate&&c.kDate[form])||(c.done&&c.done[form])||'';

/* ============ (٨) الوارد ============ */
let INBOX=[];let curIn=null;let inTab='new';
async function loadInbox(){const d=await Plat.store.get('inbox');INBOX=Array.isArray(d)?d:[]}
async function saveIn(it){it.updated=Date.now();const cp=JSON.parse(JSON.stringify(it));const i=INBOX.findIndex(x=>x.id===it.id);if(i>=0)INBOX[i]=cp;else INBOX.unshift(cp);await Plat.store.set('inbox',INBOX)}
async function delIn(id){INBOX=INBOX.filter(x=>x.id!==id);await Plat.store.set('inbox',INBOX)}
const inCase=it=>it.caseId?CASES.find(c=>c.id===it.caseId):null;
function inKey(it){const c=inCase(it);if(c)return propKeyOf(c);if(it.prop&&!blankish(it.prop.plot))return propKeyOf({...it.prop,id:it.id});return null}
const inNew=()=>INBOX.filter(x=>x.status!=='done').length;
function inCard(it){const c=inCase(it);const pl=c?`قطعة ${toAr(c.plot||'—')} · ${esc(c.ownerName||'')}`:it.prop&&!blankish(it.prop.plot)?`قطعة ${toAr(it.prop.plot)}`:'';
 return `<div class="card"><div class="row" style="justify-content:space-between"><b>${esc(it.agency||'جهة')}</b><small style="color:var(--mute)">${fmtDate(it.date)}</small></div>
 <div style="margin:6px 0;line-height:1.7">${esc(it.subject||'—')}</div>${pl?`<div class="meta" style="font-size:13px;color:var(--mute)">🏠 ${pl}</div>`:''}
 ${(it.replies||[]).length?`<div style="margin-top:4px">${it.replies.map(()=>'<span class="tag done">اتعمل رد</span>').join('')}</div>`:''}
 <div class="actions"><button class="btn" data-rep="${it.id}" style="padding:10px">✉️ رد بخطاب</button>
 ${it.status==='done'?`<button class="btn sec" data-st="${it.id}" style="padding:10px">↺ رجّعه جديد</button>`:`<button class="btn ok" data-st="${it.id}" style="padding:10px">✓ اتعمل</button>`}</div>
 <div class="row" style="justify-content:space-between;margin-top:6px"><button class="btn ghost" data-ed="${it.id}" style="width:auto">تعديل</button>${inKey(it)?`<button class="btn ghost" data-ip="${it.id}" style="width:auto">صفحة القضية ←</button>`:''}</div></div>`}
function bindInCards(a,back){a.querySelectorAll('[data-rep]').forEach(b=>b.onclick=()=>{const it=INBOX.find(x=>x.id===b.dataset.rep);const c=inCase(it);const d=newDoc('letter',c);
  if(!c&&it.prop){d.prop={...it.prop};d.data.plot=it.prop.plot||''}const ag=agencies().find(x=>x.name===it.agency)||matchAgency(it.agency||'');if(ag){d.agency=ag.id;agCat=ag.cat;d.title=agencyTitle(ag,d);d.body=defaultBody(d)}else agCat=null;
  d.inboxId=it.id;openDoc(d,back)});
 a.querySelectorAll('[data-st]').forEach(b=>b.onclick=async()=>{const it=INBOX.find(x=>x.id===b.dataset.st);it.status=it.status==='done'?'new':'done';if(it.status==='done')it.doneAt=today();await saveIn(it);keepScroll(render)});
 a.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>{curIn={it:JSON.parse(JSON.stringify(INBOX.find(x=>x.id===b.dataset.ed))),back};go('inedit')});
 a.querySelectorAll('[data-ip]').forEach(b=>b.onclick=()=>{curProp=inKey(INBOX.find(x=>x.id===b.dataset.ip));go('prop')})}
function vInbox(a){const nw=INBOX.filter(x=>x.status!=='done'),dn=INBOX.filter(x=>x.status==='done');const list=(inTab==='new'?nw:dn).slice().sort((x,y)=>String(y.date).localeCompare(String(x.date))||y.created-x.created);
 a.innerHTML=`<header class="top"><button class="iconbtn" id="back">→</button><h1>الوارد<span class="sub">الطلبات اللي جاية من برا</span></h1><button class="iconbtn" id="add">＋</button></header>
 <div class="sw"><button class="btn ${inTab==='new'?'':'sec'}" id="tNew">جديد (${toAr(nw.length)})</button><button class="btn ${inTab==='done'?'':'sec'}" id="tDone">الأرشيف (${toAr(dn.length)})</button></div>
 ${list.length?list.map(inCard).join(''):`<div class="hint" style="margin-top:30px">${inTab==='new'?'مفيش طلبات جديدة — دوس ＋ عشان تسجّل وارد':'الأرشيف فاضي'}</div>`}`;
 $('#back').onclick=()=>go('home');$('#tNew').onclick=()=>{inTab='new';render()};$('#tDone').onclick=()=>{inTab='done';render()};
 $('#add').onclick=()=>{curIn={it:{id:'in_'+Date.now().toString(36),created:Date.now(),date:today(),agency:'',subject:'',caseId:'',prop:{plot:'',street:'',area:'',region:S.region||'sahara'},status:'new',replies:[]},back:'inbox'};go('inedit')};
 bindInCards(a,'inbox')}
function vInEdit(a){const it=curIn.it,c=inCase(it);const names=agencies().map(x=>x.name);
 a.innerHTML=`<header class="top"><button class="iconbtn" id="back">→</button><h1>${INBOX.find(x=>x.id===it.id)?'تعديل وارد':'وارد جديد'}</h1></header>
 <div class="card"><label class="f"><span>التاريخ</span><input type="date" id="idate" value="${esc(it.date)}"></label>
 <label class="f"><span>الجهة</span><div class="fwrap"><input id="iag" list="agl" value="${esc(it.agency)}" placeholder="اكتب أو اختار"><button class="mic-s" id="iagm" type="button">🎤</button></div></label>
 <datalist id="agl">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>
 <label class="f"><span>الموضوع</span><div class="fwrap"><textarea id="isub" rows="3" style="padding-left:46px">${esc(it.subject)}</textarea><button class="mic-s" id="isubm" type="button">🎤</button></div></label></div>
 <div class="card"><h3>🏠 العقار</h3>${c?`<div class="row" style="justify-content:space-between"><span>${esc(c.ownerName||'بدون اسم')} · قطعة ${toAr(c.plot||'—')} · ${esc(siteArea(c))}</span><button class="btn ghost" id="unl" style="width:auto;white-space:nowrap">فك الربط</button></div>`
 :`<input id="icq" placeholder="🔍 اختار قضية: اسم أو قطعة"><div id="icr"></div><label class="f" style="margin-top:8px"><span>أو اكتب رقم القطعة</span><input id="iplot" value="${esc(it.prop.plot||'')}"></label>`}</div>
 ${INBOX.find(x=>x.id===it.id)?`<button class="btn ghost" id="idel" style="color:var(--bad)">حذف</button>`:''}
 <div class="bar"><div class="in"><button class="btn ok" id="isave">حفظ</button></div></div>`;
 const back=()=>go(curIn.back||'inbox');$('#back').onclick=back;
 $('#idate').oninput=e=>it.date=e.target.value;$('#iag').oninput=e=>it.agency=e.target.value;$('#isub').oninput=e=>it.subject=e.target.value;
 const mic=(btn,inp,fn)=>{btn.onclick=()=>listenField('in'+btn.id,'x',{show:t=>{inp.value=t},done:t=>fn(t.trim()),state:s=>{btn.textContent=s==='listening'?'⏺':'🎤'}})};
 mic($('#iagm'),$('#iag'),t=>{const m=matchAgency(t);it.agency=m?m.name:t;$('#iag').value=it.agency});
 mic($('#isubm'),$('#isub'),t=>{it.subject=(it.subject?it.subject.trim()+' ':'')+t;$('#isub').value=it.subject});
 if($('#unl'))$('#unl').onclick=()=>{it.caseId='';render()};
 if($('#iplot'))$('#iplot').oninput=e=>{it.prop.plot=e.target.value};
 if($('#icq')){const q=$('#icq');q.oninput=()=>{const n=normQ(q.value).trim();const r=n?CASES.filter(x=>normQ([x.ownerName,x.ownerNid,x.plot,x.street].join(' ')).includes(n)).slice(0,6):[];
  $('#icr').innerHTML=r.map(x=>`<button class="tl" data-pk="${x.id}" type="button"><span><b>${esc(x.ownerName||'بدون اسم')}</b><small>قطعة ${toAr(x.plot||'—')} · ${esc(siteArea(x))}</small></span></button>`).join('');
  $('#icr').querySelectorAll('[data-pk]').forEach(b=>b.onclick=()=>{it.caseId=b.dataset.pk;render()})}}
 if($('#idel'))$('#idel').onclick=e=>{const b=e.target;if(b.dataset.sure)delIn(it.id).then(back);else{b.dataset.sure=1;b.textContent='متأكد؟ اضغط تاني'}};
 $('#isave').onclick=async()=>{if(!String(it.agency).trim()&&!String(it.subject).trim()){toast('اكتب الجهة أو الموضوع');return}await saveIn(it);toast('اتسجّل');back()}}

/* ============ (١٢) الكشوف ============ */
let kForm='report',kFrom='',kTo='';
const KTITLE={report:'كشف بمحاضر مخالفات الأعمال',stop:'كشف بقرارات إيقاف الأعمال المخالفة',removal:'كشف بقرارات تصحيح / إزالة الأعمال المخالفة'};
function kRows(){return CASES.filter(c=>c.done&&c.done[kForm]).map(c=>({c,d:kDateOf(c,kForm)})).filter(r=>(!kFrom||r.d>=kFrom)&&(!kTo||r.d<=kTo)).sort((x,y)=>String(x.d).localeCompare(String(y.d)))}
function vKashf(a){if(!kTo){const t=today();kTo=t;kFrom=t.slice(0,8)+'01'}const rows=kRows();
 a.innerHTML=`<header class="top"><button class="iconbtn" id="back">→</button><h1>الكشوف<span class="sub">جدول بفلتر تاريخ المحضر / القرار</span></h1></header>
 <div class="card"><div class="chips" style="margin-bottom:12px">${Object.keys(KTITLE).map(k=>`<button class="chip ${kForm===k?'on':''}" data-kf="${k}" type="button">${FORMS[k].short}</button>`).join('')}</div>
 <div class="grid2"><label class="f"><span>من</span><input type="date" id="kf" value="${esc(kFrom)}"></label><label class="f"><span>إلى</span><input type="date" id="kt" value="${esc(kTo)}"></label></div>
 <div class="hint" style="text-align:right">${toAr(rows.length)} ${FORMS[kForm].short} في الفترة دي</div></div>
 <div class="card" style="padding:8px">${rows.slice(0,30).map((r,i)=>`<div class="tl" style="cursor:default"><span><b>${toAr(i+1)}. ${esc(r.c.ownerName||'بدون اسم')}</b><small>${fmtDate(r.d)} · قطعة ${toAr(r.c.plot||'—')} · ${esc(TPLS[tplOf(r.c)].name)}</small></span></div>`).join('')||'<div class="hint">مفيش حاجة في الفترة دي</div>'}${rows.length>30?`<div class="hint">و${toAr(rows.length-30)} كمان…</div>`:''}</div>
 <div id="kout"></div>
 <div class="bar"><div class="in"><button class="btn ok" id="kprint" ${rows.length?'':'disabled'}>🖨️ تجهيز الكشف</button></div></div>`;
 $('#back').onclick=()=>go('home');
 a.querySelectorAll('[data-kf]').forEach(b=>b.onclick=()=>{kForm=b.dataset.kf;render()});
 $('#kf').onchange=e=>{kFrom=e.target.value;render()};$('#kt').onchange=e=>{kTo=e.target.value;render()};
 $('#kprint').onclick=async()=>{const b=$('#kprint');b.disabled=true;b.textContent='بجهّز…';
  try{await fontsReady();const pg=new Pager();await drawHeader(pg);
   pg.para(KTITLE[kForm],{size:16,align:'center',underline:true,gap:0});pg.para(`عن الفترة من ${fmtDate(kFrom)||'—'} إلى ${fmtDate(kTo)||'—'}`,{size:13,align:'center',gap:8});
   pg.table([{l:'م',w:4},{l:'الاسم',w:18},{l:'القطعة والعنوان',w:20},{l:'نوع المخالفة',w:20},{l:'رقم القيد',w:9},{l:'التاريخ',w:11},{l:'ملحوظة',w:14}],
    rows.map((r,i)=>[String(i+1),r.c.ownerName||'',[!blankish(r.c.plot)?'قطعة '+r.c.plot:'',blankish(r.c.street)?'':r.c.street,siteArea(r.c)].filter(Boolean).join(' – '),TPLS[tplOf(r.c)].name,r.c[kForm+'RegNo']||'',fmtDate(r.d).replace(/\s+/g,''),'']),{size:10.5});
   drawSigs(pg);const blob=await pagesPdf(pg.pages,KTITLE[kForm]);const name=`${KTITLE[kForm]} ${kFrom} - ${kTo}.pdf`;
   $('#kout').innerHTML=pg.pages.map(cv=>`<div class="prev" style="margin-bottom:10px"><img src="${cv.toDataURL('image/jpeg',.75)}"></div>`).join('')+
    `<div class="actions" style="margin-bottom:20px"><button class="btn ok" id="ksh">📤 إرسال / مشاركة</button><button class="btn" id="kop">🖨️ فتح للطباعة</button></div>`;
   $('#ksh').onclick=()=>Plat.files.share(blob,name).catch(()=>{});$('#kop').onclick=()=>Plat.files.open(blob,name).catch(()=>toast('مفيش برنامج يفتح PDF',3000));
   Plat.files.save(blob,name).catch(()=>{});$('#kout').scrollIntoView({behavior:'smooth'})}
  catch(e){toast('مشكلة: '+(e.message||e),3500)}b.disabled=false;b.textContent='🖨️ تجهيز الكشف'}}

/* ============ (١٣) النماذج الفاضية — بتتكتب يدوي، وكل نموذج بيفتكر آخر بيانات ============ */
let BLANK_LAST={};async function loadBlankLast(){const d=await Plat.store.get('blankLast');BLANK_LAST=d&&typeof d==='object'?d:{}}
const dots=n=>'.'.repeat(n||22);
const dateTxt=v=>{v=String(v||'').trim();return v?(/^\d{4}-\d{2}-\d{2}$/.test(v)?fmtDate(v):v):'..... / ..... / ٢٠م'};
/* صف "عنوان : قيمة" مقسوم أعمدة من اليمين */
function kvRow(pg,pairs,o={}){const sz=o.size||12.5,lh=sz*(o.lh||2);pg.room(lh);const R=pg.W-MR,TW=pg.W-MR-ML,n=pairs.length;const seg=o.w?o.w.map(w=>w*TW):pairs.map(()=>TW/n);const base=pg.y+lh*.72;let xr=R;const x=pg.ctx;
 pairs.forEach(([l,v],i)=>{const t=toAr(`${l} ${String(v??'').trim()||dots(o.dots)}`);let s=sz;pg.f(s);while(x.measureText(t).width>seg[i]-8&&s>8){s-=.5;pg.f(s)}x.textAlign='right';x.fillText(t,xr,base);xr-=seg[i]});pg.y+=lh}
const H3=(pg,t)=>pg.para(t,{size:13.5,align:'center',underline:true,gap:2,lh:1.8});
/* اختيارات بتتطبع كلها والمختار عليه دايرة */
function choiceRow(pg,label,opts,val,sz=12.5){const lh=sz*2.1;pg.room(lh);const x=pg.ctx,base=pg.y+lh*.72;let xr=pg.W-MR;pg.f(sz);x.textAlign='right';
 if(label){const t=toAr(label+' :');x.fillText(t,xr,base);xr-=x.measureText(t).width+10}
 const sel=new Set(String(val||'').split('|'));opts.forEach((o,i)=>{const t=toAr(o);const w=x.measureText(t).width;if(xr-w<ML){pg.y+=lh;xr=pg.W-MR-20}const b=pg.y+lh*.72;x.fillText(t,xr,b);
  if(sel.has(o)){x.lineWidth=1;x.beginPath();x.ellipse(xr-w/2,b-sz*.32,w/2+6,sz*.75,0,0,Math.PI*2);x.stroke()}
  xr-=w+(i<opts.length-1?14:0);if(i<opts.length-1){x.fillText('-',xr+7,b)}});pg.y+=lh}
function sig3(pg,R,M,L,dy=30){pg.room(dy+20);const y=pg.y+dy;if(R)pg.text(R,pg.W-MR-20,y,12.5);if(M)pg.text(M,pg.W/2,y,12.5,'center');if(L)pg.text(L,ML+20,y,12.5,'left');pg.y=y+8}
const PREAMBLE_AMR=['بعد الاطلاع على القانون رقم 42 لسنة 79 بشأن الإدارة المحلية ولائحته التنفيذية وما صدر بشأنها من تعديلات .','وعلى القانون رقم 81 لسنة 2016م بشأن الخدمة المدنية ولائحته التنفيذية .',
 'وعلى قرار محافظة الجيزة رقم 8157 لسنة 2018م بالتفويض في بعض الاختصاصات .','وبناءً على مذكرة مدير عام الإدارات الهندسية .','ولصالح سير العمل .'];
/* f: [مفتاح، عنوان، نوع] — النوع: t نص، l نص طويل، d تاريخ، c اختيار (opts)، m اختيار متعدد، g جدول (cols, rows) — {sec} عنوان جزء في الشاشة */
const BLANKS={
 amr:{name:'أمر إداري',ic:'📜',f:[['idara','الإدارة (في الترويسة)','t','إدارة الموارد البشرية'],['no','رقم الأمر','t'],['date','التاريخ','d'],['m1','مادة أولى','l','يكلف السيد / … من العاملين بالحي …']],
  async draw(pg,v){await drawHeader(pg,['محافظة الجيزة','حي الهرم',v.idara||'']);pg.para('أمـــــر إداري',{size:19,align:'center',gap:0});
   pg.para(`رقــم ( ${v.no||'          '} ) بتاريخ ${dateTxt(v.date)}`,{size:13,align:'center',gap:6});pg.para('رئيس حي الهرم ..',{size:13.5,align:'right',gap:0});
   PREAMBLE_AMR.forEach(t=>pg.para('- '+t,{size:12.5,gap:0,lh:1.8,indent:6}));pg.para('قـــــرر',{size:15,align:'center',gap:0});
   pg.para('مــادة أولـــى :-',{size:13.5,align:'right',underline:true,gap:0});pg.para(v.m1||dots(150),{size:13,gap:2});
   pg.para('مــادة ثانية :-',{size:13.5,align:'right',underline:true,gap:0});pg.para('على جميع الإدارات والجهات المعنية تنفيذ هذا القرار كلاً فيما يخصه والتأشير به في السجلات اعتباراً من تاريخ صدوره ويلغى كل ما يخالف من قرارات .',{size:13,gap:8});
   pg.para('وتفضلوا بقبول فائق الاحترام والتقدير',{size:15,align:'center',gap:2});drawChiefSig(pg,'وكيل الوزارة')}},
 mamuriya:{name:'مأمورية مصلحية',ic:'🚗',half:1,f:[['name','الاسم','t'],['date','التاريخ','d'],['idara','الإدارة','t','إدارة التنظيم'],['jiha','جهة المأمورية','t'],['tahrir','تحريراً في','d']],
  async draw(pg,v){await drawHeader(pg,['محافظة الجيزة','حي الهرم']);pg.y=80;pg.para('( مأمـــورية مصلـــحية )',{size:15,align:'center',gap:2});
   [['الاســــم /',v.name],['التاريخ /',v.date?dateTxt(v.date):''],['الإدارة /',v.idara],['جهة المأمورية /',v.jiha]].forEach(p=>kvRow(pg,[p],{dots:60,lh:1.8}));
   kvRow(pg,[['تحريراً في :',dateTxt(v.tahrir)]],{lh:1.9});sig3(pg,'مدير الإدارة','','يعتمد ..,',16);sig3(pg,'','','سكرتير عام حي الهرم',22)}},
 khatsayr:{name:'خط سير',ic:'🧭',half:1,f:[['name','الاسم','t'],['date','التاريخ','d'],['idara','الإدارة','t','إدارة التنظيم'],['jiha','الجهة','t'],['tahrir','تحريراً في','d']],
  async draw(pg,v){await drawHeader(pg,['محافظة الجيزة','حي الهرم']);pg.y=80;pg.para('خط سير',{size:16,align:'center',gap:2});
   [['الاســــم /',v.name],['التاريخ /',v.date?dateTxt(v.date):''],['الإدارة /',v.idara],['الجهة /',v.jiha]].forEach(p=>kvRow(pg,[p],{dots:60,lh:1.8}));
   kvRow(pg,[['تحريراً في :',dateTxt(v.tahrir)]],{lh:1.9});sig3(pg,'مدير الإدارة','','يعتمد ..,',16);sig3(pg,'','','سكرتير عام حي الهرم',22)}},
 izn:{name:'إذن صباحي',ic:'🕗',half:1,f:[['name','الاسم','t'],['idara','من العاملين بإدارة','t','التنظيم'],['day','عن اليوم','t'],['date','الموافق','d']],
  async draw(pg,v){await drawHeader(pg,['محافظة الجيزة','حي الهرم']);pg.y=84;pg.para('( اذن صباحى )',{size:15,align:'center',gap:4});
   pg.para(`مقدمه لسيادتكم / ${v.name||dots(45)} من العاملين بإدارة ${v.idara||dots(20)}`,{size:12.5,gap:0});
   pg.para(`ارجو التكرم بالموافقة على منحي إذن صباحى عن اليوم ${v.day||dots(20)} الموافق ${dateTxt(v.date)}`,{size:12.5,gap:0});
   pg.para('علماً بأنني لم أقوم بالتوقيع في سجلات الحضور اليوم وذلك لظروف خاصة ..',{size:12.5,align:'center',gap:2});
   pg.para('وتفضلوا سيادتكم بقبول فائق الاحترام',{size:13,align:'center',gap:0});sig3(pg,'مدير الإدارة','','مقدمه لسيادتكم',14);
   sig3(pg,'','','سكرتير عام حي الهرم',22);if(S.secName)sig3(pg,'','',S.secName,18)}},
 salahia:{name:'شهادة صلاحية الأعمال للترخيص',ic:'✅',f:[{sec:'بيانات المهندس / المكتب الهندسي'},['oName','الاسم','t'],['oCr','السجل التجاري','t'],['oTax','البطاقة الضريبية','t'],['oCat','فئة الأعمال','t'],['oSyn','رقم قيد النقابة','t'],['oCons','رقم الاستشاري','t'],['oNid','الرقم القومي (مهندس)','t'],['oAddr','العنوان','t'],['oMob','رقم المحمول','t'],
   {sec:'بيانات المهندس المسئول بالمكتب الهندسي'},['eName','الاسم','t'],['eNid','الرقم القومي (مهندس)','t'],['eSyn','رقم قيد النقابة','t'],['eCons','رقم الاستشاري','t'],
   {sec:'بيانات الموقع'},['plot','رقم القطعة','t'],['block','رقم البلوك','t'],['street','شارع','t'],['area','منطقة','t'],{sec:'الاعتماد'},['sName','اعتماد المهندس / ممثل المكتب: الاسم','t']],
  async draw(pg,v){await drawHeader(pg);pg.para('شهادة صلاحية الأعمال للترخيص',{size:16,align:'center',underline:true,gap:2});H3(pg,'بيانات المهندس / المكتب الهندسي');
   kvRow(pg,[['الاســـم /',v.oName],['السجل التجاري /',v.oCr]]);kvRow(pg,[['البطاقة الضريبية /',v.oTax],['فئة الأعمال /',v.oCat]]);kvRow(pg,[['رقم قيد النقابة /',v.oSyn]]);
   kvRow(pg,[['رقم الاستشاري /',v.oCons],['الرقم القومي ( مهندس ) /',v.oNid]]);kvRow(pg,[['العنوان /',v.oAddr]],{dots:80});kvRow(pg,[['رقم المحمول /',v.oMob]]);
   H3(pg,'بيانات المهندس المسئول بالمكتب الهندسي');kvRow(pg,[['الاســـم /',v.eName],['الرقم القومي ( مهندس ) /',v.eNid]]);kvRow(pg,[['رقم قيد النقابة /',v.eSyn],['رقم الاستشاري /',v.eCons]]);
   H3(pg,'بيانات الموقع');kvRow(pg,[['رقم القطعة',v.plot],['رقم البلوك',v.block],['شارع',v.street]],{dots:12});kvRow(pg,[['منطقة',v.area]]);
   H3(pg,'إقرار المهندس / ممثل المكتب الهندسي');pg.para('نقر نحن المهندس / ممثل المكتب الهندسي بأن جميع الرسومات والمستندات المقدمة منا ( فيما عدا ما يخص سند الملكية والذي يعتبر مسئولية المالك ) متوافقة مع أحكام قانون البناء ولائحته التنفيذية والاشتراطات التخطيطية والبنائية وأن هذه الأعمال صالحة للترخيص .',{size:13,gap:6});
   pg.para('اعتماد المهندس / ممثل المكتب الهندسي',{size:13,align:'right',gap:0});kvRow(pg,[['الاسم /',v.sName]],{dots:40});kvRow(pg,[['التوقيع /','']],{dots:40})}},
 talab:{name:'طلب ترخيص',ic:'🏗️',f:[{sec:'بيانات الطلب'},['rDate','تاريخ الطلب','d'],['rNo','رقم الطلب','t'],['kind','نوع الترخيص','m',null,['بناء جديد','تعلية','إضافة','تعديل','استكمال','ترميم','تدعيم','تشطيبات خارجية','هدم']],
   {sec:'بيانات الموقع'},['plot','رقم القطعة','t'],['street','شارع','t'],['hay','حي','t','الهرم'],['area','منطقة','t'],['city','مدينة','t'],['gov','محافظة','t','الجيزة'],
   {sec:'بيانات المالك (أو من يمثله قانوناً)'},['oName','الاسم','t'],['oNid','رقم قومي','t'],['oNo','العنوان: عقار رقم','t'],['oStreet','شارع','t'],['oHay','حي','t'],['oArea','منطقة','t'],['oCity','مدينة','t'],['oGov','محافظة','t'],
   {sec:'بيانات إثبات الملكية'},['sanad','سند الملكية','t'],['sNo','رقم','t'],['sDate','تاريخ','d'],['landArea','مساحة الأرض','t'],
   {sec:'بيانات المهندس / المكتب الهندسي المتقدم'},['eName','الاسم','t'],['eReg','السجل الهندسي','t'],['eTax','البطاقة الضريبية','t'],['eCat','فئة الأعمال الصادر لها الترخيص','t'],['eSyn','رقم القيد بالنقابة','t'],['eCons','رقم الاستشاري','t'],['eNid','رقم قومي مهندس','t'],
   ['eNo','العنوان: عقار رقم','t'],['eStreet','شارع','t'],['ePhone','تليفون','t'],['eFax','فاكس','t'],['eMob','محمول','t'],['eMail','بريد إلكتروني','t'],
   {sec:'التكاليف والغرض'},['cost','إجمالي تكاليف الأعمال (جنيه)','t'],['use','الغرض من استعمال المبنى','m',null,['سكنى','إدارى','تجارى','ترفيهى','استعمالات متعددة']],
   {sec:'بيان الأعمال المطلوب الترخيص لها'},['floors','عدد الأدوار','t'],['hTotal','الارتفاع الكلي','t'],['hAllowed','الارتفاع المسموح','t'],['hFence','ارتفاع السور','t'],['hBase','ارتفاع البدروم عن سطح الأرض','t'],
   ['fl','بيانات الأدوار','g',null,null,['البيان','نسبة البناء','المساحة','الارتفاع','الاستخدام'],6],
   ['rt','بيان الارتدادات','g',null,null,['الجهة','جار','شارع','مسافة الارتداد'],4,[['البحرية'],['الشرقية'],['القبلية'],['الغربية']]],
   {sec:'وصف المبنى (في حالة إضافة / تعديل / تعلية / ترميم / تدعيم / هدم)'},['exFloors','عدد الأدوار القائمة','t'],['exH','الارتفاع الكلي للمبنى','t'],['exUnits','عدد الوحدات بالدور','t'],['exShops','عدد المحلات التجارية','t'],['exPark','عدد أماكن السيارات','t'],['exAnnex','الملحقات','t'],
   ['notes','ملاحظات','l']],
  async draw(pg,v){pg.y=40;pg.para('طـــلب ترخيــــص',{size:18,align:'center',underline:true,gap:2});H3(pg,'بيانات الطلب');
   kvRow(pg,[['تاريخ الطلب :',v.rDate?dateTxt(v.rDate):'..... / ..... / ......'],['رقم الطلب :',v.rNo]]);pg.para('( يملأ بمعرفة الموظف المختص )',{size:11,align:'center',gap:0,lh:1.5});
   H3(pg,'نــوع الترخيص');choiceRow(pg,'',BLANKS.talab.f.find(f=>f[0]==='kind')[4],v.kind);
   H3(pg,'بيــانات الموقع');kvRow(pg,[['رقم القطعة :',v.plot],['شارع :',v.street]]);kvRow(pg,[['حــى :',v.hay],['منطقة / مدينة :',[v.area,v.city].filter(Boolean).join(' / ')]]);kvRow(pg,[['محافظة :',v.gov]]);
   H3(pg,'بيــانات المــالك ( او من يمثله قانونا )');kvRow(pg,[['الاسم :',v.oName],['رقم قومي :',v.oNid]]);kvRow(pg,[['العنوان : عقار رقم :',v.oNo],['شارع :',v.oStreet]]);
   kvRow(pg,[['حــى :',v.oHay],['منطقة / مدينة :',[v.oArea,v.oCity].filter(Boolean).join(' / ')]]);kvRow(pg,[['محافظة :',v.oGov]]);
   H3(pg,'بيانات اثبات الملكية');kvRow(pg,[['سند الملكية :',v.sanad],['رقم :',v.sNo],['تاريخ :',v.sDate?dateTxt(v.sDate):'']],{dots:12});kvRow(pg,[['مساحة الأرض :',v.landArea]]);
   H3(pg,'بيانات المهندس / المكتب الهندسى المتقدم لطلب الترخيص');kvRow(pg,[['الاسم :',v.eName]],{dots:60});kvRow(pg,[['السجل الهندسي :',v.eReg],['البطاقة الضريبية :',v.eTax]]);
   kvRow(pg,[['فئة الأعمال الصادر لها الترخيص :',v.eCat]]);kvRow(pg,[['رقم القيد بالنقابة :',v.eSyn],['رقم الاستشاري :',v.eCons]]);kvRow(pg,[['رقم قومي مهندس :',v.eNid]]);
   kvRow(pg,[['العنوان : عقار رقم :',v.eNo],['شارع :',v.eStreet]]);kvRow(pg,[['تليفون :',v.ePhone],['فاكس :',v.eFax],['محمول :',v.eMob]],{dots:12});kvRow(pg,[['بريد إلكتروني :',v.eMail]]);
   H3(pg,'بيان اجمالى تكاليف الأعمال المطلوب الترخيص لها');const cn=num(v.cost);
   pg.para(`المبلغ ( ${String(v.cost||'').trim()?toAr(fmtN(cn)):dots(30)} ) ${cn?numWords(cn)+' ':''}جنيهاً مصرياً فقط لا غير`,{size:12.5,gap:0});pg.para('( مرفق نموذج حساب قيمة التكاليف )',{size:11,align:'center',gap:0,lh:1.5});
   H3(pg,'الغرض من استعمال المبنى المطلوب إنشاؤه');choiceRow(pg,'',BLANKS.talab.f.find(f=>f[0]==='use')[4],v.use);
   H3(pg,'بيان الأعمال المطلوب الترخيص لها');kvRow(pg,[['عدد الأدوار :',v.floors],['الارتفاع الكلي :',v.hTotal]]);kvRow(pg,[['الارتفاع المسموح :',v.hAllowed],['ارتفاع السور :',v.hFence]]);kvRow(pg,[['ارتفاع البدروم عن سطح الأرض :',v.hBase]]);
   const g=(k,n)=>{const a=Array.isArray(v[k])?v[k]:[];return Array.from({length:n},(_,i)=>a[i]||[])};
   H3(pg,'بيـانات الأدوار');pg.table([{l:'م',w:5},{l:'البيان',w:25},{l:'نسبة البناء',w:14},{l:'المساحة',w:14},{l:'الارتفاع',w:14},{l:'الاستخدام',w:20}],g('fl',6).map((r,i)=>[String(i+1),r[0]||'',r[1]||'',r[2]||'',r[3]||'',r[4]||'']),{size:11});
   H3(pg,'بيــان الارتدادات');const sides=['البحرية','الشرقية','القبلية','الغربية'];pg.table([{l:'م',w:5},{l:'الجهة',w:20},{l:'وصف الجهة: جار',w:22},{l:'وصف الجهة: شارع',w:22},{l:'مسافة الارتداد',w:20}],g('rt',4).map((r,i)=>[String(i+1),sides[i],r[1]||'',r[2]||'',r[3]||'']),{size:11});
   H3(pg,'وصف المبنى ( يملأ فقط فى حالة طلب إضافة / تعديل / تعلية / ترميم / تدعيم المبانى القائمة / هدم )');
   kvRow(pg,[['عدد الأدوار القائمة :',v.exFloors],['الارتفاع الكلي للمبنى :',v.exH]]);kvRow(pg,[['عدد الوحدات بالدور :',v.exUnits],['عدد المحلات التجارية :',v.exShops]]);kvRow(pg,[['عدد أماكن السيارات :',v.exPark],['الملحقات :',v.exAnnex]]);
   pg.para('ملاحظات : '+(v.notes||dots(160)),{size:12.5,gap:8});sig3(pg,'','','توقيع المهندس / ممثل المكتب الهندسى',20);sig3(pg,'ختم المكتب :','','',40);pg.y+=30}}};

let curBlank=null;
function vBlanks(a){a.innerHTML=`<header class="top"><button class="iconbtn" id="back">→</button><h1>النماذج الفاضية<span class="sub">بتتكتب يدوي — وكل نموذج بيفتكر آخر بيانات</span></h1></header>
 ${Object.entries(BLANKS).map(([k,b])=>`<button class="bigbtn" data-bl="${k}"><span class="ic" style="background:#5b6b82">${b.ic}</span><span><b>${b.name}</b><small>${BLANK_LAST[k]?'آخر بيانات محفوظة — عدّل واطبع':'جديد'}</small></span></button>`).join('')}
 <button class="bigbtn" disabled style="opacity:.55"><span class="ic" style="background:#5b6b82">🚘</span><span><b>فحص جراجات</b><small>مستني ملف الوورد</small></span></button>`;
 $('#back').onclick=()=>go('home');a.querySelectorAll('[data-bl]').forEach(b=>b.onclick=()=>{const k=b.dataset.bl,spec=BLANKS[k];const v={};
  for(const f of spec.f)if(Array.isArray(f)&&f[3]!=null)v[f[0]]=f[3];curBlank={k,v:{...v,...JSON.parse(JSON.stringify(BLANK_LAST[k]||{}))}};go('blank')})}
function vBlank(a){const{k,v}=curBlank,spec=BLANKS[k];let html='',open=false;
 const inp=f=>{const[key,l,t,,opts,cols,rows,fixed]=f;const val=v[key];
  if(t==='m'||t==='c'){const sel=new Set(String(val||'').split('|').filter(Boolean));return `<div style="margin-bottom:10px"><div style="font-size:13px;color:var(--mute);margin-bottom:4px">${l}</div><div class="chips">${opts.map(o=>`<button class="chip ${sel.has(o)?'on':''}" data-ch="${key}" data-v="${esc(o)}" data-multi="${t==='m'?1:0}" type="button">${o}</button>`).join('')}</div></div>`}
  if(t==='g'){const arr=Array.isArray(val)?val:[];return `<div style="margin-bottom:10px"><div style="font-size:13px;color:var(--mute);margin-bottom:4px">${l}</div><div style="overflow-x:auto"><table class="gtab"><tr>${cols.map(c=>`<th>${c}</th>`).join('')}</tr>
   ${Array.from({length:rows},(_,i)=>`<tr>${cols.map((c,j)=>fixed&&j===0?`<td><b style="font-size:13px">${fixed[i][0]}</b></td>`:`<td><input data-g="${key}" data-r="${i}" data-c="${j}" value="${esc((arr[i]||[])[j]||'')}"></td>`).join('')}</tr>`).join('')}</table></div></div>`}
  const long=t==='l';return `<label class="f"><span>${l}</span><div class="fwrap">${long?`<textarea data-b="${key}" rows="3" style="padding-left:46px">${esc(val||'')}</textarea>`:`<input data-b="${key}" ${t==='d'?'type="date"':''} value="${esc(val||'')}">`}${t==='d'?'':`<button class="mic-s" data-bm="${key}" type="button">🎤</button>`}</div></label>`};
 for(const f of spec.f){if(!Array.isArray(f)){if(open)html+='</div>';html+=`<div class="card"><h3>${f.sec}</h3>`;open=true;continue}if(!open){html+='<div class="card">';open=true}html+=inp(f)}if(open)html+='</div>';
 a.innerHTML=`<header class="top"><button class="iconbtn" id="back">→</button><h1>${spec.ic} ${spec.name}<span class="sub">مش مربوط بمخالفة</span></h1></header>${html}
 <button class="btn ghost" id="bclear">🧹 فضّي كل الخانات</button>
 <div class="bar"><div class="in"><button class="btn ok" id="bprev">معاينة ←</button></div></div>`;
 $('#back').onclick=()=>go('blanks');
 a.querySelectorAll('[data-b]').forEach(i=>i.oninput=()=>{v[i.dataset.b]=i.value});
 a.querySelectorAll('[data-g]').forEach(i=>i.oninput=()=>{const key=i.dataset.g;v[key]=Array.isArray(v[key])?v[key]:[];const r=+i.dataset.r;v[key][r]=v[key][r]||[];v[key][r][+i.dataset.c]=i.value});
 a.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>{const key=b.dataset.ch;let sel=String(v[key]||'').split('|').filter(Boolean);const o=b.dataset.v;
  if(b.dataset.multi==='1')sel=sel.includes(o)?sel.filter(x=>x!==o):[...sel,o];else sel=sel.includes(o)?[]:[o];v[key]=sel.join('|');keepScroll(render)});
 a.querySelectorAll('[data-bm]').forEach(b=>b.onclick=()=>{const key=b.dataset.bm,el=a.querySelector(`[data-b="${key}"]`);listenField('bl'+key,'x',{show:t=>{el.value=t},
  done:t=>{let s=t.trim();if(/رقم|No|nid|Nid|cost|floors|Syn|Cons|Mob|Phone|Tax|plot|block/i.test(key))s=VParser.spokenToDigits(s);el.value=s;v[key]=s},state:s=>{b.textContent=s==='listening'?'⏺':'🎤'}})});
 $('#bclear').onclick=e=>{const b=e.target;if(b.dataset.sure){for(const key of Object.keys(v))delete v[key];render()}else{b.dataset.sure=1;b.textContent='متأكد؟ اضغط تاني'}};
 $('#bprev').onclick=()=>go('blankprev')}
async function vBlankPrev(a){const{k,v}=curBlank,spec=BLANKS[k];
 a.innerHTML=`<header class="top"><button class="iconbtn" id="back">→</button><h1>المعاينة<span class="sub">${spec.name}</span></h1></header><div class="spin"></div>`;$('#back').onclick=()=>go('blank');
 try{BLANK_LAST[k]=JSON.parse(JSON.stringify(v));await Plat.store.set('blankLast',BLANK_LAST);
  await fontsReady();const pg=new Pager({half:spec.half});await spec.draw(pg,v);const blob=await pagesPdf(pg.pages,spec.name);if(screen!=='blankprev')return;const name=`${spec.name}${v.name||v.oName?' - '+(v.name||v.oName):''}.pdf`;
  a.innerHTML=`<header class="top"><button class="iconbtn" id="back">→</button><h1>المعاينة<span class="sub">${spec.name} — البيانات اتحفظت للمرة الجاية</span></h1></header>
  ${pg.pages.map(cv=>`<div class="prev" style="margin-bottom:10px"><img src="${cv.toDataURL('image/jpeg',.75)}"></div>`).join('')}
  <div class="actions" style="margin-bottom:12px"><button class="btn ok" id="bsh">📤 إرسال / مشاركة</button><button class="btn" id="bop">🖨️ فتح للطباعة</button></div>
  <div class="actions"><button class="btn sec" id="bed">تعديل</button><button class="btn sec" id="bhome">الرئيسية</button></div>`;
  $('#back').onclick=$('#bed').onclick=()=>go('blank');$('#bhome').onclick=()=>go('home');
  $('#bsh').onclick=()=>Plat.files.share(blob,name).catch(()=>{});$('#bop').onclick=()=>Plat.files.open(blob,name).catch(()=>toast('مفيش برنامج يفتح PDF',3000));
  Plat.files.save(blob,name).catch(()=>{})}
 catch(e){a.innerHTML+=`<div class="warn">مشكلة: ${esc(e&&e.message||e)}</div>`}}
