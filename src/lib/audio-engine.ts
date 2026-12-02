"use client";

/**
 * Client-side Web Audio utilities:
 * 1) WAV encoder for downloading processed AudioBuffers.
 * 2) Local Sandbox Voice Morphing (pitch/playbackRate + formant EQ + compressor)
 *    for previewing Voice Changer when ElevenLabs API key is not configured yet.
 * 3) Local Demo Speech preview using Web Speech API (ar-DZ / ar-SA) + tone marker.
 */

export function encodeWavFromAudioBuffer(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;

  const length = buffer.length * numChannels * (bitDepth / 8);
  const arrayBuffer = new ArrayBuffer(44 + length);
  const view = new DataView(arrayBuffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + length, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * (bitDepth / 8), true);
  view.setUint16(32, numChannels * (bitDepth / 8), true);
  view.setUint16(34, bitDepth, true);
  writeString(36, "data");
  view.setUint32(40, length, true);

  const channels: Float32Array[] = [];
  for (let i = 0; i < numChannels; i++) {
    channels.push(buffer.getChannelData(i));
  }

  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: "audio/wav" });
}

export interface LocalMorphOptions {
  pitchShift: number; // e.g. 0.82 .. 1.25
  speed: number;
  removeNoise: boolean;
  speakerBoost: boolean;
  styleExaggeration: number; // 0..1
}

/**
 * Processes an uploaded/recorded audio Blob offline in the browser using OfflineAudioContext
 * so the user gets an immediate downloadable transformed WAV clip even in Sandbox Preview mode.
 */
export async function processLocalVoiceMorph(
  inputBlob: Blob,
  opts: LocalMorphOptions
): Promise<{ blob: Blob; url: string }> {
  const arrayBuf = await inputBlob.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const decodeCtx = new AudioCtx();
  const decoded = await decodeCtx.decodeAudioData(arrayBuf.slice(0));
  await decodeCtx.close();

  const effectiveRate = Math.max(0.65, Math.min(1.45, opts.pitchShift * opts.speed));
  const targetLength = Math.max(1, Math.floor(decoded.length / effectiveRate));

  const offline = new OfflineAudioContext(
    decoded.numberOfChannels,
    targetLength,
    decoded.sampleRate
  );

  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.playbackRate.value = effectiveRate;

  let lastNode: AudioNode = source;

  if (opts.removeNoise) {
    const highpass = offline.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.value = 110;
    lastNode.connect(highpass);
    lastNode = highpass;
  }

  // Formant/presence filter based on target voice character
  const presence = offline.createBiquadFilter();
  presence.type = "peaking";
  presence.frequency.value = opts.pitchShift >= 1.05 ? 2400 : 1200;
  presence.Q.value = 1.1;
  presence.gain.value = 2.5 + opts.styleExaggeration * 4;
  lastNode.connect(presence);
  lastNode = presence;

  if (opts.speakerBoost) {
    const compressor = offline.createDynamicsCompressor();
    compressor.threshold.value = -22;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.15;
    lastNode.connect(compressor);
    lastNode = compressor;
  }

  lastNode.connect(offline.destination);
  source.start(0);

  const rendered = await offline.startRendering();
  const wavBlob = encodeWavFromAudioBuffer(rendered);
  const url = URL.createObjectURL(wavBlob);
  return { blob: wavBlob, url };
}

/**
 * Generates a short clean preview WAV tone + speaks text via browser Web Speech API
 * when Voice213 or ElevenLabs live keys are not yet configured.
 */
export async function generateDemoSpeechPreview(
  text: string,
  pitchHint = 1.0,
  speed = 1.0
): Promise<{ audioUrl: string; usedBrowserSpeech: boolean }> {
  let usedBrowserSpeech = false;
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const arVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith("ar-dz")) ||
        voices.find((v) => v.lang.toLowerCase().startsWith("ar")) ||
        voices[0];
      if (arVoice) utter.voice = arVoice;
      utter.lang = arVoice?.lang || "ar-DZ";
      utter.pitch = Math.max(0.6, Math.min(1.6, pitchHint));
      utter.rate = Math.max(0.7, Math.min(1.4, speed));
      window.speechSynthesis.speak(utter);
      usedBrowserSpeech = true;
    } catch {
      usedBrowserSpeech = false;
    }
  }

  // Create a pleasant audible waveform placeholder clip matching estimated duration
  // so the studio player & download flow remain testable offline.
  const sampleRate = 22050;
  const durationSec = Math.min(6, Math.max(1.8, text.length * 0.055));
  const totalSamples = Math.floor(sampleRate * durationSec);
  const offline = new OfflineAudioContext(1, totalSamples, sampleRate);
  const buffer = offline.createBuffer(1, totalSamples, sampleRate);
  const data = buffer.getChannelData(0);

  const baseFreq = 145 * pitchHint;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const syllableGate = Math.max(0, Math.sin(t * 14 * speed) * 0.6 + 0.4);
    const env = Math.min(1, t * 8) * Math.min(1, (durationSec - t) * 6);
    const wave =
      Math.sin(2 * Math.PI * baseFreq * t) * 0.16 +
      Math.sin(2 * Math.PI * baseFreq * 2 * t) * 0.07 +
      Math.sin(2 * Math.PI * baseFreq * 3 * t) * 0.03;
    data[i] = wave * syllableGate * env;
  }

  const blob = encodeWavFromAudioBuffer(buffer);
  return {
    audioUrl: URL.createObjectURL(blob),
    usedBrowserSpeech,
  };
}
