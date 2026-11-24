// DOM Elements
const languageSelect = document.getElementById('languageSelect');
const symptomsList = document.getElementById('symptomsList');
const analyzeBtn = document.getElementById('analyzeBtn');
const resultsSection = document.getElementById('resultsSection');
const resultsContainer = document.getElementById('resultsContainer');
const voiceInputBtn = document.getElementById('voiceInputBtn');
const voiceBtnText = document.getElementById('voiceBtnText');
const listeningStatus = document.getElementById('listeningStatus');

// New DOM Elements for Medicine Feature
const tabSymptoms = document.getElementById('tabSymptoms');
const tabMedicines = document.getElementById('tabMedicines');
const tabHelp = document.getElementById('tabHelp');
const symptomSection = document.getElementById('symptomSection');
const medicineSection = document.getElementById('medicineSection');
const helpSection = document.getElementById('helpSection');
const medicineSearchInput = document.getElementById('medicineSearchInput');
const medicineSearchBtn = document.getElementById('medicineSearchBtn');
const medicineResults = document.getElementById('medicineResults');
const voiceMedicineBtn = document.getElementById('voiceMedicineBtn');
const medListeningStatus = document.getElementById('medListeningStatus');

// New TTS Elements
const speakResultsBtn = document.getElementById('speakResultsBtn');
const speakBtnIcon = document.getElementById('speakBtnIcon');
const speakBtnText = document.getElementById('speakBtnText');

// State
let currentLanguage = 'en';
let allSymptoms = [];
let voiceRecognition = null;
let currentUtterance = null; // Track current speech

// Icon Mapping for Low Literacy
const symptomIcons = {
    'fever': '🤒',
    'cough': '😷',
    'cold': '🤧',
    'headache': '🤕',
    'bodyache': '💪🤕',
    'sore_throat': '🧣',
    'diarrhea': '🚽',
    'vomiting': '🤮',
    'stomach_pain': '😣',
    'skin_rash': '🦠',
    'fatigue': '😫',
    'difficulty_breathing': '🫁⚠️',
    'chest_pain': '🫀⚡',
    'dizziness': '🌀',
    'loss_appetite': '🍽️🚫',
    'nausea': '🤢',
    'sensitivity_to_light': '☀️🫣'
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    fetchSymptoms();
    setupEventListeners();
    setupVoiceRecognition();
    setupChatListeners(); // New Chat Listeners
    updateUIText();
});

// Chat Listeners
function setupChatListeners() {
    const chatInput = document.getElementById('chatInput');
    const sendBtn = document.getElementById('sendMessageBtn');
    const voiceChatBtn = document.getElementById('voiceChatBtn');

    sendBtn.addEventListener('click', handleUserMessage);

    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleUserMessage();
    });

    if (voiceChatBtn) {
        voiceChatBtn.addEventListener('click', toggleVoiceChat);
    }
}

// Handle User Message
async function handleUserMessage() {
    const chatInput = document.getElementById('chatInput');
    const message = chatInput.value.trim();

    if (!message) return;

    // Add User Message
    addMessageToChat(message, 'user');
    chatInput.value = '';

    // Show typing indicator
    const typingId = showTypingIndicator();

    // AI Logic
    setTimeout(() => {
        removeTypingIndicator(typingId);
        processUserMessage(message);
    }, 1000);
}

// Logic to process text and find symptoms
function processUserMessage(text) {
    const lowerText = text.toLowerCase();
    const foundSymptoms = [];

    // Match keywords against symptom list
    allSymptoms.forEach(symptom => {
        // Check English name
        if (lowerText.includes(symptom.name.toLowerCase())) {
            foundSymptoms.push(symptom);
        }
        // Check translations (approximate)
        if (symptom.translations) {
            Object.values(symptom.translations).forEach(trans => {
                if (trans && lowerText.includes(trans.toLowerCase())) {
                    foundSymptoms.push(symptom);
                }
            });
        }
    });

    // Remove duplicates
    const uniqueSymptoms = [...new Set(foundSymptoms)];

    if (uniqueSymptoms.length > 0) {
        // Determine response based on symptoms found
        const symptomNames = uniqueSymptoms.map(s => s.name).join(', ');
        addMessageToChat(`I noticed you mentioned: ${symptomNames}. Is that correct?`, 'bot');

        // Auto-select in hidden grid and Analyze
        uniqueSymptoms.forEach(s => {
            const checkbox = document.getElementById(s.id);
            if (checkbox) checkbox.checked = true;
        });

        // Trigger analysis
        setTimeout(() => {
            addMessageToChat("I'm analyzing these symptoms for you now...", 'bot');
            analyzeSymptoms(true); // true = from chat
        }, 1000);

    } else {
        addMessageToChat("I didn't catch any specific symptoms in that. Could you describe where it hurts or how you feel differently? (e.g., 'headache', 'fever')", 'bot');
    }
}

