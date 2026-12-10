const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../web/js/star-wars-engine.js');
function advance(g,n,input={}) { for(let i=0;i<n;++i) E.tick(g,input); }
function game(phase='battle') { const g=E.createGame(()=>0.5); E.start(g); g.phase=phase; g.alien=1; E.spawn(g,phase==='intercept'); return g; }
test('all nine original VDU character definitions match the BASIC source',()=>{
    const fs=require('node:fs'), path=require('node:path');
    const file=path.join(__dirname,'../BASIC/starwars_iab.bas');
    const source=fs.readFileSync(file,'utf8');
    const chars=[...source.matchAll(/VDU 23,(22[4-9]|23[0-2]),([\d,]+)/g)].map(m=>m[2].split(',').map(Number));
    assert.equal(chars.length,9); assert.deepEqual(E.SPRITES,chars);
});
test('launch, egress, outbound and hyperspace lead to the first enemy',()=>{
    const g=E.createGame(()=>0.5); E.start(g);
    advance(g,15); assert.equal(g.phase,'egress');
    advance(g,9); assert.equal(g.phase,'outbound'); assert.equal(g.stars.length,100);
    advance(g,44); assert.equal(g.phase,'hyper-out');
    advance(g,80); assert.equal(g.phase,'battle'); assert.equal(g.alien,1);
    assert.deepEqual([g.sx,g.sy],[640,320]);
});
test('RND spawn uses the original ten by ten starting grid and character range',()=>{
    for(const [r,expected] of [[0,[64,32,1,224]],[0.999,[640,320,7,226]]]) {
        const g=E.createGame(()=>r); E.spawn(g); const t=g.target;
        assert.deepEqual([t.x,t.y,t.colour,t.char],expected);
    }
});
test('sights use original horizontal and vertical steps',()=>{
    const g=game(); E.control(g,{left:true,up:true}); assert.deepEqual([g.sx,g.sy],[576,352]);
    E.control(g,{right:true,down:true}); assert.deepEqual([g.sx,g.sy],[640,320]);
});
test('sights stay within the viewing window and on the original grid',()=>{
    const g=game();g.sx=0;g.sy=32;E.control(g,{left:true,down:true});assert.deepEqual([g.sx,g.sy],[0,32]);
    g.sx=1216;g.sy=640;E.control(g,{right:true,up:true});assert.deepEqual([g.sx,g.sy],[1216,640]);
    E.control(g,{left:true,down:true});assert.deepEqual([g.sx,g.sy],[1152,608]);
});
test('enemy movement follows all four original offsets',()=>{
    const g=game();g.target.x=640;g.target.y=320;
    E.move(g,1);assert.equal(g.target.x,704);E.move(g,2);assert.equal(g.target.x,640);
    E.move(g,3);assert.equal(g.target.y,352);E.move(g,4);assert.equal(g.target.y,320);
});
test('enemies cannot leave any of the four viewing window edges',()=>{
    const g=game();g.target.x=0;g.target.y=32;
    E.move(g,2); E.move(g,4); assert.deepEqual([g.target.x,g.target.y],[0,32]);
    g.target.x=1216;g.target.y=640;
    E.move(g,1); E.move(g,3); assert.deepEqual([g.target.x,g.target.y],[1216,640]);
});
test('every corner remains reachable and hittable after moving against screen edges',()=>{
    for(const [x,y] of [[0,32],[1216,32],[0,640],[1216,640]]) {
        const g=game();g.target.x=x;g.target.y=y;
        advance(g,30,{right:x>0,left:x===0,up:y>32,down:y===32});
        assert.deepEqual([g.sx,g.sy],[x,y]);
        E.tick(g,{fire:true});assert.equal(g.phase,'hit');
    }
});
test('final interception object obeys the same boundaries and remains reachable',()=>{
    const g=game('intercept');g.target.x=1216;g.target.y=640;
    E.move(g,1); E.move(g,3);assert.deepEqual([g.target.x,g.target.y],[1216,640]);
    advance(g,30,{right:true,up:true});assert.equal(g.phase,'final-approach');
});
test('enemy fire is visual only and the final object cannot fire',()=>{
    const g=game();E.move(g,5);assert.equal(g.enemyShot,640);assert.equal(g.phase,'battle');
    E.spawn(g,true);g.enemyShot=null;E.move(g,5);assert.equal(g.enemyShot,null);
});
test('alignment alone does not destroy an enemy',()=>{
    const g=game();g.target.x=g.sx;g.target.y=g.sy;E.tick(g);assert.equal(g.phase,'battle');
    E.tick(g,{fire:true});assert.equal(g.phase,'hit');
});
test('a missed shot cannot destroy the enemy',()=>{
    const g=game();g.target.x=g.sx+64;g.target.y=g.sy;E.tick(g,{fire:true});assert.equal(g.phase,'battle');assert.equal(g.shot,true);
});
test('movement precedes firing',()=>{
    const g=game();g.target.x=g.sx+64;g.target.y=g.sy;E.tick(g,{right:true,fire:true});assert.equal(g.phase,'hit');
});
test('ten enemies are required, with an explosion interval between enemies',()=>{
    const g=game();for(let i=1;i<=10;++i){assert.equal(g.alien,i);g.target.x=g.sx;g.target.y=g.sy;E.tick(g,{fire:true});advance(g,8);assert.equal(g.phase,'hit');advance(g,1);}
    assert.equal(g.phase,'approach');
});
test('approach, trench, explosion and hyperspace lead to final interception',()=>{
    const g=game('approach');advance(g,64);assert.equal(g.phase,'trench');advance(g,160);assert.equal(g.phase,'explode');advance(g,34);assert.equal(g.phase,'hyper-back');advance(g,80);assert.equal(g.phase,'intercept');assert.equal(g.target.char,228);assert.equal(g.target.colour,6);
});
test('final interception requires alignment, not firing',()=>{
    const g=game('intercept');g.target.x=g.sx;g.target.y=g.sy;E.tick(g);assert.equal(g.phase,'final-approach');assert.equal(g.sides,8);
});
test('final approach and return finish the mission; restart resets state',()=>{
    const g=game('final-approach');advance(g,64);assert.equal(g.phase,'ingress');advance(g,9);assert.equal(g.phase,'complete');advance(g,10);assert.equal(g.phase,'complete');E.start(g);assert.equal(g.phase,'bay');assert.equal(g.alien,0);assert.equal(g.target,null);
});
test('missed and successful shots emit player laser; hit emits explosion on same tick',()=>{
    const g=game();g.target.x=g.sx+64;g.target.y=g.sy;E.tick(g,{fire:true});assert.deepEqual(g.events,['player-laser']);
    g.target.x=g.sx;E.tick(g,{fire:true});assert.deepEqual(g.events,['player-laser','enemy-destroyed']);
    E.tick(g);assert.deepEqual(g.events,[]);
});
test('enemy laser emits an independent event but final object does not fire',()=>{
    const g=game();E.move(g,5);assert.deepEqual(g.events,['enemy-laser']);
    E.tick(g);assert.deepEqual(g.events,[]);E.spawn(g,true);E.move(g,5);assert.deepEqual(g.events,[]);
});
test('hyperspace in both directions and target explosion emit only once on entry',()=>{
    const g=game('outbound');advance(g,44);assert.deepEqual(g.events,['hyperspace']);E.tick(g);assert.deepEqual(g.events,[]);
    g.phase='trench';g.frame=159;E.tick(g);assert.deepEqual(g.events,['target-destroyed']);E.tick(g);assert.deepEqual(g.events,[]);
    advance(g,33);assert.deepEqual(g.events,['hyperspace']);E.start(g);assert.deepEqual(g.events,[]);
});
