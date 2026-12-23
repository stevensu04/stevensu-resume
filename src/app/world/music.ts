/**
 * The island's music: one original tune, played live with Web Audio in two arrangements. By day a bouncy
 * board-game shuffle (marimba, whistle, plucks); at night the same tune, slower, on an electric piano and
 * vibraphone. Written for this site and synthesised like the crossings' sound (CrossingSignals.tsx), so
 * there is no recording to license and no audio file to load.
 *
 * `useMusic.ts` is the switch. It loads this file on the first press, so nobody who leaves the music off
 * downloads it.
 */

export type Style = "day" | "night";

/** The gain at full volume. The tune peaks at 0.78, so this is as loud as it goes without distorting. */
const LOUDEST = 1.2;

/* ---------------------------------------------------------------- the score */

// Eight eighth-notes a bar: a name plays, "-" holds it, "." rests.
const A = [
    "G4 A4 C5 . E5 . C5 A4",
    "E5 - D#5 E5 G5 . E5 .",
    "A4 C5 D5 . F#5 . D5 .",
    "F5 - E5 D5 B4 . G4 .",
    "G4 A4 C5 . E5 . C5 A4",
    "E5 - D#5 E5 A5 . G5 .",
    "F#5 - D5 A4 B4 - D5 F5",
];
const TURN = "E5 - C5 . G4 . . .";
const CLOSE = "C5 . G5 . C6 . . .";
const BRIDGE = [
    "A5 - - F5 A5 - C6 -",
    "A5 - - F#5 A5 - C6 -",
    "G5 - E5 - C5 - E5 -",
    "G5 - E5 - C#5 - - -",
    "F#5 - - D5 F#5 - A5 -",
    "C6 - A5 - F#5 - D5 -",
    "B5 . B5 . A5 . G5 .",
    "F5 . D5 . B4 . G4 .",
];
/** AABA, 32 bars. */
const TUNE = [...A, TURN, ...A, CLOSE, ...BRIDGE, ...A, CLOSE];
export const BARS = TUNE.length;

const A_CHORDS = ["C", "A7", "D7", "G7", "C", "A7", "D7 G7", "C"];
const HARMONY = [...A_CHORDS, ...A_CHORDS, "F", "F#o", "C", "A7", "D7", "D7", "G7", "G7", ...A_CHORDS];

/** Bass: root, third, fifth. The day's off-beat plucks, and the night's keys, voiced with sixths and ninths. */
const CHORDS: Record<string, { bass: string; day: string; night: string }> = {
    C: { bass: "C3 E3 G2", day: "G3 C4 E4", night: "E3 A3 D4 G4" },
    A7: { bass: "A2 C#3 E3", day: "G3 C#4 E4", night: "G3 B3 C#4 E4" },
    D7: { bass: "D3 F#3 A2", day: "F#3 C4 D4", night: "F#3 A3 C4 E4" },
    G7: { bass: "G2 B2 D3", day: "F3 B3 D4", night: "F3 A3 B3 D4" },
    F: { bass: "F2 A2 C3", day: "A3 C4 F4", night: "A3 C4 D4 F4" },
    "F#o": { bass: "F#2 A2 C3", day: "A3 C4 D#4", night: "A3 C4 D#4 F#4" },
};
/** A run of coins on the glockenspiel, at the end of each eight bars. */
const COINS = ". . . . . E6 G6 C7";

/** `swing`: how far through the beat its second half falls. `wet`: how much room. */
const STYLES: Record<Style, { bpm: number; swing: number; wet: number }> = {
    day: { bpm: 132, swing: 0.62, wet: 0.1 },
    night: { bpm: 88, swing: 0.64, wet: 0.28 },
};

export const barSeconds = (style: Style) => (4 * 60) / STYLES[style].bpm;

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (name: string) => SEMITONES[name[0]] + (name[1] === "#" ? 1 : 0) + 12 * (Number(name.slice(-1)) + 1);
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);
const pitches = (names: string) => names.split(" ").map(midi);

/** The notes of a bar: the eighth each starts on, how many it lasts, and its pitch. */
function notesOf(bar: string) {
    const steps = bar.split(" ");
    return steps.flatMap((step, i) => {
        if (step === "." || step === "-") return [];
        let len = 1;
        while (steps[i + len] === "-") len++;
        return [{ i, len, pitch: midi(step) }];
    });
}

/* ---------------------------------------------------------- the instruments */

/** Where a note is played: the context, the bus it goes to, and a second of noise for the drums. */
export type Band = { ctx: BaseAudioContext; out: AudioNode; noise: AudioBuffer };

