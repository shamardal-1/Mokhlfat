/* docs.js — صفحة القضية (العقار) + المستندات الجديدة (خطاب لجهة، قرار إزالة إداري، أنواع مضافة من الإعدادات)
   يتحمّل قبل app.js، وبيستخدم الدوال والمتغيرات العامة اللي فيه وقت التشغيل بس. */
'use strict';

/* ============ storage ============ */
let DOCS=[];
async function loadDocs(){const d=await Plat.store.get('docs');DOCS=Array.isArray(d)?d.sort((a,b)=>b.updated-a.updated):[]}
async function saveDoc(d){d.updated=Date.now();const cp=JSON.parse(JSON.stringify(d));const i=DOCS.findIndex(x=>x.id===d.id);if(i>=0)DOCS[i]=cp;else DOCS.unshift(cp);
 DOCS.sort((a,b)=>b.updated-a.updated);await Plat.store.set('docs',DOCS)}
async function delDoc(id){DOCS=DOCS.filter(d=>d.id!==id);await Plat.store.set('docs',DOCS)}

/* ============ القضية = العقار: رقم القطعة + المنطقة (ولو مفيش رقم قطعة: الشارع + المنطقة) ============ */
const blankish=v=>isBlank(v)||String(v).trim()==='/';
const nk=s=>VParser.fold(toEn(String(s??''))).replace(/قطعه|رقم|منطقه|شارع/g,'').replace(/[\s\-–_\/\\.,،()«»"':]/g,'').toLowerCase();
const siteArea=o=>!blankish(o.area)?String(o.area).trim():REGIONS[o.region||'sahara'];
function propKeyOf(o){if(!blankish(o.plot))return 'p:'+nk(o.plot)+'|'+nk(siteArea(o));if(!blankish(o.street))return 's:'+nk(o.street)+'|'+nk(siteArea(o));return 'x:'+(o.id||'')}
function docCase(d){return d.caseId?CASES.find(c=>c.id===d.caseId):null}
function docKey(d){const c=docCase(d);return c?propKeyOf(c):propKeyOf({...d.prop,id:d.id})}
function properties(){const m=new Map();const get=k=>{if(!m.has(k))m.set(k,{key:k,cases:[],docs:[],updated:0});return m.get(k)};
 for(const c of CASES){const p=get(propKeyOf(c));p.cases.push(c);p.updated=Math.max(p.updated,c.updated||0)}
 for(const d of DOCS){const p=get(docKey(d));p.docs.push(d);p.updated=Math.max(p.updated,d.updated||0)}
 return [...m.values()].sort((a,b)=>b.updated-a.updated)}
const propOf=key=>properties().find(p=>p.key===key)||null;
function propSite(p){return p.cases[0]||(p.docs[0]&&p.docs[0].prop)||{}}
function propTitle(p){const o=propSite(p);return !blankish(o.plot)?`قطعة ${toAr(o.plot)}`:!blankish(o.street)?toAr(o.street):'بدون عنوان'}
function propSub(p){const o=propSite(p);return [!blankish(o.plot)&&!blankish(o.street)?toAr(o.street):'',siteArea(o)].filter(Boolean).join(' — ')}
function propNames(p){return [...new Set([...p.cases.map(c=>c.ownerName),...p.docs.map(d=>d.data&&d.data.name)].filter(x=>!blankish(x)).map(x=>String(x).trim()))]}
const normQ=s=>VParser.fold(VParser.toEn(String(s||''))).toLowerCase();
function propText(p){return normQ([...p.cases.flatMap(c=>[c.ownerName,c.ownerNid,c.plot,c.street,c.area,c.addrNo,c.addrStreet,c.addrArea,c.reportRegNo,c.stopRegNo,c.removalRegNo]),
 ...p.docs.flatMap(d=>[d.data&&d.data.name,d.data&&d.data.plot,d.data&&d.data.address,d.data&&d.data.nid])].join(' '))}
function searchProps(q){const n=normQ(q).trim();const all=properties();return n?all.filter(p=>propText(p).includes(n)):all}

/* ============ الجهات ============ */
const ACATS={amn:'أمنية',courts:'نيابات ومحاكم',gov:'محافظة وحي',central:'مركزية'};
const GREET='نهدي لسيادتكم أطيب الأمنيات وأرق التحيات ...';
const B_GEN=`${GREET}
إيماءً إلى محضر المخالفة رقم [رقم المحضر] المحرر ضد / [الاسم] .. عن الأعمال المخالفة بالعقار الكائن في القطعة رقم [رقم القطعة] [العنوان] .
في هذا الشأن نحيط سيادتكم علماً بأنه :-
- بالمعاينة على الطبيعة تبين [المخالفة] .`;
const B_POLICE=`${GREET}
إيماءً إلى محضر المخالفة رقم [رقم المحضر] المحرر ضد / [الاسم] .. للعقار الكائن في القطعة رقم [رقم القطعة] [العنوان] .
في هذا الشأن نحيط سيادتكم علماً بأنه :-
- بالمعاينة على الطبيعة تبين [المخالفة] .
- برجاء التكرم باستدعاء المذكور والتنبيه عليه مشدداً بوقف الأعمال المخالفة .. مع تحمله المسئولية القانونية والجنائية في حالة عدم التنفيذ .`;
const B_MARAFIQ=`إيماءً إلى محضر المخالفة رقم [رقم المحضر] المحرر ضد / [الاسم] .. للعقار الكائن في القطعة رقم [رقم القطعة] [العنوان] .
في هذا الشأن نحيط سيادتكم علماً أنه :-
بالمعاينة الظاهرية على الطبيعة تلاحظ لنا [المخالفة] .
وبناءً عليه تم تحرير محضر المخالفة المذكور .. وجاري المتابعة المستمرة من قبل الحي .`;
const B_AMN=`نتشرف بأن نرسل لسيادتكم قرار الإزالة الخاص بالعقار الكائن في القطعة رقم [رقم القطعة] [العنوان] ملك / [الاسم] .. عن [المخالفة] .
برجاء التكرم باتخاذ اللازم نحو الدراسة الأمنية تمهيداً للتنفيذ .`;
const B_COURT=`${GREET}
إيماءً إلى طلب سيادتكم بخصوص العقار الكائن في القطعة رقم [رقم القطعة] [العنوان] باسم / [الاسم] .
في هذا الشأن نحيط سيادتكم علماً أنه :-
- العقار محرر له محضر مخالفة رقم [رقم المحضر] عن [المخالفة] .
- وذلك دون أدنى مسئولية على الحي ..`;
const B_SHAHR=`${GREET}
إيماءً إلى الطلب الوارد إلينا من السيد / [الاسم] .. بخصوص الإفادة من الحي عن العقار الكائن في القطعة رقم [رقم القطعة] [العنوان] .. الصادر له ترخيص رقم [رقم الترخيص] .
نحيط علم سيادتكم أنه :-
- العقار محرر له محضر مخالفة رقم [رقم المحضر] عن [المخالفة] .
- وذلك دون أدنى مسئولية على الحي ..`;
const B_RAQABA=`الموضوع :-
إيماءً إلى الشكوى الواردة إلينا من سيادتكم بشأن العقار الكائن في القطعة رقم [رقم القطعة] [العنوان] .
العرض :-
- العقار صادر له ترخيص بناء رقم [رقم الترخيص] باسم / [الاسم] .
- العقار محرر له محضر مخالفة رقم [رقم المحضر] عن [المخالفة] .`;
const B_ATHAR=`${GREET}
نحيط سيادتكم علماً بأن المواطن / [الاسم] .. بالعقار الكائن في القطعة رقم [رقم القطعة] [العنوان] .
- [المخالفة] .
- برجاء موافاتنا بالموافقة من عدمه في ضوء ما سبق .`;
const B_ISHG=`بخصوص العقار الكائن في القطعة رقم [رقم القطعة] [العنوان] باسم / [الاسم] الحاصل على ترخيص بناء رقم [رقم الترخيص] .
نحيط سيادتكم علماً بأن العقار محرر له محضر مخالفة رقم [رقم المحضر] عن [المخالفة] .
برجاء اتخاذ اللازم قانوناً .`;
/* draft:1 = مفيش ملف وورد للجهة دي — اللقب والصيغة مبدئيين وتتراجع من الإعدادات */
const AGENCIES=[
 {id:'police',cat:'amn',name:'شرطة الأهرام',title:'السيد العميد / مأمور قسم شرطة الأهرام',body:B_POLICE},
 {id:'marafiq',cat:'amn',name:'شرطة المرافق',title:'السيد المقدم / رئيس مكتب شرطة المرافق بحي الهرم',body:B_MARAFIQ},
 {id:'amngiza',cat:'amn',name:'مديرية أمن الجيزة',title:'السيد اللواء / مساعد مدير أمن الجيزة للأمن العام',body:B_AMN},
 {id:'qism',cat:'amn',name:'القسم التابع له العقار',title:'السيد العميد / مأمور قسم شرطة [القسم]',body:B_POLICE,qism:1},
 {id:'niyabaidaria',cat:'courts',name:'النيابة الإدارية بالعجوزة',title:'السيد المستشار / رئيس النيابة الإدارية بالعجوزة',body:B_COURT,draft:1},
 {id:'october',cat:'courts',name:'نيابات ٦ أكتوبر',title:'السيد المستشار / المحامي العام الأول لنيابات ٦ أكتوبر الكلية',body:B_COURT},
 {id:'helwan',cat:'courts',name:'محكمة حلوان',title:'السيد المستشار / رئيس محكمة حلوان الابتدائية',body:B_COURT},
 {id:'governor',cat:'gov',name:'مكتب المحافظ',title:'السيد / محافظ الجيزة',body:B_GEN,draft:1},
 {id:'deputy',cat:'gov',name:'مكتب نائب المحافظ',title:'السيدة الدكتورة / نائب المحافظ',body:B_GEN},
 {id:'secgen',cat:'gov',name:'مكتب السكرتير العام بالمحافظة',title:'السيد / السكرتير العام لمحافظة الجيزة',body:B_GEN,draft:1},
 {id:'legalgov',cat:'gov',name:'الشؤون القانونية بالمحافظة',title:'السيد / مدير عام الشئون القانونية بمحافظة الجيزة',body:B_GEN,draft:1},
 {id:'enggov',cat:'gov',name:'مكتب هندسة المحافظة',title:'السيد المهندس / مدير مكتب هندسة المحافظة',body:B_GEN,draft:1},
 {id:'chief',cat:'gov',name:'مكتب رئيس الحي',title:'السيد / رئيس حي الهرم',body:B_GEN,draft:1},
 {id:'legalhay',cat:'gov',name:'الشؤون القانونية بالحي',title:'السيد / مدير الشئون القانونية بحي الهرم',body:B_GEN,draft:1},
 {id:'mutagh',cat:'gov',name:'المتغيرات المكانية بالحي',title:'السيد المهندس / مدير إدارة المتغيرات المكانية بحي الهرم',body:B_GEN,draft:1},
 {id:'ishghalat',cat:'gov',name:'الإشغالات',title:'السيد المهندس / مدير إدارة الإشغالات بحي الهرم',body:B_ISHG},
 {id:'shubbak',cat:'central',name:'شباك مجلس الوزراء',title:'السيد / مدير شباك مجلس الوزراء',body:B_GEN,draft:1},
 {id:'unified',cat:'central',name:'المنظومة الموحدة لرئاسة مجلس الوزراء',title:'السيد / مدير منظومة الشكاوى الحكومية الموحدة برئاسة مجلس الوزراء',body:B_GEN,draft:1},
 {id:'control',cat:'central',name:'مركز السيطرة',title:'السيد / مدير مركز السيطرة بمحافظة الجيزة',body:B_GEN,draft:1},
 {id:'localdev',cat:'central',name:'وزارة التنمية المحلية',title:'السيد / مدير مكتب وزير التنمية المحلية',body:B_GEN,draft:1},
 {id:'housing',cat:'central',name:'مديرية الإسكان والمرافق والمجتمعات العمرانية',title:'السيد المهندس / مدير مديرية الإسكان والمرافق – الجيزة',body:B_GEN},
 {id:'raqaba',cat:'central',name:'الرقابة الإدارية',title:'السادة / أعضاء هيئة الرقابة الإدارية',body:B_RAQABA},
 {id:'shahr',cat:'central',name:'الشهر العقاري',title:'السيد الأستاذ / رئيس مأمورية شهر عقاري الجيزة',body:B_SHAHR},
 {id:'athar',cat:'central',name:'الآثار',title:'السيد الدكتور / مدير عام منطقة آثار الهرم',body:B_ATHAR},
 {id:'azmat',cat:'central',name:'إدارة الأزمات',title:'السيدة الدكتورة / مديرة إدارة الأزمات والكوارث بمحافظة الجيزة',body:B_GEN}];
/* الجهات بعد تعديلات الإعدادات + الجهات المضافة ("أخرى" / أقسام الشرطة) */
function agencies(){const ed=S.agencyEdits||{};return [...AGENCIES.map(a=>({...a,...(ed[a.id]||{})})),...(S.agencyCustom||[])]}
const agencyById=id=>agencies().find(a=>a.id===id)||null;
function matchAgency(text){const t=normQ(text);let best=null,sc=0;
 for(const a of agencies()){const ws=normQ(a.name).split(/\s+/).filter(w=>w.length>2&&!['شرطه','مكتب','بالحي','بالمحافظه'].includes(w));
  const s=ws.filter(w=>t.includes(w)).length+(t.includes(normQ(a.name))?3:0);if(s>sc){sc=s;best=a}}
 if(!best&&/شرط/.test(t))best=agencyById('police');return best}

/* ============ أنواع المستندات ============ */
const DOC_FIELDS={
 reportNo:['رقم المحضر','reportRegNo'],name:['الاسم','ownerName'],nid:['الرقم القومي','ownerNid'],plot:['رقم القطعة','plot'],
 address:['العنوان','street'],licNo:['رقم الترخيص','licNo'],viol:['وصف المخالفة (المنطوق)',''],decNo:['رقم القرار','reportRegNo'],decDate:['التاريخ','']};
const DOC_TYPES={
 letter:{name:'خطاب لجهة',ic:'✉️',col:'#2f6f73',agency:true,fields:['reportNo','name','plot','address','licNo','viol'],bodyLabel:'المتن'},
 aremoval:{name:'قرار إزالة إداري',ic:'⛔',col:'#7a1f1f',fields:['decNo','decDate','name','nid','plot','address','viol'],bodyLabel:'إزالة التعدي الواقع من',
  body:'[المخالفة] — ملك / [الاسم] — رقم قومي [الرقم القومي] — بالقطعة رقم [رقم القطعة] [العنوان]'}};
function docTypes(){const o={...DOC_TYPES};for(const t of S.docTypesCustom||[])o[t.id]={name:t.name,ic:'📄',col:'#5b6b82',custom:1,heading:t.heading||t.name,
 fields:['reportNo','name','plot','address','licNo','viol'],bodyLabel:'المتن',body:t.body||''};return o}
const docType=id=>docTypes()[id]||{name:'مستند',ic:'📄',col:'#5b6b82',fields:[],bodyLabel:'المتن'};

/* ============ تعبئة من المحضر ============ */
function violText(c){const t=TPLS[tplOf(c)];let fl=valueFor('floorOne',c,{kind:'span'});fl=blankish(fl)?'':toAr(String(fl).trim());
 const area=!blankish(c.areaM2)?` بمسطح ${toAr(c.areaM2)} م٢`:'';
 if(!t.lic)return `صب وبناء ${fl||'……'} بدون ترخيص${area}`;
 return `${t.desc}${fl?' وذلك بـ'+fl:''}${area}`}
function reportNoOf(c){if(blankish(c.reportRegNo))return '';const d=(c.done&&c.done.report)||(c.reportRegDate&&/^\d{4}/.test(c.reportRegDate)?c.reportRegDate:'')||new Date(c.created||Date.now()).toISOString();
 return `${toAr(c.reportRegNo)} لسنة ${toAr(String(d).slice(0,4))}`}
function dataFromCase(c){const v=k=>blankish(c[k])?'':String(c[k]).trim();
 return {reportNo:reportNoOf(c),decNo:'',decDate:'',name:v('ownerName'),nid:v('ownerNid')?toAr(v('ownerNid')):'',plot:v('plot')?toAr(v('plot')):'',
  address:[v('street'),siteArea(c)].filter(Boolean).join(' – '),licNo:!blankish(c.licNo)?toAr(c.licNo)+(licYearOf(c)||!blankish(c.licYear)?' لسنة '+toAr(licYearOf(c)||c.licYear):''):'',viol:violText(c)}}
const PHOLD={'رقم المحضر':'reportNo','الاسم':'name','رقم القطعة':'plot','العنوان':'address','رقم الترخيص':'licNo','المخالفة':'viol','الرقم القومي':'nid'};
function fillTpl(tpl,data,extra={}){return String(tpl||'').replace(/\[([^\]]+)\]/g,(m,k)=>{if(k in extra)return extra[k]||'……';const f=PHOLD[k];if(!f)return m;const v=String(data[f]||'').trim();return v||'……'})}
function agencyTitle(a,d){if(!a)return '';return fillTpl(a.title,d.data,{'القسم':d.qism||''})}
function defaultBody(d){const T=docType(d.type);if(T.agency){const a=agencyById(d.agency);return a?fillTpl(a.body,d.data):''}return fillTpl(T.body,d.data)}

/* ============ المستند الحالي ============ */
let curDoc=null;   // {doc, back}
let curProp=null;  // مفتاح القضية المفتوحة
function newDoc(type,c){const d={id:'d_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),type,created:Date.now(),updated:Date.now(),
 caseId:c?c.id:'',prop:c?{plot:c.plot||'',street:c.street||'',area:c.area||'',region:c.region||'sahara'}:{plot:'',street:'',area:'',region:S.region||'sahara'},
 agency:'',qism:'',title:'',titleEdited:false,body:'',bodyEdited:false,data:c?dataFromCase(c):{reportNo:'',decNo:'',decDate:'',name:'',nid:'',plot:'',address:'',licNo:'',viol:''}};
 d.body=defaultBody(d);return d}
function openDoc(d,back){curDoc={doc:JSON.parse(JSON.stringify(d)),back:back||'home'};go('doc')}
function linkCase(d,c){d.caseId=c.id;d.prop={plot:c.plot||'',street:c.street||'',area:c.area||'',region:c.region||'sahara'};d.data={...d.data,...dataFromCase(c)};
 if(!d.titleEdited)d.title=agencyTitle(agencyById(d.agency),d);if(!d.bodyEdited)d.body=defaultBody(d)}

/* ============ الشاشات ============ */
const soon=(ic,l)=>`<button class="minibtn soon" type="button" disabled><span>${ic}</span>${l}<small>قريباً</small></button>`;
function propRow(p){const n=propNames(p);const kinds=[...new Set([...p.cases.flatMap(c=>Object.keys(c.done||{}).map(k=>FORMS[k]&&FORMS[k].short)),...p.docs.map(d=>docType(d.type).name)])].filter(Boolean);
 return `<div class="card case" data-prop="${esc(p.key)}"><b>${esc(propTitle(p))}</b> <small style="color:var(--mute)">${esc(propSub(p))}</small>
 <div class="meta">${n.length?esc(n.join('، ')):'بدون اسم'}</div>
 <div style="margin-top:6px">${kinds.map(k=>`<span class="tag done">${esc(k)}</span>`).join('')}</div></div>`}
function bindPropRows(root){root.querySelectorAll('[data-prop]').forEach(el=>el.onclick=()=>{curProp=el.dataset.prop;go('prop')})}

let pq='';
function vProps(a){const list=searchProps(pq);const all=properties().length;
 a.innerHTML=`<header class="top"><button class="iconbtn" id="back">→</button><h1>القضايا<span class="sub">${toAr(all)} عقار — كل عقار ورقه كله في مكان واحد</span></h1></header>
 <input id="q" placeholder="🔍 دور بالاسم أو الرقم القومي أو القطعة أو العنوان" value="${esc(pq)}" style="margin-bottom:12px">
 <div id="res">${list.length?list.map(propRow).join(''):`<div class="hint" style="margin-top:30px">${all?'مفيش نتايج':'لسه مفيش قضايا محفوظة'}</div>`}</div>`;
 $('#back').onclick=()=>go('home');bindPropRows(a);
 const qi=$('#q');qi.oninput=()=>{pq=qi.value;const l=searchProps(pq);$('#res').innerHTML=l.length?l.map(propRow).join(''):'<div class="hint" style="margin-top:30px">مفيش نتايج</div>';bindPropRows($('#res'))}}

let propSrc=null; // السجل اللي هتتعمل منه المستندات الجديدة
function vProp(a){const p=propOf(curProp);if(!p){go('props');return}
 const cases=[...p.cases].sort((x,y)=>(y.updated||0)-(x.updated||0));
 if(!propSrc||!cases.find(c=>c.id===propSrc))propSrc=cases[0]?cases[0].id:null;
 const src=cases.find(c=>c.id===propSrc);
 const items=[];
 for(const c of cases)for(const[k,dt]of Object.entries(c.done||{}))if(FORMS[k])items.push({t:dt,when:c.updated,kind:'form',form:k,c});
 for(const d of p.docs)items.push({t:new Date(d.created).toISOString().slice(0,10),when:d.created,kind:'doc',d});
 items.sort((x,y)=>String(y.t).localeCompare(String(x.t))||(y.when-x.when));
 const names=propNames(p),nids=[...new Set(cases.map(c=>c.ownerNid).filter(x=>!blankish(x)))];
 a.innerHTML=`<header class="top"><button class="iconbtn" id="back">→</button><h1>${esc(propTitle(p))}<span class="sub">${esc(propSub(p))}</span></h1></header>
 <div class="card"><div style="font-weight:700">${names.length?esc(names.join('، ')):'بدون اسم'}</div>${nids.length?`<div class="meta" style="color:var(--mute);font-size:13px">${nids.map(x=>toAr(x)).join('، ')}</div>`:''}</div>
 <div class="card"><h3>📂 ورق القضية (${toAr(items.length)})</h3>
 ${items.length?items.map((it,i)=>it.kind==='form'?`<button class="tl" data-i="${i}" type="button"><span class="ic" style="background:${FORMS[it.form].col}">${FORMS[it.form].ic}</span><span><b>${FORMS[it.form].short}</b><small>${fmtDate(it.t)}${it.c.ownerName?' · '+esc(it.c.ownerName):''}${it.c[it.form+'RegNo']?' · قيد '+toAr(it.c[it.form+'RegNo']):''}</small></span></button>`
  :`<button class="tl" data-i="${i}" type="button"><span class="ic" style="background:${docType(it.d.type).col}">${docType(it.d.type).ic}</span><span><b>${esc(docType(it.d.type).name)}${it.d.type==='letter'&&it.d.agency?' — '+esc((agencyById(it.d.agency)||{}).name||''):''}</b><small>${fmtDate(it.t)}${it.d.data&&it.d.data.name?' · '+esc(it.d.data.name):''}</small></span></button>`).join(''):'<div class="hint">لسه مفيش ورق</div>'}</div>
 <div class="card"><h3>➕ اعمل لنفس القضية</h3>
 ${cases.length>1?`<div class="hint" style="text-align:right;margin-bottom:6px">البيانات هتتاخد من:</div><div class="chips" style="margin-bottom:10px">${cases.map(c=>`<button class="chip ${c.id===propSrc?'on':''}" data-src="${c.id}" type="button">${esc(c.ownerName||'بدون اسم')}${c.reportRegNo?' · محضر '+toAr(c.reportRegNo):''}</button>`).join('')}</div>`:''}
 <div class="minigrid">
 ${src?['stop','removal'].map(k=>`<button class="minibtn" data-mk="${k}" type="button"><span>${FORMS[k].ic}</span>${FORMS[k].short}${src.done&&src.done[k]?'<small>اتعمل — فتح</small>':''}</button>`).join(''):''}
 <button class="minibtn" data-nd="letter" type="button"><span>✉️</span>خطاب لجهة</button>
 <button class="minibtn" data-nd="aremoval" type="button"><span>⛔</span>قرار إزالة إداري</button>
 ${(S.docTypesCustom||[]).map(t=>`<button class="minibtn" data-nd="${t.id}" type="button"><span>📄</span>${esc(t.name)}</button>`).join('')}
 ${soon('🔎','جواب تحريات')}${soon('📋','فحص تراخيص ١١٧')}${soon('📝','محضر تاني لنفس العقار')}</div></div>
 ${cases.length?`<details class="card"><summary>🗑️ حذف سجل</summary>${cases.map(c=>`<div class="row" style="justify-content:space-between;border-bottom:1px dashed var(--line);padding:6px 0"><span style="font-size:14px">${esc(c.ownerName||'بدون اسم')} · ${Object.keys(c.done||{}).map(k=>FORMS[k]&&FORMS[k].short).filter(Boolean).join(' + ')}</span><button class="btn ghost" data-del="${c.id}" style="width:auto;color:var(--bad)">حذف</button></div>`).join('')}
 <div class="hint" style="text-align:right">حذف السجل بيمسح المحضر والإيقاف والإزالة اللي جواه. الخطابات بتفضل.</div></details>`:''}`;
 $('#back').onclick=()=>go('props');
 a.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{const it=items[+b.dataset.i];if(it.kind==='form')startForm(it.form,JSON.parse(JSON.stringify(it.c)));else openDoc(it.d,'prop')});
 a.querySelectorAll('[data-src]').forEach(b=>b.onclick=()=>{propSrc=b.dataset.src;keepScroll(render)});
 a.querySelectorAll('[data-mk]').forEach(b=>b.onclick=()=>startForm(b.dataset.mk,JSON.parse(JSON.stringify(src))));
 a.querySelectorAll('[data-nd]').forEach(b=>b.onclick=()=>{const d=src?newDoc(b.dataset.nd,src):newDoc(b.dataset.nd,null);if(!src)d.prop={...propSite(p)};openDoc(d,'prop')});
 a.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(b.dataset.sure){delCase(b.dataset.del).then(()=>{propSrc=null;render()})}else{b.dataset.sure=1;b.textContent='متأكد؟'}})}

