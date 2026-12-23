// All sounds are made here with Web Audio; there are no audio files.
window.parachuteSounds = (() => {
    const LOUDNESS = 1.3;
    let ctx = null, master = null, engine = null, muted = false;

    // ---- Building blocks ----

    // A tone that glides from one pitch to another and dies out.
    function tone(c, out, at, from, to, length, volume, type = 'sine') {
        const osc = c.createOscillator(), gain = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(from, at);
        osc.frequency.exponentialRampToValueAtTime(to, at + length);
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(volume, at + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
        osc.connect(gain).connect(out);
        osc.start(at);
        osc.stop(at + length + 0.02);
    }

    // Filtered noise: air, cloth, twigs and gravel.
    function noise(c, out, at, length, volume, type, from, to = from, attack = 0.005, q = 0.8) {
        const frames = Math.ceil(c.sampleRate * length), buffer = c.createBuffer(1, frames, c.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
        const source = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain();
        source.buffer = buffer;
        filter.type = type;
        filter.Q.value = q;
        filter.frequency.setValueAtTime(from, at);
        filter.frequency.exponentialRampToValueAtTime(to, at + length);
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(volume, at + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
        source.connect(filter).connect(gain).connect(out);
        source.start(at);
    }

    const thud = (c, out, at, volume = 0.7) => {
        tone(c, out, at, 130, 42, 0.24, volume);
        noise(c, out, at, 0.16, volume * 0.6, 'lowpass', 900, 200);
    };

    // Notes as [start, pitch, length].
    const tune = (c, out, at, volume, notes) => {
        for (const [start, pitch, length] of notes) {
            tone(c, out, at + start, pitch, pitch, length, volume, 'triangle');
            tone(c, out, at + start, pitch * 2, pitch * 2, length * 0.6, volume * 0.25);
        }
    };

    const tooBad = (c, out, at) => {
        tone(c, out, at, 311, 294, 0.28, 0.2, 'triangle');
        tone(c, out, at + 0.28, 277, 262, 0.28, 0.2, 'triangle');
        tone(c, out, at + 0.56, 247, 165, 0.75, 0.24, 'triangle');
    };

    // ---- The sounds; results are named after Outcome in Models/Game.cs ----

    const sounds = {
        jump(c, out, t) {
            noise(c, out, t, 0.6, 0.45, 'bandpass', 350, 1900, 0.2);      // out of the door
            noise(c, out, t + 0.5, 0.35, 0.8, 'lowpass', 1500, 250);      // the canopy fills
            tone(c, out, t + 0.5, 150, 60, 0.3, 0.5);
        },
        red(c, out, t) {
            thud(c, out, t);
            tune(c, out, t + 0.3, 0.26, [[0, 523, 0.16], [0.12, 659, 0.16], [0.24, 784, 0.16], [0.36, 1047, 0.3],
                [0.6, 784, 0.16], [0.74, 1047, 0.9], [0.74, 1319, 0.9], [0.74, 1568, 0.9]]);
        },
        yellow(c, out, t) {
            thud(c, out, t);
            tune(c, out, t + 0.3, 0.26, [[0, 523, 0.18], [0.14, 659, 0.18], [0.28, 784, 0.55]]);
        },
        green(c, out, t) {
            thud(c, out, t);
            tune(c, out, t + 0.3, 0.24, [[0, 523, 0.18], [0.16, 659, 0.4]]);
        },
        missed(c, out, t) {
            thud(c, out, t);
            tooBad(c, out, t + 0.35);
        },
        forest(c, out, t) {
            for (let i = 0; i < 9; i++)
                noise(c, out, t + i * 0.055 + Math.random() * 0.03, 0.06, 0.6 - i * 0.045, 'bandpass', 1400 + Math.random() * 2200, 900, 0.003, 1.5);
            noise(c, out, t, 0.6, 0.3, 'highpass', 2500, 1200, 0.05);     // leaves
            tooBad(c, out, t + 0.7);
        },
        mountain(c, out, t) {
            thud(c, out, t, 0.9);
            for (const [at, pitch] of [[0.2, 420], [0.34, 330], [0.52, 260], [0.63, 210]])
                noise(c, out, t + at, 0.08, 0.6, 'bandpass', pitch * 2, pitch, 0.003, 2);   // stones rolling down
            tooBad(c, out, t + 0.8);
        },
        lost(c, out, t) {
            noise(c, out, t, 1.1, 0.5, 'bandpass', 1800, 300, 0.35, 2);
            tooBad(c, out, t + 0.8);
        },
        timeup(c, out, t) {
            tone(c, out, t, 440, 440, 0.18, 0.25, 'triangle');
            tone(c, out, t + 0.24, 440, 440, 0.18, 0.25, 'triangle');
            tooBad(c, out, t + 0.55);
        }
    };

    // The propeller plane: two rough tones slightly out of tune, chopped by the propeller.
    function startEngine(c, out) {
        const filter = c.createBiquadFilter(), chop = c.createGain(), volume = c.createGain(), pan = c.createStereoPanner();
        filter.type = 'lowpass';
        filter.frequency.value = 520;
        volume.gain.value = 0;
        chop.gain.value = 0.7;
        const tones = [[86, 'sawtooth'], [87.6, 'sawtooth'], [43, 'triangle']].map(([pitch, type]) => {
            const osc = c.createOscillator();
            osc.type = type;
            osc.frequency.value = pitch;
            osc.connect(filter);
            osc.start();
            return osc;
        });
        const propeller = c.createOscillator(), depth = c.createGain();
        propeller.frequency.value = 23;
        depth.gain.value = 0.3;
        propeller.connect(depth).connect(chop.gain);
        propeller.start();
        filter.connect(chop).connect(volume).connect(pan).connect(out);
        return { tones, volume, pan, last: 0 };
    }

    function limiter(c) {
        const gain = c.createGain(), limit = c.createDynamicsCompressor();
        limit.threshold.value = -10;
        limit.ratio.value = 12;
        gain.connect(limit).connect(c.destination);
        return gain;
    }

    // ---- For the game ----

    return {
        names: Object.keys(sounds),
        sounds, startEngine, limiter,

        // Browsers allow sound only after a click or key press.
        unlock() {
            if (!ctx) {
                ctx = new AudioContext();
                master = limiter(ctx);
                master.gain.value = muted ? 0 : LOUDNESS;
                engine = startEngine(ctx, master);
            }
            if (ctx.state !== 'running' && !document.hidden) ctx.resume();
        },
        play(name) {
            if (ctx?.state === 'running') sounds[name]?.(ctx, master, ctx.currentTime + 0.01);
        },
        // where: -1 at the left edge, 1 at the right edge, further out when out of sight. volume: 0-1.
        plane(where, volume) {
            if (!engine) return;
            const now = ctx.currentTime, away = Math.max(0, Math.abs(where) - 0.5);
            const approaching = where * (where - engine.last) < 0;
            engine.last = where;
            engine.volume.gain.setTargetAtTime(volume * 0.12 / (1 + 4 * away * away), now, 0.12);
            engine.pan.pan.setTargetAtTime(Math.max(-0.8, Math.min(0.8, where)), now, 0.1);
            for (const osc of engine.tones) osc.detune.setTargetAtTime(approaching ? 40 : -40, now, 0.35);
        },
        mute(value) {
            muted = value;
            master?.gain.setTargetAtTime(muted ? 0 : LOUDNESS, ctx.currentTime, 0.02);
        },
        // A hidden tab stops the game, so the engine must stop too.
        visibility() {
            if (document.hidden) ctx?.suspend(); else ctx?.resume();
        },
        close() {
            ctx?.close();
            ctx = master = engine = null;
        }
    };
})();