/**
 * Struck at `t`, then ringing away. The gain has to start at 0: without it, a note that lands exactly on a
 * sample lets that one sample through at full level before its ramp begins, and it is heard as a click.
 */
function envelope({ ctx, out }: Band, t: number, level: number, attack: number, ring: number) {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + ring);
    gain.connect(out);
    return gain;
}

function tone(band: Band, t: number, f: number, level: number, ring: number, type: OscillatorType = "sine", attack = 0.003) {
    const osc = band.ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = f;
    osc.connect(envelope(band, t, level, attack, ring));
    osc.start(t);
    osc.stop(t + attack + ring + 0.02);
    return osc;
}

function hiss(band: Band, t: number, level: number, ring: number, type: BiquadFilterType, f: number, q = 0.8, attack = 0.002) {
    const source = band.ctx.createBufferSource();
    source.buffer = band.noise;
    const filter = band.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = f;
    filter.Q.value = q;
    source.connect(filter).connect(envelope(band, t, level, attack, ring));
    source.start(t, (t * 0.37) % 0.5); // a different stretch of the noise each time
    source.stop(t + attack + ring + 0.02);
}

type Instrument = (band: Band, t: number, pitch: number, seconds: number, level: number) => void;

const marimba: Instrument = (band, t, pitch, _, level) => {
    const f = hz(pitch);
    tone(band, t, f, 0.3 * level, 0.5);
    tone(band, t, f * 4, 0.07 * level, 0.13);
    tone(band, t, f * 9.2, 0.02 * level, 0.05);
};

const glockenspiel: Instrument = (band, t, pitch, _, level) => {
    const f = hz(pitch);
    tone(band, t, f, 0.07 * level, 0.7);
    tone(band, t, f * 2.76, 0.02 * level, 0.25);
};

/** Scoops up into the note, then a slow vibrato. */
const whistle: Instrument = ({ ctx, out }, t, pitch, seconds, level) => {
    const f = hz(pitch);
    const end = t + Math.max(0.12, seconds * 0.92);
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(f * 0.97, t);
    osc.frequency.exponentialRampToValueAtTime(f, t + 0.05);
    const vibrato = ctx.createOscillator();
    vibrato.frequency.value = 5.4;
    const depth = ctx.createGain();
    depth.gain.value = 0;
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(f * 0.008, t + 0.25);
    vibrato.connect(depth).connect(osc.frequency);
    const breath = ctx.createOscillator();
    breath.frequency.value = f * 2;
    const soft = ctx.createGain();
    soft.gain.value = 0.12;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.17 * level, t + 0.03);
    gain.gain.setValueAtTime(0.17 * level, end - 0.04);
    gain.gain.linearRampToValueAtTime(0, end);
    osc.connect(gain);
    breath.connect(soft).connect(gain);
    gain.connect(out);
    for (const o of [osc, vibrato, breath]) {
        o.start(t);
        o.stop(end + 0.02);
    }
};

const vibraphone: Instrument = (band, t, pitch, seconds, level) => {
    const f = hz(pitch);
    const ring = Math.max(1.1, seconds + 0.7);
    const tremolo = band.ctx.createGain();
    tremolo.gain.value = 0.85;
    const motor = band.ctx.createOscillator();
    motor.frequency.value = 4.6;
    const depth = band.ctx.createGain();
    depth.gain.value = 0.15;
    motor.connect(depth).connect(tremolo.gain);
    motor.start(t);
    motor.stop(t + ring + 0.05);
    tremolo.connect(band.out);
    const through = { ...band, out: tremolo };
    tone(through, t, f, 0.24 * level, ring, "sine", 0.004);
    tone(through, t, f * 4, 0.035 * level, 0.35);
};

/** An electric piano: one sine bending another, brightest as it is struck. */
const keys: Instrument = (band, t, pitch, seconds, level) => {
    const f = hz(pitch);
    const hammer = band.ctx.createOscillator();
    hammer.frequency.value = f;
    const bend = band.ctx.createGain();
    bend.gain.value = 0;
    bend.gain.setValueAtTime(f * 1.3, t);
    bend.gain.exponentialRampToValueAtTime(f * 0.12, t + 0.5);
    hammer.connect(bend).connect(tone(band, t, f, 0.075 * level, seconds, "sine", 0.008).frequency);
    hammer.start(t);
    hammer.stop(t + seconds + 0.05);
};

const pluck: Instrument = (band, t, pitch, _, level) => {
    const filter = band.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(2600, t);
    filter.frequency.exponentialRampToValueAtTime(500, t + 0.12);
    filter.connect(band.out);
    tone({ ...band, out: filter }, t, hz(pitch), 0.06 * level, 0.16, "sawtooth");
};

