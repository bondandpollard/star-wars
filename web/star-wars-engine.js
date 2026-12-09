/* Star Wars: browser restoration of Ian Bond's BBC BASIC, 25 June 1986.
   Coordinates remain in BBC graphics units, with Y increasing upwards. */
(function (root) {
    'use strict';
    const WIDTH = 1280, VIEW_HEIGHT = 656;
    // Keep each 8 x 8 character inside the viewing window and on the
    // original 64 x 32 movement grid. Both target and sight share limits.
    const MIN_X = 0, MAX_X = 1216, MIN_Y = 32, MAX_Y = 640;
    const TICK_MS = 60; // Browser approximation of the original polling loop.
    const SPRITES = [
        [66,129,153,189,255,189,129,66],
        [129,90,60,102,231,126,60,24],
        [165,102,255,195,195,255,126,60],
        [146,64,165,2,80,4,80,9],
        [24,60,126,255,255,126,60,24],
        [0,0,255,126,126,60,60,24],
        [32,56,62,63,63,62,56,32],
        [4,28,124,252,252,124,28,4],
        [24,60,60,126,126,255,0,0]
    ];
    function createGame(random = Math.random) {
        const g = { phase:'ready', frame:0, sx:640, sy:320, alien:0,
            target:null, stars:[], shot:false, enemyShot:null, events:[], sides:12, random };
        return g;
    }
    function rnd(g, n) { return 1 + Math.floor(g.random() * n); }
    function stars(g) {
        g.stars = Array.from({length:100}, () => [rnd(g,1279),rnd(g,655)]);
    }
    function phase(g, name) {
        g.phase = name; g.frame = 0; g.shot = false; g.enemyShot = null;
        if (name === 'hyper-out' || name === 'hyper-back') g.events.push('hyperspace');
        if (name === 'hit') g.events.push('enemy-destroyed');
        if (name === 'explode') g.events.push('target-destroyed');
    }
    function start(g) {
        g.events = []; g.alien = 0; g.target = null; g.sx = 640; g.sy = 320; g.sides = 12;
        phase(g,'bay');
    }
    function spawn(g, final = false) {
        g.target = { x:64*rnd(g,10), y:32*rnd(g,10),
            colour:final ? 6 : rnd(g,7), char:final ? 228 : 223+rnd(g,3) };
    }
    function move(g, choice) {
        const t = g.target;
        switch (choice) {
            case 1: t.x += 64; break;
            case 2: t.x -= 64; break;
            case 3: t.y += 32; break;
            case 4: t.y -= 32; break;
            case 5: if (t.char !== 228) { g.enemyShot = rnd(g,1279); g.events.push('enemy-laser'); } break;
        }
        // Reject steps beyond the visible window; preserve the movement grid.
        t.x = Math.max(MIN_X, Math.min(MAX_X, t.x));
        t.y = Math.max(MIN_Y, Math.min(MAX_Y, t.y));
    }
    function control(g, input) {
        if (input.left) g.sx = Math.max(MIN_X, g.sx - 64);
        if (input.right) g.sx = Math.min(MAX_X, g.sx + 64);
        if (input.down) g.sy = Math.max(MIN_Y, g.sy - 32);
        if (input.up) g.sy = Math.min(MAX_Y, g.sy + 32);
        g.shot = !!input.fire;
        if (g.shot) g.events.push('player-laser');
    }
    function aligned(g) { return g.sx === g.target.x && g.sy === g.target.y; }
    function battle(g, input, final) {
        if (rnd(g,4) === 1) move(g,rnd(g,5));
        control(g,input);
        // PROCcheck is conditional on firing in the first battle, but unconditional
        // in the final interception loop (BASIC lines 590–630).
        if ((final || g.shot) && aligned(g)) {
            if (final) { g.sides = rnd(g,10)+2; phase(g,'final-approach'); }
            else phase(g,'hit');
        }
    }
    function tick(g,input = {}) {
        g.events = []; g.shot = false; g.enemyShot = null;
        if (g.phase === 'ready' || g.phase === 'complete') return;
        ++g.frame;
        switch (g.phase) {
            case 'bay': if (g.frame >= 15) phase(g,'egress'); break;
            case 'egress': if (g.frame >= 9) { stars(g); phase(g,'outbound'); } break;
            case 'outbound': if (g.frame >= 11*4) phase(g,'hyper-out'); break;
            case 'hyper-out': if (g.frame >= 80) {
                stars(g); g.sx=640; g.sy=320; g.alien=1; spawn(g); phase(g,'battle');
            } break;
            case 'battle': battle(g,input,false); break;
            case 'hit': if (g.frame >= 9) {
                if (g.alien === 10) phase(g,'approach');
                else { ++g.alien; spawn(g); phase(g,'battle'); }
            } break;
            case 'approach': if (g.frame >= 64) phase(g,'trench'); break;
            case 'trench': if (g.frame >= 160) { stars(g); phase(g,'explode'); } break;
            case 'explode': if (g.frame >= 34) phase(g,'hyper-back'); break;
            case 'hyper-back': if (g.frame >= 80) {
                stars(g); g.sx=640; g.sy=320; spawn(g,true); phase(g,'intercept');
            } break;
            case 'intercept': battle(g,input,true); break;
            case 'final-approach': if (g.frame >= 64) phase(g,'ingress'); break;
            case 'ingress': if (g.frame >= 9) phase(g,'complete'); break;
        }
    }
    const api = {WIDTH, VIEW_HEIGHT,TICK_MS,SPRITES,createGame,start,tick,spawn,move,control,aligned};
    if (typeof module !== 'undefined' && module.exports) module.exports=api;
    else root.StarWarsEngine=api;
})(typeof window === 'undefined' ? globalThis : window);
