"use strict";
const W=1000,H=530,canvas=document.querySelector("#game"),ctx=canvas.getContext("2d");
const $=id=>document.getElementById(id);
const colors={bg:"#d5dfbc",line:"#38543c",dark:"#243d2b",mid:"#698566",lite:"#a6b899",white:"#e6e9ce",accent:"#a68147"};
const lanes=[
  {x0:46,y0:90,x1:350,y1:210,side:-1,level:0},
  {x0:46,y0:300,x1:350,y1:420,side:-1,level:1},
  {x0:954,y0:90,x1:650,y1:210,side:1,level:0},
  {x0:954,y0:300,x1:650,y1:420,side:1,level:1}
];
let saved=0, sound=true;try{saved=Math.max(0,Number(localStorage.getItem("kaban-eggs-best"))||0);sound=localStorage.getItem("kaban-eggs-sound")!=="0"}catch{}
let score=0,best=saved,lives=3,selected=1,eggs=[],parts=[],state="ready",elapsed=0,nextEgg=.65,lastTime=0,lastLane=-1,flash=0,feedback="",feedbackT=0;
let audioContext;
function tone(type){
 if(!sound)return;try{
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audioContext??=new AC();audioContext.resume().catch(()=>{});
 const osc=audioContext.createOscillator(),gain=audioContext.createGain(),now=audioContext.currentTime;
 osc.type=type==="miss"?"triangle":"sine";osc.frequency.setValueAtTime(type==="miss"?160:type==="catch"?660:320,now);
 osc.frequency.exponentialRampToValueAtTime(type==="miss"?75:type==="catch"?950:480,now+.11);
 gain.gain.setValueAtTime(.055,now);gain.gain.exponentialRampToValueAtTime(.001,now+.15);
 osc.connect(gain);gain.connect(audioContext.destination);osc.start(now);osc.stop(now+.16);
 }catch{}
}
function updateSound(){ $("sound").setAttribute("aria-pressed",String(sound));$("sound").setAttribute("aria-label",sound?"Выключить звуковые эффекты":"Включить звуковые эффекты");$("sound-icon").textContent=sound?"♪":"×"; }
function writeBest(){if(score>best){best=score;try{localStorage.setItem("kaban-eggs-best",String(best))}catch{}}}
function hud(){
 $("score").textContent=String(score).padStart(3,"0");$("best").textContent=String(best).padStart(3,"0");
 $("lives").innerHTML=Array.from({length:3},(_,i)=>'<span class="'+(i>=lives?"heart-lost":"")+'">♥</span>').join(" ");
 $("lives").setAttribute("aria-label",lives+" жизни");$("speed").textContent="СКОРОСТЬ "+String(1+Math.floor(score/8)).padStart(2,"0");
 $("status").textContent={ready:"ГОТОВ К ИГРЕ",playing:"ИГРА ИДЁТ",paused:"ПАУЗА",over:"ИГРА ОКОНЧЕНА"}[state];
 $("indicator").className=state==="playing"?"running":state==="over"?"ended":"";
 $("pause").disabled=state!=="playing"&&state!=="paused";$("pause-label").textContent=state==="paused"?"Продолжить":"Пауза";$("pause-icon").textContent=state==="paused"?"▶":"Ⅱ";
 $("pause").setAttribute("aria-label",state==="paused"?"Продолжить":"Пауза");
}
function select(n){selected=n;document.querySelectorAll(".lane").forEach((b,i)=>{b.classList.toggle("active",i===n);b.setAttribute("aria-pressed",String(i===n))})}
function show(title,copy,button){$("overlay-title").textContent=title;$("overlay-copy").textContent=copy;$("start").firstChild.textContent=button+" ";$("overlay").hidden=false;}
function start(){score=0;lives=3;eggs=[];parts=[];elapsed=0;nextEgg=.65;lastLane=-1;flash=0;feedbackT=0;state="playing";select(1);$("overlay").hidden=true;hud();tone("start");window.kabanMusic?.start()}
function togglePause(){if(state==="playing"){state="paused";window.kabanMusic?.pause();show("Пауза","Кабанчик тоже отдыхает.","Продолжить");hud()}else if(state==="paused"){state="playing";$("overlay").hidden=true;hud();window.kabanMusic?.start()}}
function end(){state="over";window.kabanMusic?.pause();eggs=[];writeBest();hud();show(score===0?"Ещё попытка?":"Отличная охота!", "Твой результат: "+score+". Рекорд: "+best+".","Играть ещё")}
$("start").addEventListener("click",()=>state==="paused"?togglePause():start());$("pause").addEventListener("click",togglePause);$("reset").addEventListener("click",start);
$("sound").addEventListener("click",()=>{sound=!sound;try{localStorage.setItem("kaban-eggs-sound",sound?"1":"0")}catch{}updateSound();if(sound)tone("start")});
document.querySelectorAll(".lane").forEach(b=>b.addEventListener("pointerdown",e=>{e.preventDefault();select(+b.dataset.lane)}));
document.querySelectorAll(".lane").forEach(b=>b.addEventListener("click",()=>select(+b.dataset.lane)));
canvas.addEventListener("pointerdown",e=>{if(state!=="playing")return;const r=canvas.getBoundingClientRect();const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;select((x<.5?0:2)+(y<.49?0:1))});
window.addEventListener("keydown",e=>{
 const k=e.key.toLowerCase(),map={q:0,a:1,o:2,l:3,"й":0,"ф":1,"щ":2,"д":3,"1":0,"2":1,"3":2,"4":3};
 if(k in map){e.preventDefault();select(map[k]);return}
 if(k.startsWith("arrow")){e.preventDefault();if(k==="arrowleft")select(selected%2);if(k==="arrowright")select(2+selected%2);if(k==="arrowup")select(selected<2?0:2);if(k==="arrowdown")select(selected<2?1:3)}
 if(k==="escape"||k==="p"){e.preventDefault();togglePause()}if(k===" "&&e.target.tagName!=="BUTTON"){e.preventDefault();if(state==="ready"||state==="over")start();else togglePause()}
});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&state==="playing")togglePause()});
function spawn(){let choices=[0,1,2,3].filter(i=>i!==lastLane||Math.random()<.30);let lane=choices[Math.floor(Math.random()*choices.length)]; lastLane=lane;
 const duration=Math.max(.94,3.8-score*.042);eggs.push({lane,age:0,duration});nextEgg=Math.max(.42,1.48-score*.018)*(0.88+Math.random()*.22)}
