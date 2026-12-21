/**
 * Background music played with Tone.js synths (soft electric piano, bass, drums and reverb),
 * not 8-bit square waves. Songs are data in songs.ts.
 */
import * as Tone from 'tone';
import { eighths, type Song, SONGS, type SongId } from './songs';

interface Kit {
  lead: Tone.MonoSynth | Tone.FMSynth;
  pad: Tone.PolySynth;
  bass: Tone.MonoSynth;
  kick: Tone.MembraneSynth;
  snare: Tone.NoiseSynth;
  hat: Tone.NoiseSynth;
  nodes: Tone.ToneAudioNode[];
}

const MUTE_KEY = 'polygonia-muted';

function buildKit(id: SongId): Kit {
  const reverb = new Tone.Reverb({ decay: 2.4, wet: 0.22 }).toDestination();
  const bus = new Tone.Volume(-8).connect(reverb);
  const boss = id === 'boss';

  const lead = boss
    ? new Tone.MonoSynth({
        oscillator: { type: 'fatsawtooth', count: 3, spread: 18 },
        filter: { type: 'lowpass', Q: 2 },
        envelope: { attack: 0.01, decay: 0.2, sustain: 0.5, release: 0.25 },
        filterEnvelope: { attack: 0.01, decay: 0.25, sustain: 0.4, baseFrequency: 600, octaves: 2.5 },
        volume: -16,
      })
    : new Tone.FMSynth({
        harmonicity: 3.01,
        modulationIndex: 9,
        envelope: { attack: 0.003, decay: 0.35, sustain: 0.05, release: 0.9 },
        modulationEnvelope: { attack: 0.002, decay: 0.2, sustain: 0, release: 0.4 },
        volume: -12,
      });
  const pad = boss
    ? new Tone.PolySynth(Tone.AMSynth, { harmonicity: 1.5, envelope: { attack: 0.05, release: 0.6 }, volume: -22 })
    : new Tone.PolySynth(Tone.FMSynth, {
        harmonicity: 1,
        modulationIndex: 2.5,
        envelope: { attack: 0.02, decay: 1.2, sustain: 0.3, release: 1.2 },
        volume: -20,
      });
  const bass = new Tone.MonoSynth({
    oscillator: { type: boss ? 'sawtooth' : 'sine' },
    filter: { type: 'lowpass', Q: 1 },
    envelope: { attack: 0.005, decay: 0.2, sustain: 0.6, release: 0.15 },
    filterEnvelope: { attack: 0.005, decay: 0.15, sustain: 0.3, baseFrequency: boss ? 180 : 120, octaves: 2.5 },
    volume: boss ? -14 : -10,
  });
  const kick = new Tone.MembraneSynth({ pitchDecay: 0.03, octaves: 6, volume: boss ? -8 : -12 });
  const snare = new Tone.NoiseSynth({
    noise: { type: 'white' },
    envelope: { attack: 0.001, decay: 0.14, sustain: 0 },
    volume: boss ? -18 : -24,
  });
  const hatFilter = new Tone.Filter(8000, 'highpass').connect(bus);
  const hat = new Tone.NoiseSynth({
    noise: { type: 'white' },
    envelope: { attack: 0.001, decay: 0.03, sustain: 0 },
    volume: boss ? -26 : -30,
  }).connect(hatFilter);
  for (const n of [lead, pad, bass, kick, snare]) n.connect(bus);
  return { lead, pad, bass, kick, snare, hat, nodes: [reverb, bus, hatFilter, lead, pad, bass, kick, snare, hat] };
}

class Music {
  private kit: Kit | null = null;
  private current: SongId | null = null;
  private eventId: number | null = null;
  private meter: Tone.Meter | null = null;

  constructor() {
    try {
      Tone.getDestination().mute = localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      // Storage may be unavailable in a sandboxed page; music stays on.
    }
  }

  get muted(): boolean {
    return Tone.getDestination().mute;
  }

  /** Browsers only allow sound after a key press or click: call this from one. */
  unlock(): void {
    Tone.start().catch(() => {
      // The browser refused audio; the game still runs silently.
    });
  }

  play(id: SongId): void {
    if (this.current === id) return;
    this.stop();
    const song: Song = SONGS[id];
    const kit = buildKit(id);
    this.kit = kit;
    this.current = id;
    const transport = Tone.getTransport();
    transport.bpm.value = song.bpm;
    const bass = song.bass.flatMap(eighths);
    const lead = song.lead.flatMap(eighths);
    let step = 0;
    let lastTime = -1;
    this.eventId = transport.scheduleRepeat((time) => {
      // Restarting the transport can fire the same step twice; synths refuse a repeated start time.
      if (time <= lastTime) return;
      lastTime = time;
      try {
        this.playStep(kit, song, bass, lead, step, time);
      } catch {
        // A synth can refuse a note when the transport restarts; skip that step, keep playing.
      }
      step++;
    }, '16n');
    transport.start('+0.05');
  }

  private playStep(kit: Kit, song: Song, bass: (string | null)[], lead: (string | null)[], step: number, time: number): void {
    const bars = song.chords.length;
    const inBar = step % 16;
    const bar = Math.floor(step / 16) % bars;
    if (inBar === 0) kit.pad.triggerAttackRelease(song.chords[bar], '1m', time);
    if (inBar % 2 === 0) {
      const i = (bar * 8 + inBar / 2) % bass.length;
      if (bass[i]) kit.bass.triggerAttackRelease(bass[i]!, '8n', time);
      if (lead[i]) kit.lead.triggerAttackRelease(lead[i]!, '8n', time);
    }
    if (song.drums.kick[inBar] === 'x') kit.kick.triggerAttackRelease('C1', '8n', time);
    if (song.drums.snare[inBar] === 'x') kit.snare.triggerAttackRelease('16n', time);
    if (song.drums.hat[inBar] === 'x') kit.hat.triggerAttackRelease('32n', time);
  }

  stop(): void {
    const transport = Tone.getTransport();
    if (this.eventId !== null) transport.clear(this.eventId);
    transport.stop();
    this.eventId = null;
    this.current = null;
    const kit = this.kit;
    this.kit = null;
    // Let release tails finish before freeing the synths.
    if (kit) setTimeout(() => kit.nodes.forEach((n) => n.dispose()), 1500);
  }

  /** Current output loudness in decibels; used by automated tests to check that music plays. */
  outputLevel(): number {
    if (!this.meter) {
      this.meter = new Tone.Meter();
      Tone.getDestination().connect(this.meter);
    }
    return this.meter.getValue() as number;
  }

  get playing(): SongId | null {
    return this.current;
  }

  toggleMute(): boolean {
    const dest = Tone.getDestination();
    dest.mute = !dest.mute;
    try {
      localStorage.setItem(MUTE_KEY, dest.mute ? '1' : '0');
    } catch {
      // Not saved; fine.
    }
    return dest.mute;
  }
}

/** One music player for the whole game. */
export const music = new Music();
