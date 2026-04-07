import { t } from './i18n.js';

export class VoiceAssistant {
  constructor(appInstance) {
    this.app = appInstance;
    this.modal = document.getElementById('voice-modal');
    this.closeBtn = document.getElementById('voice-close');
    this.bindEvents();
  }

  bindEvents() {
    this.closeBtn.addEventListener('click', () => this.hideModal());
  }

  showModal() {
    this.modal.classList.add('open');
  }

  hideModal() {
    this.modal.classList.remove('open');
  }

  // General Navigation Voice Command
  listenForNavigation() {
    this.showModal();
    
    // Simulate Speech Recognition delay
    setTimeout(() => {
      this.hideModal();
      
      // We will mock the recognition result for the prototype.
      // In reality, this would use SpeechRecognition API.
      const mockCommands = [
        "I need 2 workers for my field",
        "mujhe tractor chahiye",
        "show me government schemes"
      ];
      const randomCommand = mockCommands[Math.floor(Math.random() * mockCommands.length)];
      
      this.app.showToast(`Heard: "${randomCommand}"`);
      
      this.analyzeNavigationCommand(randomCommand.toLowerCase());
      
    }, 2500); // 2.5s simulation
  }

  analyzeNavigationCommand(text) {
    this.app.showToast(t('toast_voice_nav'), 'success');
    setTimeout(() => {
      if (text.includes('worker') || text.includes('mazdoor') || text.includes('kaam') || text.includes('logo')) {
        this.app.navigate('workers');
      } else if (text.includes('tractor') || text.includes('equipment') || text.includes('machine')) {
        this.app.navigate('equipment');
      } else if (text.includes('scheme') || text.includes('yojana') || text.includes('government')) {
        this.app.navigate('schemes');
      } else {
        // Default to workers if unclear
        this.app.navigate('workers');
      }
    }, 1000);
  }

  // Profile Form Voice Command
  listenForProfile() {
    const analysisBox = document.getElementById('voice-analysis-box');
    const extractBox = document.getElementById('voice-extracted-data');
    const statusText = document.getElementById('voice-transcription-status');
    const jsonPre = document.getElementById('extracted-json');
    
    analysisBox.classList.remove('hidden');
    extractBox.classList.add('hidden');
    statusText.innerText = t('listening');

    // Simulate listening period
    setTimeout(() => {
      statusText.innerText = "Analyzing speech using NLP...";
      
      // Simulate extraction
      setTimeout(() => {
        statusText.innerText = "Profile Successfully Extracted!";
        const extractedProfile = {
          farmerName: "Ram Kishan",
          landSize: "5 Acres",
          primaryCrops: ["Wheat", "Mustard"],
          location: "Delhi Rural"
        };
        
        jsonPre.innerText = JSON.stringify(extractedProfile, null, 2);
        extractBox.classList.remove('hidden');
        
        // Save to global state
        this.app.userProfile = extractedProfile;
      }, 1500);
    }, 3000);
  }
}
