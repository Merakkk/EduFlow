const fs=require('fs'),path=require('path');
const base=JSON.parse(fs.readFileSync(path.join(__dirname,'dashboard.commands.json'),'utf8'))[0].params.commands;
const C={bg:'#FAF9F6',paper:'#FFFFFF',panel:'#F3F2EE',ink:'#252833',muted:'#737580',line:'#E6E5E0',accent:'#5351B5',pale:'#EEEDF8',orange:'#A85C39',green:'#47715E'};
const jobs=[{command:'command.batch',params:{label:'Dashboard approved concept',commands:base.map(s=>s.command==='page.rename'?{...s,params:{name:'EduFlow · Academic planner'}}:s)}}];
let steps=[],seq=0;
function n(type,name,x,y,width,height,props={}){steps.push({command:'node.create',as:'s'+(++seq),params:{type,name,x,y,width,height,parent:{$ref:'screen'},props,select:false}});}
function box(name,x,y,w,h,fill=C.paper,r=8,stroke){n('rectangle',name,x,y,w,h,{fill,cornerRadius:r,...(stroke?{stroke,strokeWeight:1}:{})});}
function t(s,x,y,size=14,color=C.ink,w=500,style='Regular',family='Segoe UI'){n('text',s,x,y,w,size*1.5,{characters:s,fontFamily:family,fontStyle:style,fontSize:size,lineHeight:'135%',fill:color,textAutoResize:'height'});}
function rule(x,y,w,color=C.line){box('Divider',x,y,w,1,color,0);}
function ico(kind,x,y,color=C.muted,size=18){const template=base.find(s=>s.command==='node.create'&&s.params.type==='vector'&&s.params.name===kind);if(template)n('vector',kind,x,y,size,size,{...template.params.props,stroke:color});else if(kind==='check')n('vector',kind,x,y,size,size,{path:'M3 10L8 15L17 5',fill:'none',stroke:color,strokeWeight:1.5,strokeCap:'round',strokeJoin:'round'});}
function tag(s,x,y,w=86,fill=C.panel,color=C.muted){box(s,x,y,w,25,fill,5);t(s,x+9,y+3,12,color,w-12);}
function button(s,x,y,w,primary=false,kind){box(s,x,y,w,40,primary?C.accent:C.bg,7,primary?null:C.line);if(kind)ico(kind,x+12,y+11,primary?C.paper:C.ink,17);t(s,x+(kind?39:15),y+9,14,primary?C.paper:C.ink,w-20,'Semibold');}
const courses=[
 {code:'IF-301',name:'Rekayasa Perangkat Lunak',lecturer:'Dr. Ir. Hermawan, M.T.',day:'Senin',time:'08.00–09.40',room:'Ruang 402, Gedung Baru',short:'Rekayasa Perangkat Lunak'},
 {code:'IF-302',name:'Desain & Analisis Algoritma',lecturer:'Prof. Supriadi, Ph.D.',day:'Selasa',time:'10.00–11.40',room:'Lab Komputasi A',short:'Desain & Analisis Algoritma'},
 {code:'IF-303',name:'Sistem Basis Data',lecturer:'Amalia Lestari, S.Kom., M.I.T.',day:'Senin',time:'13.00–14.40',room:'Lab Database 2',short:'Sistem Basis Data'},
 {code:'IF-304',name:'Pemrograman Web',lecturer:'Riza Fauzi, M.Cs.',day:'Kamis',time:'08.00–10.30',room:'Ruang 104, Gedung Teknik',short:'Pemrograman Web'},
 {code:'IF-305',name:'Kecerdasan Buatan',lecturer:'Dr. Eng. Yanuardi, S.T.',day:'Jumat',time:'09.00–11.30',room:'Ruang Seminar Utama',short:'Kecerdasan Buatan'}
];
const tasks=[['Analisis Kebutuhan Sistem CRM',0,'10 Nov','Proses','Tinggi'],['Implementasi Algoritma Prim',1,'12 Nov','Belum mulai','Tinggi'],['Logika Fuzzy Mamdani',4,'14 Nov','Proses','Sedang'],['Perancangan ERD Database Toko Online',2,'16 Nov','Belum mulai','Sedang'],['Slicing HTML/CSS Landing Page',3,'06 Nov','Selesai','Rendah']];
function start(name,nav,title,subtitle,index){
 steps=[];seq=0;
 steps.push({command:'node.create',as:'screen',params:{type:'frame',name:`EduFlow · ${name} · 1440`,x:index*1540,y:0,width:1440,height:1000,props:{fill:C.bg,clip:true},select:false}});
 // Copy the exact approved shell, keeping the original node names and native properties.
 for(const original of base){if(original.command!=='node.create'||original.as==='screen'||!(original.params.x<228))continue;const s=structuredClone(original);s.as='shell'+(++seq);if(s.params.name==='Active navigation')s.params.y=198+nav*47;if(s.params.type==='text'&&s.params.x===59&&s.params.y>=204&&s.params.y<=392){const active=s.params.y===204+nav*47;s.params.props.fill=active?C.ink:C.muted;s.params.props.fontStyle=active?'Semibold':'Regular';}steps.push(s);}
 t(name,276,29,13,C.muted,400);ico('search',1292,30);ico('bell',1335,30);box('Live dot',1376,36,6,6,C.green,3);
 t(title,274,75,38,C.ink,930,'Regular','Georgia');t(subtitle,276,137,14,C.muted,1000);
}
function finish(label){jobs.push({command:'command.batch',params:{label,commands:steps}});}