function addMessageToChat(text, sender) {
    const chatMessages = document.getElementById('chatMessages');
    const row = document.createElement('div');
    row.className = 'message-row';

    if (sender === 'bot') {
        const avatar = document.createElement('img');
        avatar.src = '/images/robot.png';
        avatar.alt = 'AI Doctor';
        avatar.className = 'chat-avatar';
        row.appendChild(avatar);
    }

    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    messageDiv.textContent = text;

    row.appendChild(messageDiv);
    chatMessages.appendChild(row);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function showTypingIndicator() {
    const chatMessages = document.getElementById('chatMessages');
    const div = document.createElement('div');
    div.className = 'message bot-message loading-dots';
    div.textContent = '...';
    div.id = 'typing-' + Date.now();
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return div.id;
}

function removeTypingIndicator(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
}

function toggleVoiceChat() {
    if (!voiceRecognition) return;

    const btn = document.getElementById('voiceChatBtn');

    if (btn.classList.contains('listening')) {
        voiceRecognition.stop();
        return;
    }

    voiceRecognition.lang = getLangCode();

    voiceRecognition.onstart = () => {
        btn.classList.add('listening');
        btn.style.color = '#FF6B6B';
    };

    voiceRecognition.onend = () => {
        btn.classList.remove('listening');
        btn.style.color = '';
    };

    voiceRecognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        document.getElementById('chatInput').value = transcript;
        handleUserMessage();
    };

    try {
        voiceRecognition.start();
    } catch (e) {
        voiceRecognition.stop();
    }
}

// Event Listeners
function setupEventListeners() {
    languageSelect.addEventListener('change', (e) => {
        currentLanguage = e.target.value;
        stopSpeaking(); // Stop any ongoing speech
        fetchSymptoms(); // Reload symptoms in new language
        updateUIText(); // Update UI labels
        if (resultsSection.classList.contains('hidden') === false) {
            resultsSection.classList.add('hidden');
        }
    });

    analyzeBtn.addEventListener('click', () => analyzeSymptoms(false));

    voiceInputBtn.addEventListener('click', toggleVoiceRecognition);

    // Tab Switching
    tabSymptoms.addEventListener('click', () => switchTab('symptoms'));
    tabMedicines.addEventListener('click', () => switchTab('medicines'));
    if (tabHelp) tabHelp.addEventListener('click', () => switchTab('help'));

    // Medicine Search
    medicineSearchBtn.addEventListener('click', searchMedicine);
    medicineSearchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') searchMedicine();
    });

    // Voice Medicine
    voiceMedicineBtn.addEventListener('click', toggleVoiceMedicine);

    // TTS Button
    if (speakResultsBtn) {
        speakResultsBtn.addEventListener('click', toggleSpeechFromResults);
    }
}

// Fetch Symptoms from API
async function fetchSymptoms() {
    try {
        const response = await fetch(`/api/symptoms?lang=${currentLanguage}`);
        const data = await response.json();
        allSymptoms = data.symptoms;
        renderSymptoms();
    } catch (error) {
        console.error('Error fetching symptoms:', error);
    }
}

// Render Symptom Checkboxes
function renderSymptoms() {
    symptomsList.innerHTML = '';
    allSymptoms.forEach(symptom => {
        const div = document.createElement('div');
        div.className = 'symptom-item';
        const icon = symptomIcons[symptom.id] || '🩺';
        div.innerHTML = `
            <input type="checkbox" id="${symptom.id}" value="${symptom.id}">
            <label for="${symptom.id}">
                <span style="font-size: 1.5rem; margin-right: 8px;">${icon}</span>
                ${symptom.name}
            </label>
            <span class="checkmark"></span>
        `;

        // Toggle visual state on checkbox change
        const checkbox = div.querySelector('input');
        checkbox.addEventListener('change', () => {
            if (checkbox.checked) {
                div.classList.add('selected');
                div.style.borderColor = 'var(--saffron)';
                div.style.backgroundColor = 'rgba(255, 153, 51, 0.1)';
            } else {
                div.classList.remove('selected');
                div.style.borderColor = '';
                div.style.backgroundColor = '';
            }
        });

        // Make entire card clickable (Event Delegation on card)
        div.addEventListener('click', (e) => {
            if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'LABEL') {
                checkbox.checked = !checkbox.checked;
                // Trigger change event manually
                checkbox.dispatchEvent(new Event('change'));
            }
        });

        symptomsList.appendChild(div);
    });
}