/* ---- محرر المستند (خطاب / إزالة إداري / نوع مضاف) ---- */
let agCat=null;
function vDoc(a){const d=curDoc.doc,T=docType(d.type),c=docCase(d);const ag=agencyById(d.agency);
 if(T.agency&&!agCat)agCat=ag?ag.cat:'amn';
 const fld=k=>{const[l]=DOC_FIELDS[k];const v=d.data[k]||'';const long=k==='viol'||k==='address';
  return `<label class="f"><span>${l}</span><div class="fwrap">${long?`<textarea data-d="${k}" rows="2" style="padding-left:46px;min-height:60px">${esc(v)}</textarea>`:`<input data-d="${k}" value="${esc(v)}" ${['reportNo','plot','nid','decNo'].includes(k)?'':''}>`}<button class="mic-s" data-dmic="${k}" type="button">🎤</button></div></label>`};
 a.innerHTML=`<header class="top"><button class="iconbtn" id="back">→</button><h1>${T.ic} ${esc(T.name)}<span class="sub">${c?'مربوط بقضية '+esc(c.ownerName||'')+(blankish(c.plot)?'':' — قطعة '+toAr(c.plot)):'مش مربوط بقضية'}</span></h1></header>
 <div class="card"><h3>🏠 القضية</h3>
 ${c?`<div class="row" style="justify-content:space-between"><span>${esc(c.ownerName||'بدون اسم')} · قطعة ${toAr(c.plot||'—')} · ${esc(siteArea(c))}</span><button class="btn ghost" id="unlink" style="width:auto;white-space:nowrap">فك الربط</button></div>`
  :`<input id="cq" placeholder="🔍 اختار قضية: اسم أو رقم قومي أو قطعة"><div id="cres"></div><div class="hint" style="text-align:right;margin-top:6px">أو سيبها واكتب البيانات بإيدك تحت.</div>`}</div>
 ${T.agency?`<div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">🏛️ الجهة</h3><button class="mic-s" id="agmic" type="button" style="position:static;transform:none">🎤</button></div>
 <div class="sw" style="margin:10px 0;flex-wrap:wrap">${Object.entries(ACATS).map(([k,l])=>`<button class="btn ${agCat===k?'':'sec'}" data-cat="${k}" type="button" style="padding:9px 8px;font-size:14px;flex:1 1 40%">${l}</button>`).join('')}</div>
 <div class="chips">${agencies().filter(x=>x.cat===agCat).map(x=>`<button class="chip ${d.agency===x.id?'on':''}" data-ag="${x.id}" type="button">${esc(x.name)}</button>`).join('')}<button class="chip ${d.agency==='__other'?'on':''}" data-ag="__other" type="button">أخرى…</button></div>
 ${ag&&ag.qism?`<label class="f" style="margin-top:10px"><span>اسم القسم</span><input id="qism" value="${esc(d.qism||'')}" placeholder="مثال: العمرانية"></label>`:''}
 ${d.agency==='__other'?`<div style="margin-top:10px"><label class="f"><span>اسم الجهة</span><input id="oname" value="${esc(d.otherName||'')}"></label><div class="hint" style="text-align:right">هتتحفظ في «${ACATS[agCat]}» وتلاقيها المرة الجاية.</div></div>`:''}
 <label class="f" style="margin-top:10px"><span>المرسل إليه (بيتطبع كده)</span><input id="title" value="${esc(d.title)}"></label></div>`:''}
 <div class="card"><h3>📋 البيانات</h3>${T.fields.map(fld).join('')}</div>
 <div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${esc(T.bodyLabel)}</h3><span class="row"><button class="btn ghost" id="rebody" style="width:auto;font-size:13px">↺ الصيغة الجاهزة</button><button class="mic-s" id="bmic" type="button" style="position:static;transform:none">🎤</button></span></div>
 <textarea id="body" rows="10" style="margin-top:8px">${esc(d.body)}</textarea>
 <div class="live-t" id="blive"></div>
 <div class="hint" style="text-align:right">المايك بيضيف كلامك في آخر المتن. ${d.bodyEdited?'':'المتن بيتحدّث لوحده مع البيانات لحد ما تعدّل فيه.'}</div></div>
 ${DOCS.find(x=>x.id===d.id)?`<button class="btn ghost" id="ddel" style="color:var(--bad)">حذف المستند</button>`:''}
 <div class="bar"><div class="in"><button class="btn ok" id="prev">معاينة ←</button></div></div>`;
 const refresh=()=>{if(T.agency&&!d.titleEdited){d.title=d.agency==='__other'?(d.otherName||''):agencyTitle(agencyById(d.agency),d);const ti=$('#title');if(ti)ti.value=d.title}
  if(!d.bodyEdited){d.body=defaultBody(d);const b=$('#body');if(b)b.value=d.body}};
 $('#back').onclick=()=>{curDoc.back==='prop'?go('prop'):go('home')};
 if($('#unlink'))$('#unlink').onclick=()=>{d.caseId='';keepScroll(render)};
 if($('#cq')){const cq=$('#cq');cq.oninput=()=>{const n=normQ(cq.value).trim();const r=n?CASES.filter(x=>normQ([x.ownerName,x.ownerNid,x.plot,x.street,x.area].join(' ')).includes(n)).slice(0,6):[];
  $('#cres').innerHTML=r.map(x=>`<button class="tl" data-pick="${x.id}" type="button"><span><b>${esc(x.ownerName||'بدون اسم')}</b><small>قطعة ${toAr(x.plot||'—')} · ${esc(siteArea(x))}</small></span></button>`).join('');
  $('#cres').querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{linkCase(d,CASES.find(x=>x.id===b.dataset.pick));render()})}}
 a.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{agCat=b.dataset.cat;keepScroll(render)});
 a.querySelectorAll('[data-ag]').forEach(b=>b.onclick=()=>{d.agency=b.dataset.ag;d.titleEdited=false;if(!d.bodyEdited||!d.body.trim())d.bodyEdited=false;refresh();keepScroll(render)});
 if($('#qism'))$('#qism').oninput=e=>{d.qism=e.target.value;refresh()};
 if($('#oname'))$('#oname').oninput=e=>{d.otherName=e.target.value;refresh()};
 if($('#title'))$('#title').oninput=e=>{d.title=e.target.value;d.titleEdited=true};
 if($('#agmic'))$('#agmic').onclick=()=>{const b=$('#agmic');listenField('agm','agency',{show:t=>{b.textContent='⏺'},done:t=>{const m=matchAgency(t);if(m){d.agency=m.id;agCat=m.cat;d.titleEdited=false;refresh();toast('الجهة: '+m.name);render()}else toast('مالقيتش جهة بالاسم ده — اختارها من القايمة')},
  state:s=>{b.textContent=s==='listening'?'⏺':'🎤'}})};
 a.querySelectorAll('[data-d]').forEach(i=>i.oninput=()=>{d.data[i.dataset.d]=i.value;if(!d.caseId&&i.dataset.d==='plot')d.prop.plot=i.value;refresh()});
 a.querySelectorAll('[data-dmic]').forEach(b=>b.onclick=()=>{const k=b.dataset.dmic,inp=a.querySelector(`[data-d="${k}"]`),pk=DOC_FIELDS[k][1];
  listenField('dm_'+k,pk||'x',{show:t=>{inp.value='';inp.placeholder=t},done:t=>{inp.placeholder='';let v=pk?normalizeField(pk,t):t.trim();if(['reportNo','plot','nid','decNo','licNo'].includes(k))v=toAr(v);inp.value=v;d.data[k]=v;refresh()},
   state:s=>{b.textContent=s==='listening'?'⏺':'🎤';b.style.background=s==='listening'?'#fde2e0':''}})});
 const body=$('#body');body.oninput=()=>{d.body=body.value;d.bodyEdited=true};
 $('#rebody').onclick=()=>{d.bodyEdited=false;refresh();keepScroll(render)};
 $('#bmic').onclick=()=>{const b=$('#bmic');listenField('bm','x',{show:t=>{$('#blive').textContent=t},done:t=>{$('#blive').textContent='';d.body=(d.body.replace(/\s+$/,'')+(d.body.trim()?'\n':'')+t.trim());d.bodyEdited=true;body.value=d.body},
  state:s=>{b.textContent=s==='listening'?'⏺':'🎤';b.style.background=s==='listening'?'#fde2e0':''}})};
 if($('#ddel'))$('#ddel').onclick=e=>{const b=e.target;if(b.dataset.sure){delDoc(d.id).then(()=>{curDoc.back==='prop'?go('prop'):go('home')})}else{b.dataset.sure=1;b.textContent='متأكد؟ اضغط تاني للحذف'}};
 $('#prev').onclick=()=>{if(T.agency&&!d.agency){toast('اختار الجهة الأول');return}if(d.agency==='__other'&&!String(d.otherName||'').trim()){toast('اكتب اسم الجهة');return}go('docprev')}}