// 02 — Courses: scan the term, manage schedules, import a screenshot.
start('Mata kuliah',1,'Susun ritme belajarmu.','Semester 5 / Tahun akademik 2026/27 · 5 mata kuliah · 15 SKS',1);
button('Tambah mata kuliah',1180,94,212,true,'plus');
button('Semester 5',276,196,144);button('Impor screenshot',1190,196,202,false,'upload');
box('Search courses',436,196,404,40,C.paper,7,C.line);ico('search',449,207);t('Cari nama, kode, atau dosen',478,205,13,C.muted,340);
rule(276,262,1116);t('Mata kuliah',276,283,12,C.muted,500);t('Jadwal & ruangan',810,283,12,C.muted,350);t('SKS',1245,283,12,C.muted,80);
courses.forEach((c,i)=>{const y=326+i*105;t(c.code,296,y+1,11,C.muted,150);t(c.name,296,y+23,18,C.ink,480,'Semibold');t(c.lecturer,296,y+54,12,C.muted,470);box('Course identity',276,y+4,3,67,i===0?C.accent:'#C3C0CE',1);t(`${c.day} · ${c.time}`,810,y+17,14,C.ink,370);t(c.room,810,y+45,12,C.muted,355);t('3',1253,y+22,18,C.ink,50);t('···',1350,y+19,20,C.muted,35);rule(276,y+87,1116);});
box('Import guidance',276,889,1116,69,C.panel,9);ico('upload',296,913);t('Sudah punya jadwal dari kampus?',331,902,14,C.ink,650,'Semibold');t('Unggah screenshot, periksa hasil pembacaan, lalu pilih mata kuliah untuk ditambahkan.',331,926,12,C.muted,850);t('Impor jadwal →',1226,912,13,C.accent,150);
finish('Mata kuliah — term list');