/** A triangle with its octave over it, so the line still reads on a phone's speaker. */
const bass: Instrument = (band, t, pitch, seconds, level) => {
    const f = hz(pitch);
    tone(band, t, f, 0.3 * level, seconds, "triangle", 0.008);
    tone(band, t, f * 2, 0.07 * level, seconds * 0.6);
};

function woodblock(band: Band, t: number, f: number, level: number) {
    tone(band, t, f, 0.075 * level, 0.055);
    tone(band, t, f * 1.48, 0.03 * level, 0.035);
}

function drum(band: Band, t: number, level: number) {
    const skin = tone(band, t, 120, 0.3 * level, 0.14);
    skin.frequency.setValueAtTime(130, t);
    skin.frequency.exponentialRampToValueAtTime(52, t + 0.1);
}

/* --------------------------------------------------------- the arrangements */

/** Schedules one bar from `t0`. `pass` counts the times through, so a repeat isn't quite the same. */
export function playBar(band: Band, style: Style, bar: number, pass: number, t0: number) {
    const { bpm, swing } = STYLES[style];
    const beat = 60 / bpm;
    /** When the i-th eighth of the bar falls. */
    const at = (i: number) => t0 + (Math.floor(i / 2) + (i % 2 ? swing : 0)) * beat;
    const chords = HARMONY[bar].split(" ").map((name) => CHORDS[name]);
    const split = chords.length === 2;
    const bridge = bar >= 16 && bar < 24;
    const last = bar % 8 === 7;
    const notes = notesOf(TUNE[bar]);

    if (style === "day") {
        // The whistle has the bridge, and on every second time through it has the rest instead.
        const whistled = bridge !== (pass % 2 === 1);
        const lead = whistled ? whistle : marimba;
        for (const n of notes) {
            lead(band, at(n.i), n.pitch, at(n.i + n.len) - at(n.i), n.i % 4 === 0 ? 1 : 0.86);
            if (whistled && !bridge) marimba(band, at(n.i), n.pitch - 12, 0, 0.4);
        }
        if (last && !bridge) for (const n of notesOf(COINS)) glockenspiel(band, at(n.i), n.pitch, 0, 1);
        for (let b = 0; b < 4; b++) {
            const chord = chords[split ? b >> 1 : 0];
            const t = at(b * 2);
            if (b % 2 === 0) {
                bass(band, t, pitches(chord.bass)[b === 2 && !split ? 2 : 0], beat * 0.75, 1);
                drum(band, t, 0.7);
            } else {
                for (const pitch of pitches(chord.day)) pluck(band, t, pitch, 0, 1);
                hiss(band, t, 0.05, 0.09, "bandpass", 2100);
            }
            hiss(band, t, 0.018, 0.035, "highpass", 6500);
            hiss(band, at(b * 2 + 1), 0.028, 0.05, "highpass", 6500);
        }
        for (const i of last ? [0, 3, 4, 5, 6, 7] : [0, 3, 6]) woodblock(band, at(i), i % 2 ? 1180 : 880, last && i > 3 ? 1.1 : 0.8);
        return;
    }

    // Night: the bridge goes to a low whistle, and the lead lags a little behind the beat.
    for (const n of notes) {
        const lead = bridge ? whistle : vibraphone;
        lead(band, at(n.i) + 0.012, n.pitch - (bridge ? 12 : 0), at(n.i + n.len) - at(n.i), n.i % 4 === 0 ? 1 : 0.82);
    }
    chords.forEach((chord, half) => {
        const hits = split ? [half * 4] : bar % 2 ? [0, 5] : [1, 6];
        for (const i of hits) for (const pitch of pitches(chord.night)) keys(band, at(i), pitch, beat * 1.5, i % 2 ? 0.8 : 1);
    });
    // The bass walks up the chord, then steps by a semitone into the next bar's root.
    const [root, third, fifth] = pitches(chords[0].bass);
    const walk = split ? [root, fifth, pitches(chords[1].bass)[0]] : [root, third, fifth];
    const [next] = pitches(CHORDS[HARMONY[(bar + 1) % BARS].split(" ")[0]].bass);
    [...walk, walk[2] <= next ? next - 1 : next + 1].forEach((pitch, b) => bass(band, at(b * 2), pitch, beat * 0.9, 0.9));
    for (let b = 0; b < 4; b++) {
        hiss(band, at(b * 2), b % 2 ? 0.035 : 0.016, b % 2 ? 0.2 : 0.3, "bandpass", 3600, 0.5, 0.03);
        if (b % 2) hiss(band, at(b * 2 + 1), 0.014, 0.06, "highpass", 6000);
    }
}

