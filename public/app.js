/**
 * AuraWell — Healthy Lifestyle Awareness Chatbot Controller
 * Manages chat UI, persistence, hydration tracker, guided breathing,
 * light/dark theme, and optional Gemini AI mode with offline KB fallback.
 */

(async function () {
  "use strict";

  const STORAGE_KEYS = {
    MESSAGES: "aurawell_chat_history_v1",
    HYDRATION: "aurawell_hydration_v1",
    THEME: "aurawell_theme_v1",
    MODE: "aurawell_engine_mode_v1"
  };

  const SESSION_KEYS = {
    API_KEY: "aurawell_gemini_api_key"
  };

  const HYDRATION_GOAL = 8;
  const GEMINI_MODEL = "gemini-3-flash-preview";

  // DOM References
  const els = {
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebarBackdrop"),
    openSidebarBtn: document.getElementById("openSidebarBtn"),
    closeSidebarBtn: document.getElementById("closeSidebarBtn"),

    chatLog: document.getElementById("chatLog"),
    chatForm: document.getElementById("chatForm"),
    messageInput: document.getElementById("messageInput"),
    sendBtn: document.getElementById("sendBtn"),
    modeBadge: document.getElementById("modeBadge"),

    hydrationCountLabel: document.getElementById("hydrationCountLabel"),
    hydrationProgressBar: document.getElementById("hydrationProgressBar"),
    hydrationProgressFill: document.getElementById("hydrationProgressFill"),
    addWaterBtn: document.getElementById("addWaterBtn"),
    removeWaterBtn: document.getElementById("removeWaterBtn"),

    dailyTipText: document.getElementById("dailyTipText"),
    nextTipBtn: document.getElementById("nextTipBtn"),
    topicList: document.getElementById("topicList"),

    themeToggleBtn: document.getElementById("themeToggleBtn"),
    exportChatBtn: document.getElementById("exportChatBtn"),
    clearChatBtn: document.getElementById("clearChatBtn"),

    openSettingsBtn: document.getElementById("openSettingsBtn"),
    settingsDialog: document.getElementById("settingsDialog"),
    settingsForm: document.getElementById("settingsForm"),
    apiKeySection: document.getElementById("apiKeySection"),
    geminiApiKeyInput: document.getElementById("geminiApiKeyInput"),

    openBreathingBtn: document.getElementById("openBreathingBtn"),
    breathingDialog: document.getElementById("breathingDialog"),
    breathingOrb: document.getElementById("breathingOrb"),
    breathingPhaseText: document.getElementById("breathingPhaseText"),
    breathingTimerText: document.getElementById("breathingTimerText"),
    startBreathingBtn: document.getElementById("startBreathingBtn"),
    stopBreathingBtn: document.getElementById("stopBreathingBtn"),

    openDisclaimerBtn: document.getElementById("openDisclaimerBtn"),
    disclaimerDialog: document.getElementById("disclaimerDialog")
  };

  // App State
  let messages = [];
  let isGenerating = false;
  let currentTipIndex = 0;
  let engineMode = navigator.onLine ? "gemini" : "offline";

  // Breathing Exercise State
  let breathingInterval = null;
  let breathingRunning = false;

  /* ========================================================================
     Initialization
     ======================================================================== */

  function init() {
    initTheme();
    initHydration();
    initDailyTip();
    initEngineBadge();
    loadMessages();
    bindEvents();
    // Automatic internet connection detection
window.addEventListener("online", () => {
  engineMode = "gemini";
  initEngineBadge();
  console.log("Online mode activated");
});

window.addEventListener("offline", () => {
  engineMode = "offline";
  initEngineBadge();
  console.log("Offline mode activated");
});
  }

  function bindEvents() {
    // Composer submit & keyboard shortcuts
    els.chatForm.addEventListener("submit", handleFormSubmit);
    els.messageInput.addEventListener("input", autoResizeTextarea);
    els.messageInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        els.chatForm.requestSubmit();
      }
    });

    // Sidebar topic quick-prompts
    els.topicList.addEventListener("click", (event) => {
      const btn = event.target.closest(".topic-btn");
      if (!btn) return;
      const prompt = btn.dataset.prompt;
      if (prompt) {
        closeMobileSidebar();
        submitUserMessage(prompt);
      }
    });

    // Mobile drawer
    els.openSidebarBtn.addEventListener("click", openMobileSidebar);
    els.closeSidebarBtn.addEventListener("click", closeMobileSidebar);
    els.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

    // Hydration tracker
    els.addWaterBtn.addEventListener("click", () => updateHydration(1));
    els.removeWaterBtn.addEventListener("click", () => updateHydration(-1));

    // Daily tip shuffle
    els.nextTipBtn.addEventListener("click", showNextTip);

    // Header actions
    els.themeToggleBtn.addEventListener("click", toggleTheme);
    els.exportChatBtn.addEventListener("click", exportChatTranscript);
    els.clearChatBtn.addEventListener("click", clearConversation);

    // Dialog openers
    els.openSettingsBtn.addEventListener("click", openSettingsModal);
    els.openBreathingBtn.addEventListener("click", () => els.breathingDialog.showModal());
    els.openDisclaimerBtn.addEventListener("click", () => els.disclaimerDialog.showModal());

    // Close dialog buttons
    document.querySelectorAll("[data-close-dialog]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dialogId = btn.getAttribute("data-close-dialog");
        const dialog = document.getElementById(dialogId);
        if (dialog) dialog.close();
      });
    });

    // Settings form
