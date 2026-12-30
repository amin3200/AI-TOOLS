// Spoken alerts through the phone's own speech engine (works offline if a voice is installed).
import { store } from '../core/dom.js';

const synth = () => window.speechSynthesis;

export const voiceOn = () => store.get('voice', true);
export const setVoice = (on) => {
  store.set('voice', on);
  if (!on) synth()?.cancel();
};

const persianVoice = () =>
  synth()
    ?.getVoices()
    .find((v) => /^fa\b/i.test(v.lang));

// Text for the settings line: the voice list can load late, so "unknown" counts as usable.
export function voiceProblem() {
  if (!synth()) return 'این مرورگر هشدار صوتی ندارد؛ فقط بوق و لرزش.';
  if (synth().getVoices().length && !persianVoice())
    return 'صدای فارسی روی این دستگاه نصب نیست؛ فقط بوق و لرزش.';
  return '';
}

export function speak(text) {
  if (!voiceOn() || voiceProblem()) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'fa-IR';
  const voice = persianVoice();
  if (voice) u.voice = voice;
  synth().speak(u);
}
