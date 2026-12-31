// node test.cjs  : cozucuyu ornek duzenlerle ve bagimsiz olcumle dener
const { coz, denetle } = require('../cozucu.js')();
const P=(p,e)=>({tip:'port',p,e}),K=id=>({tip:'kanal',id});
const X=[1,0,0],x_=[-1,0,0],Z=[0,0,1],z_=[0,0,-1],Y=[0,1,0];
const T={B:Z,et:3,aci:45,yatay:8,bukum:1.2,duz:.8,dik:false,oncelik:'denge',kutu:null};
const k=(id,bas,son,cap=10)=>({id,ad:id,cap,bas,son});
const yakit=[k('K1',P([-38,0,11],x_),P([-11,0,36],Z)),k('K2',P([11,0,36],Z),P([38,0,11],X))];
const g=(y)=>P([-70,y,14],x_),c=y=>P([70,y,14],X),v=(x,y)=>P([x,y,80],Z);
const S={
 yakit, 'yakit +X yonu':[yakit,{B:X}],
 'yakit + dal':[...yakit,k('K3',K('K1'),P([-20,30,11],Y),6)],
 'dal T duz':[k('A',P([-50,0,20],x_),P([50,0,20],X)),k('B',K('A'),P([0,40,20],Y))],
 '1 giris 4 cikis':[k('A',P([-60,0,20],x_),P([60,0,20],X)),k('B',K('A'),P([-20,0,70],Z)),k('C',K('A'),P([20,0,70],Z)),k('D',K('B'),P([-20,40,45],Y),8)],
 'kopru':[k('A',P([-50,-20,20],x_),P([50,-20,20],X)),k('B',P([-50,20,20],x_),P([50,20,20],X)),k('C',K('A'),K('B'),6)],
 'capraz':[k('A',P([-50,-15,20],x_),P([50,15,20],X)),k('B',P([-50,15,20],x_),P([50,-15,20],X))],
 'imkansiz':[k('A',P([-10,0,10],x_),P([-10,14,10],x_))],
 '4x4':[k('N1',g(-36),v(-41,0)),k('N2',g(-12),v(19,0)),k('N3',g(12),v(-19,0)),k('N4',g(36),v(41,0)),k('N5',v(-30,-14),c(-36)),k('N6',v(-30,14),c(12)),k('N7',v(30,-14),c(-12)),k('N8',v(30,14),c(36))],
};
// bagimsiz olcum: ayni ornek noktalarindan, cozucunun mesafe kodunu kullanmadan yuzey noktalari arasi mesafe
function yuzey(q){const o=[];const n=q.tip.length;for(let i=0;i<n;i+=2){const p=q.P.slice(3*i,3*i+3),t=q.T.slice(3*i,3*i+3);let u=q.U.slice(3*i,3*i+3);if(Math.hypot(...u)<.5){u=Math.abs(t[0])<.9?[1,0,0]:[0,1,0];const d=u[0]*t[0]+u[1]*t[1]+u[2]*t[2];u=u.map((a,j)=>a-d*t[j]);const l=Math.hypot(...u);u=u.map(a=>a/l)}const w=[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]];const fl=Math.acos(Math.min(1,q.r/q.tip[i]));for(let a=0;a<36;a++){let f=a*Math.PI/18;if(f>Math.PI)f-=2*Math.PI;const R=Math.abs(f)<fl?q.r/Math.cos(fl-Math.abs(f)):q.r;o.push(p.map((x,j)=>x+R*(Math.cos(f)*u[j]+Math.sin(f)*w[j])))}}return o}
const only=process.argv[2],tek=+process.argv[3]||0;
for(const[ad,d]of Object.entries(S)){if(only&&only!=='-'&&ad!==only)continue;const kan=Array.isArray(d[0])?d[0]:d,G={...T,...(Array.isArray(d[0])?d[1]:{}),kanallar:kan};
 const h=denetle(G);if(h.length){console.log(ad,'GIRDI',h);continue}
 for(const tohum of tek?[tek]:[1,2,3]){const s=coz(G,{sure:3000+1500*kan.length,tohum});let m=1e9;
  const ys=s.kanallar.map(yuzey);for(let i=0;i<kan.length;i++)for(let j=0;j<i;j++){const b=[kan[i].bas,kan[i].son,kan[j].bas,kan[j].son].some(u=>u.id===kan[i].id||u.id===kan[j].id);if(b)continue;for(const p of ys[i])for(const q of ys[j]){const e=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);if(e<m)m=e}}
  // egrilik yaricapi ve port yonu
  let Rm=1e9,pe=0;s.kanallar.forEach((q,i)=>{const n=q.tip.length,V=(A,a)=>A.slice(3*a,3*a+3);for(let a=0;a+1<n;a++){const d=Math.hypot(...V(q.P,a).map((x,j)=>x-q.P[3*a+3+j])),c=V(q.T,a).reduce((z,x,j)=>z+x*q.T[3*a+3+j],0),w=Math.acos(Math.min(1,c));if(w>1e-3&&d>.05)Rm=Math.min(Rm,d/w/(2*q.r))}
   for(const[u,a,y]of[[kan[i].bas,0,-1],[kan[i].son,n-1,1]])if(u.p)pe=Math.max(pe,Math.hypot(...V(q.P,a).map((x,j)=>x-u.p[j])),Math.hypot(...V(q.T,a).map((x,j)=>x-y*u.e[j])))});
  console.log(ad.padEnd(16),'t'+tohum,s.uygun?'UYGUN ':'IHLAL ','f',s.f.toFixed(1),'et',s.enAzEt?.toFixed(2),'olculen',m<1e8?m.toFixed(2):'-','boy',s.kanallar.map(q=>q.boy.toFixed(0)).join(' '),'zarf',s.hi.map((a,i)=>(a-s.lo[i]).toFixed(0)).join('x'),'R/cap',Rm.toFixed(2),'port hatasi',pe.toFixed(3),(s.sure/1000).toFixed(0)+'s',s.sorun.join(' | '))}}