// Update UI Text based on Language
async function updateUIText() {
    try {
        const response = await fetch(`/api/translations/${currentLanguage}`);
        const texts = await response.json();
        window.i18n = texts; // Store globally

        // Update static elements
        document.getElementById('appTitle').textContent = texts.appTitle;
        document.getElementById('subtitle').textContent = texts.subtitle;
        document.getElementById('selectLanguageLabel').textContent = texts.selectLanguage;
        document.getElementById('selectSymptomsLabel').textContent = texts.selectSymptoms;
        document.getElementById('analyzeBtnText').textContent = texts.analyzeButton;
        document.getElementById('voiceBtnText').textContent = texts.speakSymptoms;
        document.getElementById('listeningStatus').textContent = texts.listening;
        document.getElementById('voiceInstructions').textContent = texts.voiceInstructions;
        document.getElementById('resultsTitle').textContent = texts.results;
        document.getElementById('disclaimerTitle').textContent = texts.disclaimer;

        // Medicine UI Updates
        document.getElementById('tabSymptoms').textContent = texts.tabSymptoms;
        document.getElementById('tabMedicines').textContent = texts.tabMedicines;
        document.getElementById('medicineSearchTitle').textContent = texts.tabMedicines;
        document.getElementById('medicineSearchInput').placeholder = texts.searchMedicinePlaceholder;
        document.getElementById('searchBtnText').textContent = texts.searchBtn;
        document.getElementById('medListeningStatus').textContent = texts.listening;

        // Help UI Updates
        if (document.getElementById('tabHelp')) {
            document.getElementById('tabHelp').textContent = texts.tabHelp;
            document.getElementById('emergencyTitle').textContent = texts.emergencyTitle;
            document.getElementById('callAmbulanceText').textContent = texts.callAmbulance;
            document.getElementById('nearbyServicesTitle').textContent = texts.nearbyServices;
            // document.getElementById('locationStatus').textContent = texts.findingLocation; 
            document.getElementById('btnPHC').textContent = texts.phc;
            document.getElementById('btnGovtHospital').textContent = texts.govtHospital;
            document.getElementById('btnPrivateClinic').textContent = texts.privateClinic;


        }

        // TTS Button
        if (speakBtnText) speakBtnText.textContent = texts.listen || "Listen";

    } catch (error) {
        console.error('Error fetching translations:', error);
    }
}

// Setup Web Speech API (ASR)
function setupVoiceRecognition() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        voiceRecognition = new SpeechRecognition();
        voiceRecognition.continuous = false;
        voiceRecognition.interimResults = false;
    } else {
        voiceInputBtn.style.display = 'none';
        voiceMedicineBtn.style.display = 'none';
        document.getElementById('voiceInstructions').textContent = "Voice not supported in this browser";
    }
}

function getLangCode() {
    const langMap = {
        'en': 'en-IN',
        'hi': 'hi-IN',
        'ta': 'ta-IN',
        'te': 'te-IN',
        'bn': 'bn-IN',
        'mr': 'mr-IN',
        'kn': 'kn-IN'
    };
    return langMap[currentLanguage] || 'en-US';
}

function toggleVoiceRecognition() {
    if (!voiceRecognition) return;

    voiceRecognition.lang = getLangCode();

    voiceRecognition.onstart = () => {
        voiceInputBtn.classList.add('listening');
        listeningStatus.classList.remove('hidden');
        voiceBtnText.textContent = window.i18n.listening;
    };

    voiceRecognition.onend = () => {
        voiceInputBtn.classList.remove('listening');
        listeningStatus.classList.add('hidden');
        voiceBtnText.textContent = window.i18n.speakSymptoms;
    };

    voiceRecognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript.toLowerCase();
        console.log('Voice Input:', transcript);
        matchVoiceToSymptoms(transcript);
    };

    voiceRecognition.onerror = (event) => {
        console.error('Speech error:', event.error);
        voiceInputBtn.classList.remove('listening');
        listeningStatus.classList.add('hidden');
    };

    try {
        voiceRecognition.start();
    } catch (e) {
        voiceRecognition.stop();
    }
}