els.settingsForm.addEventListener("submit", saveSettings);
    // Breathing controls
    els.startBreathingBtn.addEventListener("click", startBreathingExercise);
    els.stopBreathingBtn.addEventListener("click", resetBreathingExercise);
    els.breathingDialog.addEventListener("close", resetBreathingExercise);

    // Escape closes mobile sidebar
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeMobileSidebar();
      }
    });
  }

  /* ========================================================================
     Theme & Mode
     ======================================================================== */

  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = saved || (prefersDark ? "dark" : "light");
    applyTheme(theme);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    els.themeToggleBtn.textContent = theme === "dark" ? "☀️" : "🌙";
    els.themeToggleBtn.title = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    applyTheme(current === "dark" ? "light" : "dark");
  }


function initEngineBadge() {
  if (navigator.onLine && engineMode === "gemini") {
    els.modeBadge.textContent = "Online: Gemini AI + Wellness Guardrails";
  } else {
    els.modeBadge.textContent = "Offline: Built-in Wellness Guide";
  }
}
  /* ========================================================================
     Hydration Tracker (persisted per local calendar day)
     ======================================================================== */

  function getTodayKey() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }

  function getHydrationState() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEYS.HYDRATION) || "null");
      if (parsed && parsed.date === getTodayKey()) {
        return parsed;
      }
    } catch {
      // Ignore malformed storage
    }
    return { date: getTodayKey(), cups: 0 };
  }

  function initHydration() {
    renderHydration(getHydrationState().cups);
  }

  function updateHydration(delta) {
    const state = getHydrationState();
    state.cups = Math.max(0, Math.min(16, state.cups + delta));
    localStorage.setItem(STORAGE_KEYS.HYDRATION, JSON.stringify(state));
    renderHydration(state.cups);
  }

  function renderHydration(cups) {
    els.hydrationCountLabel.textContent = `${cups} / ${HYDRATION_GOAL} cups`;
    const pct = Math.min(100, Math.round((cups / HYDRATION_GOAL) * 100));
    els.hydrationProgressFill.style.width = `${pct}%`;
    els.hydrationProgressBar.setAttribute("aria-valuenow", String(Math.min(cups, HYDRATION_GOAL)));
  }

  /* ========================================================================
     Daily Tip
     ======================================================================== */

  function initDailyTip() {
    const tips = window.WellnessKB.DAILY_TIPS;
    const dayIndex = new Date().getDate() % tips.length;
    currentTipIndex = dayIndex;
    els.dailyTipText.textContent = tips[currentTipIndex];
  }

  function showNextTip() {
    const tips = window.WellnessKB.DAILY_TIPS;
    currentTipIndex = (currentTipIndex + 1) % tips.length;
    els.dailyTipText.textContent = tips[currentTipIndex];
  }

  /* ========================================================================
     Chat Persistence & Rendering
     ======================================================================== */

  function createWelcomeMessage() {
    const welcome = window.WellnessKB.getResponse("hello");
    return {
      id: generateId(),
      role: "bot",
      timestamp: formatTime(new Date()),
      payload: welcome
    };
  }

  function loadMessages() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.MESSAGES) || "null");
      if (Array.isArray(saved) && saved.length > 0) {
        messages = saved;
      } else {
        messages = [createWelcomeMessage()];
        saveMessages();
      }
    } catch {
      messages = [createWelcomeMessage()];
    }
    renderAllMessages();
  }

  function saveMessages() {
    // Keep last 60 messages to prevent unbounded storage growth
    const trimmed = messages.slice(-60);
    messages = trimmed;
    localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(trimmed));
  }

  function renderAllMessages() {
    els.chatLog.innerHTML = "";
    messages.forEach((msg, idx) => {
      const isLatestBot = msg.role === "bot" && idx === messages.length - 1;
      els.chatLog.appendChild(buildMessageElement(msg, isLatestBot));
    });
    scrollToBottom();
  }

  function appendMessage(msg) {
    messages.push(msg);
    saveMessages();
    renderAllMessages();
  }

  function buildMessageElement(msg, showSuggestions) {
    const row = document.createElement("article");
    row.className = `message-row ${msg.role}`;

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = msg.role === "user" ? "🧑" : "🌿";

    const stack = document.createElement("div");
    stack.className = "message-stack";

    const bubble = document.createElement("div");
    bubble.className = "bubble";

    if (msg.role === "user") {
      const p = document.createElement("p");
      p.textContent = msg.text;
      bubble.appendChild(p);
    } else {
      const payload = msg.payload || {};
      if (payload.isSafetyAlert) {
        bubble.classList.add("safety-alert");
      }

      if (payload.rawMarkdown) {
        bubble.innerHTML = formatMarkdownToSafeHTML(payload.rawMarkdown);
        const note = document.createElement("div");
        note.className = "disclaimer-note";
        note.textContent = "General wellness awareness only — consult a qualified healthcare professional for personal medical advice.";
        bubble.appendChild(note);
      } else {
        if (payload.title) {
          const h3 = document.createElement("h3");
          h3.textContent = payload.title;
          bubble.appendChild(h3);
        }

        if (Array.isArray(payload.sections)) {
          const bodyHtml = formatMarkdownToSafeHTML(payload.sections.join("\n"));
          const contentWrap = document.createElement("div");
          contentWrap.innerHTML = bodyHtml;
          bubble.appendChild(contentWrap);
        }

        if (payload.tip) {
          const tipBox = document.createElement("div");
          tipBox.className = "callout-tip";
          tipBox.innerHTML = `<strong>Try Today:</strong> ${escapeHTML(payload.tip)}`;
          bubble.appendChild(tipBox);
        }

        if (payload.actionButton && payload.actionButton.type === "breathing") {
          const cta = document.createElement("button");
          cta.type = "button";
          cta.className = "inline-action-btn";
          cta.textContent = payload.actionButton.label;
          cta.addEventListener("click", () => els.breathingDialog.showModal());
          bubble.appendChild(cta);
        }

        if (!payload.isSafetyAlert) {
          const note = document.createElement("div");
          note.className = "disclaimer-note";
          note.textContent = "Educational wellness info only — not a medical diagnosis or treatment.";
          bubble.appendChild(note);
        }
      }
    }

    stack.appendChild(bubble);

    // Suggestion chips on the latest bot reply
    if (msg.role === "bot" && showSuggestions && msg.payload && Array.isArray(msg.payload.suggestions) && msg.payload.suggestions.length > 0) {
      const chipRow = document.createElement("div");
      chipRow.className = "chip-row";
      msg.payload.suggestions.forEach((suggestionText) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "chip-btn";
        chip.textContent = suggestionText;
        chip.addEventListener("click", () => submitUserMessage(suggestionText));
        chipRow.appendChild(chip);
      });
      stack.appendChild(chipRow);
    }

    const meta = document.createElement("span");
    meta.className = "msg-meta";
    meta.textContent = msg.timestamp || "";
    stack.appendChild(meta);

    row.appendChild(avatar);
    row.appendChild(stack);
    return row;
  }

  function showTypingIndicator() {
    const row = document.createElement("div");
    row.id = "typingIndicator";
    row.className = "message-row bot";
    row.innerHTML = `
      <div class="avatar" aria-hidden="true">🌿</div>
      <div class="message-stack">
        <div class="bubble" aria-label="AuraWell is typing">
          <div class="typing-dots"><span></span><span></span><span></span></div>
        </div>
      </div>
    `;
    els.chatLog.appendChild(row);
    scrollToBottom();
  }

  function removeTypingIndicator() {
    const indicator = document.getElementById("typingIndicator");
    if (indicator) indicator.remove();
  }

  /* ========================================================================
     Message Submission & Response Engine
     ======================================================================== */

  function handleFormSubmit(event) {
    event.preventDefault();
    const text = els.messageInput.value.trim();
    if (!text || isGenerating) return;
    els.messageInput.value = "";
    autoResizeTextarea();
    submitUserMessage(text);
  }

  async function submitUserMessage(text) {
    if (isGenerating) return;

    isGenerating = true;
    els.sendBtn.disabled = true;

    appendMessage({
      id: generateId(),
      role: "user",
      text,
      timestamp: formatTime(new Date())
    });

    showTypingIndicator();

    try {
      const payload = await generateBotPayload(text);
      removeTypingIndicator();
      appendMessage({
        id: generateId(),
        role: "bot",
        timestamp: formatTime(new Date()),
        payload
      });
    } catch {
      removeTypingIndicator();
      appendMessage({
        id: generateId(),
        role: "bot",
        timestamp: formatTime(new Date()),
        payload: window.WellnessKB.getResponse(text)
      });
    } finally {
      isGenerating = false;
      els.sendBtn.disabled = false;
      els.messageInput.focus();
    }
  }

  async function generateBotPayload(userText) {
    // Always evaluate deterministic safety guardrails first

    // Handle guided breathing requests
    if (/\b(breathing exercise|guided breathing|breathing practice)\b/i.test(userText)) {
      return {
        title: "🌿 Guided Breathing Exercise",
        sections: [
          "Find a comfortable position.",
          "Breathe in gently, without forcing your breath.",
          "Hold comfortably, then breathe out slowly.",
          "Repeat at your own comfortable pace."
        ],
        tip: "Click below to start your guided breathing session.",
        actionButton: {
          type: "breathing",
          label: "Start Breathing Exercise"
        }
      };
    }
    const safety = window.WellnessKB.checkSafetyGuardrails(userText);
    if (safety) {
      await delay(240);
      return safety;
    }

    if (navigator.onLine && engineMode === "gemini") {
      try {
        const replyMarkdown = await fetchGeminiReply(userText);
        return {
          isSafetyAlert: false,
          rawMarkdown: replyMarkdown,
          suggestions: [
            "Give me one small habit I can start today",
            "How does sleep connect to this?",
            "Any balanced nutrition tips related to this?"
          ]
        };
      } catch (err) {
        const fallback = window.WellnessKB.getResponse(userText);
        return {
          ...fallback,
          tip: `${fallback.tip || ""} (Switched to Built-in Wellness Guide because AI mode could not connect: ${err.message})`.trim()
        };
      }
    }

    // Slight natural pause for offline replies
    await delay(260);
    return window.WellnessKB.getResponse(userText);
  }

