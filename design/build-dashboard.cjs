const fs = require('fs');
const path = require('path');
const dir = __dirname;
const steps = [];
let seq = 0;
const C = { bg:'#FAF9F6', paper:'#FFFFFF', panel:'#F3F2EE', ink:'#252833', muted:'#737580', line:'#E6E5E0', accent:'#5351B5', pale:'#EEEDF8', orange:'#A85C39', green:'#47715E' };
function node(type,name,x,y,w,h,props={},parent='screen') {
  const as='n'+(++seq);
  steps.push({command:'node.create',as,params:{type,name,x,y,width:w,height:h,parent:{$ref:parent},props,select:false}});
  return as;
}
function rect(name,x,y,w,h,fill=C.paper,r=0,parent='screen',stroke) {return node('rectangle',name,x,y,w,h,{fill,cornerRadius:r,...(stroke?{stroke,strokeWeight:1}:{})},parent);}
function text(str,x,y,size=14,color=C.ink,w=500,style='Regular',parent='screen',family='Segoe UI') {return node('text',str,x,y,w,size*1.5,{characters:str,fontFamily:family,fontStyle:style,fontSize:size,lineHeight:'135%',fill:color,textAutoResize:'height'},parent);}
function line(x,y,w,color=C.line,parent='screen'){return rect('Divider',x,y,w,1,color,0,parent);}
function icon(kind,x,y,color=C.muted,parent='screen',sz=18) {
  const paths={grid:'M2 2H8V8H2Z M12 2H18V8H12Z M2 12H8V18H2Z M12 12H18V18H12Z',book:'M2 3C5 2 7 2 10 4C13 2 15 2 18 3V17C15 16 13 16 10 18C7 16 5 16 2 17Z M10 4V18',task:'M5 3H17V18H3V3H5 M7 1H13V5H7Z M6 10L8 12L13 8',calendar:'M2 5H18V18H2Z M2 9H18 M6 2V6 M14 2V6',layers:'M1 6L10 1L19 6L10 11Z M1 11L10 16L19 11 M1 15L10 20L19 15',arrow:'M3 10H17 M12 5L17 10L12 15',plus:'M10 3V17 M3 10H17',chevron:'M7 4L13 10L7 16',clock:'M10 1A9 9 0 1 0 10 19A9 9 0 1 0 10 1 M10 5V10L14 12',bell:'M4 14V8A6 6 0 0 1 16 8V14L18 16H2Z M8 19H12',search:'M8 2A6 6 0 1 0 8 14A6 6 0 1 0 8 2 M13 13L19 19',settings:'M10 1V4 M10 16V19 M1 10H4 M16 10H19 M4 4L6 6 M14 14L16 16 M4 16L6 14 M14 6L16 4 M10 6A4 4 0 1 0 10 14A4 4 0 1 0 10 6',upload:'M10 14V2 M5 7L10 2L15 7 M2 13V18H18V13',check:'M3 10L8 15L17 5'};
  return node('vector',kind,x,y,sz,sz,{path:paths[kind]||paths.grid,fill:'none',stroke:color,strokeWeight:1.5,strokeCap:'round',strokeJoin:'round'},parent);
}
function pill(label,x,y,w,fill=C.panel,color=C.muted){rect(label,x,y,w,25,fill,5);text(label,x+9,y+3,12,color,w-12);}

