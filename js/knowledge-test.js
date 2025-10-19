// Cherokee Knowledge Test - Quiz Application Logic

class CherokeeKnowledgeTest {
  constructor() {
    this.apiKey = "";
    this.messages = []; // Conversation history for memory
    this.isProcessing = false;
    this.selectedLanguage = "cherokee";
    this.testStarted = false;
    this.questionsAsked = 0;
    this.correctAnswers = 0;

    this.init();
  }

  init() {
    this.loadApiKey();
    this.setupEventListeners();
    this.adjustTextareaHeight();
  }

  loadApiKey() {
    // Read any existing API key from localStorage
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
      this.showError("API key is required to use the test functionality.");
    }
  }

  setupEventListeners() {
    const submitBtn = document.getElementById("submitBtn");
    const answerInput = document.getElementById("answerInput");
    const resetBtn = document.getElementById("resetTest");
    const startTestBtn = document.getElementById("startTest");

    // Start test button
    if (startTestBtn) {
      startTestBtn.addEventListener("click", () => this.startTest());
    }

    // Submit button click
    submitBtn.addEventListener("click", () => this.handleSubmitAnswer());

    // Enter key to submit (Shift+Enter for new line)
    answerInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        this.handleSubmitAnswer();
      }
    });

    // Auto-resize textarea
    answerInput.addEventListener("input", () => {
      this.adjustTextareaHeight();
    });

    // Reset test
    resetBtn.addEventListener("click", () => this.resetTest());
  }

  adjustTextareaHeight() {
    const textarea = document.getElementById("answerInput");
    textarea.style.height = "auto";
    textarea.style.height = Math.min(textarea.scrollHeight, 200) + "px";
  }

  async startTest() {
    if (!this.apiKey) {
      this.promptForApiKey();
      if (!this.apiKey) return;
    }

    this.testStarted = true;
    this.showTest();

    // Add welcome message
    this.addMessage("assistant", "Welcome to the Cherokee Knowledge Test! I will ask you questions to test your understanding of the Cherokee language. Let me start with your first question...");

    // Get first question
    await this.getNextQuestion();
  }

  async getNextQuestion() {
    if (!this.apiKey) {
      this.promptForApiKey();
      if (!this.apiKey) return;
    }

    this.showTypingIndicator();

    try {
      const question = await this.callOpenAI("generate_question");
      this.hideTypingIndicator();
      this.addMessage("assistant", question);
      this.questionsAsked++;
    } catch (error) {
      console.error("Error getting question:", error);
      this.hideTypingIndicator();
      this.handleAPIError(error);
    }
  }

  async handleSubmitAnswer() {
    const answerInput = document.getElementById("answerInput");
    const answer = answerInput.value.trim();

    if (!answer || this.isProcessing) return;

    if (!this.testStarted) {
      this.showError("Please start the test first by clicking 'Start Test'");
      return;
    }

    // Add user answer
    this.addMessage("user", answer);
    answerInput.value = "";
    this.adjustTextareaHeight();

    // Show processing indicator
    this.showTypingIndicator();

    try {
      // Evaluate the answer
      const evaluation = await this.callOpenAI("evaluate_answer", answer);
      this.hideTypingIndicator();

      // Add evaluation response
      this.addMessage("assistant", evaluation);

      // Wait a moment before next question
      setTimeout(async () => {
        this.addMessage("assistant", "Ready for the next question? Here it comes...");
        await this.getNextQuestion();
      }, 2000);

    } catch (error) {
      console.error("Error evaluating answer:", error);
      this.hideTypingIndicator();
      this.handleAPIError(error);
    }
  }

  async callOpenAI(action, userAnswer = null) {
    let userMessage = "";

    if (action === "generate_question") {
      userMessage = "Generate a new question to test my Cherokee language knowledge.";
    } else if (action === "evaluate_answer") {
      userMessage = `My answer: ${userAnswer}`;
    }

    // Add to conversation history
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
        max_tokens: 500,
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

    // Add assistant response to conversation history (for memory)
    this.messages.push({
      role: "assistant",
      content: assistantMessage,
    });

    return assistantMessage;
  }

  getSystemPrompt() {
    return (
      "You are a Cherokee language testing assistant. Your role is to:\n\n" +
      "1. Generate questions to test the user's knowledge of Cherokee language (syllabary, pronunciation, vocabulary, phrases, cultural context)\n" +
      "2. After the user provides an answer, show the correct answer with explanation\n" +
      "3. Remember all previous questions and answers in this conversation to avoid repetition and adapt difficulty\n" +
      "4. Keep questions varied - test syllabary recognition, pronunciation, translation, cultural knowledge, etc.\n" +
      "5. When responding to user answers:\n" +
      "   - DO NOT judge if the answer is correct or incorrect\n" +
      "   - Simply provide the correct answer\n" +
      "   - Give a brief explanation about the correct answer\n" +
      "   - Be encouraging and educational\n\n" +
      "Format for questions: Ask one clear question at a time.\n" +
      "Format for responses: 'The correct answer is: [answer]. [Brief explanation]'\n\n" +
      "Remember: You have memory of all previous questions and answers in this session. " +
      "Use this to track the user's responses and adapt your questions accordingly. " +
      "Don't repeat questions. Vary the difficulty and topics."
    );
  }

  showTest() {
    const welcomeScreen = document.getElementById("welcomeScreen");
    const testContainer = document.getElementById("testContainer");

    if (welcomeScreen) {
      welcomeScreen.style.display = "none";
    }
    if (testContainer) {
      testContainer.classList.add("active");
    }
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

    // Highlight answer explanations with blue theme
    if (content.startsWith("The correct answer is")) {
      messageText.style.backgroundColor = "#e3f2fd";
      messageText.style.borderLeft = "4px solid #2196f3";
      messageText.style.padding = "12px";
      messageText.style.borderRadius = "8px";
    }

    messageContent.appendChild(messageText);
    messageDiv.appendChild(avatar);
    messageDiv.appendChild(messageContent);

    messagesContainer.appendChild(messageDiv);

    // Scroll to bottom
    this.scrollToBottom();
  }

  showTypingIndicator() {
    this.isProcessing = true;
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
    this.isProcessing = false;
    const typingIndicator = document.getElementById("typing-indicator");
    if (typingIndicator) {
      typingIndicator.remove();
    }
  }

  resetTest() {
    const messagesContainer = document.getElementById("messages");
    messagesContainer.innerHTML = "";
    this.messages = [];
    this.testStarted = false;
    this.questionsAsked = 0;
    this.correctAnswers = 0;

    const welcomeScreen = document.getElementById("welcomeScreen");
    const testContainer = document.getElementById("testContainer");

    if (welcomeScreen) {
      welcomeScreen.style.display = "block";
    }
    if (testContainer) {
      testContainer.classList.remove("active");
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

  handleAPIError(error) {
    let errorMessage = "Sorry, I encountered an error. Please try again.";

    if (error.message.includes("401")) {
      errorMessage = "Invalid API key. Please check your OpenAI API key.";
      localStorage.removeItem("openai_api_key");
      this.apiKey = "";
    } else if (error.message.includes("429")) {
      errorMessage = "Rate limit exceeded. Please wait a moment and try again.";
    } else if (error.message.includes("network")) {
      errorMessage = "Network error. Please check your internet connection.";
    }

    this.showError(errorMessage);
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
  new CherokeeKnowledgeTest();
});