async function fetchGeminiReply(userText) {
    const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            message: userText
        })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Gemini connection failed");
    }

    if (!data.reply) {
        throw new Error("Empty AI response");
    }

    return data.reply;
  }

  /* ========================================================================
     Settings, Export & Clear
     ======================================================================== */

  function openSettingsModal() {
  engineMode = navigator.onLine ? "gemini" : "offline";
  initEngineBadge();
  els.settingsDialog.showModal();
}

 function saveSettings(event) {
  event.preventDefault();

  engineMode = navigator.onLine ? "gemini" : "offline";

  initEngineBadge();
  els.settingsDialog.close();
}

  function clearConversation() {
    messages = [createWelcomeMessage()];
    saveMessages();
    renderAllMessages();
  }

  function exportChatTranscript() {
    const lines = [
      "# AuraWell — Healthy Lifestyle Awareness Chat Transcript",
      `Exported: ${new Date().toLocaleString()}`,
      ""
    ];

    messages.forEach((m) => {
      if (m.role === "user") {
        lines.push(`## You (${m.timestamp})`);
        lines.push(m.text);
        lines.push("");
      } else {
        lines.push(`## AuraWell (${m.timestamp})`);
        if (m.payload?.rawMarkdown) {
          lines.push(m.payload.rawMarkdown);
        } else {
          if (m.payload?.title) lines.push(`### ${m.payload.title}`);
          if (Array.isArray(m.payload?.sections)) lines.push(...m.payload.sections);
          if (m.payload?.tip) lines.push(`\n> **Try Today:** ${m.payload.tip}`);
        }
        lines.push("");
      }
    });

    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aurawell-wellness-chat-${getTodayKey()}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  /* ========================================================================
     Guided 1-Minute Box Breathing Exercise
     ======================================================================== */

  function startBreathingExercise() {
    if (breathingRunning) return;
    breathingRunning = true;
    els.startBreathingBtn.hidden = true;
    els.stopBreathingBtn.hidden = false;

    const phases = [
      { label: "Inhale", cls: "inhale" },
      { label: "Hold", cls: "hold" },
      { label: "Exhale", cls: "exhale" },
      { label: "Hold", cls: "" }
    ];
    const totalCycles = 4;
    let cycle = 1;
    let phaseIdx = 0;

    function runStep() {
      if (!breathingRunning) return;
      if (cycle > totalCycles) {
        resetBreathingExercise(true);
        return;
      }

      const current = phases[phaseIdx];
      els.breathingOrb.className = `breathing-orb ${current.cls}`.trim();
      els.breathingPhaseText.textContent = current.label;
      els.breathingTimerText.textContent = `Cycle ${cycle} of ${totalCycles}`;

      phaseIdx += 1;
      if (phaseIdx >= phases.length) {
        phaseIdx = 0;
        cycle += 1;
      }
    }

    runStep();
    breathingInterval = setInterval(runStep, 4000);
  }

  function resetBreathingExercise(completed = false) {
    breathingRunning = false;
    if (breathingInterval) {
      clearInterval(breathingInterval);
      breathingInterval = null;
    }
    els.breathingOrb.className = "breathing-orb";
    els.breathingPhaseText.textContent = completed === true ? "Well Done" : "Ready";
    els.breathingTimerText.textContent = completed === true ? "Completed 4 calming cycles" : "Cycle 0 of 4";
    els.startBreathingBtn.hidden = false;
    els.stopBreathingBtn.hidden = true;
  }

  /* ========================================================================
     Mobile Sidebar Helpers & Safe Markdown Formatting
     ======================================================================== */

  function openMobileSidebar() {
    els.sidebar.classList.add("open");
    els.sidebarBackdrop.hidden = false;
  }

  function closeMobileSidebar() {
    els.sidebar.classList.remove("open");
    els.sidebarBackdrop.hidden = true;
  }

  function autoResizeTextarea() {
    els.messageInput.style.height = "auto";
    els.messageInput.style.height = `${Math.min(els.messageInput.scrollHeight, 150)}px`;
  }

  function scrollToBottom() {
    els.chatLog.scrollTop = els.chatLog.scrollHeight;
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatInlineMarkdown(escapedLine) {
    return escapedLine
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/`([^`]+)`/g, "<code>$1</code>");
  }

  function formatMarkdownToSafeHTML(markdown) {
    const lines = escapeHTML(markdown).split(/\r?\n/);
    const htmlParts = [];
    let inUl = false;
    let inOl = false;

    const closeLists = () => {
      if (inUl) {
        htmlParts.push("</ul>");
        inUl = false;
      }
      if (inOl) {
        htmlParts.push("</ol>");
        inOl = false;
      }
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        closeLists();
        continue;
      }

      if (/^#{1,3}\s+/.test(line)) {
        closeLists();
        const headingText = line.replace(/^#{1,3}\s+/, "");
        htmlParts.push(`<h3>${formatInlineMarkdown(headingText)}</h3>`);
      } else if (/^[-*]\s+/.test(line)) {
        if (inOl) {
          htmlParts.push("</ol>");
          inOl = false;
        }
        if (!inUl) {
          htmlParts.push("<ul>");
          inUl = true;
        }
        htmlParts.push(`<li>${formatInlineMarkdown(line.replace(/^[-*]\s+/, ""))}</li>`);
      } else if (/^\d+\.\s+/.test(line)) {
        if (inUl) {
          htmlParts.push("</ul>");
          inUl = false;
        }
        if (!inOl) {
          htmlParts.push("<ol>");
          inOl = true;
        }
        htmlParts.push(`<li>${formatInlineMarkdown(line.replace(/^\d+\.\s+/, ""))}</li>`);
      } else {
        closeLists();
        htmlParts.push(`<p>${formatInlineMarkdown(line)}</p>`);
      }
    }

    closeLists();
    return htmlParts.join("");
  }

  function generateId() {
    return `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function formatTime(date) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // Boot app
  init();
})();