steps.push({command:'page.rename',params:{name:'01 · Dashboard — Academic planner'}});
steps.push({command:'node.create',as:'screen',params:{type:'frame',name:'EduFlow · Dashboard desktop · 1440',width:1440,height:1000,props:{fill:C.bg,clip:true},select:false}});
// 1440 = 228 sidebar + 48 left gutter + 1116 content + 48 right gutter.
// Content grid: 12 × 71 + 11 × 24 = 1116; major columns: 736 + 24 + 356.
rect('Sidebar',0,0,228,1000,'#F5F4F0');rect('Sidebar edge',227,0,1,1000,C.line);
node('vector','EduFlow monogram',28,33,27,30,{path:'M2 3H23V9H9V14H20V20H9V26H23V32H2Z',fill:C.accent});
text('EduFlow',67,32,23,C.ink,140,'Semibold');
text('Ruang belajar pribadi',28,82,12,C.muted,180);
rect('Semester switcher',20,115,188,51,C.bg,8,'screen',C.line);
text('Semester 5',35,121,14,C.ink,140,'Semibold');text('Tahun akademik 2026/27',35,142,11,C.muted,160);icon('chevron',182,132,C.muted,'screen',12);
const nav=[['grid','Ringkasan'],['book','Mata kuliah'],['task','Tugas'],['calendar','Kalender'],['layers','Semester & nilai']];
nav.forEach(([kind,label],i)=>{const y=206+i*47;if(!i)rect('Active navigation',16,y-8,196,39,'#E9E8E2',7);icon(kind,29,y+1,!i?C.ink:C.muted);text(label,59,y-2,14,!i?C.ink:C.muted,146,!i?'Semibold':'Regular');if(i===2){rect('Task count',176,y-1,21,23,'#E8E7E1',5);text('4',183,y,12,C.ink,16);}});
line(28,470,172);text('Alat belajar',29,494,12,C.muted,170);icon('upload',29,534);text('Impor jadwal',59,530,14,C.muted,150);
text('Satu hari, satu langkah.',28,745,18,C.ink,170,'Regular','screen','Georgia');text('Atur ritmemu sendiri.',28,797,12,C.muted,180);
line(24,865,180);icon('settings',29,885);text('Pengaturan',59,882,14,C.muted,150);
rect('Avatar',26,935,34,34,'#E6E4F0',17);text('H',37,940,16,C.accent,25,'Semibold');text('Helri',71,930,14,C.ink,125,'Semibold');text('Akun pribadi',71,952,11,C.muted,125);
// Editorial title; fixed illustrative date rather than the live system date.
text('Ringkasan',276,29,13,C.muted,250);icon('search',1292,30);icon('bell',1335,30);rect('Live dot',1376,36,6,6,C.green,3);
text('Ruang untuk fokus.',274,75,39,C.ink,800,'Regular','screen','Georgia');
text('Senin, 9 November 2026  /  2 kelas hari ini · 4 tugas aktif',276,137,14,C.muted,780);
rect('Primary action',1225,94,167,41,C.accent,7);icon('plus',1240,105,C.paper);text('Tambah tugas',1269,103,14,C.paper,118,'Semibold');
// Horizontal week strip.
line(276,186,1116);
text('November 2026',276,210,16,C.ink,155,'Semibold');text('Pekan 09—15',276,237,12,C.muted,150);
['Sen','Sel','Rab','Kam','Jum','Sab','Min'].forEach((d,i)=>{const x=480+i*116;if(i===0)rect('Selected Monday',x-11,204,99,64,C.pale,8);text(d,x+2,211,12,i===0?C.accent:C.muted,70);text(String(9+i),x+2,231,20,i===0?C.accent:C.ink,60);if(i<5)rect('Class day',x+64,241,4,4,i===0?C.accent:'#C0BFB8',2);});
line(276,286,1116);
// Main agenda: largest panel answers what happens today.
text('Agenda hari ini',276,315,21,C.ink,440,'Semibold');pill('2 kelas',938,316,74);text('Lihat kalender',1257,320,13,C.muted,115);icon('arrow',1372,319,C.muted,'screen',16);
rect('Daily agenda',276,363,736,328,'#F1F0EC',10);
text('08.00',299,392,17,C.ink,78);text('09.40',299,419,12,C.muted,70);
rect('RPL accent',382,388,3,115,C.accent,1);
text('IF-301 · 3 SKS',406,389,11,C.muted,380);
text('Rekayasa Perangkat Lunak',406,415,20,C.ink,540,'Semibold');
text('Dr. Ir. Hermawan, M.T.',406,449,13,C.muted,470);text('Ruang 402, Gedung Baru',406,475,13,C.muted,470);
line(299,527,688,'#DDDDD5');
text('13.00',299,551,17,C.ink,78);text('14.40',299,578,12,C.muted,70);
rect('Basis data accent',382,550,3,109,'#AAA5C0',1);
text('IF-303 · 3 SKS',406,550,11,C.muted,380);text('Sistem Basis Data',406,576,20,C.ink,540,'Semibold');
text('Amalia Lestari, S.Kom., M.I.T.',406,611,13,C.muted,500);text('Lab Database 2',406,638,13,C.muted,400);
// Deadlines: urgency encoded by words as well as colour.
const rx=1036;
rect('Deadline section',rx,363,356,328,C.paper,10,'screen',C.line);
text('Deadline terdekat',rx+22,383,17,C.ink,310,'Semibold');
const deadlines=[['Besok · 10 Nov','Analisis Kebutuhan','Sistem CRM','Rekayasa Perangkat Lunak',C.orange],['3 hari lagi · 12 Nov','Implementasi Algoritma Prim','','Desain & Analisis Algoritma',C.muted],['5 hari lagi · 14 Nov','Logika Fuzzy Mamdani','','Kecerdasan Buatan',C.muted]];
deadlines.forEach((d,i)=>{const y=426+i*82;text(d[0],rx+22,y,11,d[4],300,'Semibold');text(d[1]+(d[2]?' '+d[2]:''),rx+22,y+20,14,C.ink,310,'Semibold');text(d[3],rx+22,y+43,11,C.muted,310);if(i<2)line(rx+22,y+73,312);});
// Task overview fits the first desktop screen.
text('Tugas yang perlu perhatian',276,727,21,C.ink,600,'Semibold');text('Lihat semua',913,733,13,C.muted,100);
const rows=[['Analisis Kebutuhan Sistem CRM','Rekayasa Perangkat Lunak','Proses',C.pale,C.accent],['Implementasi Algoritma Prim','Desain & Analisis Algoritma','Belum mulai',C.panel,C.muted],['Logika Fuzzy Mamdani','Kecerdasan Buatan','Proses',C.pale,C.accent]];
rows.forEach((r,i)=>{const y=778+i*61;rect('Mark task complete',279,y+4,16,16,'none',4,'screen','#B5B6BB');text(r[0],310,y,14,C.ink,460,'Semibold');text(r[1],310,y+23,11,C.muted,460);pill(r[2],904-(r[2].length>7?16:0),y+6,r[2].length>7?106:89,r[3],r[4]);line(276,y+49,736);});
// Semester summary: one surface, no decorative chart.
rect('Semester summary',1036,728,356,233,'#F0EFEB',10);
text('Semester berjalan',1058,750,16,C.ink,300,'Semibold');text('5',1058,787,40,C.ink,65);text('Semester',1058,845,12,C.muted,110);
text('15',1227,787,40,C.ink,100);text('SKS diambil',1227,845,12,C.muted,130);
line(1058,881,312,'#DDDCD5');text('5 mata kuliah',1058,904,13,C.muted,230);icon('arrow',1350,904,C.ink,'screen',17);
// Native layer structure and text remain editable in Figcraft.
fs.writeFileSync(path.join(dir,'dashboard.commands.json'),JSON.stringify([{command:'command.batch',params:{label:'EduFlow academic dashboard',commands:steps}}],null,2));
console.log(`Generated ${steps.length} native Figcraft commands.`);
