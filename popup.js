const API_KEY = 'AIzaSyAqmUoU7BcK-UtW7kZ1P-llpodLz04a07k';
const MAX_DAILY_LIMIT = 100;

document.getElementById('ask-btn').addEventListener('click', async () => {
    const responseText = document.getElementById('response-text');
    const countDisplay = document.getElementById('count');

    // 1. Cek Kuota Harian
    const canProceed = await checkQuota(countDisplay);
    if (!canProceed) return;

    // 2. Ambil teks dari input atau dari layar
    let question = document.getElementById('question').value;

    if (!question) {
        // Jika input kosong, coba ambil teks yang di-highlight di web
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        const result = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            function: () => window.getSelection().toString(),
        });
        question = result[0].result;
    }

    if (!question) {
        responseText.innerText = 'Tolong tulis soal atau blok teks di halaman web!';
        return;
    }

    // 3. Panggil API Gemini
    responseText.innerText = 'Sedang berpikir...';

    try {
        const aiResponse = await fetch(
            `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${API_KEY}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [
                        {
                            parts: [
                                {
                                    text: `Berikan jawaban yang benar dan penjelasan singkat untuk soal kuis ini: ${question}`,
                                },
                            ],
                        },
                    ],
                }),
            }
        );

        const data = await aiResponse.json();
        const answer = data.candidates[0].content.parts[0].text;

        responseText.innerText = answer;

        // 4. Update jumlah pertanyaan setelah berhasil
        await incrementCounter(countDisplay);
    } catch (error) {
        responseText.innerText = 'Error: Pastikan API Key benar atau cek koneksi.';
        console.error(error);
    }
});

// Fungsi Logika Kuota
async function checkQuota(display) {
    const data = await chrome.storage.local.get(['questionCount', 'lastDate']);
    const today = new Date().toLocaleDateString();

    let count = data.questionCount || 0;
    if (data.lastDate !== today) {
        count = 0;
        await chrome.storage.local.set({ questionCount: 0, lastDate: today });
    }

    display.innerText = MAX_DAILY_LIMIT - count;

    if (count >= MAX_DAILY_LIMIT) {
        alert('Kuota harian habis!');
        return false;
    }
    return true;
}

async function incrementCounter(display) {
    const data = await chrome.storage.local.get(['questionCount']);
    let newCount = (data.questionCount || 0) + 1;
    await chrome.storage.local.set({ questionCount: newCount });
    display.innerText = MAX_DAILY_LIMIT - newCount;
}
