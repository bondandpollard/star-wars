/* MODE 2 rendering and browser input. Game rules are in star-wars-engine.js. */
(function () {
    'use strict';
    const E = window.StarWarsEngine;
    const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
    const startButton = document.getElementById('start'), pauseButton = document.getElementById('pause');
    const status = document.getElementById('status');
    const soundButton = document.getElementById('sound');
    const audio = window.StarWarsAudio.createAudio(window.AudioContext || window.webkitAudioContext);
    if (!audio.available) { soundButton.disabled = true; soundButton.textContent = 'Sound unavailable'; soundButton.setAttribute('aria-pressed','false'); }
    const touch = bindTouchControls(document.getElementById('touch'));
    const g = E.createGame(), keys = new Set();
    const keyMap = { KeyZ:'left', KeyX:'right', BracketRight:'down', Slash:'up',
        ArrowLeft:'left', ArrowRight:'right', ArrowDown:'down', ArrowUp:'up', Space:'fire' };
    let paused = false, last = 0, accumulated = 0;
    const W = 160, H = 256, pixels = new Uint8Array(W*H), image = ctx.createImageData(W,H);
    const colours = [[0,0,0],[255,0,0],[0,255,0],[255,255,0],
        [0,0,255],[255,0,255],[0,255,255],[255,255,255]];
    // Small, original pixel lettering for the cockpit labels (not a ROM font).
    const glyphs = {
        L:[128,128,128,128,128,128,254,0],
        S:[124,130,128,124,2,130,124,0],
        E:[254,128,128,252,128,128,254,0],
        '>':[128,64,32,16,32,64,128,0], '<':[2,4,8,16,8,4,2,0]
    };
    let clipTop=0, clipBottom=H-1;
    function put(x,y,c,xor=false) {
        if(x<0 || x>=W || y<clipTop || y>clipBottom) return;
        const i=y*W+x; pixels[i]=xor ? pixels[i]^c : c;
    }
    function px(x) { return Math.floor(x/8); }
    function py(y) { return Math.floor((1023-y)/4); }
    function line(x1,y1,x2,y2,c,xor=false) {
        let x=px(x1), y=py(y1), ex=px(x2), ey=py(y2);
        const dx=Math.abs(ex-x), dy=-Math.abs(ey-y), sx=x<ex?1:-1, sy=y<ey?1:-1;
        let err=dx+dy;
        for (;;) {
            put(x,y,c,xor); if(x===ex && y===ey) break;
            const e=2*err; if(e>=dy){err+=dy;x+=sx;} if(e<=dx){err+=dx;y+=sy;}
        }
    }
    function bitmap(x,y,rows,c,xor=false) {
        const a=px(x), b=py(y);
        rows.forEach((bits,j)=>{for(let i=0;i<8;++i) if(bits&(128>>i)) put(a+i,b+j,c,xor);});
    }
    function sprite(x,y,char,c) { bitmap(x,y+368,E.SPRITES[char-224],c,true); }
    function polygon(x,y,sides,r,c) {
        // PROCshape uses PLOT 85 to fill a fan of triangles.
        const vertices=Array.from({length:sides},(_,i)=>{
            const angle=2*Math.PI*i/sides;
            return [px(x+Math.sin(angle)*r),py(y+Math.cos(angle)*r)];
        });
        const ymin=Math.max(clipTop,Math.min(...vertices.map(p=>p[1])));
        const ymax=Math.min(clipBottom,Math.max(...vertices.map(p=>p[1])));
        for(let yy=ymin;yy<=ymax;++yy) {
            const xs=[];
            for(let i=0;i<vertices.length;++i) {
                const [ax,ay]=vertices[i], [bx,by]=vertices[(i+1)%vertices.length];
                if((ay<=yy && by>yy)||(by<=yy && ay>yy)) xs.push(ax+(yy-ay)*(bx-ax)/(by-ay));
            }
            xs.sort((a,b)=>a-b);
            for(let i=0;i+1<xs.length;i+=2) for(let xx=Math.max(0,Math.ceil(xs[i]));xx<=Math.min(W-1,Math.floor(xs[i+1]));++xx) put(xx,yy,c);
        }
        // Keep the boundary pixels as well as the filled interior.
        for(let i=0;i<vertices.length;++i) {
            const a=vertices[i],b=vertices[(i+1)%vertices.length];
            line(a[0]*8,1023-a[1]*4,b[0]*8,1023-b[1]*4,c);
        }
    }
    function stars() { for(const [x,y] of g.stars) put(px(x),py(y+368),7); }
    function cockpit() {
        clipTop=164; clipBottom=255;
        line(0,0,0,367,7); line(0,367,1279,367,7); line(1279,367,1279,0,7); line(1279,0,0,0,7);
        for(const [x,letter] of [[74,'L'],[476,'S'],[878,'E']]) {
            bitmap(x,271,glyphs[letter],6); line(x+128,255,x+328,255,1);
        }
        bitmap(74,118,glyphs['>'],4); bitmap(138,118,glyphs['>'],4);
        bitmap(1077,118,glyphs['<'],4); bitmap(1141,118,glyphs['<'],4);
        clipTop=0;clipBottom=163;
    }
    function bay(egress=0) {
        pixels.fill(6,0,W*164);
        line(0,368,1280,1024,0); line(1280,368,0,1024,0);
        for(let x=64;x<=640;x+=64) {
            const y=x/2;
            line(640+x,696+y,640+x,696-y,0); line(640+x,696-y,640-x,696-y,0);
            line(640-x,696-y,640-x,696+y,0); line(640-x,696+y,640+x,696+y,0);
        }
        if(egress>0) {
            const x=64*egress,y=32*egress;
            for(let yy=Math.max(0,py(696+y));yy<=Math.min(163,py(696-y));++yy)
                pixels.fill(0,yy*W+Math.max(0,px(640-x)),yy*W+Math.min(W,px(640+x)+1));
        }
    }
    function hyper() {
        for(let r=0,i=0;r<=640;r+=64,++i) {
            if(i%4!==g.frame%4) continue;
            for(let a=0;a<=2*Math.PI;a+=0.5) put(px(640+Math.sin(a)*r),py(696+Math.cos(a)*r),7);
        }
    }
    function trench() {
        line(0,368,1280,1024,4); line(1280,368,0,1024,4);
        for(let x=32,i=0;x<=640;x+=32,++i) {
            if(i%4!==Math.floor(g.frame/2)%4) continue;
            const y=x/2;
            line(640+x,696+y,640+x,696-y,4); line(640+x,696-y,640-x,696-y,4);
            line(640-x,696-y,640-x,696+y,4);
        }
    }
    function battleBackground(final=false) {
        stars();
        if(final) { polygon(100,468,12,50,3); polygon(1250,1000,12,300,2); }
        else { polygon(100,468,12,100,2); polygon(1100,900,12,50,3); }
    }
    function sights() {
        sprite(g.sx,g.sy+32,229,7); sprite(g.sx-64,g.sy,230,7);
        sprite(g.sx+64,g.sy,231,7); sprite(g.sx,g.sy-32,232,7);
    }
    function render() {
        pixels.fill(0); clipTop=0;clipBottom=163;
        cockpit();
        switch(g.phase) {
            case 'ready': case 'bay': case 'complete': bay(); break;
            case 'egress': bay(g.frame+1); break;
            case 'outbound': stars(); polygon(1200,468,12,50,3); polygon(30,1000,12,200+Math.floor(g.frame/4)*10,2); break;
            case 'hyper-out': case 'hyper-back': hyper(); break;
            case 'battle': case 'hit': case 'intercept': {
                battleBackground(g.phase==='intercept');
                const t=g.target;
                if(t) sprite(t.x,t.y,g.phase==='hit'?227:t.char,g.phase==='hit'?9:t.colour);
                sights();
                if(g.shot) for(const [x,y] of [[0,368],[1279,368],[0,1023],[1279,1023]]) line(x,y,g.sx+32,g.sy+352,1,true);
                if(g.enemyShot!==null && t) line(t.x+32,t.y+352,g.enemyShot,368,7,true);
                break;
            }
            case 'approach': battleBackground(); sights(); polygon(640,696,12,10*(g.frame+1),4); break;
            case 'trench': trench(); break;
            case 'explode': stars(); polygon(640,696,12,100,g.frame<17?4:9); break;
            case 'final-approach': battleBackground(true); sights(); polygon(640,696,g.sides,10*(g.frame+1),6); break;
            case 'ingress': bay(g.frame+1); break;
        }
        for(let i=0;i<pixels.length;++i) {
            let c=pixels[i];
            if(c>=8) c=(c&7)^(Math.floor(g.frame/8)%2?7:0);
            const rgb=colours[c&7], j=i*4;
            image.data[j]=rgb[0]; image.data[j+1]=rgb[1]; image.data[j+2]=rgb[2]; image.data[j+3]=255;
        }
        ctx.putImageData(image,0,0);
        const labels={ready:'Ready',bay:'Launch bay',egress:'Launching',outbound:'Departure',
            'hyper-out':'Hyperspace',battle:`Enemy ${g.alien} / 10`,hit:`Enemy ${g.alien} / 10`,
            approach:'Approach',trench:'Trench run',explode:'Target destroyed',
            'hyper-back':'Hyperspace',intercept:'Final interception — align sights',
            'final-approach':'Approach',ingress:'Returning',complete:'Mission complete'};
        const text=paused?'Paused':labels[g.phase];
        if(status.textContent!==text) status.textContent=text;
        pauseButton.disabled=g.phase==='ready'||g.phase==='complete';
        pauseButton.textContent=paused?'Resume':'Pause';
        touch.setEnabled(!paused&&(g.phase==='battle'||g.phase==='intercept'));
    }
    function clear() { keys.clear();touch.clear(); }
    function togglePause() {
        if(g.phase==='ready'||g.phase==='complete') return;
        paused=!paused;clear();accumulated=0;audio.stop();if(!paused) audio.unlock();render();
    }
    function input() {
        const held=[...keys].map(k=>keyMap[k]);
        return Object.fromEntries(['left','right','up','down','fire'].map(a=>[a,held.includes(a)||touch.has(a)]));
    }
    function loop(now) {
        if(!last) last=now;
        if(!paused) {
            accumulated+=Math.min(now-last,250);
            while(accumulated>=E.TICK_MS) {
                E.tick(g,input());
                for (const event of g.events) audio.play(event);
                accumulated-=E.TICK_MS;
            }
            render();
        }
        last=now;requestAnimationFrame(loop);
    }
    startButton.addEventListener('click',()=>{audio.stop();audio.unlock();clear();paused=false;accumulated=0;E.start(g);startButton.textContent='Restart';startButton.blur();render();});
    pauseButton.addEventListener('click',()=>{togglePause();pauseButton.blur();});
    soundButton.addEventListener('click',()=>{
        audio.setEnabled(!audio.enabled);
        if(audio.enabled) audio.unlock();
        soundButton.textContent=audio.enabled?'Sound: On':'Sound: Off';
        soundButton.setAttribute('aria-pressed',String(audio.enabled));
        soundButton.blur();
    });
    window.addEventListener('keydown',e=>{
        if(e.code==='KeyP'&&!e.repeat){e.preventDefault();togglePause();}
        if(keyMap[e.code] && !(e.target instanceof HTMLButtonElement && e.code==='Space')) { e.preventDefault();keys.add(e.code); }
    });
    window.addEventListener('keyup',e=>keys.delete(e.code));
    function suspend(){clear();audio.stop();if(g.phase!=='ready'&&g.phase!=='complete'){paused=true;render();}}
    window.addEventListener('blur',suspend);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
    render();requestAnimationFrame(loop);
})();
