// Cherokee Speaking Practice - Pronunciation Learning

class SpeakingPractice {
  constructor() {
    this.currentWordIndex = 0;
    this.wordsLearned = 0;

    // Cherokee vocabulary database with pronunciation
    this.vocabulary = [
      { cherokee: "ᎣᏏᏲ", romanization: "Osiyo", meaning: "Hello", pronunciation: "oh see yo" },
      { cherokee: "ᏩᏙ", romanization: "Wado", meaning: "Thank you", pronunciation: "wah doh" },
      { cherokee: "ᎾᎯ", romanization: "Nahi", meaning: "Goodbye", pronunciation: "nah hee" },
      { cherokee: "ᎧᎨᏂ", romanization: "Kogeni", meaning: "How are you?", pronunciation: "koh geh nee" },
      { cherokee: "ᏦᏬᏱ", romanization: "Gvgeyui", meaning: "I am well", pronunciation: "guh gay yoo ee" },
      { cherokee: "ᎠᎹ", romanization: "Ama", meaning: "Water", pronunciation: "ah mah" },
      { cherokee: "ᎠᎬᎾ", romanization: "Agena", meaning: "Moon", pronunciation: "ah geh nah" },
      { cherokee: "ᏅᏓ", romanization: "Nvda", meaning: "Sun", pronunciation: "nuh dah" },
      { cherokee: "ᎠᏩᎭ", romanization: "Awaha", meaning: "Eagle", pronunciation: "ah wah hah" },
      { cherokee: "ᎠᎴ", romanization: "Ale", meaning: "And", pronunciation: "ah leh" },
      { cherokee: "ᎠᏥᎸ", romanization: "Atsila", meaning: "Fire", pronunciation: "ah tsee lah" },
      { cherokee: "ᎤᏍᏗ", romanization: "Usti", meaning: "Baby", pronunciation: "oo stee" },
      { cherokee: "ᎦᏚ", romanization: "Gadu", meaning: "Bread", pronunciation: "gah doo" },
      { cherokee: "ᎠᏴ", romanization: "Aya", meaning: "Me", pronunciation: "ah yah" },
      { cherokee: "ᏂᎯ", romanization: "Nihi", meaning: "You", pronunciation: "nee hee" }
    ];

    this.init();
  }

  init() {
    this.setupEventListeners();
    this.displayCurrentWord();
  }

  setupEventListeners() {
    const listenBtn = document.getElementById("listenBtn");
    const nextBtn = document.getElementById("nextBtn");

    listenBtn.addEventListener("click", () => this.playPronunciation());
    nextBtn.addEventListener("click", () => this.nextWord());
  }

  displayCurrentWord() {
    const word = this.vocabulary[this.currentWordIndex];
    document.getElementById("cherokeeWord").textContent = word.cherokee;
    document.getElementById("romanization").textContent = word.romanization;
    document.getElementById("meaning").textContent = word.meaning;
  }

  playPronunciation() {
    const currentWord = this.vocabulary[this.currentWordIndex];

    // Update status
    this.updateStatus("listening", "Playing pronunciation...");
    this.showFeedback(
      `🔊 Listening to: ${currentWord.romanization}\n` +
      `Pronunciation: ${currentWord.pronunciation}\n` +
      `Meaning: ${currentWord.meaning}`
    );

    // Use Web Speech API for text-to-speech
    const utterance = new SpeechSynthesisUtterance(currentWord.pronunciation);
    utterance.rate = 0.7; // Slower for learning
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    utterance.lang = 'en-US';

    utterance.onend = () => {
      this.updateStatus("waiting", "Ready to practice");
      this.showFeedback(
        `✅ You heard: ${currentWord.romanization}\n` +
        `Try repeating it out loud, then click "Next Word" to continue!`
      );

      // Mark as learned
      if (!this.vocabulary[this.currentWordIndex].learned) {
        this.vocabulary[this.currentWordIndex].learned = true;
        this.wordsLearned++;
        this.updateProgress();
      }
    };

    utterance.onerror = (event) => {
      console.error("Speech synthesis error:", event);
      this.updateStatus("waiting", "Ready to practice");
      this.showFeedback(
        `⚠️ Could not play audio. Your browser may not support text-to-speech.\n` +
        `Pronunciation guide: ${currentWord.pronunciation}`
      );
    };

    // Cancel any ongoing speech and start new one
    speechSynthesis.cancel();
    speechSynthesis.speak(utterance);
  }

  nextWord() {
    this.currentWordIndex = (this.currentWordIndex + 1) % this.vocabulary.length;
    this.displayCurrentWord();
    this.showFeedback(
      "New word! Click 'Play Pronunciation' to hear how to say it."
    );
    this.updateStatus("waiting", "Ready to practice");
  }

  showFeedback(message) {
    const feedbackText = document.getElementById("feedbackText");
    feedbackText.textContent = message;
    feedbackText.style.whiteSpace = "pre-line"; // Allow line breaks
  }

  updateStatus(type, message) {
    const statusIndicator = document.getElementById("statusIndicator");
    statusIndicator.className = `status-indicator status-${type}`;
    statusIndicator.textContent = message;
  }

  updateProgress() {
    document.getElementById("wordsCount").textContent = `Words learned: ${this.wordsLearned}`;
  }
}

// Initialize when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  new SpeakingPractice();
});
