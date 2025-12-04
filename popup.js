document.getElementById('capture').addEventListener('click', async () => {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  browser.runtime.sendMessage({ action: 'capture', tabId: tab.id });
  window.close();
});