// 03 — Tasks: work queue plus selected task details, with no invented new task fields.
start('Tugas',2,'Selesaikan satu per satu.','4 tugas aktif · 2 sedang dikerjakan · 1 sudah selesai',2);button('Tambah tugas',1225,94,167,true,'plus');
[['Semua',5],['Belum mulai',2],['Proses',2],['Selesai',1]].forEach(([label,count],i)=>{const x=[276,407,583,713][i];t(label,x,202,14,i?C.muted:C.ink,140,i?'Regular':'Semibold');tag(String(count),x+(i===1?103:label.length*8+12),199,30,i?C.panel:C.pale,i?C.muted:C.accent);});rule(276,239,1116);box('Selected tab underline',276,238,99,2,C.accent,0);
box('Search tasks',276,263,370,39,C.paper,7,C.line);ico('search',289,274);t('Cari judul tugas',318,272,13,C.muted,310);button('Semua mata kuliah',660,263,190);button('Prioritas',864,263,144);t('Aktif dahulu · deadline terdekat ↓',1040,273,13,C.muted,330);
// Left queue = 736 px, detail = 356 px.
t('Tugas / mata kuliah',310,337,12,C.muted,400);t('Deadline',784,337,12,C.muted,120);t('Status',905,337,12,C.muted,90);
tasks.forEach((r,i)=>{const y=376+i*91;if(!i)box('Selected task',276,y-7,736,85,C.pale,8);box('Complete task',291,y+12,16,16,r[3]==='Selesai'?C.accent:'none',4,r[3]==='Selesai'?null:'#B5B6BB');if(r[3]==='Selesai')ico('check',293,y+14,C.paper,12);t(r[0],324,y+1,14,C.ink,450,'Semibold');t(courses[r[1]].short,324,y+27,11,C.muted,420);t(r[2],786,y+2,13,i===0?C.orange:C.ink,104);t('Prioritas '+r[4].toLowerCase(),786,y+26,11,C.muted,110);tag(r[3],900,y+7,r[3].length>8?102:88,r[3]==='Proses'?C.pale:C.panel,r[3]==='Proses'?C.accent:C.muted);if(i)rule(276,y+76,736);});
t('Menampilkan 5 dari 5 tugas',276,871,12,C.muted,600);
box('Selected task details',1036,328,356,565,C.paper,10,C.line);t('Detail tugas',1058,350,12,C.muted,280);t('Analisis Kebutuhan\nSistem CRM',1058,384,21,C.ink,310,'Semibold');tag('Proses',1058,459,80,C.pale,C.accent);tag('Prioritas tinggi',1150,459,130,'#F5EDE7',C.orange);
t('Mata kuliah',1058,508,11,C.muted,310);t('Rekayasa Perangkat Lunak',1058,530,14,C.ink,310);t('Deadline',1058,570,11,C.muted,310);t('Selasa, 10 November 2026',1058,592,14,C.orange,310);
rule(1058,633,312);t('Deskripsi',1058,653,12,C.muted,310);t('Membuat dokumen SRS untuk rancangan\nsistem Customer Relationship Management\n(CRM) ritel.',1058,679,13,C.ink,310);
button('Edit tugas',1058,765,312);button('Tandai selesai',1058,820,312,true,'check');
finish('Tugas — queue and selected details');

// 04 — Calendar: retain the existing monthly calendar model.
start('Kalender',3,'Lihat ruang di antara jadwal.','November 2026 / Jadwal kuliah dan deadline dalam satu kalender',3);button('Tambah tugas',1225,94,167,true,'plus');
t('November 2026',276,203,23,C.ink,450,'Semibold');button('‹',553,198,40);button('›',603,198,40);button('Hari ini',660,198,92);tag('Jadwal kuliah',1003,204,133,C.pale,C.accent);tag('Deadline tugas',1148,204,145,'#F5EDE7',C.orange);rule(276,263,1116);
const gx=276,gy=321,cw=736/7,ch=87;
['Sen','Sel','Rab','Kam','Jum','Sab','Min'].forEach((day,i)=>t(day,gx+i*cw+13,286,12,C.muted,85));
box('Monthly calendar',gx,gy,736,ch*6,C.paper,8,C.line);
const deadlineLabels={6:'Slicing ✓',10:'CRM',12:'Prim',14:'Fuzzy',16:'ERD'};
for(let cell=0;cell<42;cell++){const col=cell%7,row=Math.floor(cell/7),x=gx+col*cw,y=gy+row*ch,day=cell-5;const isNov=day>=1&&day<=30;const date=isNov?day:(day<1?31+day:day-30);if(col>=5)box('Weekend',x+1,y+1,cw-2,ch-2,'#F7F6F2',0);if(day===9)box('Selected day',x+4,y+4,cw-8,ch-8,C.pale,6);t(String(date),x+13,y+10,14,day===9?C.accent:isNov?C.ink:'#B2B2B4',80,day===9?'Semibold':'Regular');const courseLabel=isNov&&({0:'2 kelas',1:'Algoritma',3:'Web',4:'AI'})[col];if(courseLabel){box('Class marker',x+12,y+40,3,15,C.accent,1);t(courseLabel,x+22,y+39,11,C.accent,cw-29);}if(isNov&&deadlineLabels[day]){const color=day===6?C.muted:C.orange;box('Deadline marker',x+12,y+63,3,15,color,1);t(deadlineLabels[day],x+22,y+62,11,color,cw-29);}if(col)box('Column rule',x,y,1,ch,C.line,0);if(row)rule(x,y,cw);}
t('Klik tanggal untuk melihat kelas dan tugasnya.',276,865,12,C.muted,736);
box('Day agenda',1036,282,356,328,C.panel,10);t('Senin, 9 November',1058,304,19,C.ink,310,'Semibold');t('2 kelas · tidak ada deadline hari ini',1058,336,12,C.muted,310);
[['08.00–09.40','Rekayasa Perangkat Lunak','Ruang 402, Gedung Baru'],['13.00–14.40','Sistem Basis Data','Lab Database 2']].forEach((r,i)=>{let y=387+i*103;t(r[0],1058,y,12,C.accent,310,'Semibold');t(r[1],1058,y+23,14,C.ink,310,'Semibold');t(r[2],1058,y+48,12,C.muted,310);if(!i)rule(1058,y+80,312);});
box('Next deadline',1036,634,356,209,C.paper,10,C.line);t('Berikutnya',1058,656,12,C.muted,310);t('Besok · 10 November',1058,687,14,C.orange,310,'Semibold');t('Analisis Kebutuhan Sistem CRM',1058,719,15,C.ink,310,'Semibold');t('Rekayasa Perangkat Lunak',1058,748,12,C.muted,310);t('Buka tugas →',1058,795,13,C.accent,310);
finish('Kalender — monthly calendar and day agenda');

