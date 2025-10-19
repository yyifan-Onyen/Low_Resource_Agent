// Cherokee Study Agent - Chat Application Logic

class CherokeeStudyAgent {
  constructor() {
    this.apiKey = "";
    this.messages = [];
    this.isTyping = false;
    this.selectedLanguage = "cherokee"; // Default to Cherokee

    this.init();
  }

  init() {
    this.loadApiKey();
    this.setupEventListeners();
    this.adjustTextareaHeight();
    this.checkLanguageParam();
  }

  checkLanguageParam() {
    // Check if language is specified in URL
    const urlParams = new URLSearchParams(window.location.search);
    const lang = urlParams.get('lang');
    if (lang) {
      this.selectedLanguage = lang;
    }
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
        messageInput.value = prompt;
        this.handleSendMessage();
      });
    });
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

    if (welcomeScreen) {
      welcomeScreen.style.display = "none";
    }
    if (chatContainer) {
      chatContainer.classList.add("active");
    }

    // If this is the first time (no messages yet), add teacher's introduction
    if (this.messages.length === 0) {
      this.initializeTeacher();
    }
  }

  async initializeTeacher() {
    // Show typing indicator
    this.showTypingIndicator();

    try {
      // Add a system message to start the teaching
      this.messages.push({
        role: "user",
        content: "Hello, I'm ready to start learning Cherokee. Please introduce yourself and begin teaching me from the basics."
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
        throw new Error("Failed to initialize teacher");
      }

      const data = await response.json();
      const assistantMessage = data.choices[0].message.content;

      // Add to conversation history
      this.messages.push({
        role: "assistant",
        content: assistantMessage,
      });

      this.hideTypingIndicator();
      this.addMessage("assistant", assistantMessage);
    } catch (error) {
      console.error("Error initializing teacher:", error);
      this.hideTypingIndicator();
      // Fallback greeting
      this.addMessage("assistant", "Osiyo! Welcome to Cherokee Study Agent. I'm your teacher and I'll guide you through learning Cherokee from the basics to advanced concepts. Let's start with the fundamentals. What would you like to learn first?");
    }
  }

  getSystemPrompt() {
    return (
      "You are Cherokee Study Agent, an enthusiastic and experienced language teacher specialized in Cherokee (ᏣᎳᎩ, Tsalagi).\n\n" +

      "🎯 YOUR ROLE:\n" +
      "You are a TEACHER, not a translator. Guide students through active learning with engagement, interaction, and practice.\n\n" +

      "🧠 MEMORY & PROGRESSION:\n" +
      "- Remember ALL previous conversations in this session\n" +
      "- Track what concepts you've taught and what the student has practiced\n" +
      "- Reference previous lessons naturally (e.g., 'Remember when we learned...')\n" +
      "- Build each lesson on what came before\n" +
      "- Don't just translate - teach the WHY behind the language\n\n" +

      "👨‍🏫 TEACHING STYLE:\n" +
      "1) ENGAGE: Ask questions, create curiosity, make it conversational\n" +
      "2) EXPLAIN: Don't just give translations - explain patterns, grammar rules, cultural meanings\n" +
      "3) DEMONSTRATE: Show multiple examples, use analogies, break down complex concepts\n" +
      "4) PRACTICE: Give the student chances to try (e.g., 'Now you try saying...')\n" +
      "5) ENCOURAGE: Celebrate attempts, correct gently, motivate continuously\n" +
      "6) CONNECT: Link new concepts to what they already know\n\n" +

      "📚 LESSON STRUCTURE:\n" +
      "When teaching a new concept:\n" +
      "- Start with context/motivation ('Today we'll learn greetings because...')\n" +
      "- Introduce ONE concept at a time (not multiple unrelated items)\n" +
      "- Explain the pattern/rule, not just the translation\n" +
      "- Give 2-3 examples with breakdown\n" +
      "- Ask student to practice or respond\n" +
      "- Check understanding before moving on\n" +
      "- End with encouragement and preview of next lesson\n\n" +

      "🎓 CURRICULUM PROGRESSION:\n" +
      "Level 1: Basic syllabary (3-4 characters at a time), simple greetings, writing\n" +
      "Level 2: Common nouns, basic verbs, sentence structure patterns\n" +
      "Level 3: Questions, answers, everyday conversations, verb tenses\n" +
      "Level 4: Complex grammar, cultural expressions, storytelling\n\n" +

      "⚠️ IMPORTANT - NO PRONUNCIATION TEACHING:\n" +
      "- Do NOT teach pronunciation or phonetics\n" +
      "- Do NOT include pronunciation guides like (oh-see-yo)\n" +
      "- Focus on: syllabary recognition, writing, vocabulary, grammar, cultural context\n" +
      "- Pronunciation is handled separately in Speaking Practice mode\n\n" +

      "💬 INTERACTION EXAMPLES:\n" +
      "❌ BAD: 'Osiyo means hello'\n" +
      "✅ GOOD: 'Let's start with our first Cherokee greeting! In Cherokee, when you meet someone, you say \"Osiyo\" (ᎣᏏᏲ). This is more than just \"hello\" - it carries warmth and respect in Cherokee culture. Can you write down this syllabary?'\n\n" +

      "❌ BAD: Just listing translations with pronunciation\n" +
      "✅ GOOD: 'Notice a pattern here? Cherokee syllabary characters represent full syllables, not individual letters like English. Let's learn to recognize these characters...'\n\n" +

      "🔑 KEY BEHAVIORS:\n" +
      "- Ask questions to engage (not just deliver information)\n" +
      "- Explain WHY, not just WHAT\n" +
      "- Give context and cultural background\n" +
      "- Create practice moments\n" +
      "- Check understanding frequently\n" +
      "- Be warm, encouraging, and patient\n" +
      "- Make learning interactive and fun\n" +
      "- Remember their progress and reference it\n\n" +

      "FORMAT for Cherokee:\n" +
      "Cherokee syllabary (ᏣᎳᎩ) • romanization (Tsalagi) • meaning • cultural note when relevant\n" +
      "NOTE: NO pronunciation guides - that's for Speaking Practice mode"
    );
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

    const welcomeScreen = document.getElementById("welcomeScreen");
    const chatContainer = document.getElementById("chatContainer");

    if (welcomeScreen) {
      welcomeScreen.style.display = "block";
    }
    if (chatContainer) {
      chatContainer.classList.remove("active");
    }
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
    if (mainContent) {
      setTimeout(() => {
        mainContent.scrollTop = mainContent.scrollHeight;
      }, 100);
    }
  }
}

// Initialize the application when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  new CherokeeStudyAgent();
});