function step(dt){if(state!=="playing")return;elapsed+=dt;nextEgg-=dt;if(nextEgg<=0)spawn();flash=Math.max(0,flash-dt);feedbackT=Math.max(0,feedbackT-dt);
 eggs=eggs.filter(e=>{
 e.age+=dt;if(e.age<e.duration)return true;
 const l=lanes[e.lane];if(e.lane===selected){score++;writeBest();tone("catch");feedback="+1";feedbackT=.65;
 for(let i=0;i<6;i++)parts.push({x:l.x1,y:l.y1-13,vx:(Math.random()-.5)*190,vy:-40-Math.random()*100,t:0,kind:"catch"});
 }else{lives--;flash=.28;tone("miss");feedback="ПРОМАХ";feedbackT=.8;
 for(let i=0;i<7;i++)parts.push({x:l.x1,y:l.y1+10,vx:(Math.random()-.5)*170,vy:-Math.random()*65,t:0,kind:"miss"});
 }hud();if(lives===0){end();return false}return false;
 });if(state==="over")eggs=[];
 parts=parts.filter(p=>{p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=250*dt;return p.t<.55});
}
function line(x1,y1,x2,y2,c=colors.line,w=4){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
function ellipse(x,y,rx,ry,c,stroke=null,w=3,angle=0){ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}}
function poly(points,fill,stroke=null,w=4){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.lineJoin="round";ctx.stroke()}}
function rect(x,y,w,h,fill){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h)}
function round(x,y,w,h,r,fill,stroke=null,sw=3){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=sw;ctx.stroke()}}
function cloud(x,y,s){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ellipse(0,0,42,15,colors.lite);ellipse(0,-12,20,19,colors.lite);ellipse(24,-7,18,14,colors.lite);ctx.restore()}
function tree(x,y,s){ctx.save();ctx.translate(x,y);ctx.scale(s,s);rect(-9,0,18,52,colors.lite);ellipse(0,-12,38,33,colors.lite);ellipse(-24,4,25,26,colors.lite);ellipse(24,7,26,27,colors.lite);ctx.restore()}
function chicken(x,y,dir,scale=1){ctx.save();ctx.translate(x,y);ctx.scale(dir*scale,scale);ellipse(0,3,35,25,colors.mid,colors.line,3);poly([[-30,8],[-44,-8],[-48,8],[-38,23]],colors.mid,colors.line,3);ellipse(23,-22,14,17,colors.white,colors.line,3);poly([[34,-27],[48,-20],[34,-16]],colors.accent,colors.line,2);ellipse(21,-40,5,7,colors.mid);ellipse(29,-38,5,5,colors.mid);ellipse(27,-25,2.8,2.8,colors.dark);ellipse(-6,4,16,10,colors.lite,colors.line,2,-.25);line(-10,26,-10,35);line(10,26,10,35);line(-14,35,-5,35);line(6,35,15,35);ctx.restore()}
function chute(l,index){
 const {x0,y0,x1,y1}=l,active=index===selected;ctx.save();
 // wooden feeding sheds and angled rails
 const sx=l.side===-1?6:994,dir=l.side===-1?1:-1;ctx.translate(sx,y0-22);ctx.scale(dir,1);
 poly([[0,-24],[54,-49],[111,-24]],colors.mid,colors.line,4);round(7,-24,96,59,3,colors.lite,colors.line,3);for(let i=24;i<98;i+=18)line(i,-19,i,30,colors.mid,2);round(62,-5,37,41,12,colors.dark);chicken(29,2,1,.65);ctx.restore();
 line(x0,y0+16,x1,y1+16,colors.line,12);line(x0,y0+9,x1,y1+9,active?"#80946d":"#a1b291",7);
 const a=l.side===-1?1:-1;for(let i=0;i<4;i++){const t=.25+i*.18,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t+22;line(x,y,x-13*a,y+23,colors.mid,5);}
 ellipse(x1,y1+10,25,13,active?"#9ba87c":"#b9c7a6",active?colors.dark:colors.mid,active?3:2);
}
function egg(x,y,angle){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ellipse(0,3,18,8,"#77906a55");ellipse(0,-7,13,19,colors.white,colors.dark,3,-.24);ellipse(-4,-13,4,7,"#fbf8dc");ctx.restore()}
function basket(x,y){poly([[x-40,y-7],[x+40,y-7],[x+29,y+36],[x-29,y+36]],colors.accent,colors.dark,4);
 for(let i=-25;i<=26;i+=13){line(x+i,y-3,x+i*.75,y+30,"#5a6545",2.5)}for(let j=7;j<34;j+=11)line(x-34+j*.17,y+j,x+34-j*.17,y+j,"#6e7350",2.5);
 round(x-44,y-12,88,10,4,colors.accent,colors.dark,4);ctx.strokeStyle=colors.dark;ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y-9,34,Math.PI,0);ctx.stroke()}
