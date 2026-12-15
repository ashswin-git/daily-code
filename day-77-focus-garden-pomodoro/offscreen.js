chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.target === 'offscreen' && msg.type === 'chime') {
    self.FGSound.chime(msg.kind);
  }
});
