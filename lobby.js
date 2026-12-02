(() => {
'use strict';
const $ = id => document.getElementById(id);
const packs = [
 {name:'工位逃生', english:'OFF DUTY', first:[13,16,14,12,5]},
 {name:'午夜班次', english:'NIGHT SHIFT', first:[]},
 {name:'信号失真', english:'NO SIGNAL', first:[2,6,9,10,8]}
];
let catalog = window.QUIZ;
let active=1, playing=false, serial=0;
const packImage = i => 'media/pack-'+i+'.webp';
const shelf=$('shelf'), panel=$('panel');
const nodes=packs.map((p,i)=>{
 const btn=document.createElement('button');btn.className='pack';btn.dataset.label=p.name;
 const img=new Image();img.src=packImage(i);img.alt=p.english+' 铝箔卡包';btn.append(img);shelf.append(btn);
 btn.addEventListener('click',()=>{if(Date.now()<blockClick)return;if(i===active) register();else select(i);});
 btn.addEventListener('pointermove',e=>{if(e.pointerType==='mouse' && !reduce.matches && i===active){const rect=btn.getBoundingClientRect();img.style.setProperty('--turn',((e.clientX-rect.left)/rect.width-.5)*15+'deg');img.style.setProperty('--tilt',(.5-(e.clientY-rect.top)/rect.height)*9+'deg');}});
 btn.addEventListener('pointerleave',()=>{img.style.removeProperty('--turn');img.style.removeProperty('--tilt');});return btn;
});
const dots=packs.map((p,i)=>{const b=document.createElement('button');b.setAttribute('aria-label','选择'+p.name);b.onclick=()=>select(i);$('dots').append(b);return b;});
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
function select(i){
 active=(i+packs.length)%packs.length;
 nodes.forEach((b,n)=>{b.dataset.pos=String((n-active+4)%3-1);b.setAttribute('aria-label',(active===n?'开启':'选择')+packs[n].name);dots[n].setAttribute('aria-current',String(active===n));});
 $('packName').textContent=packs[active].name;
}
$('prevPack').onclick=()=>select(active-1);$('nextPack').onclick=()=>select(active+1);$('openPack').onclick=register;
let startX=null,startY=0,blockClick=0;
shelf.addEventListener('pointerdown',e=>{startX=e.clientX;startY=e.clientY;});
shelf.addEventListener('pointerup',e=>{if(startX!==null && Math.abs(e.clientX-startX)>40 && Math.abs(e.clientX-startX)>Math.abs(e.clientY-startY)){blockClick=Date.now()+380;select(active+(e.clientX<startX?1:-1));} startX=null;});
shelf.addEventListener('pointercancel',()=>{startX=null;});
document.addEventListener('keydown',e=>{if(panel.open||playing||!['ArrowRight','ArrowLeft'].includes(e.key))return;e.preventDefault();select(active+(e.key==='ArrowRight'?1:-1));});
function dialog(title,body){serial++;$('panelTitle').textContent=title;$('panelBody').innerHTML=body;if(!panel.open)panel.showModal();$('panelBody').scrollTop=0;}
$('exitPanel').onclick=()=>panel.close();panel.addEventListener('close',()=>{serial++;});
$('collection').onclick=()=>{
 dialog('ARCHIVE.EXE　/　派别图鉴','<h2>16 派图鉴</h2><div class="gal"></div>');
 const grid=panel.querySelector('.gal');catalog.types.forEach((t,i)=>{const f=document.createElement('figure'),img=new Image(),cap=document.createElement('figcaption');img.src=window.ART[i];img.alt=t.name+'插画';cap.textContent=t.name;f.append(img,cap);grid.append(f);});
};
function register(){
 dialog('PLAYER.SYS　/　入场登记','<h2>'+packs[active].name+'</h2><form id="join"><label>玩家昵称<input name="nickname" maxlength="16" autocomplete="nickname" placeholder="怎么称呼你？" required></label><div class="pair"><label>年龄<input type="number" name="age" min="1" max="120" step="1" placeholder="岁" required></label><label>性别<select name="gender" required><option value="">请选择</option><option>女</option><option>男</option><option>非二元</option><option>保密</option></select></label></div><label>邀请码<input name="code" maxlength="80" placeholder="输入酒吧版邀请码" autocomplete="off" required></label><div id="joinError" role="alert" class="errorMsg"></div><button class="gold" type="submit">领取这包 →</button></form>');
 const form=$('join'),seq=serial;
 form.onsubmit=async e=>{
  e.preventDefault();
  const data=new FormData(form), name=data.get('nickname').trim(),code=data.get('code').trim(),submit=form.querySelector('[type=submit]');
  if(!name){$('joinError').textContent='昵称还空着呢。';return;}
  if(submit.disabled)return;submit.disabled=true;
  try {
   catalog = await window.openInvitation(code);
   if(seq!==serial||!panel.open)return;
   const id='P98-'+Array.from(crypto.getRandomValues(new Uint8Array(5)),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();
   tear({name,age:Number(data.get('age')),gender:data.get('gender'),id});
  } catch(err){if(seq===serial){$('joinError').textContent=err.message||'邀请码无效，请重试。';submit.disabled=false;}}
 };
}
function tear(profile){
 const src=packImage(active);
 dialog('OPEN.EXE　/　撕开封条','<div class="tearUI"><h2>撕开这包</h2><div class="tearCard" aria-hidden="true"><img src="'+src+'"><img src="'+src+'"></div><label for="rip">向右拖到底，抽出第一题 →</label><input type="range" id="rip" min="0" max="100" value="0" class="tearTrack"><button id="tapTear">直接撕开</button></div>');
 let opened=false;const seq=serial,range=$('rip'),card=panel.querySelector('.tearCard');
 function open(){if(opened||!panel.open||seq!==serial)return;opened=true;range.value=100;card.style.setProperty('--tear',1);
 const order=[...packs[active].first,...catalog.questions.map((_,i)=>i).filter(i=>!packs[active].first.includes(i))];
 window.QUIZ={...catalog,questions:order.map(i=>catalog.questions[i])};
 card.classList.add('is-open');range.disabled=true;tapTear.disabled=true;setTimeout(()=>{if(!panel.open||seq!==serial)return;panel.close();playing=true;$('lobby').hidden=true;$('experience').hidden=false;window.scrollTo(0,0);window.playSession(profile);},reduce.matches?0:480);}
 range.oninput=()=>{card.style.setProperty('--tear',range.value/100);if(+range.value>=99)open();};$('tapTear').onclick=open;range.focus();
}
window.showLobby=()=>{playing=false;window.QUIZ=catalog;$('experience').replaceChildren();$('experience').hidden=true;$('lobby').hidden=false;select(active);window.scrollTo(0,0);$('openPack').focus({preventScroll:true});};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{dialog('DISPLAY.SYS','<p>当前浏览器未开放全屏。可以使用浏览器菜单切换显示模式。</p>');}};
document.addEventListener('fullscreenchange',()=>{$('fullscreen').textContent=document.fullscreenElement?'⛶ 退出全屏':'⛶ 全屏';});
select(1);
})();