/* ---- تحويل "أخرى" والأقسام لجهات محفوظة ---- */
function keepAgency(d){if(d.type!=='letter')return;S.agencyCustom=S.agencyCustom||[];
 if(d.agency==='__other'&&String(d.otherName||'').trim()){const n=d.otherName.trim();let x=S.agencyCustom.find(z=>z.name===n&&z.cat===agCat);
  if(!x){x={id:'cu_'+Date.now().toString(36),cat:agCat||'central',name:n,title:d.title||n,body:B_GEN,custom:1};S.agencyCustom.push(x)}d.agency=x.id;saveSettings()}
 const a=agencyById(d.agency);if(a&&a.qism&&String(d.qism||'').trim()){const n='قسم شرطة '+d.qism.trim();
  if(!S.agencyCustom.find(z=>z.name===n)){S.agencyCustom.push({id:'cu_'+Date.now().toString(36),cat:'amn',name:n,title:'السيد العميد / مأمور قسم شرطة '+d.qism.trim(),body:a.body,custom:1});saveSettings()}}}

/* ============ الطباعة: ترويسة + متن + توقيعات (A4) ============ */
const MR=48,ML=48,DSC=3;
class Pager{
 constructor(){this.pages=[];this.add()}
 add(){const cv=document.createElement('canvas');cv.width=Math.round(PW*DSC);cv.height=Math.round(PH*DSC);const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);
  x.scale(DSC,DSC);x.direction='rtl';x.textBaseline='alphabetic';x.fillStyle=INK;x.strokeStyle=INK;this.ctx=x;
  /* برواز مزدوج: خط تقيل برا + خط رفيع جوه */
  x.lineWidth=2.2;x.strokeRect(20,20,PW-40,PH-40);x.lineWidth=.7;x.strokeRect(25,25,PW-50,PH-50);this.pages.push(cv);this.y=this.pages.length>1?56:0}
 room(h){if(this.y+h>PH-46)this.add()}
 f(sz){this.ctx.font=`700 ${sz}px ${FONT}`}
 /* فقرة RTL بلف الكلام، ومحاذاة يمين/وسط/ضبط */
 para(text,o={}){const sz=o.size||13,lh=sz*(o.lh||1.95),R=PW-MR-(o.indent||0),W=PW-MR-ML-(o.indent||0);this.f(sz);const x=this.ctx;
  const ws=toAr(String(text)).split(/\s+/).filter(Boolean);if(!ws.length){this.y+=lh*.6;return}
  const sp=x.measureText(' ').width,wd=ws.map(w=>x.measureText(w).width);const lines=[];let cur=[],cw=0;
  ws.forEach((w,i)=>{const add=(cur.length?sp:0)+wd[i];if(cur.length&&cw+add>W){lines.push(cur);cur=[];cw=0}cur.push(i);cw+=(cur.length>1?sp:0)+wd[i]});if(cur.length)lines.push(cur);
  lines.forEach((ln,li)=>{this.room(lh);const base=this.y+lh*.72;const sum=ln.reduce((s,i)=>s+wd[i],0);let gap=sp;
   const last=li===lines.length-1;const al=o.align||'justify';if(al==='justify'&&!last&&ln.length>1)gap=Math.min((W-sum)/(ln.length-1),sp*5);
   const tot=sum+gap*(ln.length-1);let xx=al==='center'?PW/2+tot/2:R;const x0=xx;x.textAlign='right';
   for(const i of ln){x.fillText(ws[i],xx,base);xx-=wd[i]+gap}
   if(o.underline){x.lineWidth=.8;x.beginPath();x.moveTo(x0,base+3.5);x.lineTo(x0-tot,base+3.5);x.stroke()}
   this.y+=lh});this.y+=o.gap??2}
 text(t,xr,y,sz,al='right'){this.f(sz);this.ctx.textAlign=al;this.ctx.fillText(toAr(t),xr,y)}
}
async function drawHeader(pg){const x=pg.ctx;pg.text(S.hdr1||'محافظة الجيزة',PW-MR,52,13);pg.text(S.hdr2||'حي الهرم',PW-MR-8,70,13);pg.text(S.hdr3||'إدارة التنظيم',PW-MR,88,13);
 x.lineWidth=.8;x.beginPath();x.moveTo(PW-MR,93);x.lineTo(PW-MR-76,93);x.stroke();
 try{const im=await loadImg(S.logoBW?'img/logo-bw.png':'img/logo.png');const w=74,h=w*im.height/im.width;x.drawImage(im,ML,34,w,h)}catch(e){}
 pg.y=112}
