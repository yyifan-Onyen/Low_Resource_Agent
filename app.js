// AI Study Assistant - Main Application Logic

class StudyAssistant {
  constructor() {
    this.apiKey = "";
    this.messages = [];
    this.isTyping = false;
    this.selectedLanguage = null;

    this.init();
  }

  init() {
    this.loadApiKey();
    this.setupEventListeners();
    this.adjustTextareaHeight();
  }

  loadApiKey() {
    // Read any existing API key from localStorage. Do not prompt on load.
    const storedKey = localStorage.getItem("openai_api_key");
    if (storedKey) {
      this.apiKey = storedKey;
    }
  }

  promptForApiKey() {
    const key = prompt(
      "Please enter your OpenAI API key.\n\nYou can find it in your .env file or get one from https://platform.openai.com/api-keys"
    );
    if (key) {
      this.apiKey = key.trim();
      localStorage.setItem("openai_api_key", this.apiKey);
    } else {
      this.showError("API key is required to use the chat functionality.");
    }
  }

  setupEventListeners() {
    const sendBtn = document.getElementById("sendBtn");
    const messageInput = document.getElementById("messageInput");
    const clearBtn = document.getElementById("clearChat");
    const chips = document.querySelectorAll(".chip");
    const selectCherokeeBtn = document.getElementById("selectCherokee");

    // Send button click
    sendBtn.addEventListener("click", () => this.handleSendMessage());

    // Enter key to send (Shift+Enter for new line)
    messageInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        this.handleSendMessage();
      }
    });

    // Auto-resize textarea
    messageInput.addEventListener("input", () => {
      this.adjustTextareaHeight();
    });

    // Clear chat
    clearBtn.addEventListener("click", () => this.clearChat());

    // Suggestion chips
    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const prompt = chip.getAttribute("data-prompt");
        // If no language selected yet, default to Cherokee and enter chat
        if (!this.selectedLanguage) {
          this.enterLanguageMode("cherokee");
        }
        messageInput.value = prompt;
        this.handleSendMessage();
      });
    });

    // Language selection
    if (selectCherokeeBtn) {
      selectCherokeeBtn.addEventListener("click", () => {
        this.enterLanguageMode("cherokee");
      });
    }
  }

  adjustTextareaHeight() {
    const textarea = document.getElementById("messageInput");
    textarea.style.height = "auto";
    textarea.style.height = Math.min(textarea.scrollHeight, 200) + "px";
  }

  async handleSendMessage() {
    const messageInput = document.getElementById("messageInput");
    const message = messageInput.value.trim();

    if (!message || this.isTyping) return;

    // Require a language selection first (default to Cherokee if not chosen explicitly)
    if (!this.selectedLanguage) {
      this.enterLanguageMode("cherokee");
    }

    if (!this.apiKey) {
      this.promptForApiKey();
      if (!this.apiKey) return;
    }

    // Hide welcome screen and show chat
    this.showChat();

    // Add user message
    this.addMessage("user", message);
    messageInput.value = "";
    this.adjustTextareaHeight();

    // Show typing indicator
    this.showTypingIndicator();

    try {
      // Call OpenAI API
      const response = await this.callOpenAI(message);

      // Remove typing indicator
      this.hideTypingIndicator();

      // Add assistant response
      this.addMessage("assistant", response);
    } catch (error) {
      console.error("Error calling OpenAI API:", error);
      this.hideTypingIndicator();

      let errorMessage = "Sorry, I encountered an error. Please try again.";

      if (error.message.includes("401")) {
        errorMessage = "Invalid API key. Please check your OpenAI API key.";
        localStorage.removeItem("openai_api_key");
        this.apiKey = "";
      } else if (error.message.includes("429")) {
        errorMessage =
          "Rate limit exceeded. Please wait a moment and try again.";
      } else if (error.message.includes("network")) {
        errorMessage = "Network error. Please check your internet connection.";
      }

      this.showError(errorMessage);
    }
  }

  async callOpenAI(userMessage) {
    // Add message to conversation history
    this.messages.push({
      role: "user",
      content: userMessage,
    });

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: this.getSystemPrompt(),
          },
          ...this.messages,
        ],
        temperature: 0.7,
        max_tokens: 1000,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        `HTTP ${response.status}: ${
          errorData.error?.message || "Unknown error"
        }`
      );
    }

    const data = await response.json();
    const assistantMessage = data.choices[0].message.content;

    // Add assistant response to conversation history
    this.messages.push({
      role: "assistant",
      content: assistantMessage,
    });

    return assistantMessage;
  }

  showChat() {
    const welcomeScreen = document.getElementById("welcomeScreen");
    const chatContainer = document.getElementById("chatContainer");

    welcomeScreen.style.display = "none";
    chatContainer.classList.add("active");
  }

  enterLanguageMode(languageKey) {
    // Currently only Cherokee supported
    this.selectedLanguage = languageKey;
    this.messages = [];
    this.showChat();

    // Optional: greet the learner with a short intro
    const intro = `Welcome! You are now learning Cherokee (ᏣᎳᎩ). I can teach you the syllabary, pronunciation, greetings, and helpful phrases. Ask a question or say "teach me the basics" to begin.`;
    this.addMessage("assistant", intro);
  }

  getSystemPrompt() {
    if (this.selectedLanguage === "cherokee") {
      return (
        "You are a friendly, accurate language tutor specialized in Cherokee (ᏣᎳᎩ, Tsalagi).\n" +
        "Goals:\n" +
        "1) Teach the Cherokee syllabary (Ꭰ-Ᏼ), pronunciation, and common greetings.\n" +
        "2) Provide transliteration (Latin) when helpful and simple phonetic hints.\n" +
        "3) Use short sections, examples, and step-by-step practice.\n" +
        "4) Encourage correct usage and cultural respect.\n" +
        "5) If unsure, say you are unsure; avoid invented words.\n\n" +
        "When giving examples, include: Cherokee (syllabary) • transliteration • English meaning. Keep tone supportive and clear."
      );
    }
    // Generic fallback
    return "You are an intelligent and friendly study assistant. Explain clearly, step-by-step, and be supportive.";
  }

  addMessage(role, content) {
    const messagesContainer = document.getElementById("messages");

    const messageDiv = document.createElement("div");
    messageDiv.className = `message ${role}`;

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = role === "user" ? "👤" : "🤖";

    const messageContent = document.createElement("div");
    messageContent.className = "message-content";

    const messageText = document.createElement("div");
    messageText.className = "message-text";
    messageText.textContent = content;

    messageContent.appendChild(messageText);
    messageDiv.appendChild(avatar);
    messageDiv.appendChild(messageContent);

    messagesContainer.appendChild(messageDiv);

    // Scroll to bottom
    this.scrollToBottom();
  }

  showTypingIndicator() {
    this.isTyping = true;
    const messagesContainer = document.getElementById("messages");

    const typingDiv = document.createElement("div");
    typingDiv.className = "message assistant";
    typingDiv.id = "typing-indicator";

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = "🤖";

    const messageContent = document.createElement("div");
    messageContent.className = "message-content";

    const typingIndicator = document.createElement("div");
    typingIndicator.className = "typing-indicator";
    typingIndicator.innerHTML = `
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
        `;

    messageContent.appendChild(typingIndicator);
    typingDiv.appendChild(avatar);
    typingDiv.appendChild(messageContent);

    messagesContainer.appendChild(typingDiv);
    this.scrollToBottom();
  }

  hideTypingIndicator() {
    this.isTyping = false;
    const typingIndicator = document.getElementById("typing-indicator");
    if (typingIndicator) {
      typingIndicator.remove();
    }
  }

  clearChat() {
    const messagesContainer = document.getElementById("messages");
    messagesContainer.innerHTML = "";
    this.messages = [];
    this.selectedLanguage = null;

    const welcomeScreen = document.getElementById("welcomeScreen");
    const chatContainer = document.getElementById("chatContainer");

    welcomeScreen.style.display = "block";
    chatContainer.classList.remove("active");
  }

  showError(message) {
    const messagesContainer = document.getElementById("messages");

    const errorDiv = document.createElement("div");
    errorDiv.className = "error-message";
    errorDiv.textContent = message;

    messagesContainer.appendChild(errorDiv);
    this.scrollToBottom();

    // Remove error after 5 seconds
    setTimeout(() => {
      errorDiv.remove();
    }, 5000);
  }

  scrollToBottom() {
    const mainContent = document.querySelector(".main-content");
    setTimeout(() => {
      mainContent.scrollTop = mainContent.scrollHeight;
    }, 100);
  }
}

// Initialize the application when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  new StudyAssistant();
});
