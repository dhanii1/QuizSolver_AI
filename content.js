// Mengambil teks yang sedang di-highlight/blok oleh kursor user
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'getText') {
        sendResponse({ selectedText: window.getSelection().toString() });
    }
    return true;
});