/* التوقيعات الثابتة زي الورق: مهندس — مدير التنظيم — مدير عام الإدارات الهندسية، وتحتهم التوقيع / رئيس الحي */
function drawSigs(pg){pg.room(165);const y=pg.y+26;pg.text('مهندس',PW-MR-20,y,13);pg.text('مدير التنظيم',PW/2+30,y,13,'center');pg.text('مدير عام الإدارات الهندسية',ML+10,y,13,'left');
 const y2=y+78;pg.text('التوقيع',ML+120,y2,13,'center');pg.text(S.rais||'اللواء / أحمد محمد ثابت',ML+120,y2+30,13,'center');pg.text('( رئيس حي الهرم )',ML+120,y2+52,13,'center');pg.y=y2+60}
function bodyParas(pg,body){for(const raw of String(body||'').split('\n')){const l=raw.trim();if(!l){pg.y+=8;continue}
 if(/:\s*-\s*$/.test(l)&&l.length<70){pg.para(l,{underline:true,gap:2});continue}
 pg.para(l,{indent:/^[-–•]/.test(l)?6:0})}}
async function renderDocPages(d){applyPrintStyle();await document.fonts.load(`700 13px ${FONT}`,'أبجد ٠١٢ /');await document.fonts.ready;
 const pg=new Pager(),T=docType(d.type);await drawHeader(pg);
 if(d.type==='aremoval'){const n=String(d.data.decNo||'').trim(),dt=String(d.data.decDate||'').trim();
  pg.para(`قرار إزالة رقم ${n||'............'} بتاريخ ${dt?(fmtDate(dt)||dt):'....... / ....... / ٢٠م'}`,{size:15,align:'center',gap:6});
  pg.para('السيد رئيس حي الهرم :-',{size:15,align:'right',underline:true,gap:4});
  ['بعد الإطلاع على القانون رقم 43 لسنة 1979 بشأن الحكم المحلي ولائحته التنفيذية .','وعلى القانون رقم 119 لسنة 2008 بشأن تنظيم المباني ولائحته التنفيذية .','وعلى قرار التفويض الصادر لنا في بعض الاختصاصات رقم 8157 لسنة 2018 .'].forEach(t=>pg.para(t,{size:12.5,gap:0}));
  pg.para('قــــرر :-',{size:15,align:'right',gap:2});
  const tx=String(d.body||'').trim();pg.para('إزالة التعدي الواقع من : '+(tx||'.'.repeat(120)),{size:13,gap:8});
  const bh=Math.max(90,Math.min(200,PH-46-pg.y-31-10-4*21-166));pg.room(bh+41);pg.para('كروكي الموقع',{size:14,align:'center',gap:4});const x=pg.ctx;x.lineWidth=1;x.strokeRect(ML,pg.y,PW-ML-MR,bh);pg.y+=bh+10;
  ['1- يعمل بهذا القرار فور صدوره .. ويتم مخاطبة قسم الهرم لعمل تحريات لمرتكب المخالفة .','2- إذ على جميع الإدارات المعنية وشرطة المرافق تنفيذه كلاً فيما يخصه على وجه السرعة .',
   '3- يتم الحجز الإداري على المخالف بتكاليف المخالفة والإزالة من إدارة الحجز الإداري بالحي .','4- مع مراعاة تحرير المحاضر والقرارات اللازمة بعد الحصول على بيانات المخالف .'].forEach(t=>pg.para(t,{size:12,gap:0,lh:1.75}));
  drawSigs(pg);return pg.pages}
 if(T.agency){pg.para(d.title||'',{size:15.5,align:'center',underline:true,gap:2});pg.para('تحية طيبة .. وبعد',{size:13.5,align:'center',gap:8})}
 else{pg.para(T.heading||T.name,{size:16,align:'center',underline:true,gap:10})}
 bodyParas(pg,d.body);pg.y+=6;pg.para('وتفضلوا بقبول فائق الاحترام والتقدير',{size:14,align:'center',gap:4});drawSigs(pg);return pg.pages}
