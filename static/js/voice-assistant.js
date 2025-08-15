class VoiceAssistant {
    constructor() {
        this.isListening = false;
        this.isSpeaking = false;
        this.isPaused = false;
        this.recognition = null;
        this.synthesis = window.speechSynthesis;
        this.currentUtterance = null;
        this.speechMonitor = null;
        
        // Enhanced speech state management
        this.speechState = {
            isActive: false,
            isPaused: false,
            currentText: '',
            startTime: null,
            progress: 0,
            hasStarted: false
        };
        
        this.initializeElements();
        this.initializeSpeechRecognition();
        this.bindEvents();
        this.updateStatus('idle');
        this.detectBrowser();
    }

    initializeElements() {
        // Chat elements
        this.chatMessages = document.getElementById('chatMessages');
        this.textInput = document.getElementById('textInput');
        this.sendButton = document.getElementById('sendButton');
        this.voiceButton = document.getElementById('voiceButton');
        this.voiceIcon = document.getElementById('voiceIcon');
        
        // Control elements
        this.modelSelect = document.getElementById('modelSelect');
        this.autoSpeak = document.getElementById('autoSpeak');
        this.clearButton = document.getElementById('clearButton');
        
        // Speech control elements (inline with progress only)
        this.speechControlsInline = document.getElementById('speechControlsInline');
        this.pauseButton = document.getElementById('pauseButton2');
        this.resumeButton = document.getElementById('resumeButton2');
        this.stopButton = document.getElementById('stopButton2');
        
        // Progress elements
        this.speechProgressBar = document.getElementById('speechProgressBar');
        this.speechProgress = document.getElementById('speechProgress');
        this.speechProgressText = document.getElementById('speechProgressText');
        
        // Status and feedback elements
        this.statusIndicator = document.getElementById('statusIndicator');
        this.statusText = document.getElementById('statusText');
        this.errorAlert = document.getElementById('errorAlert');
        this.errorMessage = document.getElementById('errorMessage');
        this.loadingOverlay = document.getElementById('loadingOverlay');
    }

    detectBrowser() {
        const userAgent = navigator.userAgent;
        this.browserInfo = {
            isChrome: /Chrome/.test(userAgent) && /Google Inc/.test(navigator.vendor),
            isFirefox: /Firefox/.test(userAgent),
            isSafari: /Safari/.test(userAgent) && /Apple Computer/.test(navigator.vendor),
            isEdge: /Edg/.test(userAgent)
        };
        console.log('Browser detected:', this.browserInfo);
    }

    initializeSpeechRecognition() {
        if ('webkitSpeechRecognition' in window) {
            this.recognition = new webkitSpeechRecognition();
        } else if ('SpeechRecognition' in window) {
            this.recognition = new SpeechRecognition();
        } else {
            this.showError('Speech recognition is not supported in this browser.');
            return;
        }

        this.recognition.continuous = false;
        this.recognition.interimResults = false;
        this.recognition.lang = 'en-US';

        this.recognition.onstart = () => {
            console.log('Speech recognition started');
            this.isListening = true;
            this.updateVoiceButton();
            this.updateStatus('listening');
        };

        this.recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            console.log('Speech recognized:', transcript);
            this.processUserInput(transcript, 'voice');
        };

        this.recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            this.isListening = false;
            this.updateVoiceButton();
            this.updateStatus('idle');
            this.showError(`Speech recognition error: ${event.error}`);
        };

        this.recognition.onend = () => {
            console.log('Speech recognition ended');
            this.isListening = false;
            this.updateVoiceButton();
            if (!this.isSpeaking) {
                this.updateStatus('idle');
            }
        };
    }

    bindEvents() {
        // Text input events
        this.sendButton.addEventListener('click', () => this.sendTextMessage());
        this.textInput.addEventListener('input', () => this.handleTextInput());
        
        // Voice control events
        this.voiceButton.addEventListener('click', () => this.toggleListening());
        
        // Speech control events (inline buttons only)
        this.pauseButton.addEventListener('click', () => this.pauseSpeech());
        this.resumeButton.addEventListener('click', () => this.resumeSpeech());
        this.stopButton.addEventListener('click', () => this.stopSpeech());
        
        this.clearButton.addEventListener('click', () => this.clearConversation());
        
        // Global speech synthesis events
        this.synthesis.addEventListener('voiceschanged', () => {
            console.log('Speech voices loaded');
        });
    }

    handleTextInput() {
        // Always show send button - don't hide it
        const hasText = this.textInput.value.trim().length > 0;
        this.sendButton.disabled = !hasText;
        this.sendButton.style.opacity = hasText ? '1' : '0.5';
    }

    sendTextMessage() {
        const text = this.textInput.value.trim();
        if (text && !this.sendButton.disabled) {
            this.processUserInput(text, 'text');
            this.textInput.value = '';
            this.sendButton.disabled = true;
            this.sendButton.style.opacity = '0.5';
        }
    }

    toggleListening() {
        if (this.isListening) {
            this.recognition.stop();
        } else {
            // Stop any current speech before listening
            if (this.isSpeaking) {
                this.stopSpeech();
            }
            this.textInput.blur(); // Remove focus from text input
            this.recognition.start();
        }
    }

    async processUserInput(text, inputType) {
        this.updateStatus('processing');
        this.showLoading(true);
        this.addMessage(text, 'user', inputType);
        
        try {
            const endpoint = '/api/process-text'; // Use same endpoint for both
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    text: text,
                    model: this.modelSelect.value
                }),
            });

            const data = await response.json();
            
            this.showLoading(false);
            
            if (data.success) {
                this.addMessage(data.response, 'ai', data.model_used);
                
                if (this.autoSpeak.checked) {
                    this.speakText(data.response);
                } else {
                    this.updateStatus('idle');
                }
            } else {
                this.showError(data.error);
                this.updateStatus('idle');
            }
        } catch (error) {
            console.error('API Error:', error);
            this.showLoading(false);
            this.showError('Failed to connect to the server. Please check your connection and try again.');
            this.updateStatus('idle');
        } finally {
            // Re-enable send button after processing
            setTimeout(() => {
                this.sendButton.disabled = false;
                this.sendButton.style.opacity = '1';
            }, 1000);
        }
    }

    speakText(text) {
        console.log('Starting speech synthesis for:', text.substring(0, 50) + '...');
        
        // Comprehensive cleanup before starting new speech
        this.stopSpeech();
        
        // Wait a moment for cleanup to complete
        setTimeout(() => {
            this.initializeSpeech(text);
        }, 100);
    }

    initializeSpeech(text) {
        // Reset speech state
        this.speechState = {
            isActive: true,
            isPaused: false,
            currentText: text,
            startTime: Date.now(),
            progress: 0,
            hasStarted: false
        };
        
        // Create new utterance
        this.currentUtterance = new SpeechSynthesisUtterance(text);
        this.configureSpeechSettings();
        this.setupSpeechEventHandlers();
        
        // Start monitoring before speaking
        this.startSpeechMonitoring();
        
        // Start speech synthesis
        this.synthesis.speak(this.currentUtterance);
        
        // Update UI state immediately
        this.isSpeaking = true;
        this.isPaused = false;
        this.updateStatus('speaking');
        this.updateSpeechControls();
        this.showSpeechProgress(true);
        
        console.log('Speech synthesis started');
    }

    configureSpeechSettings() {
        this.currentUtterance.rate = 0.9;
        this.currentUtterance.pitch = 1.0;
        this.currentUtterance.volume = 1.0;
        
        // Select optimal voice
        const voices = this.synthesis.getVoices();
        if (voices.length > 0) {
            const preferredVoice = voices.find(voice => 
                voice.lang.startsWith('en') && 
                (voice.name.includes('Natural') || voice.name.includes('Premium') || voice.default)
            ) || voices[0];
            
            if (preferredVoice) {
                this.currentUtterance.voice = preferredVoice;
                console.log('Using voice:', preferredVoice.name);
            }
        }
    }

    setupSpeechEventHandlers() {
        this.currentUtterance.onstart = () => {
            console.log('Speech synthesis onstart event');
            this.speechState.hasStarted = true;
            this.speechState.isActive = true;
            this.speechState.isPaused = false;
            this.speechState.startTime = Date.now();
            this.isSpeaking = true;
            this.isPaused = false;
            this.updateStatus('speaking');
            this.updateSpeechControls();
            this.updateVoiceButton();
        };

        this.currentUtterance.onend = () => {
            console.log('Speech synthesis onend event');
            this.handleSpeechEnd();
        };

        this.currentUtterance.onerror = (event) => {
            console.error('Speech synthesis error:', event.error);
            this.handleSpeechEnd();
            this.showError('Speech synthesis error: ' + event.error);
        };

        this.currentUtterance.onpause = () => {
            console.log('Speech synthesis onpause event');
            this.speechState.isPaused = true;
            this.isPaused = true;
            this.updateStatus('paused');
            this.updateSpeechControls();
        };

        this.currentUtterance.onresume = () => {
            console.log('Speech synthesis onresume event');
            this.speechState.isPaused = false;
            this.isPaused = false;
            this.updateStatus('speaking');
            this.updateSpeechControls();
        };

        this.currentUtterance.onboundary = (event) => {
            if (this.speechState.isActive && this.speechState.currentText) {
                const progress = Math.min((event.charIndex / this.speechState.currentText.length) * 100, 100);
                this.speechState.progress = progress;
                this.updateSpeechProgressBar();
            }
        };
    }

    handleSpeechEnd() {
        console.log('Handling speech end');
        this.speechState.isActive = false;
        this.speechState.isPaused = false;
        this.isSpeaking = false;
        this.isPaused = false;
        this.currentUtterance = null;
        this.updateStatus('idle');
        this.updateSpeechControls();
        this.updateVoiceButton();
        this.showSpeechProgress(false);
        this.stopSpeechMonitoring();
    }

    pauseSpeech() {
        console.log('Pause speech requested');
        
        if (this.isSpeaking && !this.isPaused && this.synthesis.speaking) {
            try {
                this.synthesis.pause();
                
                // Force state update if native pause event doesn't fire
                setTimeout(() => {
                    if (this.synthesis.paused || !this.synthesis.speaking) {
                        this.speechState.isPaused = true;
                        this.isPaused = true;
                        this.updateStatus('paused');
                        this.updateSpeechControls();
                        console.log('Speech paused successfully');
                    }
                }, 100);
                
            } catch (error) {
                console.error('Error pausing speech:', error);
                this.showError('Unable to pause speech');
            }
        }
    }

    resumeSpeech() {
        console.log('Resume speech requested');
        
        if (this.isSpeaking && this.isPaused) {
            try {
                // Method 1: Try native resume
                if (this.synthesis.paused) {
                    this.synthesis.resume();
                    
                    // Check if resume worked
                    setTimeout(() => {
                        if (!this.synthesis.paused && this.synthesis.speaking) {
                            this.speechState.isPaused = false;
                            this.isPaused = false;
                            this.updateStatus('speaking');
                            this.updateSpeechControls();
                            console.log('Speech resumed successfully');
                        } else {
                            // Method 2: Fallback to restart
                            console.log('Native resume failed, restarting speech');
                            this.restartSpeech();
                        }
                    }, 100);
                } else {
                    // Method 3: Direct restart if not actually paused
                    console.log('Speech not paused, restarting');
                    this.restartSpeech();
                }
                
            } catch (error) {
                console.error('Error resuming speech:', error);
                this.restartSpeech();
            }
        }
    }

    restartSpeech() {
        if (this.speechState.currentText) {
            console.log('Restarting speech from beginning');
            const textToSpeak = this.speechState.currentText;
            this.stopSpeech();
            setTimeout(() => {
                this.speakText(textToSpeak);
            }, 200);
        }
    }

    stopSpeech() {
        console.log('Stop speech requested');
        
        // Cancel all speech synthesis
        this.synthesis.cancel();
        
        // Clean up state
        this.handleSpeechEnd();
        
        // Force UI update
        setTimeout(() => {
            this.updateSpeechControls();
            this.updateVoiceButton();
        }, 50);
    }

    startSpeechMonitoring() {
        this.stopSpeechMonitoring();
        
        this.speechMonitor = setInterval(() => {
            this.monitorSpeechState();
        }, 200);
    }

    stopSpeechMonitoring() {
        if (this.speechMonitor) {
            clearInterval(this.speechMonitor);
            this.speechMonitor = null;
        }
    }

    monitorSpeechState() {
        if (!this.speechState.isActive) return;
        
        const synthesisSpeaking = this.synthesis.speaking;
        const synthesisPaused = this.synthesis.paused;
        const synthesisPending = this.synthesis.pending;
        
        // Update progress based on time elapsed
        if (!synthesisPaused && synthesisSpeaking && this.speechState.startTime) {
            const elapsed = Date.now() - this.speechState.startTime;
            const estimatedDuration = Math.max(this.speechState.currentText.length * 60, 1000);
            const timeProgress = Math.min((elapsed / estimatedDuration) * 100, 95);
            
            if (this.speechState.progress < timeProgress) {
                this.speechState.progress = timeProgress;
                this.updateSpeechProgressBar();
            }
        }
        
        // Detect unexpected speech end
        if (this.speechState.hasStarted && 
            this.speechState.isActive && 
            !synthesisSpeaking && 
            !synthesisPaused && 
            !synthesisPending) {
            
            console.log('Speech monitor detected unexpected end');
            this.handleSpeechEnd();
        }
        
        // Sync UI state with actual synthesis state
        this.syncSpeechState();
    }

    syncSpeechState() {
        const synthesisSpeaking = this.synthesis.speaking;
        const synthesisPaused = this.synthesis.paused;
        
        // Sync pause state
        if (synthesisPaused && !this.isPaused) {
            this.isPaused = true;
            this.speechState.isPaused = true;
            this.updateStatus('paused');
            this.updateSpeechControls();
        } else if (!synthesisPaused && this.isPaused && synthesisSpeaking) {
            this.isPaused = false;
            this.speechState.isPaused = false;
            this.updateStatus('speaking');
            this.updateSpeechControls();
        }
    }

    updateSpeechControls() {
        const speaking = this.isSpeaking;
        const paused = this.isPaused;
        
        // Update button states (inline buttons only)
        this.pauseButton.disabled = !speaking || paused;
        this.resumeButton.disabled = !speaking || !paused;
        this.stopButton.disabled = !speaking;
        
        console.log('Speech controls updated:', { speaking, paused });
    }

    updateVoiceButton() {
        this.voiceButton.classList.toggle('listening', this.isListening);
        this.voiceButton.classList.toggle('speaking', this.isSpeaking);
        
        if (this.isListening) {
            this.voiceIcon.className = 'fas fa-stop';
            this.voiceButton.title = 'Stop listening';
        } else {
            this.voiceIcon.className = 'fas fa-microphone';
            this.voiceButton.title = 'Start voice input';
        }
    }

    updateSpeechProgressBar() {
        if (this.speechProgress) {
            this.speechProgress.style.width = this.speechState.progress + '%';
        }
        
        if (this.speechProgressText) {
            if (this.speechState.isPaused) {
                this.speechProgressText.textContent = 'Paused';
            } else {
                this.speechProgressText.textContent = 'Speaking... ' + Math.round(this.speechState.progress) + '%';
            }
        }
    }

    showSpeechProgress(show) {
        if (this.speechProgressBar) {
            this.speechProgressBar.style.display = show ? 'block' : 'none';
            if (show) {
                this.speechState.progress = 0;
                this.updateSpeechProgressBar();
            }
        }
    }

    updateStatus(status) {
        const statusMap = {
            idle: { class: 'status-idle', text: 'Ready' },
            listening: { class: 'status-listening', text: 'Listening...' },
            processing: { class: 'status-processing', text: 'Processing...' },
            speaking: { class: 'status-speaking', text: 'Speaking' },
            paused: { class: 'status-paused', text: 'Paused' }
        };
        
        const statusInfo = statusMap[status] || statusMap.idle;
        
        this.statusIndicator.className = `status-indicator ${statusInfo.class}`;
        this.statusText.textContent = statusInfo.text;
        
        console.log('Status updated to:', status);
    }

    addMessage(text, type, meta = null) {
        // Remove welcome message if present
        const welcomeMessage = this.chatMessages.querySelector('.welcome-message');
        if (welcomeMessage) {
            welcomeMessage.remove();
        }

        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}-message`;
        
        let content = `<div class="message-content">${text}</div>`;
        
        if (meta) {
            content += `<div class="message-meta">`;
            if (type === 'ai') {
                content += `<span class="model-badge"><i class="fas fa-robot me-1"></i>${meta.charAt(0).toUpperCase() + meta.slice(1)}</span>`;
            } else if (type === 'user') {
                const icon = meta === 'voice' ? 'fa-microphone' : 'fa-keyboard';
                content += `<i class="fas ${icon} me-1"></i>${meta === 'voice' ? 'Voice' : 'Text'}`;
            }
            content += `</div>`;
        }
        
        messageDiv.innerHTML = content;
        this.chatMessages.appendChild(messageDiv);
        
        // Scroll to bottom
        this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
    }

    clearConversation() {
        this.stopSpeech();
        this.chatMessages.innerHTML = `
            <div class="welcome-message text-center py-5">
                <i class="fas fa-robot fa-4x text-primary mb-3"></i>
                <h3>Welcome to AI Assistant</h3>
                <p class="text-muted">Ask me anything using text or voice!</p>
            </div>`;
    }

    showError(message) {
        this.errorMessage.textContent = message;
        this.errorAlert.style.display = 'block';
        
        // Auto-hide after 5 seconds
        setTimeout(() => {
            this.errorAlert.style.display = 'none';
        }, 5000);
        
        console.error('Error:', message);
    }

    showLoading(show) {
        this.loadingOverlay.style.display = show ? 'flex' : 'none';
    }
}

// Global function for Enter key handling
function handleEnterKey(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        if (window.voiceAssistant) {
            window.voiceAssistant.sendTextMessage();
        }
    }
}

// Initialize the voice assistant when the page loads
document.addEventListener('DOMContentLoaded', function() {
    console.log('Initializing Voice Assistant...');
    window.voiceAssistant = new VoiceAssistant();
    console.log('Voice Assistant initialized successfully');
});