/** What both arrangements share: noise for the drums, and the room they play in. */
export function makeRoom(ctx: BaseAudioContext) {
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const hum = noise.getChannelData(0);
    for (let i = 0; i < hum.length; i++) hum[i] = Math.random() * 2 - 1;
    const length = Math.floor(ctx.sampleRate * 1.1);
    const echo = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
        const side = echo.getChannelData(c);
        for (let i = 0; i < length; i++) side[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3.2;
    }
    return { noise, echo };
}

/** A bus for one style: straight, and through the room, into a gentle compressor. `fade` is its way out. */
export function makeBus(ctx: BaseAudioContext, room: ReturnType<typeof makeRoom>, style: Style) {
    const out = ctx.createGain();
    const echo = ctx.createConvolver();
    echo.buffer = room.echo;
    const wet = ctx.createGain();
    wet.gain.value = STYLES[style].wet;
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.15;
    const fade = ctx.createGain();
    out.connect(compressor);
    out.connect(echo).connect(wet).connect(compressor);
    compressor.connect(fade);
    const band: Band = { ctx, out, noise: room.noise };
    return { band, fade };
}

/* --------------------------------------------------------------- the player */

/** Bars are scheduled this far ahead, so a slow frame of the 3D scene can't be heard. Seconds. */
const AHEAD = 0.6;
const TICK_MS = 120;
/** How long a fade-out is left before what was fading is let go. */
const FADE_MS = 500;

export type Player = {
    /** Play in this style, or `null` to fade out. Changing the style keeps the place in the tune. */
    play: (style: Style | null) => void;
    /** 0 to 1, as the slider reads. */
    setVolume: (volume: number) => void;
    /** Stops scheduling, for good. The context belongs to whoever made it, who closes it. */
    dispose: () => void;
};

/** `ctx` is made by the button's press, not here: Safari only lets a press start one. */
export function createPlayer(ctx: AudioContext): Player {
    const room = makeRoom(ctx);
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    let playing: { style: Style; bus: ReturnType<typeof makeBus> } | null = null;
    // The next bar to schedule, and the bars already scheduled, so a new style starts where the ear is.
    let next = { bar: 0, pass: 0, at: 0 };
    let scheduled: (typeof next)[] = [];
    let timer: ReturnType<typeof setInterval> | undefined;
    let resting: ReturnType<typeof setTimeout> | undefined;

    const tick = () => {
        if (!playing) return;
        // Held up for longer than AHEAD: carry on from now rather than cramming in what was missed.
        if (next.at < ctx.currentTime) next.at = ctx.currentTime + 0.05;
        while (next.at < ctx.currentTime + AHEAD) {
            playBar(playing.bus.band, playing.style, next.bar, next.pass, next.at);
            scheduled.push(next);
            const over = next.bar + 1 === BARS;
            next = { bar: over ? 0 : next.bar + 1, pass: next.pass + (over ? 1 : 0), at: next.at + barSeconds(playing.style) };
        }
        while (scheduled.length > 1 && scheduled[1].at <= ctx.currentTime) scheduled.shift();
    };

    const stop = () => {
        if (!playing) return;
        const { fade } = playing.bus;
        fade.gain.cancelScheduledValues(ctx.currentTime);
        fade.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
        setTimeout(() => fade.disconnect(), FADE_MS);
        playing = null;
        clearInterval(timer);
        if (scheduled.length) next = scheduled[0];
        scheduled = [];
    };

    return {
        play(style) {
            if (style === (playing?.style ?? null)) return;
            stop();
            clearTimeout(resting);
            if (!style) {
                // Nothing to play: let the audio hardware sleep too.
                resting = setTimeout(() => void ctx.suspend(), FADE_MS);
                return;
            }
            void ctx.resume();
            const bus = makeBus(ctx, room, style);
            bus.fade.gain.value = 0;
            bus.fade.gain.setTargetAtTime(1, ctx.currentTime, 0.06);
            bus.fade.connect(master);
            playing = { style, bus };
            next = { ...next, at: ctx.currentTime + 0.08 };
            timer = setInterval(tick, TICK_MS);
            tick();
        },
        setVolume(volume) {
            // Squared, because the ear hears loudness that way: halfway along the slider sounds about half as loud.
            master.gain.setTargetAtTime(volume ** 2 * LOUDEST, ctx.currentTime, 0.02);
        },
        dispose() {
            clearInterval(timer);
            clearTimeout(resting);
            playing = null;
        },
    };
}