async function docPdf(d){const pages=await renderDocPages(d);const{PDFDocument}=window.PDFLib;const out=await PDFDocument.create();
 for(const cv of pages){const b64=cv.toDataURL('image/jpeg',.9).split(',')[1];const bytes=Uint8Array.from(atob(b64),ch=>ch.charCodeAt(0));const im=await out.embedJpg(bytes);
  const p=out.addPage([PW,PH]);p.drawImage(im,{x:0,y:0,width:PW,height:PH})}
 out.setTitle(docType(d.type).name);return{blob:new Blob([await out.save()],{type:'application/pdf'}),pages}}
const docFileName=d=>{const T=docType(d.type);const a=d.type==='letter'?(agencyById(d.agency)||{}).name||d.otherName||'':'';return `${T.name}${a?' - '+a:''}${d.data.plot?' - قطعة '+d.data.plot:''}${d.data.name?' - '+String(d.data.name).split(' ').slice(0,2).join(' '):''}.pdf`};

async function vDocPrev(a){const d=curDoc.doc;
 a.innerHTML=`<header class="top"><button class="iconbtn" id="back">→</button><h1>المعاينة<span class="sub">${esc(docType(d.type).name)}</span></h1></header><div class="spin"></div><div class="hint">بجهّز الورقة…</div>`;
 $('#back').onclick=()=>go('doc');
 try{keepAgency(d);const{blob,pages}=await docPdf(d);if(screen!=='docprev')return;const name=docFileName(d);
  a.innerHTML=`<header class="top"><button class="iconbtn" id="back">→</button><h1>المعاينة<span class="sub">${toAr(pages.length)} ${pages.length>1?'صفحات':'صفحة'} — راجع قبل الحفظ</span></h1></header>
  ${pages.map(cv=>`<div class="prev" style="margin-bottom:10px"><img src="${cv.toDataURL('image/jpeg',.75)}" alt="معاينة"></div>`).join('')}
  <div class="bar"><div class="in"><button class="btn sec" id="edit" style="flex:1">تعديل</button><button class="btn ok" id="save" style="flex:2">✓ تأكيد وحفظ</button></div></div>`;
  $('#back').onclick=$('#edit').onclick=()=>go('doc');
  $('#save').onclick=async()=>{$('#save').disabled=true;await saveDoc(d);curProp=docKey(d);let where='';try{const r=await Plat.files.save(blob,name);where=r.where}catch(e){toast('مقدرتش أحفظ الملف: '+(e.message||e),3500)}
   a.querySelector('.bar').remove();const box=document.createElement('div');box.className='card';box.style.marginTop='12px';
   box.innerHTML=`<h3>✓ اتحفظ في القضية${where?' — والملف في '+where:''}</h3><div class="actions" style="margin-bottom:10px"><button class="btn ok" id="share">📤 إرسال / مشاركة</button><button class="btn" id="print">🖨️ فتح للطباعة</button></div>
   <div class="actions"><button class="btn sec" id="toprop">صفحة القضية</button><button class="btn sec" id="home">الرئيسية</button></div>`;
   a.appendChild(box);box.scrollIntoView({behavior:'smooth'});
   $('#share').onclick=()=>Plat.files.share(blob,name).catch(e=>{if(e&&e.name!=='AbortError')toast('الإرسال اتلغى')});
   $('#print').onclick=()=>Plat.files.open(blob,name).catch(()=>toast('مفيش برنامج يفتح PDF — نزّل Google Drive أو أي قارئ PDF',3500));
   $('#toprop').onclick=()=>go('prop');$('#home').onclick=()=>go('home')}}
 catch(e){a.innerHTML+=`<div class="warn">حصلت مشكلة في تجهيز الورقة: ${esc(e&&e.message||e)}</div>`}}