// =====================================
// AuraWell - Daily Wellness Tracker
// =====================================

const sleepInput = document.getElementById("sleepInput");
const stepsInput = document.getElementById("stepsInput");
const exerciseInput = document.getElementById("exerciseInput");
const saveWellnessBtn = document.getElementById("saveWellnessBtn");
const wellnessFeedback = document.getElementById("wellnessFeedback");

// Load today's saved progress
const today = new Date().toISOString().slice(0, 10);
const savedWellness = JSON.parse(
  localStorage.getItem("aurawellDailyTracker") || "{}"
);

if (savedWellness.date === today) {
  sleepInput.value = savedWellness.sleep ?? "";
  stepsInput.value = savedWellness.steps ?? "";
  exerciseInput.value = savedWellness.exercise ?? "";
  wellnessFeedback.textContent = "Your saved progress is loaded! 🌱";
}

// Save daily progress
saveWellnessBtn.addEventListener("click", function () {
  const sleep = Number(sleepInput.value);
  const steps = Number(stepsInput.value);
  const exercise = Number(exerciseInput.value);

  if (
    sleepInput.value === "" ||
    stepsInput.value === "" ||
    exerciseInput.value === "" ||
    !Number.isFinite(sleep) ||
    !Number.isFinite(steps) ||
    !Number.isFinite(exercise) ||
    sleep < 0 || sleep > 24 ||
    steps < 0 ||
    exercise < 0
  ) {
    wellnessFeedback.textContent =
      "Please enter valid values in all three fields.";
    return;
  }

  const wellnessData = {
    date: today,
    sleep: sleep,
    steps: steps,
    exercise: exercise
  };

  localStorage.setItem(
    "aurawellDailyTracker",
    JSON.stringify(wellnessData)
  );

  wellnessFeedback.textContent =
    "Progress saved successfully! 💚 Keep building healthy habits.";
});