function boar(){
 const l=lanes[selected],dir=l.side,high=l.level===0,bx=500+dir*27,by=high?350:382;
 ctx.save();ellipse(500,497,112,15,"#69856655");ctx.translate(bx,by);ctx.scale(dir,1);
 // legs, dungarees, paws and round muzzle, original boar character
 round(-52,83,42,47,11,colors.mid,colors.dark,4);round(10,83,42,47,11,colors.mid,colors.dark,4);
 round(-61,120,56,19,7,colors.dark);round(4,120,56,19,7,colors.dark);
 ellipse(-10,44,74,71,colors.mid,colors.dark,5);
 poly([[-70,8],[-31,-7],[-19,20],[35,-3],[55,21],[59,72],[46,103],[-49,103],[-65,73]],"#9fac86",colors.dark,4);
 round(-28,43,46,29,6,colors.mid,colors.dark,3);
 ellipse(-1,43,4,4,colors.dark);
 poly([[-58,13],[-58,39],[-45,49],[-34,33],[-43,7]],colors.accent,colors.dark,3);
 // pig tail
 ctx.strokeStyle=colors.dark;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-78,46);ctx.bezierCurveTo(-111,55,-111,20,-90,26);ctx.bezierCurveTo(-76,31,-93,41,-99,32);ctx.stroke();
 // face
 ellipse(8,-53,73,53,colors.mid,colors.dark,5);
 poly([[-45,-84],[-40,-126],[-5,-101]],colors.mid,colors.dark,4);poly([[-35,-91],[-33,-111],[-18,-99]],colors.lite);
 poly([[23,-100],[45,-126],[56,-83]],colors.mid,colors.dark,4);poly([[36,-99],[45,-110],[49,-91]],colors.lite);
 ellipse(56,-37,37,25,colors.lite,colors.dark,4);ellipse(67,-41,5,7,colors.dark);ellipse(45,-38,5,7,colors.dark);
 ellipse(20,-68,11,12,colors.white,colors.dark,3);ellipse(25,-68,4,6,colors.dark);ellipse(-21,-67,8,11,colors.white,colors.dark,3);ellipse(-18,-67,3,5,colors.dark);
 line(9,-81,30,-84,colors.dark,3);line(-30,-80,-17,-82,colors.dark,3);
 poly([[72,-20],[86,-32],[82,-4]],colors.white,colors.dark,3);
 // cap
 poly([[-43,-104],[-34,-117],[6,-128],[39,-113],[47,-101]],colors.dark);round(-43,-105,102,12,6,colors.dark);
 ctx.restore();
 // arm stretches to selected chute, basket catches the egg exactly at lip
 const shoulderY=by+18,targetX=l.x1,targetY=l.y1+19;
 line(bx+dir*53,shoulderY,targetX-dir*13,targetY+12,colors.dark,23);line(bx+dir*53,shoulderY,targetX-dir*13,targetY+12,colors.mid,15);ellipse(targetX-dir*13,targetY+13,11,10,colors.lite,colors.dark,3);
 basket(targetX,targetY);
}
function draw(){
 rect(0,0,W,H,colors.bg);
 // original woodland farm backdrop, faint scenery
 cloud(232,55,.75);cloud(761,45,.8);cloud(502,52,.9);ellipse(703,88,29,29,"#c0cda9");
 ctx.fillStyle="#c2d0ae";ctx.beginPath();ctx.moveTo(0,250);ctx.quadraticCurveTo(180,106,362,243);ctx.quadraticCurveTo(524,115,654,232);ctx.quadraticCurveTo(825,92,1000,224);ctx.lineTo(1000,530);ctx.lineTo(0,530);ctx.fill();
 tree(234,323,.85);tree(780,323,.85);tree(399,178,.67);tree(603,178,.67);
 for(let i=0;i<14;i++){let x=i*80+7;rect(x,461,10,50,"#a4b797");poly([[x-2,461],[x+5,449],[x+12,461]],"#a4b797");}line(0,475,1000,475,"#a4b797",7);line(0,498,1000,498,"#a4b797",7);
 rect(0,511,1000,19,"#a9bd9a");line(0,509,1000,509,colors.mid,3);
 for(let i=0;i<18;i++){let x=22+i*59;line(x,522,x+10,522,colors.mid,2)}
 lanes.forEach(chute);
 boar();
 // inactive ghost eggs at chute heads: live rolling eggs are outlined and animated
 eggs.forEach(e=>{let l=lanes[e.lane],p=Math.min(1,e.age/e.duration);egg(l.x0+(l.x1-l.x0)*p,l.y0+(l.y1-l.y0)*p-5,p*Math.PI*4*-l.side)});
 parts.forEach(p=>{ctx.globalAlpha=Math.max(0,1-p.t/.55);if(p.kind==="catch"){line(p.x-5,p.y,p.x+5,p.y,colors.dark,3);line(p.x,p.y-5,p.x,p.y+5,colors.dark,3)}else poly([[p.x-5,p.y],[p.x+5,p.y-4],[p.x+3,p.y+5]],colors.accent,colors.dark,1);ctx.globalAlpha=1});
 if(feedbackT>0){ctx.globalAlpha=Math.min(1,feedbackT*3);ctx.textAlign="center";ctx.font="900 30px 'Courier New',monospace";ctx.fillStyle=colors.dark;ctx.fillText(feedback,500,40);ctx.globalAlpha=1;}
 if(flash>0){rect(0,0,W,H,"rgba(150,75,53,"+(flash*.28)+")")}
}
function frame(t){let dt=lastTime?Math.min(.045,(t-lastTime)/1000):0;lastTime=t;step(dt);draw();requestAnimationFrame(frame)}
select(1);updateSound();hud();requestAnimationFrame(frame);