function toggleVoiceMedicine() {
    if (!voiceRecognition) return;

    voiceRecognition.lang = getLangCode();

    voiceRecognition.onstart = () => {
        medListeningStatus.classList.remove('hidden');
        voiceMedicineBtn.style.color = '#FF6B6B';
    };

    voiceRecognition.onend = () => {
        medListeningStatus.classList.add('hidden');
        voiceMedicineBtn.style.color = '';
    };

    voiceRecognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        medicineSearchInput.value = transcript;
        searchMedicine();
    };

    try {
        voiceRecognition.start();
    } catch (e) {
        voiceRecognition.stop();
    }
}

// Match voice input to checkboxes
function matchVoiceToSymptoms(transcript) {
    let matched = false;
    allSymptoms.forEach(symptom => {
        if (transcript.includes(symptom.name.toLowerCase())) {
            const checkbox = document.getElementById(symptom.id);
            if (checkbox) {
                checkbox.checked = true;
                matched = true;
                checkbox.parentElement.style.backgroundColor = 'var(--saffron)';
                setTimeout(() => {
                    checkbox.parentElement.style.backgroundColor = '';
                }, 1000);
            }
        }
    });

    if (!matched) {
        alert(window.i18n.noResults || "No matching symptoms found.");
    }
}

// Analyze Symptoms
async function analyzeSymptoms(fromChat = false) {
    const selectedCheckboxes = document.querySelectorAll('#symptomsList input[type="checkbox"]:checked');
    const selectedSymptoms = Array.from(selectedCheckboxes).map(cb => cb.value);

    if (selectedSymptoms.length === 0) {
        if (!fromChat) alert(window.i18n.selectAtLeast);
        return;
    }

    // Only show loading state on button if not from chat
    if (!fromChat) {
        analyzeBtn.classList.add('loading');
        const originalText = document.getElementById('analyzeBtnText').textContent;
        document.getElementById('analyzeBtnText').textContent = "...";
    }

    // Stop speaking if analyzing new
    stopSpeaking();

    try {
        const response = await fetch('/api/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ symptoms: selectedSymptoms, language: currentLanguage })
        });
        const data = await response.json();

        displayResults(data);

        // Show results section
        resultsSection.classList.remove('hidden');

        if (fromChat) {
            resultsSection.scrollIntoView({ behavior: 'smooth' });
            addMessageToChat("I've analyzed your symptoms. Please scroll down to see the results.", 'bot');
        }

    } catch (error) {
        console.error('Analysis error:', error);
        if (!fromChat) alert('Error analyzing symptoms.');
        else addMessageToChat("I had trouble analyzing that. Please try selecting symptoms manually.", 'bot');
    } finally {
        if (!fromChat) {
            analyzeBtn.classList.remove('loading');
            document.getElementById('analyzeBtnText').textContent = window.i18n.analyzeButton; // Reset text
        }
    }
}

function displayResults(data) {
    resultsSection.classList.remove('hidden');
    resultsContainer.innerHTML = '';
    resultsSection.scrollIntoView({ behavior: 'smooth' });
    document.getElementById('disclaimerText').textContent = data.disclaimer;

    if (data.matches.length === 0) {
        resultsContainer.innerHTML = `<p class="no-results">${window.i18n.noResults}</p>`;
        return;
    }

    data.matches.forEach(match => {
        const card = document.createElement('div');
        card.className = 'disease-card';
        // Add speech text data attribute for easy access
        const speechText = `${match.name}. ${match.description}. ${window.i18n.recommendations}: ${match.recommendations}`;
        card.dataset.speech = speechText;

        const severityClass = `severity-${match.severity}`;
        const severityText = window.i18n[match.severity] || match.severity;

        // Add severity icon
        let severityIcon = 'ℹ️';
        if (match.severity === 'high') severityIcon = '🚨';
        else if (match.severity === 'medium') severityIcon = '⚠️';

        card.innerHTML = `
            <div class="disease-header">
                <div class="disease-name">${severityIcon} ${match.name}</div>
                <div class="disease-badges">
                    <span class="badge confidence-badge">${match.confidence}% ${window.i18n.confidence}</span>
                    <span class="badge severity-badge ${severityClass}">${severityText}</span>
                </div>
            </div>
            <div class="disease-content">
                <div><p>${match.description}</p></div>
                <div><h4>${window.i18n.recommendations}</h4><p>${match.recommendations}</p></div>
                <div class="doctor-alert"><h4>${window.i18n.whenToSeeDoctor}</h4><p>${match.seeDoctor}</p></div>
            </div>
        `;
        resultsContainer.appendChild(card);
    });
}

