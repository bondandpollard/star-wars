const test = require('node:test');
const assert = require('node:assert/strict');
const {createAudio} = require('../web/js/star-wars-audio.js');
class MockContext {
    static instance;
    constructor(){ MockContext.instance=this;this.state='running';this.currentTime=0;this.sampleRate=100;this.destination={};this.sources=[]; }
    param(){ return {setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}; }
    node(){ return {connect(){},disconnect(){}}; }
    createGain(){return {...this.node(),gain:this.param()};}
    createBuffer(c,n){return {getChannelData:()=>new Float32Array(n)};}
    createBiquadFilter(){return {...this.node(),frequency:this.param()};}
    source(){const s={...this.node(),frequency:this.param(),start(){},stops:[],stop(t){this.stops.push(t);}};this.sources.push(s);return s;}
    createOscillator(){return this.source();}
    createBufferSource(){return this.source();}
    resume(){this.state='running';return Promise.resolve();}
}
test('audio initializes only on user unlock and tolerates missing Web Audio',()=>{
    const a=createAudio(undefined);assert.equal(a.available,false);a.unlock();a.play('player-laser');a.stop();
    MockContext.instance=undefined;const b=createAudio(MockContext);b.play('player-laser');assert.equal(MockContext.instance,undefined);b.unlock();assert.ok(MockContext.instance);
});
test('both lasers have distinct timbres and independent rate limits',()=>{
    const a=createAudio(MockContext);a.unlock();const c=MockContext.instance;
    a.play('player-laser');a.play('player-laser');a.play('enemy-laser');assert.equal(c.sources.length,2);assert.equal(c.sources[0].type,'square');assert.equal(c.sources[1].type,'sawtooth');
    c.currentTime=0.13;a.play('player-laser');assert.equal(c.sources.length,3);
});
test('hyperspace and both explosion sounds schedule their voices',()=>{
    const a=createAudio(MockContext);a.unlock();const c=MockContext.instance;
    a.play('hyperspace');assert.equal(c.sources.length,2);a.play('enemy-destroyed');assert.equal(c.sources.length,3);a.play('target-destroyed');assert.equal(c.sources.length,5);
});
test('mute and stop cancel active voices; unmute allows fresh sounds',()=>{
    const a=createAudio(MockContext);a.unlock();const c=MockContext.instance;
    a.play('hyperspace');a.setEnabled(false);assert.equal(a.enabled,false);assert.ok(c.sources.every(s=>s.stops.length===2));
    a.play('player-laser');assert.equal(c.sources.length,2);a.setEnabled(true);a.play('player-laser');assert.equal(c.sources.length,3);a.stop();assert.equal(c.sources[2].stops.length,2);
});
