// Optional browser recognition for a key-free demo. Unlike WebRTC, this only
// transcribes a single utterance at a time.
type Recognition = {
  lang: string;
  onresult: (e: { results: { transcript: string }[][] }) => void;
  onerror: () => void;
  onend: () => void;
  start: () => void;
  abort: () => void;
};
export function dictate(done: (text: string) => void) {
  const browser = window as Window & {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  };
  const Speech = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
  if (!Speech)
    throw new Error(
      'This browser doesn’t support dictation. You can still type.',
    );
  const recognition = new Speech();
  recognition.lang = navigator.language;
  let finished = false;
  function finish(text: string) {
    if (finished) return;
    finished = true;
    done(text);
  }
  recognition.onresult = (e) => finish(e.results[0][0].transcript);
  recognition.onerror = () => finish('');
  recognition.onend = () => finish('');
  recognition.start();
  return () => {
    finished = true;
    recognition.abort();
  };
}