// Medicine Feature Logic
function switchTab(tab) {
    stopSpeaking(); // Stop speech on tab switch

    if (tab === 'symptoms') {
        tabSymptoms.classList.add('active');
        tabMedicines.classList.remove('active');
        if (tabHelp) tabHelp.classList.remove('active');

        symptomSection.classList.remove('hidden');
        medicineSection.classList.add('hidden');
        if (helpSection) helpSection.classList.add('hidden');

    } else if (tab === 'medicines') {
        tabMedicines.classList.add('active');
        tabSymptoms.classList.remove('active');
        if (tabHelp) tabHelp.classList.remove('active');

        medicineSection.classList.remove('hidden');
        symptomSection.classList.add('hidden');
        if (helpSection) helpSection.classList.add('hidden');

    } else if (tab === 'help') {
        if (tabHelp) tabHelp.classList.add('active');
        tabSymptoms.classList.remove('active');
        tabMedicines.classList.remove('active');

        if (helpSection) helpSection.classList.remove('hidden');
        symptomSection.classList.add('hidden');
        medicineSection.classList.add('hidden');
    }
}

async function searchMedicine() {
    const query = medicineSearchInput.value.trim();
    if (!query) return;

    stopSpeaking();

    const originalBtnContent = medicineSearchBtn.innerHTML;
    medicineSearchBtn.innerHTML = '...';

    try {
        const response = await fetch(`/api/medicines?q=${encodeURIComponent(query)}&lang=${currentLanguage}`);
        const medicines = await response.json();
        renderMedicines(medicines);
    } catch (error) {
        console.error('Error searching medicines:', error);
    } finally {
        medicineSearchBtn.innerHTML = originalBtnContent;
    }
}

function renderMedicines(medicines) {
    if (medicines.length === 0) {
        medicineResults.innerHTML = `<p class="no-results">${window.i18n.noResults}</p>`;
        return;
    }

    medicineResults.innerHTML = medicines.map(med => `
        <div class="medicine-card">
            <h3>${med.name}</h3>
            <p style="margin-bottom: 1rem; color: #666;">${med.usage}</p>
            
            <div class="med-info-grid">
                <div class="med-info-item">
                    <h4>💊 ${window.i18n.dosage}</h4>
                    <p class="med-text">${med.dosage}</p>
                </div>
                <div class="med-info-item">
                    <h4>⚠️ ${window.i18n.sideEffects}</h4>
                    <p class="med-text">${med.sideEffects}</p>
                </div>
            </div>
            
            <div class="med-alerts">
                <div class="med-alert alert-warning">
                    <span class="alert-icon">🤰</span>
                    <div>
                        <strong>${window.i18n.pregnancySafety}</strong>
                        <p>${med.warnings.pregnancy}</p>
                    </div>
                </div>
                <div class="med-alert alert-danger">
                    <span class="alert-icon">☠️</span>
                    <div>
                        <strong>${window.i18n.overdoseWarning}</strong>
                        <p>${med.warnings.overdose}</p>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

// Help / Geolocation Logic
window.findNearby = function (type) {
    const status = document.getElementById('locationStatus');
    const resultContainer = document.getElementById('locationResultContainer');

    status.textContent = window.i18n.findingLocation || "Locating...";

    if (!navigator.geolocation) {
        status.textContent = "Geolocation is not supported by your browser";
        return;
    }

    navigator.geolocation.getCurrentPosition((position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        status.textContent = window.i18n.locationFound || "Location found";

        let query = 'hospital';
        if (type === 'phc') query = 'primary health center';
        else if (type === 'hospital') query = 'government hospital';
        else if (type === 'clinic') query = 'private clinic';

        // Construct Google Maps URL
        const mapUrl = `https://www.google.com/maps/search/${query}/@${lat},${lng},14z`;

        resultContainer.classList.remove('hidden');
        resultContainer.innerHTML = `
            <div style="text-align: center; margin-top: 1rem;">
                <p><strong>${window.i18n.nearbyServices || "Nearby Services"} (${query})</strong></p>
                <a href="${mapUrl}" target="_blank" class="map-link-btn">
                    📍 ${window.i18n.viewOnMap || "View on Google Maps"}
                </a>
            </div>
        `;

    }, (error) => {
        status.textContent = "Unable to retrieve your location. Check permissions.";
        console.error(error);
    });
};