/* ============ الإعدادات: الجهات وصيغها + أنواع المستندات ============ */
let agOpen=null;
function vAgencies(a){const ed=S.agencyEdits=S.agencyEdits||{};S.agencyCustom=S.agencyCustom||[];
 a.innerHTML=`<header class="top"><button class="iconbtn" id="back">→</button><h1>الجهات والصيغ<span class="sub">اللقب اللي بيتطبع + الصيغة الجاهزة لكل جهة</span></h1></header>
 <div class="warn">الصيغة بتستخدم الخانات دي وبتتملى لوحدها: [رقم المحضر] [الاسم] [رقم القطعة] [العنوان] [رقم الترخيص] [المخالفة]. الجهات المتعلّم عليها <b>مبدئي</b> مالهاش ملف وورد — راجع لقبها.</div>
 ${Object.entries(ACATS).map(([cat,l])=>`<div class="card"><h3>${l}</h3>${agencies().filter(x=>x.cat===cat).map(x=>`<div class="agrow">
  <button class="tl" data-open="${x.id}" type="button"><span><b>${esc(x.name)} ${x.draft&&!ed[x.id]?'<span class="tag" style="background:#fff3dd;color:var(--acc)">مبدئي</span>':''}${x.custom?'<span class="tag">مضافة</span>':''}</b><small>${esc(x.title)}</small></span></button>
  ${agOpen===x.id?`<div style="padding:6px 2px 10px">${x.custom?`<label class="f"><span>اسم الجهة</span><input data-an="${x.id}" value="${esc(x.name)}"></label>`:''}<label class="f"><span>المرسل إليه</span><input data-at="${x.id}" value="${esc(x.title)}"></label>
  <label class="f"><span>الصيغة الجاهزة</span><textarea data-ab="${x.id}" rows="8">${esc(x.body)}</textarea></label>
  ${x.custom?`<button class="btn ghost" data-adel="${x.id}" style="color:var(--bad)">حذف الجهة</button>`:ed[x.id]?`<button class="btn ghost" data-areset="${x.id}">↺ رجوع للأصل</button>`:''}</div>`:''}</div>`).join('')}
  <button class="btn ghost" data-anew="${cat}">+ جهة جديدة في ${l}</button></div>`).join('')}`;
 const upd=(id,k,v)=>{const cu=S.agencyCustom.find(z=>z.id===id);if(cu){cu[k]=v;return}ed[id]={...(ed[id]||{}),[k]:v}};
 $('#back').onclick=async()=>{await saveSettings();go('settings')};
 a.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{agOpen=agOpen===b.dataset.open?null:b.dataset.open;keepScroll(render)});
 a.querySelectorAll('[data-at]').forEach(i=>i.oninput=()=>upd(i.dataset.at,'title',i.value));
 a.querySelectorAll('[data-ab]').forEach(i=>i.oninput=()=>upd(i.dataset.ab,'body',i.value));
 a.querySelectorAll('[data-an]').forEach(i=>i.oninput=()=>upd(i.dataset.an,'name',i.value));
 a.querySelectorAll('[data-areset]').forEach(b=>b.onclick=()=>{delete ed[b.dataset.areset];saveSettings();keepScroll(render)});
 a.querySelectorAll('[data-adel]').forEach(b=>b.onclick=()=>{if(b.dataset.sure){S.agencyCustom=S.agencyCustom.filter(z=>z.id!==b.dataset.adel);saveSettings();keepScroll(render)}else{b.dataset.sure=1;b.textContent='متأكد؟'}});
 a.querySelectorAll('[data-anew]').forEach(b=>b.onclick=()=>{const id='cu_'+Date.now().toString(36);S.agencyCustom.push({id,cat:b.dataset.anew,name:'جهة جديدة',title:'السيد / ',body:B_GEN,custom:1});agOpen=id;saveSettings();keepScroll(render)})}

