(() => {
  'use strict';
  const marks = ['♠', '♥', '♣', '♦'];
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const pad = value => String(value).padStart(2, '0');
  const root = () => document.getElementById('experience');
  let player, answers, position, phase = 'idle', resultIndex;
  let enabled = true, audio, tickTimer, revealTimer, beat = 0;

  const lead = [60,67,70,67,63,0,65,67,60,67,72,70,67,63,65,58];
  const bass = [36,36,39,34];
  function tone(midi, type, volume, length, time) {
    if (!audio || !midi) return;
    const osc = audio.createOscillator(), env = audio.createGain();
    osc.type = type;
    osc.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    env.gain.setValueAtTime(.0001, time);
    env.gain.exponentialRampToValueAtTime(volume, time + .012);
    env.gain.exponentialRampToValueAtTime(.0001, time + length);
    osc.connect(env); env.connect(audio.destination);
    osc.onended = () => { osc.disconnect(); env.disconnect(); };
    osc.start(time); osc.stop(time + length + .02);
  }
  function stopLoop() { clearInterval(tickTimer); tickTimer = null; }
  function loop() {
    if (!enabled || !['quiz','thinking'].includes(phase) || document.hidden) { stopLoop(); return; }
    if (tickTimer) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      audio.resume().catch(() => {});
      const playBeat = () => {
        if (audio.state !== 'running') return;
        const i = beat++ % lead.length, t = audio.currentTime;
        tone(lead[i], 'square', .016, i % 4 === 3 ? .20 : .115, t);
        if (i % 2 === 0) tone(bass[Math.floor(i / 4)], 'triangle', .076, .19, t);
        if (i % 4 === 2) tone(34, 'sine', .055, .065, t);
      };
      playBeat(); tickTimer = setInterval(playBeat, 168);
    } catch { stopLoop(); }
  }
  function updateSound() {
    const b = document.getElementById('soundToggle');
    if (!b) return;
    b.setAttribute('aria-pressed', String(!enabled));
    b.setAttribute('aria-label', enabled ? '静音' : '取消静音');
    b.textContent = enabled ? '♫ 静音' : '♪ 取消静音';
  }
  window.toggleSound = () => { enabled = !enabled; updateSound(); loop(); return enabled; };
  document.addEventListener('visibilitychange', loop);
  window.addEventListener('pagehide', stopLoop);
  window.addEventListener('pageshow', loop);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', updateSound); else updateSound();

  function focusHeading() {
    root().querySelector('[tabindex="-1"]')?.focus({preventScroll:true});
    if (window.innerWidth < 750) window.scrollTo({top:0, behavior:'instant'});
  }
  function question() {
    phase = 'quiz';
    const q = QUIZ.questions[position], picked = answers[position], total = QUIZ.questions.length;
    const cards = q.options.map((o,i) => `<button type="button" class="pb-choice" data-pick="${i}" aria-pressed="${i === picked}">
      <span class="pb-choice-face"><span class="pb-corner" aria-hidden="true">${String.fromCharCode(65+i)}<i>${marks[i]}</i></span><span class="pb-answer">${escape(o.text)}</span><span class="pb-choice-suit" aria-hidden="true">${marks[i]}</span></span>
    </button>`).join('');
    root().innerHTML = `<div class="pb-wrap"><article class="pb-table">
      <div class="pb-strip"><span>♠ &nbsp; PERSONALITY.EXE</span><span>Q. ${pad(position + 1)} / ${pad(total)}</span></div>
      <div class="pb-body"><div class="pb-meter" aria-label="第 ${position+1} 题，共 ${total} 题">${QUIZ.questions.map((_,i)=>'<i class="'+(i < position?'done':i === position?'current':'')+'"></i>').join('')}</div>
      <div class="pb-question"><div class="pb-q-index" aria-hidden="true"><span>Q</span>${pad(position + 1)}</div><h2 tabindex="-1">${escape(q.prompt)}</h2></div>
      <div class="pb-choices" role="group" aria-label="四张回答牌">${cards}</div>
      <div class="pb-controls"><button class="pb-back" type="button" data-step="back" ${position === 0?'disabled':''}>← 上一题</button>
      <span class="pb-playerid">${escape(player.id)}</span><button class="pb-next" type="button" data-step="next" ${picked === undefined?'disabled':''}>${position === total-1?'揭晓人格':'下一题'} →</button></div></div></article></div>`;
    focusHeading();
  }
  function choose(index, button) {
    answers[position] = index;
    for (const b of root().querySelectorAll('[data-pick]')) {
      b.setAttribute('aria-pressed', String(b === button));
      b.classList.remove('pb-flip');
    }
    void button.offsetWidth;
    button.classList.add('pb-flip');
    root().querySelector('[data-step="next"]').disabled = false;
  }
  function thinking() {
    phase = 'thinking';
    const scores=[0,0,0,0];
    QUIZ.questions.forEach((q,i) => {scores[q.axis] += q.options[answers[i]].score;});
    resultIndex = scores.reduce((bits, score) => bits * 2 + Number(score > 0), 0);
    root().innerHTML = `<div class="pb-wrap"><section class="pb-wait" aria-live="polite"><div class="pb-shuffle" aria-hidden="true"><i>♠</i><i>♦</i><i>♣</i></div><h2 tabindex="-1">THINKING<span>…</span></h2><p>正在从 16 张人格牌中翻出你那张</p><div class="pb-loader" aria-hidden="true"><i></i></div></section></div>`;
    focusHeading();
    revealTimer = setTimeout(result, 2400);
  }
  function celebrate() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const field = document.createElement('div');
    field.className = 'pb-confetti'; field.setAttribute('aria-hidden','true');
    const colors=['#edb996','#ffcf62','#ed5177','#c9abcd','#fff3d5'];
    for(let i=0;i<76;i++){
      const particle = document.createElement('i');
      particle.style.cssText='left:'+Math.random()*100+'%;background:'+colors[i%5]+';--dx:'+(Math.random()-.5)*260+'px;--delay:'+Math.random()*.55+'s;--duration:'+(1.5+Math.random()*1.7)+'s';
      field.append(particle);
    }
    document.body.append(field); setTimeout(()=>field.remove(),4200);
  }
  function result() {
    phase = 'result'; stopLoop();
    if(enabled && audio?.state==='running') [60,63,67,72].forEach((n,i)=>tone(n,'triangle',.08,.19,audio.currentTime + i*.085));
    const t = QUIZ.types[resultIndex], number=pad(resultIndex + 1);
    root().innerHTML = `<div class="pb-wrap"><article class="pb-result"><div class="pb-reward">
      <div class="pb-result-card"><div class="pb-card-head"><span>♠ AI PERSONALITY</span><b>${number}</b></div><img src="${ART[resultIndex]}" alt="${escape(t.name)}迷因插画"><div class="pb-card-foot"><strong>${escape(t.name)}</strong><span>${escape(t.tag)}</span></div></div></div>
      <div class="pb-result-copy"><span class="pb-small">鉴定结果 &nbsp; / &nbsp; ${number} OF 16</span>
      <h2 tabindex="-1">${escape(t.name)}</h2><h3>${escape(t.line)}</h3><p class="pb-desc">${escape(t.description)}</p>
      <div class="pb-owner"><b>${escape(player.name)}</b><span>${escape(player.id)}</span></div><div class="pb-result-actions">
      <button class="pb-next" type="button" data-step="save">↓ 保存人格海报</button><button class="pb-back" type="button" data-step="lobby">返回牌桌</button></div><p class="pb-feedback" role="status"></p></div></article></div>`;
    focusHeading(); celebrate();
  }
  function drawQR(g, x, y, size) {
    const link = document.querySelector('meta[name="ai98-site-url"]')?.content.trim() || 'https://jhin2077.github.io/ai-personality-bar-98/';
    const qr = window.qrcode(0,'M');
    qr.addData(new URL(link).href, 'Byte'); qr.make();
    const count = qr.getModuleCount(), pitch = Math.floor(size / (count+8)), inset=Math.floor((size-count*pitch)/2);
    g.fillStyle='#fff';g.fillRect(x,y,size,size);g.fillStyle='#141010';
    for(let i=0;i<count;i++)for(let j=0;j<count;j++)if(qr.isDark(i,j))g.fillRect(x+inset+j*pitch,y+inset+i*pitch,pitch,pitch);
  }
  async function savePoster(button) {
    const feedback = root().querySelector('.pb-feedback'), t=QUIZ.types[resultIndex];
    button.disabled=true;
    try{
      const img = new Image(); img.src=ART[resultIndex]; await img.decode();
      const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1602;
      const g=canvas.getContext('2d'), cream='#f4e5c8', wine='#48151f', ink='#26181a', gold='#b78253';
      g.fillStyle=wine; g.fillRect(0,0,1080,1602); g.fillStyle=gold;g.fillRect(22,22,1036,1558); g.fillStyle=cream;g.fillRect(28,28,1024,1546);
      g.fillStyle=wine;g.fillRect(45,45,990,70);g.fillStyle=cream;g.font='bold 32px monospace';
      g.fillText('AI PERSONALITY  /  98',65,90);g.textAlign='right';g.fillText(pad(resultIndex+1)+' / 16',1010,90);g.textAlign='left';
      g.drawImage(img,64,138,952,952);g.strokeStyle=ink;g.lineWidth=4;g.strokeRect(64,138,952,952);
      function label(str,x,y,width,size,weight,color){
        g.fillStyle=color;
        do {g.font=weight+' '+size+'px "Microsoft YaHei",sans-serif';size--;} while(g.measureText(str).width>width && size>12);
        g.fillText(str,x,y);
      }
      label(t.name,64,1197,590,92,900,wine);g.textAlign='right';label(t.tag,1014,1193,360,32,700,ink);g.textAlign='left';
      let size=39, lines;
      do {
        g.font='700 '+size+'px "Microsoft YaHei",sans-serif';lines=[''];
        for(const ch of t.line){let i=lines.length-1;if(lines[i] && g.measureText(lines[i]+ch).width>948){lines.push('');i++;}lines[i]+=ch;}
        if(lines.length<3 || size<=24)break;size-=2;
      }while(true);
      g.fillStyle=ink;lines.forEach((line,i)=>g.fillText(line,66,1260+i*47));
      g.strokeStyle=gold;g.lineWidth=2;g.beginPath();g.moveTo(64,1334);g.lineTo(1016,1334);g.stroke();
      label('玩家  '+player.name,66,1422,695,46,700,ink);
      label('ID  '+player.id,66,1480,700,37,700,ink);
      label('AI 人格测试中心  /  酒吧版',66,1534,700,26,600,wine);
      drawQR(g,812,1354,204);
      const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(Error()),'image/png'));
      const url=URL.createObjectURL(blob), a=document.createElement('a');a.href=url;a.download=player.id+'_'+t.name+'.png';document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);feedback.textContent='已生成人格海报 · '+a.download;
    }catch{feedback.textContent='海报保存失败，请再试一次。';}finally{button.disabled=false;}
  }
  document.addEventListener('click',e=>{
    const area=root(), b=e.target.closest('button');if(!area || !b || !area.contains(b) || b.disabled)return;
    if(phase==='quiz'){
      if(b.dataset.pick!==undefined)choose(Number(b.dataset.pick),b);
      else if(b.dataset.step==='back' && position>0){position--;question();}
      else if(b.dataset.step==='next' && answers[position]!==undefined){
        if(position===QUIZ.questions.length-1)thinking();else{position++;question();}
      }
    }else if(phase==='result'){
      if(b.dataset.step==='save')savePoster(b);
      if(b.dataset.step==='lobby'){phase='idle';clearTimeout(revealTimer);window.showLobby();}
    }
  });
  window.playSession = profile => {
    clearTimeout(revealTimer);stopLoop();
    player={...profile};position=0;answers=[];beat=0;
    question();updateSound();loop();
  };
})();