/* --- Voice Output (TTS) Logic --- */

// availableVoices and currentUtterance are already declared at the top of the file
// let availableVoices = []; // REMOVED
// let currentUtterance = null; // REMOVED

function loadVoices() {
    // Some browsers return voices immediately, others asynchronously
    availableVoices = window.speechSynthesis.getVoices();
    console.log("Initial voices:", availableVoices.length);

    // Always set up the listener in case they change or load later
    window.speechSynthesis.onvoiceschanged = () => {
        availableVoices = window.speechSynthesis.getVoices();
        console.log("Voices updated:", availableVoices.length);
    };
}

// Initial load
if ('speechSynthesis' in window) {
    loadVoices();
}

function toggleSpeechFromResults() {
    if (window.speechSynthesis.speaking) {
        stopSpeaking();
    } else {
        speakVisibleResults();
    }
}

function stopSpeaking() {
    if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
    }
    if (speakResultsBtn) {
        speakResultsBtn.classList.remove('speaking');
        speakBtnIcon.textContent = '🔊';
        speakBtnText.textContent = window.i18n.listen || 'Listen';
    }
}

function speakVisibleResults() {
    // Gather text from results
    const cards = document.querySelectorAll('.disease-card');
    if (cards.length === 0) return;

    let fullText = "";

    // Intro text
    fullText += (window.i18n.possibleConditions || "Possible Conditions") + ". ";

    cards.forEach(card => {
        if (card.dataset.speech) {
            fullText += card.dataset.speech + ". ";
        }
    });

    if (!fullText.trim()) {
        alert("No text found to speak.");
        return;
    }

    speakText(fullText);
}

function speakText(text) {
    if (!('speechSynthesis' in window)) {
        alert("Text-to-speech not supported.");
        return;
    }

    // Cancel any previous
    window.speechSynthesis.cancel();

    // Use global variable to prevent garbage collection!
    currentUtterance = new SpeechSynthesisUtterance(text);

    // Ensure voices are loaded
    if (availableVoices.length === 0) {
        availableVoices = window.speechSynthesis.getVoices();
    }

    const targetLang = getLangCode(); // e.g., 'hi-IN'
    currentUtterance.lang = targetLang;

    // Voice Selection Strategy
    let bestVoice = null;

    // 1. Exact match
    bestVoice = availableVoices.find(v => v.lang === targetLang);

    // 2. Partial match on language code (e.g., 'hi' matches 'hi-IN')
    if (!bestVoice) {
        const shortLang = targetLang.split('-')[0];
        bestVoice = availableVoices.find(v => v.lang.startsWith(shortLang));
    }

    // 3. Match by name (e.g., "Hindi")
    if (!bestVoice) {
        const langNames = {
            'hi': 'Hindi', 'ta': 'Tamil', 'te': 'Telugu', 'bn': 'Bengali',
            'mr': 'Marathi', 'kn': 'Kannada', 'en': 'English'
        };
        const shortLang = targetLang.split('-')[0];
        const langName = langNames[shortLang];
        if (langName) {
            bestVoice = availableVoices.find(v => v.name.includes(langName));
        }
    }

    if (bestVoice) {
        currentUtterance.voice = bestVoice;
    } else {
        console.warn("No specific voice found. Using system default.");
        // We do NOT stop here; we let it try the default voice.
    }

    currentUtterance.rate = 0.9;

    currentUtterance.onstart = () => {
        if (speakResultsBtn) {
            speakResultsBtn.classList.add('speaking');
            speakBtnIcon.textContent = '⏹️';
            speakBtnText.textContent = window.i18n.stopSpeaking || 'Stop';
        }
    };

    currentUtterance.onend = () => {
        stopSpeaking();
    };

    currentUtterance.onerror = (e) => {
        console.error("TTS Error:", e);
        stopSpeaking();
        if (e.error !== 'interrupted' && e.error !== 'canceled') {
            // alert("Voice error: " + e.error); // Optional: alert user if needed
        }
    };

    window.speechSynthesis.speak(currentUtterance);
}
