browser.runtime.onMessage.addListener(async (message) => {
  if (message.action === 'capture') {
    try {
      const dataUrl = await browser.tabs.captureVisibleTab(null, { format: 'png' });
      const editorUrl = browser.runtime.getURL('editor.html') + '?img=' + encodeURIComponent(dataUrl);
      browser.tabs.create({ url: editorUrl });
    } catch (err) {
      console.error('Capture failed:', err);
    }
  }
});