// 05 — Term grades. All active term grades remain honestly unset.
start('Semester & nilai',4,'Jaga arah perjalananmu.','Semester 5 / Kelola nilai, SKS, dan target kelulusan',4);button('Tambah semester',1189,94,203,true,'plus');
const metrics=[['IPK kumulatif','3,83','Dari 4 semester selesai'],['SKS selesai','72','Dari target 144 SKS'],['SKS berjalan','15','5 mata kuliah semester ini']];
metrics.forEach((r,i)=>{let x=276+i*380;box(r[0],x,196,356,126,C.panel,9);t(r[0],x+22,211,12,C.muted,310);t(r[1],x+22,235,34,C.ink,310);t(r[2],x+22,287,11,C.muted,310);});
['Semester 1','Semester 2','Semester 3','Semester 4','Semester 5'].forEach((s,i)=>{const x=276+i*150;t(s,x,358,14,i===4?C.ink:C.muted,145,i===4?'Semibold':'Regular');if(i===4)box('Selected semester underline',x,389,119,2,C.accent,0);});rule(276,391,1116);
t('Nilai mata kuliah',276,420,21,C.ink,700,'Semibold');tag('Sedang berjalan',276,458,146,C.pale,C.accent);t('Semester 5 · 15 SKS',445,462,13,C.muted,420);t('+ Mata kuliah',899,428,13,C.accent,130);
t('Mata kuliah',276,514,12,C.muted,450);t('SKS',808,514,12,C.muted,80);t('Nilai',896,514,12,C.muted,90);
courses.forEach((c,i)=>{let y=553+i*62;t(c.name,276,y,14,C.ink,510,'Semibold');t(c.code,276,y+24,11,C.muted,300);t('3',816,y+9,15,C.ink,70);box('Grade dropdown',894,y-1,118,35,C.paper,6,C.line);t('Belum dinilai',904,y+7,11,C.muted,103);rule(276,y+51,736);});
box('IPS pending',276,889,736,65,C.panel,8);t('IPS semester 5',296,902,14,C.ink,440,'Semibold');t('Akan dihitung setelah nilai dimasukkan.',296,926,12,C.muted,540);t('—',948,902,25,C.muted,55);
box('Graduation target',1036,420,356,310,C.paper,10,C.line);t('Target kelulusan',1058,442,18,C.ink,312,'Semibold');t('Target IPK',1058,482,12,C.muted,312);box('IPK target input',1058,506,312,45,C.bg,6,C.line);t('3,90',1073,512,21,C.ink,270);t('Sisa 72 SKS menuju 144 SKS',1058,571,12,C.muted,312);rule(1058,603,312);t('Rata-rata nilai yang dibutuhkan',1058,621,12,C.muted,312);t('3,97',1058,646,30,C.accent,150);t('dari 4,00',1160,663,12,C.muted,160);t('Perkiraan berdasarkan IPK dan SKS di atas.',1058,699,11,C.muted,312);
box('Previous semester IPS',1036,754,356,200,C.panel,10);t('IPS semester sebelumnya',1058,776,16,C.ink,312,'Semibold');[['1','3,75'],['2','3,80'],['3','3,85'],['4','3,90']].forEach((r,i)=>{const x=1058+i*81;t('Sem. '+r[0],x,818,11,C.muted,75);t(r[1],x,842,20,C.ink,75);});t('18 SKS per semester · 72 SKS selesai',1058,909,11,C.muted,312);
finish('Semester — grades and graduation target');

fs.writeFileSync(path.join(__dirname,'sections.commands.json'),JSON.stringify(jobs,null,2));
console.log(`Generated ${jobs.length} screens, ${jobs.reduce((sum,j)=>sum+j.params.commands.length,0)} commands.`);