function vDTypes(a){S.docTypesCustom=S.docTypesCustom||[];
 const built=[['📝 محضر مخالفة أعمال','شغال'],['✋ قرار إيقاف أعمال','شغال'],['🏚️ قرار تصحيح / إزالة','شغال'],['⛔ قرار إزالة إداري','شغال'],['✉️ خطاب لجهة','شغال'],['📋 محضر لجنة (فحص تراخيص ١١٧)','قريباً'],['📊 كشف','قريباً']];
 a.innerHTML=`<header class="top"><button class="iconbtn" id="back">→</button><h1>أنواع المستندات<span class="sub">الأنواع الأساسية + أنواع تضيفها</span></h1></header>
 <div class="card"><h3>الأساسية</h3>${built.map(([n,s])=>`<div class="row" style="justify-content:space-between;padding:6px 0;border-bottom:1px dashed var(--line)"><span>${n}</span><span class="tag ${s==='شغال'?'done':''}">${s}</span></div>`).join('')}</div>
 <div class="card"><h3>أنواع مضافة</h3><div class="hint" style="text-align:right;margin-bottom:8px">النوع المضاف بيتطبع بنفس الترويسة والتوقيعات: عنوان في النص + متن. وبيظهر في صفحة القضية.</div>
 ${S.docTypesCustom.map(t=>`<div style="border-bottom:1px dashed var(--line);padding:8px 0"><label class="f"><span>اسم النوع</span><input data-tn="${t.id}" value="${esc(t.name)}"></label>
 <label class="f"><span>العنوان اللي بيتطبع فوق</span><input data-th="${t.id}" value="${esc(t.heading||'')}" placeholder="${esc(t.name)}"></label>
 <label class="f"><span>المتن الجاهز</span><textarea data-tb="${t.id}" rows="5">${esc(t.body||'')}</textarea></label><button class="btn ghost" data-tdel="${t.id}" style="color:var(--bad)">حذف النوع</button></div>`).join('')}
 <button class="btn sec" id="tnew">+ نوع جديد</button></div>`;
 const T=id=>S.docTypesCustom.find(t=>t.id===id);
 $('#back').onclick=async()=>{await saveSettings();go('settings')};
 a.querySelectorAll('[data-tn]').forEach(i=>i.oninput=()=>T(i.dataset.tn).name=i.value);
 a.querySelectorAll('[data-th]').forEach(i=>i.oninput=()=>T(i.dataset.th).heading=i.value);
 a.querySelectorAll('[data-tb]').forEach(i=>i.oninput=()=>T(i.dataset.tb).body=i.value);
 a.querySelectorAll('[data-tdel]').forEach(b=>b.onclick=()=>{if(b.dataset.sure){S.docTypesCustom=S.docTypesCustom.filter(t=>t.id!==b.dataset.tdel);saveSettings();render()}else{b.dataset.sure=1;b.textContent='متأكد؟'}});
 $('#tnew').onclick=()=>{S.docTypesCustom.push({id:'ty_'+Date.now().toString(36),name:'نوع جديد',heading:'',body:'إيماءً إلى … [الاسم] … القطعة رقم [رقم القطعة] [العنوان] .'});saveSettings();render()}}
