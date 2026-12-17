// Local voice: speech-to-text (Whisper) and natural text-to-speech (Kokoro), both run on this laptop.
// Audio is held in memory / a temp file only long enough to convert it, then deleted. Nothing is sent to any cloud service
// (models are downloaded once from Hugging Face on first use).
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const ffmpeg = require('ffmpeg-static');
const MAX_SECONDS = 90;
const VOICE = 'af_heart'; // warm, natural-sounding Kokoro voice

let asrP, ttsP;
const getAsr = () => asrP || (asrP = import('@huggingface/transformers').then(m => m.pipeline('automatic-speech-recognition', 'Xenova/whisper-base', { dtype: 'q8' })).catch(e => { asrP = null; throw e; }));
const getTts = () => ttsP || (ttsP = import('kokoro-js').then(m => m.KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'cpu' })).catch(e => { ttsP = null; throw e; }));

const tmp = ext => path.join(os.tmpdir(), `amigo-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
function run(args, input) {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpeg, args, { stdio: ['ignore', 'pipe', 'pipe'] }); const out = []; let err = '';
    p.stdout.on('data', d => out.push(d)); p.stderr.on('data', d => { err += d; });
    p.on('error', reject); p.on('close', c => c === 0 ? resolve(Buffer.concat(out)) : reject(new Error('ffmpeg failed: ' + err.slice(-200))));
  });
}
// any audio/video container -> 16 kHz mono float samples
async function decode(buf) {
  const f = tmp('.bin'); fs.writeFileSync(f, buf);
  try {
    const raw = await run(['-v', 'error', '-i', f, '-t', String(MAX_SECONDS), '-vn', '-f', 'f32le', '-ac', '1', '-ar', '16000', 'pipe:1']);
    return new Float32Array(raw.buffer, raw.byteOffset, Math.floor(raw.byteLength / 4));
  } finally { fs.rmSync(f, { force: true }); }
}
async function transcribeFull(buf) {
  const samples = await decode(buf);
  if (samples.length < 16000 * 0.4) return { text: '', language: null };
  const asr = await getAsr();
  // transformers.js would default to English, so detect the spoken language first (Whisper's own language token).
  let language = 'en';
  try {
    const { Tensor } = await import('@huggingface/transformers');
    const inputs = await asr.processor(samples.subarray(0, 16000 * 30));
    const o = await asr.model.generate({ inputs: inputs.input_features, decoder_input_ids: new Tensor('int64', [50258n], [1, 1]), max_new_tokens: 1 });
    const m = asr.tokenizer.decode([Number(o.tolist()[0].at(-1))]).match(/<\|([a-z]{2,3})\|>/);
    if (m) language = m[1];
  } catch (e) { console.warn('[voice] language detection failed, assuming English:', e.message); }
  const out = await asr(samples, { chunk_length_s: 30, task: 'transcribe', language });
  return { text: (out.text || '').trim(), language };
}
const transcribe = async buf => (await transcribeFull(buf)).text;
// Voice is supported for these spoken languages only; anything else is declined rather than mis-heard.
const SUPPORTED = ['en', 'hi'];
// Make text pleasant to hear: no emoji, markdown, links or :shortcodes:
const speakable = t => t.replace(/<[^>]+>/g, ' ').replace(/:[a-z0-9_+-]+:/gi, ' ').replace(/[`*_~]/g, '').replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '').replace(/\s+/g, ' ').trim();
async function speak(text, opts = {}) {
  const t = speakable(text).slice(0, 500); if (!t) return null;
  const tts = await getTts(); const wav = tmp('.wav');
  try {
    const audio = await tts.generate(t, { voice: opts.voice || VOICE, speed: opts.speed || 0.95 });
    audio.save(wav);
    return await run(['-v', 'error', '-y', '-i', wav, '-codec:a', 'libmp3lame', '-q:a', '4', '-f', 'mp3', 'pipe:1']);
  } finally { fs.rmSync(wav, { force: true }); }
}
const warmup = () => Promise.all([getAsr(), getTts()]).then(() => console.log('[voice] models ready')).catch(e => console.warn('[voice] unavailable:', e.message));
module.exports = { transcribe, transcribeFull, SUPPORTED, speak, speakable, warmup, decode };
