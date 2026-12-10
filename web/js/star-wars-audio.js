/* Original synthesised effects. No recorded audio or external dependencies. */
(function (root) {
    'use strict';
    const effects = {
        'player-laser': [{type:'square', from:1150, to:260, duration:0.10, volume:0.055}],
        'enemy-laser': [{type:'sawtooth', from:180, to:430, duration:0.16, volume:0.07}],
        'enemy-destroyed': [{noise:true, from:1800, to:180, duration:0.32, volume:0.12}],
        'hyperspace': [{type:'triangle', from:75, to:1500, duration:0.85, volume:0.08},
                      {type:'triangle', from:1500, to:95, duration:0.65, delay:0.85, volume:0.065}],
        'target-destroyed': [{noise:true, from:1200, to:65, duration:1.5, volume:0.18},
                             {type:'triangle', from:100, to:35, duration:1.1, volume:0.10}]
    };
    function createAudio(AudioContextClass) {
        let context, enabled = true, noiseBuffer;
        const active = new Set(), lastPlayed = new Map();
        // Call from a user gesture. Some mobile browsers require this to enable audio.
        function unlock() {
            if (!enabled || !AudioContextClass) return;
            try {
                if (!context) context = new AudioContextClass();
                if (context.state === 'suspended' || context.state === 'interrupted')
                    Promise.resolve(context.resume()).catch(() => {});
            } catch (_) { /* Audio failure must not interrupt the game. */ }
        }
        function stop() {
            for (const source of active) { try { source.stop(); } catch (_) {} }
            active.clear(); lastPlayed.clear();
        }
        function setEnabled(value) { enabled = Boolean(value); if (!enabled) stop(); }
        function play(name) {
            if (!enabled || !context || context.state !== 'running' || !effects[name]) return;
            const now = context.currentTime;
            // Limit repeated laser pulses when the fire button is held.
            if (name.endsWith('-laser') && now - (lastPlayed.get(name) ?? -Infinity) < 0.12) return;
            lastPlayed.set(name, now);
            try {
                for (const effect of effects[name]) {
                    const start = now + (effect.delay || 0), end = start + effect.duration;
                    const gain = context.createGain();
                    gain.gain.setValueAtTime(0.001, start);
                    gain.gain.linearRampToValueAtTime(effect.volume, start + 0.008);
                    gain.gain.exponentialRampToValueAtTime(0.001, end);
                    gain.connect(context.destination);
                    let source, filter;
                    if (effect.noise) {
                        if (!noiseBuffer) {
                            noiseBuffer = context.createBuffer(1, Math.ceil(context.sampleRate * 1.5), context.sampleRate);
                            const data = noiseBuffer.getChannelData(0);
                            for (let i = 0; i < data.length; ++i) data[i] = Math.random() * 2 - 1;
                        }
                        source = context.createBufferSource(); source.buffer = noiseBuffer;
                        filter = context.createBiquadFilter(); filter.type = 'lowpass';
                        filter.frequency.setValueAtTime(effect.from, start);
                        filter.frequency.exponentialRampToValueAtTime(effect.to, end);
                        source.connect(filter); filter.connect(gain);
                    } else {
                        source = context.createOscillator(); source.type = effect.type;
                        source.frequency.setValueAtTime(effect.from, start);
                        source.frequency.exponentialRampToValueAtTime(effect.to, end);
                        source.connect(gain);
                    }
                    active.add(source);
                    source.onended = () => { active.delete(source); source.disconnect(); if (filter) filter.disconnect(); gain.disconnect(); };
                    source.start(start); source.stop(end);
                }
            } catch (_) { /* Continue silently if audio is unavailable. */ }
        }
        return { unlock, play, stop, setEnabled, get enabled() { return enabled; }, available: Boolean(AudioContextClass) };
    }
    if (typeof module !== 'undefined' && module.exports) module.exports = {createAudio};
    else root.StarWarsAudio = {createAudio};
})(typeof window === 'undefined' ? globalThis : window);
