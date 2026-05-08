
"use client";

import { useEffect } from 'react';

export default function Home() {
    useEffect(() => {
        if (window.appInitialized) return;
        window.appInitialized = true;

        // --- LEGACY JS START ---

        // --- Shared & Global Variables ---
        const GOOGLE_API_KEY = ""; // Now handled in backend // ISI_API_KEY_ANDA_DISINI

        const tabBroll = document.getElementById('tab-broll');
        const tabPoses = document.getElementById('tab-poses');
        const tabVoiceOver = document.getElementById('tab-voiceover');
        const tabBranding = document.getElementById('tab-branding');
        const tabScript = document.getElementById('tab-script');
        const tabMentor = document.getElementById('tab-mentor');
        const tabLogo = document.getElementById('tab-logo');
        const tabVideo = document.getElementById('tab-video');

        const contentBroll = document.getElementById('content-broll');
        const contentPoses = document.getElementById('content-poses');
        const contentVoiceOver = document.getElementById('content-voiceover');
        const contentBranding = document.getElementById('content-branding');
        const contentScript = document.getElementById('content-script');
        const contentMentor = document.getElementById('content-mentor');
        const contentLogo = document.getElementById('content-logo');
        const contentVideo = document.getElementById('content-video');


        const tabs = [
            { btn: tabBroll, content: contentBroll, name: 'broll' },
            { btn: tabPoses, content: contentPoses, name: 'poses' },
            { btn: tabScript, content: contentScript, name: 'script' },
            { btn: tabVoiceOver, content: contentVoiceOver, name: 'voiceover' },
            { btn: tabVideo, content: contentVideo, name: 'video' },
            { btn: tabBranding, content: contentBranding, name: 'branding' },
            { btn: tabLogo, content: contentLogo, name: 'logo' },
            { btn: tabMentor, content: contentMentor, name: 'mentor' },
        ];

        const universalModal = document.getElementById('universal-modal');
        const modalTitle = document.getElementById('modal-title');
        const modalBody = document.getElementById('modal-body');
        const closeModalBtn = document.getElementById('close-modal-btn');

        let brollProductImages = [];
        let brollModelImageBase64 = null;
        let brollModelImageMimeType = null;
        let posesUploadedFileAsDataUrl = null;

        // Store untuk menyimpan base64 data URL gambar hasil generate
        // Menghindari memasukkan base64 panjang ke atribut HTML onclick
        const generatedImagesStore = {};

        // --- Tab Management ---
        function showTab(tabName) {
            tabs.forEach(tab => {
                if (!tab.btn || !tab.content) return; // Skip if tab element is commented out or missing
                
                if (tab.name === tabName) {
                    tab.btn.classList.add('active');
                    tab.content.classList.remove('hidden');
                } else {
                    tab.btn.classList.remove('active');
                    tab.content.classList.add('hidden');
                }
            });
        }

        tabBroll.addEventListener('click', () => showTab('broll'));
        tabPoses.addEventListener('click', () => showTab('poses'));
        tabVoiceOver.addEventListener('click', () => showTab('voiceover'));
        tabBranding.addEventListener('click', () => showTab('branding'));
        tabScript.addEventListener('click', () => showTab('script'));
        tabMentor.addEventListener('click', () => showTab('mentor'));
        tabLogo.addEventListener('click', () => showTab('logo'));
        // tabVideo.addEventListener('click', () => showTab('video'));

        // --- Common Functions ---
        function showModal(title, content) {
            modalTitle.innerText = title;
            modalBody.innerHTML = content;
            universalModal.classList.add('visible');
        }

        function copyToClipboard(text, buttonElement) {
            const tempTextarea = document.createElement('textarea');
            tempTextarea.value = text;
            document.body.appendChild(tempTextarea);
            tempTextarea.select();
            document.execCommand('copy');
            document.body.removeChild(tempTextarea);

            const originalText = buttonElement.innerText;
            buttonElement.innerText = 'Berhasil Disalin!';
            setTimeout(() => { buttonElement.innerText = originalText; }, 2000);
        }

        function downloadBase64Image(dataUrl, filename) {
            try {
                // Convert base64 data URL ke Blob untuk download yang reliable
                const parts = dataUrl.split(',');
                const mime = parts[0].match(/:(.*?);/)[1];
                const bstr = atob(parts[1]);
                const n = bstr.length;
                const u8arr = new Uint8Array(n);
                for (let i = 0; i < n; i++) u8arr[i] = bstr.charCodeAt(i);
                const blob = new Blob([u8arr], { type: mime });
                const blobUrl = URL.createObjectURL(blob);

                const a = document.createElement('a');
                a.style.display = 'none';
                a.href = blobUrl;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                // Bebaskan memory setelah download
                setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
            } catch (error) {
                console.error('Error downloading image:', error);
                showModal('Gagal Mengunduh', `
                    <p class="mb-4">Gagal mengunduh secara otomatis. Silakan <b>klik kanan</b> gambar dan pilih "Save Image As".</p>
                `);
            }
        }

        // Backward-compatible alias
        window.downloadImage = function(imageUrl, filename) {
            downloadBase64Image(imageUrl, filename);
        };

        closeModalBtn.addEventListener('click', () => universalModal.classList.remove('visible'));
        universalModal.addEventListener('click', (e) => {
            if (e.target === universalModal) {
                universalModal.classList.remove('visible');
            }
        });

        // --- Tab 1: AI Product Photography (B-Roll) Logic ---
        (function () {
            const brollImageInput = document.getElementById('broll-image-input');
            const brollImageUploadArea = document.getElementById('broll-image-upload-area');
            const brollImagePreviewContainer = document.getElementById('broll-image-preview-container');

            const brollModelImageInput = document.getElementById('broll-model-image-input');
            const brollModelImageUploadArea = document.getElementById('broll-model-image-upload-area');
            const brollModelImagePreviewContainer = document.getElementById('broll-model-image-preview-container');
            const brollModelImagePreview = document.getElementById('broll-model-image-preview');
            const brollRemoveModelImageBtn = document.getElementById('broll-remove-model-image-btn');

            const brollProductDescInput = document.getElementById('broll-product-desc-input');
            const brollGenerateBtn = document.getElementById('broll-generate-btn');
            const brollGrid = document.getElementById('broll-b-roll-grid');
            const brollGenerateDescBtn = document.getElementById('broll-generate-desc-btn');

            function updateBrollButtonState() {
                brollGenerateBtn.disabled = brollProductImages.length === 0 || !brollProductDescInput.value.trim();
                brollGenerateDescBtn.disabled = brollProductImages.length === 0;
            }

            brollImageInput.addEventListener('change', (event) => {
                handleBrollProductFiles(event.target.files);
                event.target.value = null;
            });

            function manageAddMoreButton() {
                const existingButton = document.getElementById('broll-add-more-button');
                if (existingButton) {
                    existingButton.remove();
                }

                const addButtonWrapper = document.createElement('div');
                addButtonWrapper.id = 'broll-add-more-button';
                addButtonWrapper.innerHTML = `
                    <label for="broll-image-input" class="w-full h-24 flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 cursor-pointer text-gray-400 hover:bg-gray-700 hover:border-gray-400 transition-colors">
                         <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg>
                    </label>
                `;
                brollImagePreviewContainer.appendChild(addButtonWrapper);
            }

            function handleBrollProductFiles(files) {
                if (files.length === 0) return;

                brollImageUploadArea.classList.add('hidden');
                brollImagePreviewContainer.classList.remove('hidden');

                let filesToProcess = files.length;

                Array.from(files).forEach(file => {
                    const reader = new FileReader();
                    reader.onload = (e) => {
                        const parts = e.target.result.split(',');
                        const mimeType = parts[0].match(/:(.*?);/)[1];
                        const base64 = parts[1];
                        const imageData = { base64, mimeType, id: Date.now() + Math.random() };
                        brollProductImages.push(imageData);

                        const previewWrapper = document.createElement('div');
                        previewWrapper.className = 'relative group';
                        previewWrapper.innerHTML = `
                            <img src="${e.target.result}" alt="Pratinjau Produk" class="rounded-lg w-full h-24 object-cover">
                            <button data-id="${imageData.id}" class="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity focus:opacity-100">
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                            </button>
                        `;

                        brollImagePreviewContainer.appendChild(previewWrapper);

                        previewWrapper.querySelector('button').addEventListener('click', (btnEvent) => {
                            const idToRemove = parseFloat(btnEvent.currentTarget.getAttribute('data-id'));
                            brollProductImages = brollProductImages.filter(img => img.id !== idToRemove);
                            previewWrapper.remove();
                            if (brollProductImages.length === 0) {
                                brollImageUploadArea.classList.remove('hidden');
                                brollImagePreviewContainer.classList.add('hidden');
                                const addButton = document.getElementById('broll-add-more-button');
                                if (addButton) addButton.remove();
                            }
                            updateBrollButtonState();
                        });

                        updateBrollButtonState();

                        filesToProcess--;
                        if (filesToProcess === 0) {
                            manageAddMoreButton();
                        }
                    };
                    reader.readAsDataURL(file);
                });
            }

            function setupBrollSingleImageUpload(input, uploadArea, previewContainer, previewImg, removeBtn, onUpload) {
                input.addEventListener('change', (event) => {
                    const file = event.target.files[0];
                    if (file) {
                        const reader = new FileReader();
                        reader.onload = (e) => {
                            previewImg.src = e.target.result;
                            const parts = e.target.result.split(',');
                            const mimeType = parts[0].match(/:(.*?);/)[1];
                            const base64 = parts[1];
                            onUpload(base64, mimeType);

                            uploadArea.classList.add('hidden');
                            previewContainer.classList.remove('hidden');
                        };
                        reader.readAsDataURL(file);
                    }
                });

                removeBtn.addEventListener('click', () => {
                    onUpload(null, null);
                    input.value = '';
                    uploadArea.classList.remove('hidden');
                    previewContainer.classList.add('hidden');
                });
            }

            setupBrollSingleImageUpload(brollModelImageInput, brollModelImageUploadArea, brollModelImagePreviewContainer, brollModelImagePreview, brollRemoveModelImageBtn, (base64, mime) => {
                brollModelImageBase64 = base64;
                brollModelImageMimeType = mime;
            });

            brollProductDescInput.addEventListener('input', updateBrollButtonState);

            const createInitialBrollPlaceholders = () => {
                brollGrid.innerHTML = '';
                const orientation = document.querySelector('input[name="broll-orientation"]:checked')?.value || 'horizontal';
                const aspectRatioClass = orientation === 'vertical' ? 'aspect-[3/4]' : 'aspect-video';
                for (let i = 1; i <= 6; i++) {
                    const card = document.createElement('div');
                    card.className = 'result-card card p-4 flex flex-col justify-between animate-pulse';
                    card.innerHTML = `
                        <div><div class="h-6 bg-gray-600 rounded w-3/4 mb-4"></div></div>
                        <div class="mt-4 ${aspectRatioClass} bg-gray-700 rounded-md flex items-center justify-center"></div>
                    `;
                    brollGrid.appendChild(card);
                }
            };
            window.addEventListener('load', createInitialBrollPlaceholders);
            document.querySelectorAll('input[name="broll-orientation"]').forEach(radio => {
                radio.addEventListener('change', createInitialBrollPlaceholders);
            });

            brollGenerateBtn.addEventListener('click', async () => {
                if (brollProductImages.length === 0) return;
                brollGenerateBtn.disabled = true;
                brollGenerateBtn.innerHTML = `<div class="loader"></div><span class="ml-2">Menganalisa...</span>`;
                brollGrid.innerHTML = `<div class="col-span-1 sm:col-span-2 xl:col-span-3 text-center py-10">
                    <div class="loader inline-block"></div>
                    <p class="mt-4 text-gray-400">AI sedang menganalisis produk dan membuat ide pose...</p>
                </div>`;

                try {
                    const brollIdeas = await analyzeAndGetPrompts();
                    brollGenerateBtn.innerHTML = `<div class="loader"></div><span class="ml-2">Membuat Visual...</span>`;
                    createBrollDynamicCards(brollIdeas);

                    for (let index = 0; index < brollIdeas.length; index++) {
                        const idea = brollIdeas[index];
                        await generateSingleBroll(index + 1, idea.title, idea.prompt);
                        // Jeda 5 detik antar request untuk menghindari rate limit API Gemini (limit free tier adalah 15 RPM)
                        if (index < brollIdeas.length - 1) {
                            await new Promise(res => setTimeout(res, 5000));
                        }
                    }
                } catch (error) {
                    console.error("Error during generation process:", error);
                    let errMsg = error.message;
                    if (errMsg.includes("Quota") || errMsg.includes("429")) {
                        errMsg = "Limit API Gratis Google tercapai. Harap tunggu sekitar 1 menit sebelum mencoba lagi.";
                    }
                    brollGrid.innerHTML = `<div class="col-span-1 sm:col-span-2 xl:col-span-3 text-center py-10 text-red-400">
                        <p>Terjadi kesalahan saat menganalisis produk: ${errMsg}</p>
                    </div>`;
                } finally {
                    brollGenerateBtn.disabled = false;
                    brollGenerateBtn.innerHTML = `<span>Buat 6 Pose Produk</span>`;
                }
            });

            async function analyzeAndGetPrompts() {
                const apiKey = GOOGLE_API_KEY;
                const apiUrl = '/api/openrouter';
                const orientation = document.querySelector('input[name="broll-orientation"]:checked').value;

                let systemPrompt = '';
                if (brollModelImageBase64) {
                    systemPrompt = `You are an expert AI photo director. Your task is to analyze product images/description AND the model's photo provided. Generate 6 distinct shot ideas for a specified orientation: ${orientation}. 

CRITICAL INSTRUCTIONS:
1. First, carefully analyze the model's photo and describe their physical appearance in detail (hair color/style, skin tone, approximate age range, body type, facial features).
2. For each shot, include this model description naturally in the prompt so the AI image generator creates a consistent-looking person.
3. If multiple product images are provided (e.g., a shirt and pants), generate prompts showing a model wearing the complete outfit.
4. Each prompt MUST include: detailed model physical description + product being worn/held + pose + lighting/composition.

Respond ONLY with a valid JSON array of 6 objects with "title" (Indonesian) and "prompt" (English, detailed).`;
                } else {
                    systemPrompt = `You are an elite-level creative director specializing in high-end product photography. Your primary goal is to generate 6 sophisticated, modern, and elegant photoshoot concepts that are directly relevant to the product provided. First, thoroughly analyze the product image and its description to understand its category, purpose, and ideal customer. Then, based on this analysis, generate 6 unique concepts. **Absolutely no people, models, or human parts should be in the final image.** The concepts must be diverse yet consistently professional. For example, suggest setups like: the product on a polished marble slab with soft shadows, minimalist compositions with geometric shapes, scenes with clean water splashes or ripples, atmospheric shots with subtle smoke or fog, or studio setups with architectural elements and focused lighting. Avoid random or bizarre settings; every theme must feel intentional and elevate the product's appeal. For each concept, provide a short, elegant title in Indonesian and a CONCISE English prompt for the AI image generator. Respond ONLY with a valid JSON array of 6 objects.`;
                }

                const theme = document.getElementById('broll-photo-theme-input').value.trim();
                let userQuery = `Analyze this product. Product Description: "${brollProductDescInput.value.trim()}". Desired orientation is ${orientation}.`;
                if (theme) {
                    userQuery += `\nPhoto Theme: "${theme}"`;
                }
                const parts = [{ text: userQuery }];
                brollProductImages.forEach(img => {
                    parts.push({ inlineData: { mimeType: img.mimeType, data: img.base64 } });
                });
                if (brollModelImageBase64) {
                    parts.push({ inlineData: { mimeType: brollModelImageMimeType, data: brollModelImageBase64 } });
                }
                const payload = { contents: [{ parts: parts }], systemInstruction: { parts: [{ text: systemPrompt }] }, generationConfig: { responseMimeType: "application/json", responseSchema: { type: "ARRAY", items: { type: "OBJECT", properties: { "title": { "type": "STRING" }, "prompt": { "type": "STRING" } }, required: ["title", "prompt"] } } } };
                const response = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
                if (!response.ok) { const errorData = await response.json(); throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`); }
                const result = await response.json();

                if (!result.candidates || !result.candidates[0].content || !result.candidates[0].content.parts || !result.candidates[0].content.parts[0].text) {
                    throw new Error("Invalid response structure from API.");
                }

                let rawText = result.candidates[0].content.parts[0].text;
                rawText = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
                const startIndex = rawText.indexOf('[');
                const endIndex = rawText.lastIndexOf(']');

                if (startIndex === -1 || endIndex === -1 || startIndex > endIndex) {
                    throw new Error("Could not find a valid JSON array in the API response.");
                }

                const jsonText = rawText.substring(startIndex, endIndex + 1);

                try {
                    return JSON.parse(jsonText);
                } catch (e) {
                    console.error("Failed to parse JSON:", jsonText, e);
                    throw new Error("API returned malformed JSON after cleaning.");
                }
            }

            async function generateSingleBroll(id, title, prompt) {
                const card = document.getElementById(`broll-card-${id}`);
                if (!card) return;
                const outputContainer = card.querySelector('.broll-output-container');

                try {
                    const orientation = document.querySelector('input[name="broll-orientation"]:checked').value;
                    let width = 1920; let height = 1080;
                    if (orientation === 'vertical') { width = 1080; height = 1440; }

                    const seed = Math.floor(Math.random() * 9999999);
                    const brollDesc = document.getElementById('broll-product-desc-input')?.value.trim() || 'Product';

                    let finalPrompt = '';
                    if (typeof brollModelImageBase64 !== 'undefined' && brollModelImageBase64) {
                        finalPrompt = `Professional fashion photography of ${brollDesc}, ${prompt}, studio quality, highly detailed, 8k, photorealistic, fashion magazine quality`;
                    } else {
                        finalPrompt = `High end commercial product photography of ${brollDesc}, ${prompt}, no people, elegant, highly detailed, 8k, photorealistic`;
                    }

                    // Menggunakan proxy server-side untuk menghindari CORS browser
                    const imageUrl = `/api/pollinations?prompt=${encodeURIComponent(finalPrompt)}&width=${width}&height=${height}&seed=${seed}`;

                    let retries = 3;
                    let response;
                    while (retries > 0) {
                        try {
                            response = await fetch(imageUrl);
                            if (response.ok) break;
                        } catch (e) {
                            console.warn("Fetch failed, retrying...", e);
                        }
                        retries--;
                        if (retries > 0) await new Promise(r => setTimeout(r, 2000));
                    }

                    if (!response || !response.ok) {
                        throw new Error("Gagal mengambil gambar dari AI (Pollinations)");
                    }

                    const blob = await response.blob();
                    const base64DataUrl = await new Promise((resolve, reject) => {
                        const reader = new FileReader();
                        reader.onloadend = () => resolve(reader.result);
                        reader.onerror = reject;
                        reader.readAsDataURL(blob);
                    });

                    const safeTitle = title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
                    // Simpan data gambar di store (bukan di HTML attribute)
                    const storeKey = `broll-${id}`;
                    generatedImagesStore[storeKey] = { base64DataUrl, title, safeTitle, id };

                    outputContainer.innerHTML = `
                        <div class="relative w-full h-full group">
                            <img src="${base64DataUrl}" class="w-full h-full object-cover rounded-md" alt="${title}">
                            <div class="absolute bottom-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                <button data-action="video-prompt" data-store-key="${storeKey}" class="bg-fuchsia-500 text-white p-2 rounded-full hover:bg-fuchsia-600" title="✨ Buat Prompt Video">
                                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm3 2h6v4H7V5zm8 8H5v-2h10v2z" clip-rule="evenodd" /></svg>
                                </button>
                                <button data-action="caption" data-store-key="${storeKey}" class="bg-rose-500 text-white p-2 rounded-full hover:bg-rose-600" title="✨ Buat Caption">
                                     <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" /><path fill-rule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clip-rule="evenodd" /></svg>
                                </button>
                                <button data-action="download" data-store-key="${storeKey}" class="bg-cyan-600 text-white p-2 rounded-full hover:bg-cyan-700" title="Unduh Gambar">
                                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clip-rule="evenodd" /></svg>
                                </button>
                            </div>
                        </div>`;
                } catch (error) {
                    console.error(`Failed to load card ${id}:`, error);
                    outputContainer.innerHTML = `<div class="text-xs text-red-400 p-2 text-center" title="${error.message}">Gagal: ${error.message}</div>`;
                }
            }
            const createBrollDynamicCards = (prompts) => {
                brollGrid.innerHTML = '';
                const orientation = document.querySelector('input[name="broll-orientation"]:checked').value;
                const aspectRatioClass = orientation === 'vertical' ? 'aspect-[3/4]' : 'aspect-video';
                prompts.forEach((p, index) => {
                    const card = document.createElement('div');
                    card.id = `broll-card-${index + 1}`;
                    card.className = 'result-card card p-4 flex flex-col justify-between';
                    card.innerHTML = `<div><h3 class="text-lg font-semibold text-gray-100 mb-4">${p.title}</h3></div> <div class="broll-output-container ${aspectRatioClass} bg-gray-700 rounded-md flex items-center justify-center"><div class="loader"></div></div>`;
                    brollGrid.appendChild(card);
                });
            };

            // Event delegation untuk tombol di dalam broll grid
            brollGrid.addEventListener('click', (e) => {
                const button = e.target.closest('[data-action]');
                if (!button) return;
                const storeKey = button.dataset.storeKey;
                const data = generatedImagesStore[storeKey];
                if (!data) return;

                switch (button.dataset.action) {
                    case 'download':
                        downloadBase64Image(data.base64DataUrl, `BROCUAN_${data.id}_${data.safeTitle}.jpg`);
                        break;
                    case 'caption':
                        window.handleCaptionClick(data.base64DataUrl, data.title);
                        break;
                    case 'video-prompt':
                        window.handleVideoPromptClick(data.base64DataUrl, data.title);
                        break;
                }
            });

            brollGenerateDescBtn.addEventListener('click', async () => {
                const originalButtonText = brollGenerateDescBtn.innerHTML;
                brollGenerateDescBtn.innerHTML = `<div class="loader !w-4 !h-4 !border-2"></div>`;
                brollGenerateDescBtn.disabled = true;
                try {
                    const apiKey = GOOGLE_API_KEY;
                    const apiUrl = '/api/openrouter';
                    const systemPrompt = `You are a professional copywriter. Analyze the product in the image and write a concise, compelling, and SEO-friendly product description in Indonesian. Highlight its key features and potential benefits for customers. Keep it under 500 characters.`;
                    const parts = [{ text: "Buatkan deskripsi produk untuk gambar ini." }];
                    if (brollProductImages.length > 0) {
                        parts.push({ inlineData: { mimeType: brollProductImages[0].mimeType, data: brollProductImages[0].base64 } });
                    }
                    const payload = {
                        contents: [{ parts: parts }],
                        systemInstruction: { parts: [{ text: systemPrompt }] }
                    };
                    const response = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
                    if (!response.ok) { const errorData = await response.json(); throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`); }
                    const result = await response.json();
                    const description = result.candidates[0].content.parts[0].text;
                    brollProductDescInput.value = description.trim();
                    updateBrollButtonState();
                } catch (error) {
                    console.error("Error generating description:", error);
                    brollProductDescInput.value = "Gagal membuat deskripsi. Coba lagi.";
                } finally {
                    brollGenerateDescBtn.innerHTML = originalButtonText;
                    brollGenerateDescBtn.disabled = false;
                }
            });

            window.handleCaptionClick = async function (imageUrl, title) {
                showModal('✨ Caption Media Sosial', `<div class="flex flex-col items-center gap-4"><div class="loader"></div> <p class="text-gray-400">AI sedang meracik caption...</p></div>`);
                try {
                    const parts = imageUrl.split(',');
                    const mimeType = parts[0].match(/:(.*?);/)[1];
                    const base64Data = parts[1];
                    const apiKey = GOOGLE_API_KEY;
                    const apiUrl = '/api/openrouter';
                    const systemPrompt = `You are a creative social media manager. Based on the product photo, description, and theme, write an engaging Instagram caption in Indonesian. It should be appealing, concise, and end with 3-5 relevant hashtags.`;
                    const userQuery = `Product Description: "${brollProductDescInput.value.trim()}"\nPhoto Theme: "${title}"`;
                    const payload = {
                        contents: [{ parts: [{ text: userQuery }, { inlineData: { mimeType: mimeType, data: base64Data } }] }],
                        systemInstruction: { parts: [{ text: systemPrompt }] }
                    };
                    const response = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
                    if (!response.ok) { const errorData = await response.json(); throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`); }
                    const result = await response.json();
                    const caption = result.candidates[0].content.parts[0].text;
                    const content = `
                        <div id="modal-text-content" class="whitespace-pre-wrap bg-gray-700 p-4 rounded-lg text-gray-300 mb-4">${caption.trim()}</div>
                        <button id="copy-modal-btn" class="w-full btn-primary font-bold py-2 px-4 rounded-lg flex items-center justify-center">Salin Caption</button>
                    `;
                    showModal('✨ Caption Media Sosial', content);
                    document.getElementById('copy-modal-btn').addEventListener('click', (e) => {
                        const text = document.getElementById('modal-text-content').innerText;
                        copyToClipboard(text, e.currentTarget);
                    });
                } catch (error) {
                    console.error("Error generating caption:", error);
                    showModal('Error', `<p class="text-red-400">Gagal membuat caption. Silakan coba lagi.</p>`);
                }
            }

            window.handleVideoPromptClick = async function (imageUrl, title) {
                showModal('✨ Prompt Image-to-Video', `<div class="flex flex-col items-center gap-4"><div class="loader"></div> <p class="text-gray-400">AI sedang menganalisa gerakan...</p></div>`);
                try {
                    const parts = imageUrl.split(',');
                    const mimeType = parts[0].match(/:(.*?);/)[1];
                    const base64Data = parts[1];
                    const apiKey = GOOGLE_API_KEY;
                    const apiUrl = '/api/openrouter';
                    const systemPrompt = `You are an AI video generation expert. Based on the provided image, its theme, and the product description, generate a concise image-to-video prompt in English. The prompt must strictly follow the formula: "subject + what it's doing (action) + background + camera movement". Infer the most logical and visually appealing motion from the static image for the 'action' part, such as walking, turning, or posing on a catwalk. Then, add a suitable 'camera movement' to make the shot more cinematic (e.g., 'slow zoom in', 'panning from left to right', 'dolly shot forward'). Be creative and focus on creating a dynamic, cinematic shot suitable for a fashion showcase.`;
                    const userQuery = `Product Description: "${brollProductDescInput.value.trim()}"\nPhoto Theme: "${title}"`;
                    const payload = {
                        contents: [{ parts: [{ text: userQuery }, { inlineData: { mimeType: mimeType, data: base64Data } }] }],
                        systemInstruction: { parts: [{ text: systemPrompt }] }
                    };
                    const response = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
                    if (!response.ok) { const errorData = await response.json(); throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`); }
                    const result = await response.json();
                    const prompt = result.candidates[0].content.parts[0].text;
                    const content = `
                        <div id="modal-text-content" class="whitespace-pre-wrap bg-gray-700 p-4 rounded-lg text-gray-300 mb-4 font-mono">${prompt.trim()}</div>
                        <button id="copy-modal-btn" class="w-full btn-primary font-bold py-2 px-4 rounded-lg flex items-center justify-center">Salin Prompt</button>
                    `;
                    showModal('✨ Prompt Image-to-Video', content);
                    document.getElementById('copy-modal-btn').addEventListener('click', (e) => {
                        const text = document.getElementById('modal-text-content').innerText;
                        copyToClipboard(text, e.currentTarget);
                    });
                } catch (error) {
                    console.error("Error generating video prompt:", error);
                    showModal('Error', `<p class="text-red-400">Gagal membuat prompt video. Silakan coba lagi.</p>`);
                }
            }
        })();


        // --- Tab 2: Pose Fashion Logic ---
        (function () {
            const posesUploadArea = document.getElementById('poses-uploadArea');
            const posesImageUpload = document.getElementById('poses-imageUpload');
            const posesPreviewContainer = document.getElementById('poses-previewContainer');
            const posesImagePreview = document.getElementById('poses-imagePreview');
            const posesFileName = document.getElementById('poses-fileName');
            const posesSelectPoseBtn = document.getElementById('poses-selectPoseBtn');
            const posesGenerateBtn = document.getElementById('poses-generateBtn');
            const posesResultsContainer = document.getElementById('poses-resultsContainer');
            const posesResultsGrid = document.getElementById('poses-resultsGrid');
            const posesErrorContainer = document.getElementById('poses-errorContainer');
            const posesErrorMessage = document.getElementById('poses-errorMessage');
            const posesPoseModal = document.getElementById('poses-poseModal');
            const posesCancelModalBtn = document.getElementById('poses-cancelModalBtn');
            const posesPoseListContainer = document.getElementById('poses-poseListContainer');
            const posesSelectionCounter = document.getElementById('poses-selectionCounter');

            const ALL_POSES = [
                'Pose fashion dinamis dengan satu tangan di pinggul dan tangan lainnya diangkat ke atas', 'Pose klasik dengan tangan di saku celana', 'Menyender ke dinding dengan santai, satu kaki ditekuk', 'Pose fashion dinamis membentuk huruf S dengan tubuh', 'Berdiri tegak dengan tatapan kuat, tangan menyilang di dada', 'Pose contrapposto, berat badan pada satu kaki, pinggul miring', 'Berdiri dengan kaki terbuka lebar, pose yang kuat dan percaya diri', 'Pose dari belakang (standing backpose), menoleh sedikit ke kamera', 'Pose dari samping (side profile), menatap lurus ke depan', 'Satu tangan di pinggul, tangan lain memegang kerah baju atau aksesori', 'Pose asimetris, satu bahu lebih tinggi dari yang lain', 'Pose minimalis, berdiri lurus menatap kamera dengan ekspresi netral', 'Pose berjalan, seolah-olah tertangkap kamera sedang melangkah', 'Pose melompat kecil dengan ekspresi ceria', 'Pose berputar (spinning), dengan gaun atau rambut yang bergerak', 'Pose berlari kecil dengan gaya candid', 'Duduk di kursi dengan elegan, satu kaki menyilang di atas yang lain', 'Duduk di lantai dengan santai, satu lutut ditekuk ke atas', 'Duduk di tangga, menatap ke arah atas atau bawah', 'Duduk di lantai dengan kaki lurus ke depan, menonjolkan sepatu', 'Beauty shot close-up, fokus pada wajah dan riasan, dengan senyuman lembut', 'Tangan membingkai wajah atau menyentuh rambut dengan lembut', 'Pose half-body yang elegan, satu tangan diangkat ke dekat dagu', 'Menatap tajam ke kamera dengan ekspresi serius (fierce)', 'Tertawa lepas, candid close-up', 'Satu tangan di bahu, tubuh sedikit miring ke samping', 'Melihat ke belakang lewat bahu (over-the-shoulder)', 'Pose dramatis dengan permainan bayangan yang kuat pada wajah atau tubuh', 'Berinteraksi dengan properti (misal: memegang topi, kacamata, atau tas)', 'Pose berbaring di lantai atau sofa dengan gaya high fashion',
            ];

            function initializePosesList() {
                posesPoseListContainer.innerHTML = '';
                ALL_POSES.forEach(pose => {
                    const div = document.createElement('div');
                    div.className = 'flex items-center p-3 rounded-lg hover:bg-gray-700 transition-colors';
                    div.innerHTML = `
                        <input type="checkbox" id="${pose.replace(/\s/g, '-')}" value="${pose}" class="w-5 h-5 bg-gray-600 border-gray-500 rounded text-cyan-600 focus:ring-cyan-600 cursor-pointer">
                        <label for="${pose.replace(/\s/g, '-')}" class="ml-3 text-gray-300 cursor-pointer">${pose}</label>
                    `;
                    posesPoseListContainer.appendChild(div);
                });
                posesPoseListContainer.addEventListener('change', updatePosesSelectionCount);
            }
            function updatePosesSelectionCount() {
                const checkedBoxes = posesPoseListContainer.querySelectorAll('input[type="checkbox"]:checked');
                const count = checkedBoxes.length;
                posesSelectionCounter.textContent = count;
                posesGenerateBtn.disabled = count === 0;
                const allBoxes = posesPoseListContainer.querySelectorAll('input[type="checkbox"]');
                if (count >= 6) {
                    allBoxes.forEach(box => { if (!box.checked) { box.disabled = true; } });
                } else {
                    allBoxes.forEach(box => { box.disabled = false; });
                }
            }
            function posesShowError(message) {
                posesErrorMessage.textContent = message;
                posesErrorContainer.classList.remove('hidden');
            }
            function posesHideError() {
                posesErrorContainer.classList.add('hidden');
            }
            function handlePosesFileSelect(e) {
                const file = e.target.files[0];
                if (file) {
                    posesHideError();
                    posesResultsContainer.classList.add('hidden');
                    posesResultsGrid.innerHTML = '';
                    const reader = new FileReader();
                    reader.onload = (event) => {
                        posesUploadedFileAsDataUrl = event.target.result;
                        posesImagePreview.src = posesUploadedFileAsDataUrl;
                    };
                    reader.readAsDataURL(file);
                    posesFileName.textContent = file.name;
                    posesPreviewContainer.classList.remove('hidden');
                    posesSelectPoseBtn.disabled = false;
                }
            }
            async function runPosesGeneration() {
                if (!posesUploadedFileAsDataUrl) { posesShowError("Silakan unggah gambar terlebih dahulu."); return; }
                const selectedPoses = Array.from(posesPoseListContainer.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.value);
                if (selectedPoses.length === 0) { posesShowError("Pilih setidaknya satu pose."); return; }
                posesPoseModal.classList.add('hidden');
                posesSelectPoseBtn.disabled = true;
                posesGenerateBtn.disabled = true;
                posesHideError();
                posesPreviewContainer.classList.add('hidden');
                posesResultsContainer.classList.remove('hidden');
                posesResultsContainer.querySelector('h2').textContent = "AI sedang bekerja, mohon tunggu...";
                posesResultsGrid.innerHTML = '';
                const base64Data = posesUploadedFileAsDataUrl.split(',')[1];
                const mimeType = posesUploadedFileAsDataUrl.split(',')[0].split(':')[1].split(';')[0];

                // Langkah 1: Analisis gambar upload via AI untuk deskripsi detail
                let imageDescription = '';
                try {
                    posesResultsContainer.querySelector('h2').textContent = "AI sedang menganalisis gambar referensi...";
                    const analysisPayload = {
                        contents: [{ parts: [
                            { text: 'Analyze this fashion image in detail. Describe: 1) The clothing items (type, color, pattern, material, brand style) 2) The model\'s physical appearance (hair color/style, skin tone, body type, approximate age) 3) Any accessories. Be very specific and detailed. Respond in English only, as a single paragraph description.' },
                            { inlineData: { mimeType: mimeType, data: base64Data } }
                        ] }],
                        systemInstruction: { parts: [{ text: 'You are a fashion image analyst. Provide extremely detailed descriptions of clothing and model appearance for use in AI image generation prompts. Be specific about colors, materials, patterns, and physical features.' }] }
                    };
                    const analysisResp = await fetch('/api/openrouter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(analysisPayload) });
                    if (analysisResp.ok) {
                        const analysisResult = await analysisResp.json();
                        imageDescription = analysisResult.candidates?.[0]?.content?.parts?.[0]?.text || '';
                        console.log('[Poses] Image analysis:', imageDescription.substring(0, 200));
                    }
                } catch (analysisErr) {
                    console.warn('[Poses] Image analysis failed, proceeding without description:', analysisErr);
                }

                posesResultsContainer.querySelector('h2').textContent = "Membuat pose berdasarkan analisis...";
                selectedPoses.forEach((pose, index) => {
                    const card = createPosesCard(`poses-loader-${index}`, pose);
                    card.innerHTML = `<div class="w-full aspect-[3/4] flex items-center justify-center bg-gray-900/50"><div class="loader card-loader"></div></div><div class="p-3 text-center"><p class="text-sm text-gray-400">Membuat pose...</p></div>`;
                    posesResultsGrid.appendChild(card);
                });
                for (let i = 0; i < selectedPoses.length; i++) {
                    const poseText = selectedPoses[i];
                    try {
                        const imageUrl = await generatePosesImageWithNanoBanana(base64Data, mimeType, poseText, imageDescription);
                        updatePosesCardWithResult(`poses-loader-${i}`, imageUrl, poseText);
                    } catch (err) {
                        console.error(`Gagal membuat pose "${poseText}":`, err);
                        updatePosesCardWithError(`poses-loader-${i}`, poseText, err.message);
                    }
                    // Jeda untuk menghindari rate limit API
                    if (i < selectedPoses.length - 1) {
                        await new Promise(res => setTimeout(res, 4000));
                    }
                }
                posesResultsContainer.querySelector('h2').textContent = "Hasil Pose Telah Siap!";
                posesSelectPoseBtn.disabled = false;
            }
            async function generatePosesImageWithNanoBanana(base64ImageData, mimeType, prompt, imageDescription) {
                const seed = Math.floor(Math.random() * 9999999);
                // Gunakan deskripsi dari analisis AI jika tersedia
                let finalPrompt = '';
                if (imageDescription) {
                    finalPrompt = `Professional fashion photography, ${imageDescription}, ${prompt}, cinematic lighting, highly detailed, photorealistic, 8k, fashion magazine editorial`;
                } else {
                    finalPrompt = `Professional fashion photography, fashion model posing, ${prompt}, cinematic lighting, highly detailed, photorealistic, 8k`;
                }
                // Menggunakan proxy server-side untuk menghindari CORS browser
                const imageUrl = `/api/pollinations?prompt=${encodeURIComponent(finalPrompt)}&width=768&height=1024&seed=${seed}`;

                let retries = 3;
                let response;
                while (retries > 0) {
                    try {
                        response = await fetch(imageUrl);
                        if (response.ok) break;
                    } catch (e) {
                        console.warn("Fetch failed, retrying...", e);
                    }
                    retries--;
                    if (retries > 0) await new Promise(r => setTimeout(r, 2000));
                }

                if (!response || !response.ok) {
                    throw new Error("Gagal mengambil gambar dari Pollinations AI");
                }

                const blob = await response.blob();
                const base64DataUrl = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onloadend = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                });

                return base64DataUrl;
            }
            function createPosesCard(id, poseText) {
                const card = document.createElement('div');
                card.id = id;
                card.className = "bg-gray-900/50 rounded-lg overflow-hidden border border-gray-600 transition-all";
                card.setAttribute('data-pose', poseText);
                return card;
            }
            function updatePosesCardWithResult(cardId, imageUrl, poseText) {
                const card = document.getElementById(cardId);
                if (!card) return;
                // Simpan data gambar di store
                generatedImagesStore[cardId] = { base64DataUrl: imageUrl, poseText };
                const safePose = poseText.replace(/\s/g, '_');
                card.innerHTML = `<img src="${imageUrl}" alt="Generated ${poseText}" class="w-full h-auto object-cover aspect-[3/4]"><div class="p-3 text-center"><button data-action="download-pose" data-store-key="${cardId}" class="inline-flex items-center btn-primary text-sm font-semibold py-2 px-4 rounded-md"><svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>Unduh</button></div>`;
            }
            function updatePosesCardWithError(cardId, poseText, errorMessage) {
                const card = document.getElementById(cardId);
                if (!card) return;
                card.classList.remove('border-gray-300');
                card.classList.add('border-red-500');
                card.innerHTML = `<div class="w-full aspect-[3/4] flex flex-col items-center justify-center bg-red-900/30 text-red-400 p-4"><svg xmlns="http://www.w3.org/2000/svg" class="w-10 h-10 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-alert-triangle"><path d="m21.73 18-8-14a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg><p class="text-sm font-semibold text-center">Gagal Membuat Pose</p><p class="text-xs text-center text-red-400" title="${errorMessage}">${poseText}</p></div><div class="p-3 text-center"><button onclick="retryPosesGenerationForCard('${cardId}', \`${poseText}\`)" class="inline-flex items-center bg-yellow-400 text-gray-800 text-sm font-semibold py-2 px-4 rounded-md hover:bg-yellow-500 transition-colors"><svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-rotate-cw"><path d="M21 2v6h-6"/><path d="M2.3 12a9 9 0 1 0 2.2-7.24L2.3 6"/></svg>Ulangi</button></div>`;
            }
            window.retryPosesGenerationForCard = async function (cardId, poseText) {
                const card = document.getElementById(cardId);
                if (!card || !posesUploadedFileAsDataUrl) { return; }
                card.classList.remove('border-red-500');
                card.classList.add('border-gray-600');
                card.innerHTML = `<div class="w-full aspect-[3/4] flex items-center justify-center bg-gray-900/50"><div class="loader card-loader"></div></div><div class="p-3 text-center"><p class="text-sm text-gray-400">Mencoba lagi...</p></div>`;
                try {
                    const base64Data = posesUploadedFileAsDataUrl.split(',')[1];
                    const mimeType = posesUploadedFileAsDataUrl.split(',')[0].split(':')[1].split(';')[0];
                    const imageUrl = await generatePosesImageWithNanoBanana(base64Data, mimeType, poseText);
                    updatePosesCardWithResult(cardId, imageUrl, poseText);
                } catch (err) {
                    console.error(`Gagal mencoba ulang pose "${poseText}":`, err);
                    updatePosesCardWithError(cardId, poseText, err.message);
                }
            }
            posesUploadArea.addEventListener('dragover', (e) => { e.preventDefault(); posesUploadArea.classList.add('border-cyan-500', 'bg-gray-900/50'); });
            posesUploadArea.addEventListener('dragleave', () => posesUploadArea.classList.remove('border-cyan-500', 'bg-gray-900/50'));
            posesUploadArea.addEventListener('drop', (e) => {
                e.preventDefault();
                posesUploadArea.classList.remove('border-cyan-500', 'bg-gray-900/50');
                const files = e.dataTransfer.files;
                if (files.length > 0) {
                    posesImageUpload.files = files;
                    handlePosesFileSelect({ target: posesImageUpload });
                }
            });
            posesImageUpload.addEventListener('change', handlePosesFileSelect);
            posesSelectPoseBtn.addEventListener('click', () => posesPoseModal.classList.remove('hidden'));
            posesCancelModalBtn.addEventListener('click', () => posesPoseModal.classList.add('hidden'));
            posesGenerateBtn.addEventListener('click', runPosesGeneration);

            initializePosesList();

            // Event delegation untuk tombol download di poses grid
            posesResultsGrid.addEventListener('click', (e) => {
                const button = e.target.closest('[data-action="download-pose"]');
                if (!button) return;
                const storeKey = button.dataset.storeKey;
                const data = generatedImagesStore[storeKey];
                if (!data) return;
                downloadBase64Image(data.base64DataUrl, `${data.poseText.replace(/\s/g, '_')}.png`);
            });
        })();

        // --- Tab 3: Voice Over Logic ---
        (function () {
            const container = document.getElementById('content-voiceover');
            if (!container) return; // Don't run if the container doesn't exist

            const generateBtn = container.querySelector('#vo-generate-btn');
            const clearTextBtn = container.querySelector('#vo-clear-text-btn');
            const copyTextBtn = container.querySelector('#vo-copy-text-btn');
            const textInput = container.querySelector('#vo-text-input');
            const styleInput = container.querySelector('#vo-style-input');
            const voiceList = container.querySelector('#vo-voice-list');
            const resultContainer = container.querySelector('#vo-result-container');
            const loaderContainer = container.querySelector('#vo-loader-container');
            const audioContainer = container.querySelector('#vo-audio-container');
            const audioPlayer = container.querySelector('#vo-audio-player');
            const downloadBtn = container.querySelector('#vo-download-btn');
            const errorMessage = container.querySelector('#vo-error-message');
            const charCounter = container.querySelector('#vo-char-counter');
            const openGuidanceBtn = container.querySelector('#vo-open-guidance-btn');
            const closeGuidanceBtn = container.querySelector('#vo-close-guidance-btn');
            const understandBtn = container.querySelector('#vo-understand-btn');
            const guidanceModal = container.querySelector('#vo-guidance-modal');

            const pitchSlider = container.querySelector('#vo-pitch-slider');
            const pitchValue = container.querySelector('#vo-pitch-value');
            const resetPitchBtn = container.querySelector('#vo-reset-pitch-btn');
            const volumeSlider = container.querySelector('#vo-volume-slider');
            const volumeValue = container.querySelector('#vo-volume-value');
            const resetVolumeBtn = container.querySelector('#vo-reset-volume-btn');

            const CHAR_LIMIT = 5000;
            const previewText = "Halo, ini adalah contoh suara saya untuk pratinjau.";

            // ============================================
            // Edge TTS Engine — Generate Downloadable Audio
            // Menggunakan Microsoft Edge TTS melalui /api/tts (gratis, tanpa API key)
            // Menghasilkan file MP3 yang bisa didownload
            // ============================================
            let edgeTtsVoices = [];
            let selectedVoiceId = 'id-ID-GadisNeural';
            let currentAudioBlobUrl = null;

            // Muat daftar suara dari backend
            async function loadEdgeTtsVoices() {
                try {
                    const response = await fetch('/api/tts');
                    const data = await response.json();
                    edgeTtsVoices = data.voices || [];
                    renderEdgeVoiceList();
                } catch (error) {
                    console.error('Failed to load TTS voices:', error);
                    if (voiceList) {
                        voiceList.innerHTML = '<p class="text-red-400 text-sm p-3">Gagal memuat daftar suara. Refresh halaman.</p>';
                    }
                }
            }

            function renderEdgeVoiceList() {
                if (!voiceList) return;
                voiceList.innerHTML = '';

                if (edgeTtsVoices.length === 0) {
                    voiceList.innerHTML = '<p class="text-gray-400 text-sm p-3">Tidak ada suara tersedia.</p>';
                    return;
                }

                edgeTtsVoices.forEach((voice, index) => {
                    const voiceItem = document.createElement('div');
                    voiceItem.className = 'voice-item flex items-center justify-between p-3 border border-gray-700 rounded-lg cursor-pointer transition-all hover:bg-blue-900/50';
                    if (index === 0) { voiceItem.classList.add('bg-blue-900', 'border-blue-600', 'ring-2', 'ring-blue-300'); }

                    const langFlag = voice.lang.startsWith('id') ? '🇮🇩' : voice.lang.startsWith('en-US') ? '🇺🇸' : voice.lang.startsWith('en-GB') ? '🇬🇧' : voice.lang.startsWith('ja') ? '🇯🇵' : voice.lang.startsWith('ko') ? '🇰🇷' : '🌐';
                    const genderIcon = voice.gender === 'Male' ? '👨' : '👩';

                    const nameDiv = document.createElement('div');
                    nameDiv.innerHTML = `<span class="font-semibold text-gray-200">${genderIcon} ${voice.name}</span> <span class="text-xs text-gray-400 ml-2 px-2 py-1 bg-gray-700 rounded-full">${langFlag} ${voice.lang}</span>`;

                    voiceItem.appendChild(nameDiv);
                    voiceList.appendChild(voiceItem);

                    voiceItem.addEventListener('click', () => {
                        container.querySelectorAll('.voice-item').forEach(item => item.classList.remove('bg-blue-900', 'border-blue-600', 'ring-2', 'ring-blue-300'));
                        voiceItem.classList.add('bg-blue-900', 'border-blue-600', 'ring-2', 'ring-blue-300');
                        selectedVoiceId = voice.id;
                    });
                });
            }

            // Inisialisasi suara Edge TTS
            loadEdgeTtsVoices();

            // Event Listeners for controls
            pitchSlider?.addEventListener('input', () => { pitchValue.textContent = parseFloat(pitchSlider.value).toFixed(1); });
            resetPitchBtn?.addEventListener('click', () => { pitchSlider.value = 0; pitchSlider.dispatchEvent(new Event('input')); });
            volumeSlider?.addEventListener('input', () => {
                const value = parseFloat(volumeSlider.value);
                volumeValue.textContent = `${value.toFixed(1)} dB`;
            });
            resetVolumeBtn?.addEventListener('click', () => { volumeSlider.value = 0; volumeSlider.dispatchEvent(new Event('input')); });
            textInput?.addEventListener('input', () => {
                const count = textInput.value.length;
                charCounter.textContent = `${count} / ${CHAR_LIMIT}`;
                charCounter.classList.toggle('text-red-500', count > CHAR_LIMIT);
            });
            clearTextBtn?.addEventListener('click', () => { textInput.value = ''; styleInput.value = ''; textInput.dispatchEvent(new Event('input')); textInput.focus(); });
            copyTextBtn?.addEventListener('click', () => { if (textInput.value) { navigator.clipboard.writeText(textInput.value); } });
            const closeModal = () => { guidanceModal.classList.add('hidden'); };
            openGuidanceBtn?.addEventListener('click', () => { guidanceModal.classList.remove('hidden'); });
            closeGuidanceBtn?.addEventListener('click', closeModal);
            understandBtn?.addEventListener('click', closeModal);
            guidanceModal?.addEventListener('click', (event) => { if (event.target === guidanceModal) { closeModal(); } });

            /**
             * Generate Speech menggunakan Edge TTS API (Server-side)
             * Mengembalikan Blob URL audio MP3 yang bisa diputar dan didownload
             */
            async function generateEdgeTtsAudio(text, voiceId) {
                // Map pitch slider (-20..20) ke format Edge TTS
                const pitchVal = parseFloat(pitchSlider?.value || 0);
                const pitchStr = pitchVal >= 0 ? `+${Math.round(pitchVal)}Hz` : `${Math.round(pitchVal)}Hz`;
                
                // Map volume slider (-20..20) ke format Edge TTS
                const volumeVal = parseFloat(volumeSlider?.value || 0);
                const volumeStr = volumeVal >= 0 ? `+${Math.round(volumeVal)}%` : `${Math.round(volumeVal)}%`;

                const response = await fetch('/api/tts', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        text: text,
                        voiceId: voiceId,
                        pitch: pitchStr,
                        volume: volumeStr,
                    })
                });

                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({}));
                    throw new Error(errorData.error || `Server error: ${response.status}`);
                }

                // Server mengembalikan base64 JSON untuk menghindari bug binary response Next.js
                const data = await response.json();
                if (data.error) throw new Error(data.error);
                if (!data.audio) throw new Error('Server mengembalikan response tanpa audio.');

                console.log('[TTS Client] Received audio base64:', data.size, 'bytes');

                // Convert base64 ke Blob
                const bstr = atob(data.audio);
                const n = bstr.length;
                const u8arr = new Uint8Array(n);
                for (let i = 0; i < n; i++) u8arr[i] = bstr.charCodeAt(i);
                const audioBlob = new Blob([u8arr], { type: data.contentType || 'audio/mpeg' });

                return audioBlob;
            }

            generateBtn?.addEventListener('click', async () => {
                const mainText = textInput.value.trim();
                if (!mainText) { showError('Mohon masukkan teks terlebih dahulu.'); return; }
                if (mainText.length > CHAR_LIMIT) { showError(`Teks melebihi batas ${CHAR_LIMIT} karakter.`); return; }
                setLoadingState(true);
                try {
                    const audioBlob = await generateEdgeTtsAudio(mainText, selectedVoiceId);
                    
                    // Bebaskan URL sebelumnya jika ada
                    if (currentAudioBlobUrl) {
                        URL.revokeObjectURL(currentAudioBlobUrl);
                    }
                    currentAudioBlobUrl = URL.createObjectURL(audioBlob);

                    // Tampilkan audio player dan tombol download
                    resultContainer.classList.remove('hidden');
                    loaderContainer.classList.add('hidden');
                    audioContainer.classList.remove('hidden');
                    audioContainer.innerHTML = `
                        <h3 class="text-lg font-semibold text-gray-200 mb-3">✅ Hasil Audio:</h3>
                        <audio id="vo-audio-player-result" controls class="w-full rounded-lg mb-3"></audio>
                        <div class="flex gap-3 justify-center">
                            <a id="vo-download-result-btn" href="#" download="voice-over.mp3" class="btn btn-primary bg-green-600 hover:bg-green-700 text-white py-2 px-6 rounded-lg inline-flex items-center gap-2 transition font-semibold">
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                                Unduh Audio (.mp3)
                            </a>
                        </div>
                        <p class="text-gray-500 text-xs mt-3 text-center">Audio dihasilkan oleh Microsoft Edge TTS Neural Voice</p>
                    `;

                    // Set audio player source
                    const playerEl = document.getElementById('vo-audio-player-result');
                    if (playerEl) {
                        playerEl.src = currentAudioBlobUrl;
                        playerEl.play().catch(() => {}); // Auto-play
                    }

                    // Set download link
                    const dlBtn = document.getElementById('vo-download-result-btn');
                    if (dlBtn) {
                        dlBtn.href = currentAudioBlobUrl;
                    }
                } catch (error) {
                    showError(`Terjadi kesalahan: ${error.message}`);
                } finally { setLoadingState(false); }
            });

            function setLoadingState(isLoading) {
                if (!generateBtn) return;
                generateBtn.disabled = isLoading;
                if (isLoading) {
                    resultContainer.classList.remove('hidden'); loaderContainer.classList.remove('hidden');
                    audioContainer.classList.add('hidden'); errorMessage.classList.add('hidden');
                    generateBtn.innerHTML = 'Membuat Audio...';
                } else {
                    loaderContainer.classList.add('hidden');
                    generateBtn.innerHTML = 'Buat Voice Over';
                }
            }
            function showError(message) {
                if (!resultContainer) return;
                resultContainer.classList.remove('hidden'); audioContainer.classList.add('hidden');
                loaderContainer.classList.add('hidden'); errorMessage.textContent = message;
                errorMessage.classList.remove('hidden');
            }
        })();

        // --- Tab 4: Branding Consultant Logic ---
        (function () {
            const container = document.getElementById('content-branding');
            if (!container) return;

            const nameInput = container.querySelector('#brand-name-input');
            const descInput = container.querySelector('#brand-desc-input');
            const generateBtn = container.querySelector('#brand-generate-btn');
            const resultsContainer = container.querySelector('#brand-results');

            const slogansList = container.querySelector('#brand-slogans-list');
            const colorsContainer = container.querySelector('#brand-colors-container');
            const visualStyleText = container.querySelector('#brand-visual-style');
            const contentStrategyGrid = container.querySelector('#brand-content-strategy');

            generateBtn.addEventListener('click', async () => {
                const businessName = nameInput.value.trim();
                const description = descInput.value.trim();

                if (!description) {
                    showModal('Info', '<p class="text-yellow-400">Mohon isi deskripsi bisnis Anda agar AI dapat bekerja maksimal.</p>');
                    return;
                }

                // Loading State
                const originalBtnText = generateBtn.innerHTML;
                generateBtn.disabled = true;
                generateBtn.innerHTML = `<div class="loader"></div><span class="ml-2">Merancang Brand...</span>`;
                resultsContainer.classList.add('hidden');

                try {
                    const apiKey = GOOGLE_API_KEY;
                    const apiUrl = '/api/openrouter';

                    const systemPrompt = `You are a world-class Brand Identity Specialist. Your task is to generate a complete branding kit based on the user's business description.
                    
                    Return ONLY a valid JSON object (no markdown formatting like \`\`\`json) with the following structure:
                    {
                        "slogans": ["Slogan 1", "Slogan 2", "Slogan 3"],
                        "colors": [
                            {"hex": "#RRGGBB", "name": "Color Name", "usage": "Background/Accent/Text"},
                            {"hex": "#RRGGBB", "name": "Color Name", "usage": "..."}
                        ],
                        "visualStyle": "A short, evocative description of the photography style, typography mood, and overall aesthetic (max 30 words).",
                        "contentPillars": [
                            {"title": "Pillar Title", "idea": "Brief explanation of this content type."},
                            {"title": "Pillar Title", "idea": "Brief explanation..."}
                        ]
                    }
                    Use Indonesian language for all content. Be creative, professional, and tailored to the specific vibe requested.`;

                    const userPrompt = `Business Name: ${businessName || "Not yet decided (Suggest a name if needed)"}
                    Description & Target Audience: ${description}`;

                    const payload = {
                        contents: [{ parts: [{ text: userPrompt }] }],
                        systemInstruction: { parts: [{ text: systemPrompt }] },
                        generationConfig: { responseMimeType: "application/json" }
                    };

                    const response = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
                    if (!response.ok) { throw new Error(`API Error: ${response.status}`); }

                    const result = await response.json();
                    const textResponse = result.candidates[0].content.parts[0].text;
                    const brandingData = JSON.parse(textResponse);

                    // Render Results
                    renderBrandingResults(brandingData);
                    resultsContainer.classList.remove('hidden');

                } catch (error) {
                    console.error("Branding generation failed:", error);
                    showModal('Error', `<p class="text-red-400">Gagal membuat branding kit. Silakan coba lagi.<br><br>Detail: ${error.message}</p>`);
                } finally {
                    generateBtn.disabled = false;
                    generateBtn.innerHTML = originalBtnText;
                }
            });

            function renderBrandingResults(data) {
                // 1. Slogans
                slogansList.innerHTML = data.slogans.map(s => `
                    <li class="flex items-start gap-2">
                        <i class="fas fa-check text-blue-500 mt-1"></i>
                        <span class="font-medium text-lg">"${s}"</span>
                    </li>
                `).join('');

                // 2. Colors
                colorsContainer.innerHTML = data.colors.map(c => `
                    <div class="flex-1 flex flex-col items-center group cursor-pointer color-swatch" data-hex="${c.hex}" onclick="copyToClipboard('${c.hex}', this)">
                        <div class="w-full h-16 rounded-lg mb-2 shadow-md transition-transform transform group-hover:scale-105 border border-gray-600" style="background-color: ${c.hex};"></div>
                        <span class="text-xs font-mono text-gray-300 hex-code">${c.hex}</span>
                        <span class="text-[10px] text-gray-500 text-center leading-tight">${c.name}</span>
                    </div>
                `).join('');
                visualStyleText.textContent = `"${data.visualStyle}"`;

                // 3. Content Pillars
                contentStrategyGrid.innerHTML = data.contentPillars.map((p, index) => `
                    <div class="bg-gray-900/50 p-4 rounded-lg border border-gray-700">
                        <div class="text-xs font-bold text-green-400 mb-1">PILLAR ${index + 1}</div>
                        <h4 class="text-md font-bold text-gray-200 mb-2">${p.title}</h4>
                        <p class="text-sm text-gray-400">${p.idea}</p>
                    </div>
                `).join('');
            }

            // --- Button to Logo Maker Action ---
            const toLogoBtn = container.querySelector('#brand-to-logo-btn');
            if (toLogoBtn) {
                toLogoBtn.addEventListener('click', () => {
                    const name = nameInput.value;
                    const desc = descInput.value;

                    // Extract colors safely
                    const colorElements = colorsContainer.querySelectorAll('.hex-code');
                    const colors = Array.from(colorElements).map(el => el.textContent).join(', ');

                    // Switch tab
                    showTab('logo');

                    // Populate Logo Maker
                    const logoNameInput = document.getElementById('logo-name-input');
                    const logoIndustryInput = document.getElementById('logo-industry-input');
                    const logoColorInput = document.getElementById('logo-color-input');

                    if (logoNameInput) logoNameInput.value = name;
                    if (logoIndustryInput) logoIndustryInput.value = desc.substring(0, 100); // Truncate if too long
                    if (logoColorInput) logoColorInput.value = colors;

                    window.scrollTo(0, 0);
                });
            }
        })();

        // --- NEW Tab 5: Logo Maker AI Logic ---
        (function () {
            const container = document.getElementById('content-logo');
            if (!container) return;

            const nameInput = container.querySelector('#logo-name-input');
            const industryInput = container.querySelector('#logo-industry-input');
            const styleInput = container.querySelector('#logo-style-input');
            const colorInput = container.querySelector('#logo-color-input');
            const generateBtn = container.querySelector('#logo-generate-btn');
            const resultContainer = container.querySelector('#logo-result-container');
            const imageWrapper = container.querySelector('#logo-image-wrapper');
            const promptDisplay = container.querySelector('#logo-prompt-display');

            generateBtn.addEventListener('click', async () => {
                const name = nameInput.value.trim();
                const industry = industryInput.value.trim();
                const style = styleInput.value;
                const colors = colorInput.value.trim();

                if (!name || !industry) {
                    showModal('Info', '<p class="text-yellow-400">Mohon isi Nama Brand dan Industri.</p>');
                    return;
                }

                // Loading State
                generateBtn.disabled = true;
                const originalBtnText = generateBtn.innerHTML;
                generateBtn.innerHTML = `<div class="loader"></div><span class="ml-2">Merancang Konsep...</span>`;
                resultContainer.classList.add('hidden');

                try {
                    // Update UI state
                    generateBtn.innerHTML = `<div class="loader"></div><span class="ml-2">Menggambar Logo...</span>`;

                    const seed = Math.floor(Math.random() * 9999999);
                    const finalPrompt = `Professional logo design for a brand named '${name}'. Industry: ${industry}. Style: ${style}. Colors: ${colors || 'Suitable for industry'}. High quality, flat design, clean lines, professional vector graphics, white background.`;
                    promptDisplay.textContent = `Prompt: "${finalPrompt}"`;

                    // Menggunakan proxy server-side untuk menghindari CORS browser
                    const imageUrl = `/api/pollinations?prompt=${encodeURIComponent(finalPrompt)}&width=1024&height=1024&seed=${seed}`;

                    // Fetch with retry (3 attempts) – jauh lebih stabil daripada new Image()
                    let fetchSuccess = false;
                    let logoBase64Url = '';
                    for (let attempt = 1; attempt <= 3; attempt++) {
                        try {
                            const imgResp = await fetch(imageUrl);
                            if (!imgResp.ok) throw new Error(`HTTP ${imgResp.status}`);
                            const blob = await imgResp.blob();
                            logoBase64Url = await new Promise((res) => {
                                const reader = new FileReader();
                                reader.onloadend = () => res(reader.result);
                                reader.readAsDataURL(blob);
                            });
                            fetchSuccess = true;
                            break;
                        } catch (fetchErr) {
                            console.warn(`Logo fetch attempt ${attempt} failed:`, fetchErr);
                            if (attempt < 3) await new Promise(r => setTimeout(r, 2000));
                        }
                    }
                    if (!fetchSuccess) throw new Error("Gagal mengambil logo dari Pollinations AI setelah 3 percobaan.");

                    // Render Result dengan base64 (lebih reliable)
                    imageWrapper.innerHTML = `
                        <img src="${logoBase64Url}" alt="Generated Logo for ${name}" class="w-full h-auto rounded-lg shadow-lg">
                        <a href="${logoBase64Url}" download="Logo_${name.replace(/\s/g, '_')}.png" class="absolute bottom-4 right-4 bg-yellow-500 text-black font-bold p-3 rounded-full hover:bg-yellow-400 shadow-lg transition-transform hover:scale-110" title="Unduh Logo">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                        </a>
                    `;
                    resultContainer.classList.remove('hidden');

                } catch (error) {
                    console.error("Logo generation error:", error);
                    showModal('Error', `<p class="text-red-400">Terjadi kesalahan saat membuat logo.<br>(${error.message})</p>`);
                } finally {
                    generateBtn.disabled = false;
                    generateBtn.innerHTML = originalBtnText;
                }
            });
        })();

        // --- NEW Tab: Video Generator (Veo) ---
        (function () {
            const container = document.getElementById('content-video');
            if (!container) return;

            const promptInput = container.querySelector('#video-prompt-input');
            const generateBtn = container.querySelector('#video-generate-btn');
            const resultContainer = container.querySelector('#video-result-container');
            const playerWrapper = container.querySelector('#video-player-wrapper');

            generateBtn.addEventListener('click', async () => {
                const promptText = promptInput.value.trim();
                if (!promptText) {
                    showModal('Info', '<p class="text-blue-400">Mohon masukkan deskripsi video (prompt) terlebih dahulu.</p>');
                    return;
                }

                // UI Loading State
                const originalBtnText = generateBtn.innerHTML;
                generateBtn.disabled = true;
                generateBtn.innerHTML = `<div class="loader"></div><span class="ml-2">Membuat Video...</span>`;
                resultContainer.classList.add('hidden');

                try {
                    throw new Error("Fitur API Video otomatis saat ini sedang dalam perbaikan karena Google Veo API versi gratis ditiadakan. Silakan klik tombol 'Veo Generator' (di deretan Tab atas) untuk membuat video secara langsung di platform Google.");
                } catch (error) {
                    console.error("Video generation error:", error);
                    showModal('Info', `<p class="text-blue-400">${error.message}</p>`);
                } finally {
                    generateBtn.disabled = false;
                    generateBtn.innerHTML = originalBtnText;
                }
            });
        })();

        // --- Tab 6: Video Script Creator Logic ---
        (function () {
            const container = document.getElementById('content-script');
            if (!container) return;

            const topicInput = container.querySelector('#script-topic-input');
            const platformInput = container.querySelector('#script-platform-input');
            const toneInput = container.querySelector('#script-tone-input');
            const toneOptions = container.querySelector('#script-tone-options');
            const generateBtn = container.querySelector('#script-generate-btn');
            const resultsContainer = container.querySelector('#script-results');
            const tableBody = container.querySelector('#script-table-body');
            const titleOutput = container.querySelector('#script-title-output');
            const sendToVoBtn = container.querySelector('#script-send-vo-btn');

            let currentScriptData = null;

            // Tone Selection Logic
            toneOptions.addEventListener('click', (e) => {
                if (e.target.classList.contains('tone-btn')) {
                    container.querySelectorAll('.tone-btn').forEach(btn => {
                        btn.classList.remove('bg-rose-600', 'text-white', 'ring-2', 'ring-white');
                        btn.classList.add('bg-gray-700');
                    });
                    e.target.classList.remove('bg-gray-700');
                    e.target.classList.add('bg-rose-600', 'text-white', 'ring-2', 'ring-white');
                    toneInput.value = e.target.dataset.value;
                }
            });

            generateBtn.addEventListener('click', async () => {
                const topic = topicInput.value.trim();
                const platform = platformInput.value;
                const tone = toneInput.value;

                if (!topic) {
                    showModal('Info', '<p class="text-yellow-400">Masukkan topik video terlebih dahulu.</p>');
                    return;
                }

                const originalBtnText = generateBtn.innerHTML;
                generateBtn.disabled = true;
                generateBtn.innerHTML = `<div class="loader"></div><span class="ml-2">Menulis Skrip...</span>`;
                resultsContainer.classList.add('hidden');

                try {
                    const apiKey = GOOGLE_API_KEY;
                    const apiUrl = '/api/openrouter';

                    const systemPrompt = `You are a professional video scriptwriter for viral social media content. Create a script based on the user's topic, platform, and tone.
                    
                    Return ONLY a valid JSON object (no markdown formatting) with the following structure:
                    {
                        "title": "Catchy Video Title",
                        "scenes": [
                            {"visual": "Detailed visual description of action/camera angle", "audio": "Spoken text (dialogue/monologue)"},
                            {"visual": "...", "audio": "..."}
                        ]
                    }
                    Use Indonesian language. Ensure the script flows naturally and fits the requested platform's style. For TikTok/Reels, keep it punchy. For YouTube, more detailed.`;

                    const userPrompt = `Topic: ${topic}\nPlatform: ${platform}\nTone: ${tone}`;

                    const payload = {
                        contents: [{ parts: [{ text: userPrompt }] }],
                        systemInstruction: { parts: [{ text: systemPrompt }] },
                        generationConfig: { responseMimeType: "application/json" }
                    };

                    const response = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
                    if (!response.ok) { throw new Error(`API Error: ${response.status}`); }

                    const result = await response.json();
                    const textResponse = result.candidates[0].content.parts[0].text;
                    currentScriptData = JSON.parse(textResponse);

                    renderScript(currentScriptData);
                    resultsContainer.classList.remove('hidden');

                } catch (error) {
                    console.error("Script generation failed:", error);
                    showModal('Error', `<p class="text-red-400">Gagal membuat skrip. Silakan coba lagi.<br><br>${error.message}</p>`);
                } finally {
                    generateBtn.disabled = false;
                    generateBtn.innerHTML = originalBtnText;
                }
            });

            function renderScript(data) {
                titleOutput.textContent = data.title;
                tableBody.innerHTML = data.scenes.map((scene, index) => `
                    <tr class="border-b border-gray-700/50 hover:bg-gray-700/30 transition-colors">
                        <td class="p-3 align-top font-mono text-gray-500 text-xs">${index + 1}</td>
                        <td class="p-3 align-top italic text-gray-400">${scene.visual}</td>
                        <td class="p-3 align-top font-medium text-white">${scene.audio}</td>
                    </tr>
                `).join('');
            }

            sendToVoBtn.addEventListener('click', () => {
                if (!currentScriptData) return;

                // Combine all audio parts into one text block
                const fullAudioText = currentScriptData.scenes.map(s => s.audio).join(' ');

                // Switch to Voice Over Tab
                showTab('voiceover');

                // Populate the text area
                const voTextInput = document.getElementById('vo-text-input');
                if (voTextInput) {
                    voTextInput.value = fullAudioText;
                    voTextInput.dispatchEvent(new Event('input')); // Trigger char counter update
                    voTextInput.focus();

                    // Show a toast or small notification
                    const originalBtnText = sendToVoBtn.innerHTML;
                    sendToVoBtn.innerHTML = `<span class="text-green-400">Terkirim! ✅</span>`;
                    setTimeout(() => { sendToVoBtn.innerHTML = originalBtnText; }, 2000);
                }
            });
        })();

        // --- Tab 7: Business Mentor Logic ---
        (function () {
            const container = document.getElementById('content-mentor');
            if (!container) return;

            const chatHistory = container.querySelector('#mentor-chat-history');
            const inputField = container.querySelector('#mentor-input');
            const sendBtn = container.querySelector('#mentor-send-btn');
            const clearBtn = container.querySelector('#mentor-clear-btn');

            // Store conversation history
            let conversationHistory = [];

            // Helper to get branding context
            function getBrandingContext() {
                const brandName = document.getElementById('brand-name-input')?.value.trim();
                const brandDesc = document.getElementById('brand-desc-input')?.value.trim();
                if (brandName || brandDesc) {
                    return `Context: User is asking about their business named "${brandName || 'Untitled'}" which is described as: "${brandDesc || 'No description provided'}". Use this context to personalize answers.`;
                }
                return "";
            }

            // Function to render a message
            function appendMessage(role, text) {
                const msgDiv = document.createElement('div');
                msgDiv.className = 'flex items-start gap-3 animate-fade-in';

                if (role === 'user') {
                    msgDiv.innerHTML = `
                        <div class="flex-1 flex justify-end">
                            <div class="bg-emerald-700/80 rounded-lg p-3 max-w-[80%] text-white text-sm border border-emerald-600">
                                ${text}
                            </div>
                        </div>
                        <div class="w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center flex-shrink-0">
                            <i class="fas fa-user text-white text-xs"></i>
                        </div>
                    `;
                } else {
                    msgDiv.innerHTML = `
                        <div class="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center flex-shrink-0">
                            <i class="fas fa-robot text-white text-sm"></i>
                        </div>
                        <div class="bg-gray-700 rounded-lg p-3 max-w-[80%] text-gray-200 text-sm border border-gray-600 prose prose-invert prose-sm">
                            ${marked.parse(text)} 
                        </div>
                    `;
                }

                chatHistory.appendChild(msgDiv);
                chatHistory.scrollTop = chatHistory.scrollHeight;
            }

            // Function to call Gemini
            async function sendMessage() {
                const text = inputField.value.trim();
                if (!text) return;

                // UI Updates
                inputField.value = '';
                appendMessage('user', text);
                sendBtn.disabled = true;
                sendBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i>`;

                // Add loading bubble
                const loadingDiv = document.createElement('div');
                loadingDiv.id = 'mentor-loading';
                loadingDiv.className = 'flex items-start gap-3 animate-pulse';
                loadingDiv.innerHTML = `
                    <div class="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center flex-shrink-0">
                        <i class="fas fa-robot text-white text-sm"></i>
                    </div>
                    <div class="bg-gray-700 rounded-lg p-3 text-gray-400 text-sm italic">
                        Sedang mengetik...
                    </div>
                `;
                chatHistory.appendChild(loadingDiv);
                chatHistory.scrollTop = chatHistory.scrollHeight;

                try {
                    const apiKey = GOOGLE_API_KEY;
                    const apiUrl = '/api/openrouter';

                    const context = getBrandingContext();

                    // Build history for API (last 10 turns to keep context window manageable)
                    const historyParts = conversationHistory.slice(-10).map(msg => ({
                        role: msg.role === 'user' ? 'user' : 'model',
                        parts: [{ text: msg.text }]
                    }));

                    // Current message
                    const currentMessage = {
                        role: 'user',
                        parts: [{ text: `${context}\n\nUser Question: ${text}` }]
                    };

                    const payload = {
                        contents: [...historyParts, currentMessage],
                        systemInstruction: {
                            parts: [{
                                text: `You are an expert Business Mentor for Indonesian MSMEs (UMKM) and startups. 
                            Your name is "Mentor Akademi Sainvisma".
                            Tone: Professional, encouraging, practical, and empathetic. 
                            Language: Indonesian (Bahasa Indonesia).
                            Goal: Provide actionable advice on marketing, strategy, operations, and branding.
                            Format: Use clear paragraphs, bullet points for lists, and bold text for emphasis. Keep answers concise but helpful.` }]
                        }
                    };

                    const response = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
                    if (!response.ok) { throw new Error(`API Error: ${response.status}`); }

                    const result = await response.json();
                    const reply = result.candidates[0].content.parts[0].text;

                    // Remove loading
                    document.getElementById('mentor-loading').remove();

                    // Update history and UI
                    conversationHistory.push({ role: 'user', text: text });
                    conversationHistory.push({ role: 'model', text: reply });
                    appendMessage('model', reply);

                } catch (error) {
                    console.error("Mentor chat error:", error);
                    document.getElementById('mentor-loading').remove();
                    appendMessage('model', `Maaf, terjadi kesalahan teknis. Silakan coba lagi. (${error.message})`);
                } finally {
                    sendBtn.disabled = false;
                    sendBtn.innerHTML = `<i class="fas fa-paper-plane"></i>`;
                    inputField.focus();
                }
            }

            sendBtn.addEventListener('click', sendMessage);

            clearBtn.addEventListener('click', () => {
                conversationHistory = [];
                // Clear chat except first intro message
                const children = Array.from(chatHistory.children);
                for (let i = 1; i < children.length; i++) {
                    children[i].remove();
                }
            });

            // Simple Markdown parser for bold and list support (basic implementation)
            const marked = {
                parse: function (text) {
                    let html = text
                        // Bold
                        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                        // Italic
                        .replace(/\*(.*?)\*/g, '<em>$1</em>')
                        // Unordered lists
                        .replace(/^\s*-\s+(.*)$/gm, '<li class="ml-4 list-disc">$1</li>')
                        // Paragraphs
                        .replace(/\n\n/g, '<br><br>');
                    return html;
                }
            };
        })();

        // --- LEGACY JS END ---

        // Attach inline handlers
        document.querySelectorAll('[data-onkeypress]').forEach(el => {
            el.addEventListener('keypress', (event) => {
                if (event.key === 'Enter') {
                    const btn = document.getElementById('mentor-send-btn');
                    if (btn) btn.click();
                }
            });
        });

        document.querySelectorAll('[data-onclick]').forEach(el => {
            el.addEventListener('click', (event) => {
                const code = el.getAttribute('data-onclick');
                if (code && code.includes('downloadImage')) {
                    // Handled globally if defined on window
                }
            });
        });

    }, []);

    return (
        <div className="text-gray-200">


            <div className="relative w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">

                <header className="brand-header text-center mb-6 flex flex-col items-center">
                    <div className="mb-4">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img 
                            src="/logo.png" 
                            alt="Logo Sainvisma" 
                            className="h-[60px] w-auto object-contain"
                        />
                    </div>
                    <p className="brand-tagline" style={{fontFamily: "'Playfair Display', Georgia, serif"}}>
                        Saatnya UMKM Siap Naik Kelas
                    </p>
                    <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold">
                        <span className="brand-title-akademi" style={{fontFamily: "'Playfair Display', Georgia, serif"}}>Akademi </span>
                        <span className="brand-title-sainvisma" style={{fontFamily: "'Poppins', sans-serif"}}>Sainvisma</span>
                    </h1>
                    <p className="brand-subtitle mt-3">
                        Desain Visual Jenama - Kreasi Visual Praktis Foto dan Voice dengan AI Gemini
                    </p>
                </header>

                {/* Tab Navigation */}
                <nav className="flex justify-center border-b-2 border-gray-700 mb-8 flex-wrap gap-1">
                    <button id="tab-broll" className="tab-btn px-5 py-3 font-semibold active">
                        <svg className="tab-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
                        Foto Produk
                    </button>
                    <button id="tab-poses" className="tab-btn px-5 py-3 font-semibold">
                        <svg className="tab-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M12 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/><path d="M15 22v-4l3-3-3-3V9"/><path d="M9 22v-4l-3-3 3-3V9"/></svg>
                        Pose Fashion
                    </button>
                    <button id="tab-script" className="tab-btn px-5 py-3 font-semibold">
                        <svg className="tab-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="m16 13 5.223 3.482a.5.5 0 0 1 0 .836L16 20.768"/><rect x="2" y="6" width="14" height="6" rx="2"/><path d="M2 12h14"/><rect x="2" y="12" width="14" height="6" rx="2"/></svg>
                        Kreator Skrip
                    </button>
                    <button id="tab-voiceover" className="tab-btn px-5 py-3 font-semibold">
                        <svg className="tab-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
                        Voice Over
                    </button>
                    {/* <button id="tab-video" className="tab-btn px-5 py-3 font-semibold">
                        <svg className="tab-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="m16 13 5.223 3.482a.5.5 0 0 1 0 .836L16 20.768"/><rect x="2" y="2" width="14" height="20" rx="2"/></svg>
                        Video
                    </button> */}
                    <a href="https://opal.google/?flow=drive:/1GuIYAs3-fRDr2PI9GwaVstCQdHBvqNTk&shared&mode=app" target="_blank" rel="noopener noreferrer" className="tab-btn px-5 py-3 font-semibold">
                        <svg className="tab-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                        Veo Generator
                    </a>
                    <button id="tab-branding" className="tab-btn px-5 py-3 font-semibold">
                        <svg className="tab-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
                        Konsultan Branding
                    </button>
                    <button id="tab-logo" className="tab-btn px-5 py-3 font-semibold">
                        <svg className="tab-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><circle cx="13.5" cy="6.5" r="0.5" fill="currentColor"/><circle cx="17.5" cy="10.5" r="0.5" fill="currentColor"/><circle cx="8.5" cy="7.5" r="0.5" fill="currentColor"/><circle cx="6.5" cy="12.5" r="0.5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.555C21.965 6.012 17.461 2 12 2Z"/></svg>
                        Logo Maker
                    </button>
                    <button id="tab-mentor" className="tab-btn px-5 py-3 font-semibold">
                        <svg className="tab-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                        Mentor Bisnis
                    </button>
                    <a href="https://www.meta.ai/" target="_blank" rel="noopener noreferrer" className="tab-btn px-5 py-3 font-semibold">
                        <svg className="tab-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                        Meta AI
                    </a>
                </nav>

                {/* Tab Content Containers */}

                {/* TAB 1: B-Roll / AI Product Photography */}
                <div id="content-broll" className="tab-content">
                    <main className="flex flex-col lg:flex-row gap-8">
                        {/* Input Column */}
                        <div className="card p-6 w-full lg:w-1/3 lg:max-w-sm flex-shrink-0 self-start">
                            <div className="flex flex-col gap-6">
                                <div>
                                    <h2 className="text-xl font-semibold mb-3 text-gray-100">1. Unggah Gambar Produk</h2>
                                    <div id="broll-image-upload-area">
                                        <label htmlFor="broll-image-input" className="file-input-label rounded-lg text-center text-gray-400">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                                            <span>Pilih Gambar Produk</span>
                                            <span className="text-xs mt-1">(Bisa lebih dari satu)</span>
                                        </label>
                                        <input type="file" id="broll-image-input" className="hidden" accept="image/png, image/jpeg, image/webp" multiple />
                                    </div>
                                    <div id="broll-image-preview-container" className="hidden mt-4 grid grid-cols-3 gap-2">
                                        {/* Previews will be added here */}
                                    </div>
                                </div>

                                <div>
                                    <div className="flex justify-between items-center mb-3">
                                        <h2 className="text-xl font-semibold text-gray-100">2. Deskripsi Produk</h2>
                                        <button id="broll-generate-desc-btn" className="btn-secondary text-sm font-semibold py-1 px-3 rounded-md flex items-center" disabled>
                                            ✨ Buat Deskripsi
                                        </button>
                                    </div>
                                    <textarea id="broll-product-desc-input" rows="4" className="w-full p-3 bg-gray-900 border border-gray-600 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition text-gray-200 focus:bg-gray-800" placeholder="Contoh: Smartwatch X200 tahan air dengan GPS... atau klik 'Buat Deskripsi' setelah unggah gambar."></textarea>
                                </div>

                                <div>
                                    <h2 className="text-xl font-semibold mb-3 text-gray-100">3. Unggah Foto Model <span className="text-sm text-gray-500">(Opsional)</span></h2>
                                    <div id="broll-model-image-upload-area">
                                        <label htmlFor="broll-model-image-input" className="file-input-label rounded-lg text-center text-gray-400">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                                            <span>Pilih Foto Model</span>
                                        </label>
                                        <input type="file" id="broll-model-image-input" className="hidden" accept="image/png, image/jpeg, image/webp" />
                                    </div>
                                    <div id="broll-model-image-preview-container" className="hidden mt-4 relative">
                                        <img id="broll-model-image-preview" src="#" alt="Pratinjau Model" className="rounded-lg w-full h-auto object-contain" />
                                        <button id="broll-remove-model-image-btn" className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1.5 hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg></button>
                                    </div>
                                </div>

                                <div>
                                    <h2 className="text-xl font-semibold mb-3 text-gray-100">4. Tema Foto <span className="text-sm text-gray-500">(Opsional)</span></h2>
                                    <textarea id="broll-photo-theme-input" rows="3" className="w-full p-3 bg-gray-900 border border-gray-600 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition text-gray-200 focus:bg-gray-800" placeholder="Contoh: Minimalis & bersih, nuansa alam tropis, futuristik dengan neon..."></textarea>
                                </div>

                                <div>
                                    <h2 className="text-xl font-semibold mb-3 text-gray-100">5. Orientasi Gambar</h2>
                                    <div className="flex gap-4">
                                        <label htmlFor="broll-orientation-horizontal" className="orientation-label flex items-center gap-2 p-3 border border-gray-600 rounded-lg cursor-pointer flex-1 justify-center transition text-gray-300">
                                            <input type="radio" id="broll-orientation-horizontal" name="broll-orientation" value="horizontal" className="hidden" defaultChecked />
                                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="12" x="3" y="6" rx="2"></rect></svg>
                                            <span>Horizontal</span>
                                        </label>
                                        <label htmlFor="broll-orientation-vertical" className="orientation-label flex items-center gap-2 p-3 border border-gray-600 rounded-lg cursor-pointer flex-1 justify-center transition text-gray-300">
                                            <input type="radio" id="broll-orientation-vertical" name="broll-orientation" value="vertical" className="hidden" />
                                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="12" height="18" x="6" y="3" rx="2"></rect></svg>
                                            <span>Vertikal</span>
                                        </label>
                                    </div>
                                </div>

                                <button id="broll-generate-btn" className="w-full btn-primary font-bold py-3 px-4 rounded-lg flex items-center justify-center text-lg" disabled>
                                    <span>Buat 6 Pose Produk</span>
                                </button>
                            </div>
                        </div>

                        {/* Output Grid */}
                        <div className="flex-grow">
                            <div id="broll-b-roll-grid" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                                {/* Placeholders loaded by JS */}
                            </div>
                        </div>
                    </main>
                </div>

                {/* TAB 2: Pose Fashion */}
                <div id="content-poses" className="tab-content hidden">
                    <div className="bg-gray-800 rounded-2xl shadow-2xl p-6 md:p-10 w-full max-w-4xl mx-auto border border-gray-700">

                        {/* Error Message */}
                        <div id="poses-errorContainer" className="hidden bg-red-100 border border-red-500 text-red-700 px-4 py-3 rounded-lg relative mb-6" role="alert">
                            <strong className="font-bold">Oops! </strong>
                            <span className="block sm:inline" id="poses-errorMessage">Terjadi kesalahan.</span>
                        </div>

                        {/* Disclaimer */}
                        <div className="bg-blue-900/40 border border-blue-500/50 text-blue-200 px-4 py-3 rounded-lg mb-6 text-sm flex gap-3 items-start">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-400 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <p><b>Catatan:</b> Mode API Gratis ini akan menghasilkan subjek/model AI baru yang sesuai dengan arahan gaya pakaian/pose dari gambar. Wajah model/identitas asli tidak akan sepenuhnya dipertahankan tanpa layanan API Premium (Image-to-Image).</p>
                        </div>

                        {/* Upload Section */}
                        <div className="bg-gray-900/50 border-2 border-dashed border-gray-600 rounded-xl p-8 text-center cursor-pointer hover:border-cyan-500 transition-colors" id="poses-uploadArea">
                            <label htmlFor="poses-imageUpload" className="cursor-pointer">
                                <div className="flex flex-col items-center justify-center">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-16 h-16 text-gray-500 mb-4 lucide lucide-cloud-upload" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242M12 12v9" /><path d="m16 16-4-4-4 4" /></svg>
                                    <p className="font-semibold text-lg text-gray-200">Klik untuk mengunggah atau seret gambar</p>
                                    <p className="text-sm text-gray-400 mt-1">PNG, JPG, atau WEBP (Maks. 5MB)</p>
                                </div>
                                <input type="file" id="poses-imageUpload" className="hidden" accept="image/png, image/jpeg, image/webp" />
                            </label>
                        </div>

                        {/* Preview Uploaded Image */}
                        <div id="poses-previewContainer" className="hidden mt-6 text-center">
                            <p className="font-semibold mb-2 text-gray-200">Gambar yang diunggah:</p>
                            <div className="relative inline-block border-2 border-gray-600 rounded-xl p-2">
                                <img id="poses-imagePreview" src="" alt="Pratinjau Gambar" className="max-h-40 rounded-lg mx-auto" />
                            </div>
                            <p id="poses-fileName" className="text-sm text-gray-400 mt-2"></p>
                        </div>

                        {/* Generate Button */}
                        <div className="mt-8 text-center">
                            <button id="poses-selectPoseBtn" disabled className="bg-cyan-600 text-white font-bold py-3 px-8 rounded-lg hover:bg-cyan-700 transition-all disabled:bg-gray-300 disabled:cursor-not-allowed disabled:text-gray-500 shadow-lg shadow-cyan-600/20">
                                <span className="flex items-center justify-center">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 mr-2 lucide lucide-list-checks" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 16 2 2 4-4" /><path d="m3 12 2 2 4-4" /><path d="M10 6h11" /><path d="M10 12h11" /><path d="M10 18h11" /></svg>
                                    Pilih 6 Pose
                                </span>
                            </button>
                        </div>

                        {/* Results Section */}
                        <div id="poses-resultsContainer" className="hidden mt-10">
                            <h2 className="text-2xl font-bold text-center mb-6 text-gray-100">Hasil Pose Sedang Disiapkan...</h2>
                            <div id="poses-resultsGrid" className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
                                {/* Generated images will be inserted here */}
                            </div>
                        </div>
                    </div>

                    {/* Pose Selection Modal */}
                    <div id="poses-poseModal" className="hidden fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
                        <div className="bg-gray-800 border border-gray-700 rounded-2xl w-full max-w-2xl flex flex-col max-h-[90vh]">
                            <div className="p-6 border-b border-gray-700">
                                <h3 className="text-2xl font-bold text-gray-100">Pilih Hingga 6 Pose</h3>
                                <p className="text-gray-400">Terpilih: <span id="poses-selectionCounter" className="font-bold">0</span>/6</p>
                            </div>
                            <div id="poses-poseListContainer" className="p-6 overflow-y-auto">
                                {/* Pose checkboxes will be inserted here */}
                            </div>
                            <div className="p-6 border-t border-gray-700 flex justify-end gap-4">
                                <button id="poses-cancelModalBtn" className="bg-gray-600 text-gray-200 font-semibold py-2 px-6 rounded-lg hover:bg-gray-500 transition-colors">Batal</button>
                                <button id="poses-generateBtn" disabled className="bg-cyan-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-cyan-700 transition-all disabled:bg-gray-300 disabled:cursor-not-allowed disabled:text-gray-500">
                                    Buat Pose
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* TAB 3 (Was 5): Voice Over */}
                <div id="content-voiceover" className="tab-content hidden">
                    <div className="w-full max-w-2xl bg-gray-800 rounded-xl shadow-2xl p-6 md:p-8 space-y-6 mx-auto">
                        {/* Header */}
                        <div className="text-center">
                            <h1 className="text-2xl md:text-3xl font-bold text-gray-100 flex items-center justify-center">
                                <div className="loader mr-4">
                                    <div className="bar"></div><div className="bar"></div><div className="bar"></div>
                                </div>
                                Generator Voice Over Profesional
                            </h1>
                            <p className="text-gray-400 mt-2">Ubah teks menjadi audio dengan kontrol gaya, pitch, dan volume.</p>
                        </div>

                        {/* Form Input */}
                        <div className="space-y-4">
                            <div>
                                <div className="flex justify-between items-center mb-2"><label htmlFor="vo-text-input" className="block text-sm font-medium text-gray-300">Masukkan Teks di Sini:</label> <div className="flex items-center space-x-2"><button id="vo-copy-text-btn" title="Salin Teks" className="text-gray-500 hover:text-blue-600 transition-colors"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg></button><button id="vo-clear-text-btn" title="Hapus Teks" className="text-gray-500 hover:text-red-600 transition-colors"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button></div></div>
                                <textarea id="vo-text-input" rows="5" className="w-full p-3 border border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow bg-gray-900 text-gray-200 focus:bg-gray-800" placeholder="Contoh: Halo semuanya! Hari ini kita akan membahas penemuan terbaru di dunia sains."></textarea>
                                <div className="text-right text-xs text-gray-400 mt-1" id="vo-char-counter">0 / 5000</div>
                            </div>
                            <div>
                                <div className="flex items-center justify-between mb-2"><label htmlFor="vo-style-input" className="block text-sm font-medium text-gray-300">Kontrol Gaya Bicara (Opsional):</label><button id="vo-open-guidance-btn" className="text-gray-500 hover:text-blue-600 transition-colors flex items-center space-x-1 text-xs" title="Lihat Panduan"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> <span>Panduan</span></button></div>
                                <input type="text" id="vo-style-input" className="w-full p-3 border border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow bg-gray-900 text-gray-200 focus:bg-gray-800" placeholder="Contoh: Ucapkan dengan nada gembira dan bersemangat" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Pilih Suara:</label>
                                <div id="vo-voice-list" className="space-y-2 max-h-48 overflow-y-auto border rounded-lg p-2 bg-gray-900 border-gray-700"></div>
                            </div>
                            {/* Pengaturan Suara */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                                <div>
                                    <div className="flex justify-between items-center mb-2"><label htmlFor="vo-pitch-slider" className="block text-sm font-medium text-gray-300">Pitch Suara:</label><div className="flex items-center space-x-2"><span id="vo-pitch-value" className="text-sm font-mono text-gray-300 bg-gray-700 px-2 py-0.5 rounded">0.0</span><button id="vo-reset-pitch-btn" title="Reset Pitch" className="text-gray-500 hover:text-blue-600 transition-colors"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h5M20 20v-5h-5M4 4l16 16" /></svg></button></div></div>
                                    <input type="range" id="vo-pitch-slider" min="-20" max="20" value="0" step="0.1" className="w-full" />
                                </div>
                                <div>
                                    <div className="flex justify-between items-center mb-2"><label htmlFor="vo-volume-slider" className="block text-sm font-medium text-gray-300">Volume Suara:</label><div className="flex items-center space-x-2"><span id="vo-volume-value" className="text-sm font-mono text-gray-300 bg-gray-700 px-2 py-0.5 rounded">0.0 dB</span><button id="vo-reset-volume-btn" title="Reset Volume" className="text-gray-500 hover:text-blue-600 transition-colors"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h5M20 20v-5h-5M4 4l16 16" /></svg></button></div></div>
                                    <input type="range" id="vo-volume-slider" min="-20" max="20" value="0" step="1" className="w-full" />
                                </div>
                            </div>
                        </div>

                        {/* Tombol Aksi */}
                        <div className="text-center pt-2"><button id="vo-generate-btn" className="btn btn-primary">Buat Voice Over</button></div>

                        {/* Area Hasil */}
                        <div id="vo-result-container" className="hidden space-y-4 pt-4 border-t border-gray-700">
                            <div className="flex items-center justify-center hidden" id="vo-loader-container">
                                <div className="loader">
                                    <div className="bar"></div><div className="bar"></div><div className="bar"></div>
                                </div>
                                <p className="ml-4 text-gray-300 font-medium">Sedang memproses audio...</p>
                            </div>
                            <div id="vo-audio-container" className="hidden text-center space-y-4 p-4"><h3 className="text-lg font-semibold text-gray-200">Hasil Audio:</h3><audio id="vo-audio-player" controls className="w-full rounded-lg"></audio><a id="vo-download-btn" href="#" download="voice-over.wav" className="btn btn-secondary inline-block mt-2">Unduh Audio (.wav)</a></div>
                            <div id="vo-error-message" className="hidden text-center text-red-400 bg-red-900/50 p-3 rounded-lg"></div>
                        </div>
                    </div>

                    {/* Modal */}
                    <div id="vo-guidance-modal" className="hidden fixed inset-0 bg-gray-800 bg-opacity-60 overflow-y-auto h-full w-full flex items-center justify-center p-4 z-50">
                        <div className="relative mx-auto p-6 border w-full max-w-lg shadow-lg rounded-xl bg-gray-800 border-gray-700">
                            <div className="text-center">
                                <div className="flex justify-between items-center mb-4"><h3 className="text-xl leading-6 font-bold text-gray-100">Panduan Gaya Bicara</h3><button id="vo-close-guidance-btn" className="text-gray-500 hover:text-gray-600 transition-colors"><svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg></button></div>
                                <div className="mt-4 text-left text-sm text-gray-300 space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                                    <p className="font-medium text-gray-200">Berikan perintah dalam bahasa alami kepada AI tentang bagaimana cara mengucapkan teks Anda.</p><div><h4 className="font-semibold text-gray-200 mt-4 border-b border-gray-600 pb-1 mb-2">Contoh Berdasarkan Emosi:</h4><ul className="list-disc list-inside space-y-1"><li>Ucapkan dengan gembira dan penuh semangat</li><li>Katakan dengan nada sedih dan pelan</li><li>Bicaralah dengan nada marah dan tegas</li></ul></div><div><h4 className="font-semibold text-gray-200 mt-4 border-b border-gray-600 pb-1 mb-2">Contoh Berdasarkan Nada:</h4><ul className="list-disc list-inside space-y-1"><li>Bicaralah secara formal seperti pembaca berita</li><li>Gunakan gaya kasual seperti sedang mengobrol</li><li>Katakan dengan nada berbisik</li></ul></div><div><h4 className="font-semibold text-gray-200 mt-4 border-b border-gray-600 pb-1 mb-2">Contoh Berdasarkan Peran:</h4><ul className="list-disc list-inside space-y-1"><li>Bertingkahlah seperti narator film dokumenter</li><li>Bicaralah seperti guru yang sedang mengajar</li><li>Ucapkan seperti pengisi suara iklan produk mewah</li></ul></div><div><h4 className="font-semibold text-gray-200 mt-4 border-b border-gray-600 pb-1 mb-2">Tips Pro:</h4><ul className="list-disc list-inside space-y-1"><li><strong className="font-semibold">Jadilah Spesifik:</strong> Semakin deskriptif, hasilnya semakin baik.</li><li><strong className="font-semibold">Eksperimen:</strong> Jangan takut mencoba berbagai kombinasi gaya.</li></ul></div>
                                </div>
                                <div className="mt-6"><button id="vo-understand-btn" className="btn btn-primary w-full">Saya Mengerti</button></div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* NEW TAB: Branding Consultant */}
                <div id="content-branding" className="tab-content hidden">
                    <div className="max-w-4xl mx-auto space-y-8">
                        {/* Input Section */}
                        <div className="card p-8 border-gray-700 bg-gray-800">
                            <h2 className="text-2xl font-bold mb-4 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">🧠 Konsultan Branding AI</h2>
                            <p className="text-gray-400 mb-6">Ceritakan sedikit tentang bisnis Anda, dan AI akan merancang identitas visual dan strategi konten untuk Anda.</p>

                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">Nama Bisnis (Opsional)</label>
                                    <input type="text" id="brand-name-input" className="w-full p-3 bg-gray-900 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500 transition" placeholder="Contoh: Kopi Senja" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">Deskripsi & Target Audience</label>
                                    <textarea id="brand-desc-input" rows="3" className="w-full p-3 bg-gray-900 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500 transition" placeholder="Contoh: Coffee shop untuk mahasiswa yang suka suasana tenang, harga terjangkau, nuansa estetik minimalis."></textarea>
                                </div>
                                <button id="brand-generate-btn" className="w-full btn-primary bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-6 rounded-lg flex items-center justify-center transition-all transform hover:scale-105 shadow-lg">
                                    ✨ Buat Branding Kit
                                </button>
                            </div>
                        </div>

                        {/* Output Section */}
                        <div id="brand-results" className="hidden grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Slogans */}
                            <div className="card p-6 bg-gray-800/50 border-gray-700">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="p-3 bg-blue-900/30 rounded-lg text-blue-400"><i className="fas fa-bullhorn text-xl"></i></div>
                                    <h3 className="text-xl font-semibold text-gray-200">Slogan & Tagline</h3>
                                </div>
                                <ul id="brand-slogans-list" className="space-y-3 text-gray-300"></ul>
                            </div>

                            {/* Visual Identity */}
                            <div className="card p-6 bg-gray-800/50 border-gray-700">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="p-3 bg-pink-900/30 rounded-lg text-pink-400"><i className="fas fa-palette text-xl"></i></div>
                                    <h3 className="text-xl font-semibold text-gray-200">Identitas Visual</h3>
                                </div>
                                <div id="brand-colors-container" className="flex gap-2 mb-4"></div>
                                <p id="brand-visual-style" className="text-sm text-gray-400 italic"></p>
                            </div>

                            {/* Content Strategy */}
                            <div className="card p-6 bg-gray-800/50 border-gray-700 md:col-span-2">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="p-3 bg-green-900/30 rounded-lg text-green-400"><i className="fas fa-hashtag text-xl"></i></div>
                                    <h3 className="text-xl font-semibold text-gray-200">Strategi Konten Media Sosial</h3>
                                </div>
                                <div id="brand-content-strategy" className="grid grid-cols-1 sm:grid-cols-3 gap-4"></div>
                            </div>

                            {/* NEW: Button to Logo Maker */}
                            <div className="card p-6 bg-gray-800/50 border-gray-700 md:col-span-2 flex flex-col sm:flex-row items-center justify-between gap-4">
                                <div>
                                    <h3 className="text-lg font-bold text-gray-200">Ingin Logo untuk Brand ini?</h3>
                                    <p className="text-sm text-gray-400">Gunakan data di atas untuk membuat logo secara instan.</p>
                                </div>
                                <button id="brand-to-logo-btn" className="btn-primary bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-2 px-6 rounded-lg flex items-center gap-2 transition-transform transform hover:scale-105">
                                    <i className="fas fa-paint-brush"></i> Buat Logo Sekarang
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* NEW TAB: Logo Maker AI */}
                <div id="content-logo" className="tab-content hidden">
                    <div className="max-w-4xl mx-auto space-y-8">
                        {/* Input Section */}
                        <div className="card p-8 border-gray-700 bg-gray-800">
                            <h2 className="text-2xl font-bold mb-4 text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-amber-600">🎨 Logo Maker AI</h2>
                            <p className="text-gray-400 mb-6">Buat logo profesional untuk bisnis Anda menggunakan kekuatan Generative AI.</p>

                            <div className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-2">Nama Brand</label>
                                        <input type="text" id="logo-name-input" className="w-full p-3 bg-gray-900 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-yellow-500 transition" placeholder="Contoh: Burger King" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-2">Industri / Jenis Bisnis</label>
                                        <input type="text" id="logo-industry-input" className="w-full p-3 bg-gray-900 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-yellow-500 transition" placeholder="Contoh: Makanan Cepat Saji, Teknologi, Fashion" />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-2">Gaya Desain</label>
                                        <select id="logo-style-input" className="w-full p-3 bg-gray-900 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-yellow-500 transition">
                                            <option value="Minimalis & Modern">Minimalis & Modern</option>
                                            <option value="Vintage & Retro">Vintage & Retro</option>
                                            <option value="Kartun & Maskot">Kartun & Maskot</option>
                                            <option value="Abstrak & Geometris">Abstrak & Geometris</option>
                                            <option value="Elegan & Mewah">Elegan & Mewah</option>
                                            <option value="Hand-drawn & Organik">Hand-drawn & Organik</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-2">Warna Utama (Opsional)</label>
                                        <input type="text" id="logo-color-input" className="w-full p-3 bg-gray-900 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-yellow-500 transition" placeholder="Contoh: Merah & Kuning, Biru Navy" />
                                    </div>
                                </div>

                                <button id="logo-generate-btn" className="w-full btn-primary bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-3 px-6 rounded-lg flex items-center justify-center transition-all transform hover:scale-105 shadow-lg">
                                    ✨ Buat Logo
                                </button>
                            </div>
                        </div>

                        {/* Output Section */}
                        <div id="logo-result-container" className="hidden text-center">
                            <h3 className="text-xl font-bold text-gray-200 mb-4">Hasil Logo Anda</h3>
                            <div className="flex justify-center">
                                <div id="logo-image-wrapper" className="relative group max-w-md w-full bg-white/5 p-2 rounded-xl border border-gray-700">
                                    {/* Image will be injected here */}
                                </div>
                            </div>
                            <p className="text-sm text-gray-500 mt-4 italic" id="logo-prompt-display"></p>
                        </div>
                    </div>
                </div>

                {/* NEW TAB: Video Generator (Veo) */}
                <div id="content-video" className="tab-content hidden">
                    <div className="max-w-4xl mx-auto space-y-8">
                        {/* Input Section */}
                        <div className="card p-8 border-gray-700 bg-gray-800">
                            <h2 className="text-2xl font-bold mb-4 text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-500">🎥 Video Generator AI (Veo)</h2>
                            <p className="text-gray-400 mb-6">Buat video pendek berkualitas tinggi dari teks menggunakan model generatif terbaru.</p>

                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">Deskripsi Video (Prompt)</label>
                                    <textarea id="video-prompt-input" rows="4" className="w-full p-3 bg-gray-900 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500 transition" placeholder="Contoh: A cinematic drone shot of a futuristic city at sunset, neon lights glowing, flying cars moving between skyscrapers, photorealistic, 4k."></textarea>
                                </div>
                                <button id="video-generate-btn" className="w-full btn-primary bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg flex items-center justify-center transition-all transform hover:scale-105 shadow-lg">
                                    ✨ Buat Video
                                </button>
                            </div>
                        </div>

                        {/* Output Section */}
                        <div id="video-result-container" className="hidden text-center">
                            <h3 className="text-xl font-bold text-gray-200 mb-4">Hasil Video Anda</h3>
                            <div className="flex justify-center">
                                <div id="video-player-wrapper" className="relative group max-w-lg w-full bg-white/5 p-2 rounded-xl border border-gray-700">
                                    {/* Video player will be injected here */}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* NEW TAB: Video Script Creator */}
                <div id="content-script" className="tab-content hidden">
                    <div className="max-w-4xl mx-auto space-y-8">
                        {/* Input Section */}
                        <div className="card p-8 border-gray-700 bg-gray-800">
                            <h2 className="text-2xl font-bold mb-4 text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-orange-400">🎬 Kreator Skrip Video AI</h2>
                            <p className="text-gray-400 mb-6">Buat naskah video viral untuk TikTok, Reels, atau YouTube dalam hitungan detik. Kirim langsung ke Voice Over!</p>

                            <div className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-2">Topik / Produk</label>
                                        <input type="text" id="script-topic-input" className="w-full p-3 bg-gray-900 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-rose-500 transition" placeholder="Contoh: Review Skincare Glowing" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-2">Platform & Durasi</label>
                                        <select id="script-platform-input" className="w-full p-3 bg-gray-900 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-rose-500 transition">
                                            <option value="TikTok (15-30 detik)">TikTok / Reels (Pendek & Cepat)</option>
                                            <option value="TikTok (60 detik)">TikTok / Reels (Storytelling)</option>
                                            <option value="YouTube Shorts">YouTube Shorts</option>
                                            <option value="Iklan Promosi">Video Iklan Promosi</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">Gaya Bahasa (Tone)</label>
                                    <div className="flex gap-2 flex-wrap" id="script-tone-options">
                                        <button className="tone-btn bg-gray-700 px-3 py-1 rounded-full text-sm hover:bg-rose-600 transition border border-gray-600" data-value="Lucu & Receh">😂 Lucu & Receh</button>
                                        <button className="tone-btn bg-gray-700 px-3 py-1 rounded-full text-sm hover:bg-rose-600 transition border border-gray-600" data-value="Edukatif & Serius">📚 Edukatif</button>
                                        <button className="tone-btn bg-gray-700 px-3 py-1 rounded-full text-sm hover:bg-rose-600 transition border border-gray-600" data-value="Persuasif (Jualan)">💰 Hard Selling</button>
                                        <button className="tone-btn bg-gray-700 px-3 py-1 rounded-full text-sm hover:bg-rose-600 transition border border-gray-600" data-value="Emosional & Storytelling">🥺 Emosional</button>
                                        <button className="tone-btn bg-gray-700 px-3 py-1 rounded-full text-sm hover:bg-rose-600 transition border border-gray-600" data-value="Mewah & Elegan">✨ Elegan</button>
                                    </div>
                                    <input type="hidden" id="script-tone-input" value="Engaging" />
                                </div>
                                <button id="script-generate-btn" className="w-full btn-primary bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 px-6 rounded-lg flex items-center justify-center transition-all transform hover:scale-105 shadow-lg">
                                    ✨ Buat Skrip Video
                                </button>
                            </div>
                        </div>

                        {/* Output Section */}
                        <div id="script-results" className="hidden animate-fade-in">
                            <div className="card p-6 bg-gray-800 border-gray-700">
                                <div className="flex justify-between items-center mb-6 border-b border-gray-700 pb-4">
                                    <h3 id="script-title-output" className="text-xl font-bold text-gray-200">Judul Skrip</h3>
                                    <button id="script-send-vo-btn" className="btn-secondary bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg flex items-center gap-2 text-sm font-semibold transition-all">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" /></svg>
                                        Kirim ke Voice Over
                                    </button>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr>
                                                <th className="p-3 border-b border-gray-600 text-gray-400 font-medium w-16">Scene</th>
                                                <th className="p-3 border-b border-gray-600 text-gray-400 font-medium w-1/3">Visual (Apa yang terlihat)</th>
                                                <th className="p-3 border-b border-gray-600 text-gray-400 font-medium">Audio (Apa yang diucapkan)</th>
                                            </tr>
                                        </thead>
                                        <tbody id="script-table-body" className="text-sm text-gray-300">
                                            {/* Rows will be injected here */}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* NEW TAB: Business Mentor AI */}
                <div id="content-mentor" className="tab-content hidden">
                    <div className="max-w-4xl mx-auto h-[600px] flex flex-col card bg-gray-800 border-gray-700 overflow-hidden">
                        {/* Chat Header */}
                        <div className="p-4 border-b border-gray-700 bg-gray-900/50 flex justify-between items-center">
                            <div>
                                <h2 className="text-xl font-bold text-emerald-400">🎓 Mentor Bisnis AI</h2>
                                <p className="text-xs text-gray-400">Konsultan pribadi untuk strategi, marketing, dan manajemen.</p>
                            </div>
                            <button id="mentor-clear-btn" className="text-gray-500 hover:text-red-400 transition" title="Hapus Chat">
                                <i className="fas fa-trash-alt"></i>
                            </button>
                        </div>

                        {/* Chat History */}
                        <div id="mentor-chat-history" className="flex-1 overflow-y-auto p-4 space-y-4">
                            {/* Intro Message */}
                            <div className="flex items-start gap-3">
                                <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center flex-shrink-0">
                                    <i className="fas fa-robot text-white text-sm"></i>
                                </div>
                                <div className="bg-gray-700 rounded-lg p-3 max-w-[80%] text-gray-200 text-sm border border-gray-600">
                                    Halo! Saya mentor bisnis pribadi Anda. Saya bisa membantu merancang strategi pemasaran, menyelesaikan masalah operasional, atau sekadar brainstorming ide. Apa yang bisa saya bantu hari ini?
                                </div>
                            </div>
                        </div>

                        {/* Input Area */}
                        <div className="p-4 border-t border-gray-700 bg-gray-900/50">
                            <div className="flex gap-2">
                                <input type="text" id="mentor-input" className="flex-1 p-3 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-emerald-500 transition focus:outline-none" placeholder="Ketik pertanyaan Anda..." data-onkeypress="if(event.key === 'Enter') document.getElementById('mentor-send-btn').click()" />
                                <button id="mentor-send-btn" className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 rounded-lg transition font-bold disabled:opacity-50 disabled:cursor-not-allowed">
                                    <i className="fas fa-paper-plane"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Universal Modal */}
                <div id="universal-modal" className="modal-backdrop">
                    <div className="modal-content">
                        <div className="flex justify-between items-center mb-4">
                            <h3 id="modal-title" className="text-xl font-bold text-gray-100"></h3>
                            <button id="close-modal-btn" className="text-gray-500 hover:text-gray-800">&times;</button>
                        </div>
                        <div id="modal-body">
                            {/* Content will be injected here */}
                        </div>
                    </div>
                </div>
            </div>


        </div>
    );
}
