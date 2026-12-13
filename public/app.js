/**
 * AuraWell — Antigravity / ChatGPT-Style Healthy Lifestyle AI Assistant
 * Supports multi-conversation sidebar history, welcome starter cards,
 * collapsible sidebar, copy-to-clipboard, hydration tracker, guided breathing,
 * light/dark theme, and optional Gemini AI mode with offline KB fallback.
 */

(function () {
  "use strict";

  const STORAGE_KEYS = {
    THREADS: "aurawell_threads_v2",
    ACTIVE_THREAD: "aurawell_active_thread_v2",
    HYDRATION: "aurawell_hydration_v1",
    THEME: "aurawell_theme_v2",
    MODE: "aurawell_engine_mode_v1"
  };

  const SESSION_KEYS = {
    API_KEY: "aurawell_gemini_api_key"
  };

  const HYDRATION_GOAL = 8;
  const GEMINI_MODEL = "gemini-3-flash-preview";

  const els = {
    appLayout: document.getElementById("appLayout"),
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebarBackdrop"),
    openSidebarBtn: document.getElementById("openSidebarBtn"),
    closeSidebarBtn: document.getElementById("closeSidebarBtn"),
    newChatBtn: document.getElementById("newChatBtn"),
    chatHistoryList: document.getElementById("chatHistoryList"),
    topicList: document.getElementById("topicList"),

    welcomeState: document.getElementById("welcomeState"),
    starterGrid: document.getElementById("starterGrid"),
    chatScrollArea: document.getElementById("chatScrollArea"),
    chatLog: document.getElementById("chatLog"),

    chatForm: document.getElementById("chatForm"),
    messageInput: document.getElementById("messageInput"),
    sendBtn: document.getElementById("sendBtn"),
    composerBreathingBtn: document.getElementById("composerBreathingBtn"),
    composerTipBtn: document.getElementById("composerTipBtn"),

    modeBadge: document.getElementById("modeBadge"),
    themeToggleBtn: document.getElementById("themeToggleBtn"),
    exportChatBtn: document.getElementById("exportChatBtn"),

    hydrationCountLabel: document.getElementById("hydrationCountLabel"),
    hydrationProgressBar: document.getElementById("hydrationProgressBar"),
    hydrationProgressFill: document.getElementById("hydrationProgressFill"),
    addWaterBtn: document.getElementById("addWaterBtn"),
    removeWaterBtn: document.getElementById("removeWaterBtn"),

    dailyTipText: document.getElementById("dailyTipText"),
    nextTipBtn: document.getElementById("nextTipBtn"),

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

  let threads = [];
  let activeThreadId = null;
  let isGenerating = false;
  let currentTipIndex = 0;
  let engineMode = localStorage.getItem(STORAGE_KEYS.MODE) || "offline";

  let breathingInterval = null;
  let breathingRunning = false;

  /* ========================================================================
     Initialization
     ======================================================================== */

  function init() {
    initTheme();
    initResponsiveSidebar();
    initHydration();
    initDailyTip();
    initEngineBadge();
    loadThreads();
    bindEvents();
  }

  function bindEvents() {
    // New Chat & Sidebar Toggle
    els.newChatBtn.addEventListener("click", startNewChat);
    els.openSidebarBtn.addEventListener("click", () => setSidebarOpen(true));
    els.closeSidebarBtn.addEventListener("click", () => setSidebarOpen(false));
    els.sidebarBackdrop.addEventListener("click", () => setSidebarOpen(false));

    // Composer
    els.chatForm.addEventListener("submit", handleFormSubmit);
    els.messageInput.addEventListener("input", autoResizeTextarea);
    els.messageInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        els.chatForm.requestSubmit();
      }
    });

    // Starter Cards & Sidebar Topics
    els.starterGrid.addEventListener("click", (event) => {
      const card = event.target.closest(".starter-card");
      if (card && card.dataset.prompt) {
        submitUserMessage(card.dataset.prompt);
      }
    });

    els.topicList.addEventListener("click", (event) => {
      const item = event.target.closest(".topic-item");
      if (item && item.dataset.prompt) {
        if (isMobileViewport()) setSidebarOpen(false);
        submitUserMessage(item.dataset.prompt);
      }
    });

    // Composer quick chips
    els.composerBreathingBtn.addEventListener("click", () => els.breathingDialog.showModal());
    els.composerTipBtn.addEventListener("click", () => {
      submitUserMessage("Share a practical healthy morning or evening routine I can build");
    });

    // Hydration tracker
    els.addWaterBtn.addEventListener("click", () => updateHydration(1));
    els.removeWaterBtn.addEventListener("click", () => updateHydration(-1));

    // Daily tip
    els.nextTipBtn.addEventListener("click", showNextTip);

    // Header actions
    els.themeToggleBtn.addEventListener("click", toggleTheme);
    els.exportChatBtn.addEventListener("click", exportActiveChat);

    // Modals
    els.openSettingsBtn.addEventListener("click", openSettingsModal);
    els.openBreathingBtn.addEventListener("click", () => {
      if (isMobileViewport()) setSidebarOpen(false);
      els.breathingDialog.showModal();
    });
    els.openDisclaimerBtn.addEventListener("click", () => {
      if (isMobileViewport()) setSidebarOpen(false);
      els.disclaimerDialog.showModal();
    });

    document.querySelectorAll("[data-close-dialog]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dialog = document.getElementById(btn.getAttribute("data-close-dialog"));
        if (dialog) dialog.close();
      });
    });

    [els.settingsDialog, els.breathingDialog, els.disclaimerDialog].forEach((dialog) => {
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close();
      });
    });

    // Settings Form
    els.settingsForm.addEventListener("change", (event) => {
      if (event.target.name === "engineMode") {
        els.apiKeySection.hidden = event.target.value !== "gemini";
      }
    });
    els.settingsForm.addEventListener("submit", saveSettings);

    // Breathing Controls
    els.startBreathingBtn.addEventListener("click", startBreathingExercise);
    els.stopBreathingBtn.addEventListener("click", resetBreathingExercise);
    els.breathingDialog.addEventListener("close", resetBreathingExercise);
  }

  /* ========================================================================
     Sidebar Collapse & Responsive State
     ======================================================================== */

  function isMobileViewport() {
    return window.innerWidth <= 820;
  }

  function initResponsiveSidebar() {
    setSidebarOpen(!isMobileViewport());
  }

  function setSidebarOpen(open) {
    els.appLayout.classList.toggle("sidebar-collapsed", !open);
    els.sidebarBackdrop.hidden = !(open && isMobileViewport());
  }

  /* ========================================================================
     Theme & Mode
     ======================================================================== */

  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME) || "dark";
    applyTheme(saved);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    els.themeToggleBtn.textContent = theme === "dark" ? "☀️" : "🌙";
    els.themeToggleBtn.title = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") || "dark";
    applyTheme(current === "dark" ? "light" : "dark");
  }

  function initEngineBadge() {
    const hasKey = Boolean(sessionStorage.getItem(SESSION_KEYS.API_KEY));
    if (engineMode === "gemini" && hasKey) {
      els.modeBadge.textContent = "Gemini AI";
    } else {
      if (engineMode === "gemini" && !hasKey) {
        engineMode = "offline";
      }
      els.modeBadge.textContent = "Wellness Guide";
    }
  }

  /* ========================================================================
     Hydration Tracker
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
    els.hydrationCountLabel.textContent = `${cups} / ${HYDRATION_GOAL}`;
    const pct = Math.min(100, Math.round((cups / HYDRATION_GOAL) * 100));
    els.hydrationProgressFill.style.width = `${pct}%`;
    els.hydrationProgressBar.setAttribute("aria-valuenow", String(Math.min(cups, HYDRATION_GOAL)));
  }

  /* ========================================================================
     Daily Tip
     ======================================================================== */

  function initDailyTip() {
    const tips = window.WellnessKB.DAILY_TIPS;
    currentTipIndex = new Date().getDate() % tips.length;
    els.dailyTipText.textContent = tips[currentTipIndex];
  }

  function showNextTip() {
    const tips = window.WellnessKB.DAILY_TIPS;
    currentTipIndex = (currentTipIndex + 1) % tips.length;
    els.dailyTipText.textContent = tips[currentTipIndex];
  }

  /* ========================================================================
     Multi-Conversation Thread Management
     ======================================================================== */

  function createEmptyThread() {
    return {
      id: `chat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: "New wellness chat",
      messages: []
    };
  }

  function loadThreads() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.THREADS) || "null");
      if (Array.isArray(saved) && saved.length > 0) {
        threads = saved;
      } else {
        threads = [createEmptyThread()];
      }
    } catch {
      threads = [createEmptyThread()];
    }

    const savedActive = localStorage.getItem(STORAGE_KEYS.ACTIVE_THREAD);
    activeThreadId = threads.some((t) => t.id === savedActive) ? savedActive : threads[0].id;
    saveThreads();
    renderHistorySidebar();
    renderActiveThread();
  }

  function saveThreads() {
    threads = threads.slice(0, 20);
    localStorage.setItem(STORAGE_KEYS.THREADS, JSON.stringify(threads));
    localStorage.setItem(STORAGE_KEYS.ACTIVE_THREAD, activeThreadId);
  }

  function getActiveThread() {
    return threads.find((t) => t.id === activeThreadId) || threads[0];
  }

  function startNewChat() {
    const current = getActiveThread();
    // Reuse current thread if it is already empty
    if (current && current.messages.length === 0) {
      if (isMobileViewport()) setSidebarOpen(false);
      els.messageInput.focus();
      return;
    }

    const fresh = createEmptyThread();
    threads.unshift(fresh);
    activeThreadId = fresh.id;
    saveThreads();
    renderHistorySidebar();
    renderActiveThread();
    if (isMobileViewport()) setSidebarOpen(false);
    els.messageInput.focus();
  }

  function switchThread(threadId) {
    if (isGenerating) return;
    activeThreadId = threadId;
    saveThreads();
    renderHistorySidebar();
    renderActiveThread();
    if (isMobileViewport()) setSidebarOpen(false);
  }

  function deleteThread(threadId) {
    if (isGenerating) return;
    threads = threads.filter((t) => t.id !== threadId);
    if (threads.length === 0) {
      threads = [createEmptyThread()];
    }
    if (!threads.some((t) => t.id === activeThreadId)) {
      activeThreadId = threads[0].id;
    }
    saveThreads();
    renderHistorySidebar();
    renderActiveThread();
  }

  function renderHistorySidebar() {
    els.chatHistoryList.innerHTML = "";
    threads.forEach((thread) => {
      const li = document.createElement("li");
      li.className = `history-item${thread.id === activeThreadId ? " active" : ""}`;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "history-item-btn";
      btn.textContent = thread.title;
      btn.title = thread.title;
      btn.addEventListener("click", () => switchThread(thread.id));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "history-delete-btn";
      delBtn.textContent = "✕";
      delBtn.title = "Delete chat";
      delBtn.setAttribute("aria-label", `Delete ${thread.title}`);
      delBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        deleteThread(thread.id);
      });

      li.appendChild(btn);
      li.appendChild(delBtn);
      els.chatHistoryList.appendChild(li);
    });
  }

  /* ========================================================================
     Chat Rendering (Antigravity / ChatGPT Prose Style)
     ======================================================================== */

  function renderActiveThread() {
    const thread = getActiveThread();
    const hasMessages = thread.messages.length > 0;

    els.welcomeState.hidden = hasMessages;
    els.chatLog.hidden = !hasMessages;
    els.chatLog.innerHTML = "";

    thread.messages.forEach((msg, idx) => {
      const isLatestBot = msg.role === "bot" && idx === thread.messages.length - 1;
      els.chatLog.appendChild(buildMessageElement(msg, isLatestBot));
    });

    scrollToBottom();
  }

  function buildMessageElement(msg, showSuggestions) {
    const row = document.createElement("article");
    row.className = `message-row ${msg.role}`;

    if (msg.role === "user") {
      const bubble = document.createElement("div");
      bubble.className = "user-bubble";
      bubble.textContent = msg.text;
      row.appendChild(bubble);
      return row;
    }

    const badge = document.createElement("div");
    badge.className = "bot-badge";
    badge.setAttribute("aria-hidden", "true");
    badge.textContent = "🌿";

    const content = document.createElement("div");
    content.className = "assistant-content";

    const payload = msg.payload || {};
    if (payload.isSafetyAlert) {
      content.classList.add("safety-alert");
    }

    let plainTextForCopy = "";

    if (payload.rawMarkdown) {
      plainTextForCopy = payload.rawMarkdown;
      const body = document.createElement("div");
      body.innerHTML = formatMarkdownToSafeHTML(payload.rawMarkdown);
      content.appendChild(body);
    } else {
      if (payload.title) {
        const h3 = document.createElement("h3");
        h3.textContent = payload.title;
        content.appendChild(h3);
        plainTextForCopy += `${payload.title}\n\n`;
      }

      if (Array.isArray(payload.sections)) {
        const body = document.createElement("div");
        body.innerHTML = formatMarkdownToSafeHTML(payload.sections.join("\n"));
        content.appendChild(body);
        plainTextForCopy += `${payload.sections.join("\n")}\n`;
      }

      if (payload.tip) {
        const tipBox = document.createElement("div");
        tipBox.className = "callout-tip";
        tipBox.innerHTML = `<strong>Try Today:</strong> ${escapeHTML(payload.tip)}`;
        content.appendChild(tipBox);
        plainTextForCopy += `\nTry Today: ${payload.tip}`;
      }

      if (payload.fallbackNote) {
        const note = document.createElement("div");
        note.className = "msg-action-btn";
        note.style.cursor = "default";
        note.textContent = payload.fallbackNote;
        content.appendChild(note);
      }

      if (payload.actionButton && payload.actionButton.type === "breathing") {
        const cta = document.createElement("button");
        cta.type = "button";
        cta.className = "inline-action-btn";
        cta.textContent = payload.actionButton.label;
        cta.addEventListener("click", () => els.breathingDialog.showModal());
        content.appendChild(cta);
      }
    }

    // Subtle copy button like ChatGPT / Antigravity
    const actionsRow = document.createElement("div");
    actionsRow.className = "msg-actions";
    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "msg-action-btn";
    copyBtn.textContent = "📋 Copy";
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(plainTextForCopy.trim());
        copyBtn.textContent = "✓ Copied";
        setTimeout(() => {
          copyBtn.textContent = "📋 Copy";
        }, 1600);
      } catch {
        // Clipboard permission unavailable
      }
    });
    actionsRow.appendChild(copyBtn);
    content.appendChild(actionsRow);

    // Follow-up chips on latest assistant turn
    if (showSuggestions && Array.isArray(payload.suggestions) && payload.suggestions.length > 0) {
      const chipRow = document.createElement("div");
      chipRow.className = "chip-row";
      payload.suggestions.forEach((text) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "chip-btn";
        chip.textContent = text;
        chip.addEventListener("click", () => submitUserMessage(text));
        chipRow.appendChild(chip);
      });
      content.appendChild(chipRow);
    }

    row.appendChild(badge);
    row.appendChild(content);
    return row;
  }

  function showTypingIndicator() {
    els.welcomeState.hidden = true;
    els.chatLog.hidden = false;

    const row = document.createElement("div");
    row.id = "typingIndicator";
    row.className = "message-row bot";
    row.innerHTML = `
      <div class="bot-badge" aria-hidden="true">🌿</div>
      <div class="assistant-content" aria-label="AuraWell is thinking">
        <div class="typing-dots"><span></span><span></span><span></span></div>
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

    const thread = getActiveThread();
    if (thread.messages.length === 0) {
      thread.title = text.length > 36 ? `${text.slice(0, 36)}…` : text;
      renderHistorySidebar();
    }

    isGenerating = true;
    els.sendBtn.disabled = true;

    thread.messages.push({
      id: generateId(),
      role: "user",
      text,
      timestamp: formatTime(new Date())
    });
    saveThreads();
    renderActiveThread();
    showTypingIndicator();

    try {
      const payload = await generateBotPayload(text, thread.messages);
      removeTypingIndicator();
      thread.messages.push({
        id: generateId(),
        role: "bot",
        timestamp: formatTime(new Date()),
        payload
      });
      saveThreads();
      renderActiveThread();
    } catch {
      removeTypingIndicator();
      thread.messages.push({
        id: generateId(),
        role: "bot",
        timestamp: formatTime(new Date()),
        payload: window.WellnessKB.getResponse(text)
      });
      saveThreads();
      renderActiveThread();
    } finally {
      isGenerating = false;
      els.sendBtn.disabled = false;
      els.messageInput.focus();
    }
  }

  async function generateBotPayload(userText, threadMessages) {
    const safety = window.WellnessKB.checkSafetyGuardrails(userText);
    if (safety) {
      await delay(220);
      return safety;
    }

    const apiKey = sessionStorage.getItem(SESSION_KEYS.API_KEY);
    if (engineMode === "gemini" && apiKey) {
      try {
        const replyMarkdown = await fetchGeminiReply(userText, apiKey, threadMessages);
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
          fallbackNote: `⚡ Answered using Offline Wellness Guide (${err.message})`
        };
      }
    }

    await delay(240);
    return window.WellnessKB.getResponse(userText);
  }

  async function fetchGeminiReply(userText, apiKey, threadMessages) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

    const prior = threadMessages.slice(-7, -1).map((m) => {
      if (m.role === "user") {
        return { role: "user", parts: [{ text: m.text }] };
      }
      const summary = m.payload?.rawMarkdown ||
        [m.payload?.title, ...(m.payload?.sections || [])].filter(Boolean).join("\n");
      return { role: "model", parts: [{ text: summary }] };
    });

    const body = {
      systemInstruction: {
        parts: [{
          text: [
            "You are AuraWell, a warm, evidence-informed Healthy Lifestyle Awareness Chatbot.",
            "Share practical general wellness education on balanced nutrition, hydration, physical activity, sleep hygiene, stress management, and preventive habits.",
            "Keep answers concise, scannable with short bullet points, and encouraging.",
            "NEVER diagnose medical conditions, interpret lab results, or prescribe/adjust medications or dosages.",
            "If the user describes medical symptoms or urgent concerns, advise consulting a licensed healthcare professional or emergency services."
          ].join(" ")
        }]
      },
      contents: [
        ...prior,
        { role: "user", parts: [{ text: userText }] }
      ],
      generationConfig: {
        temperature: 0.6,
        maxOutputTokens: 650
      }
    };

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    const candidateText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) {
      throw new Error("Empty model response");
    }
    return candidateText;
  }

  /* ========================================================================
     Settings & Export
     ======================================================================== */

  function openSettingsModal() {
    const radios = els.settingsForm.querySelectorAll('input[name="engineMode"]');
    radios.forEach((r) => {
      r.checked = r.value === engineMode;
    });
    els.apiKeySection.hidden = engineMode !== "gemini";
    els.geminiApiKeyInput.value = sessionStorage.getItem(SESSION_KEYS.API_KEY) || "";
    els.settingsDialog.showModal();
  }

  function saveSettings(event) {
    event.preventDefault();
    const selectedMode = els.settingsForm.querySelector('input[name="engineMode"]:checked')?.value || "offline";
    const keyVal = els.geminiApiKeyInput.value.trim();

    if (selectedMode === "gemini" && keyVal) {
      sessionStorage.setItem(SESSION_KEYS.API_KEY, keyVal);
      engineMode = "gemini";
    } else if (selectedMode === "gemini" && !keyVal) {
      sessionStorage.removeItem(SESSION_KEYS.API_KEY);
      engineMode = "offline";
    } else {
      engineMode = "offline";
    }

    localStorage.setItem(STORAGE_KEYS.MODE, engineMode);
    initEngineBadge();
    els.settingsDialog.close();
  }

  function exportActiveChat() {
    const thread = getActiveThread();
    const lines = [
      `# ${thread.title}`,
      `Exported from AuraWell: ${new Date().toLocaleString()}`,
      ""
    ];

    thread.messages.forEach((m) => {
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
    a.download = `aurawell-chat-${getTodayKey()}.md`;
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
     Helpers & Safe Markdown Formatting
     ======================================================================== */

  function autoResizeTextarea() {
    els.messageInput.style.height = "auto";
    els.messageInput.style.height = `${Math.min(els.messageInput.scrollHeight, 180)}px`;
  }

  function scrollToBottom() {
    els.chatScrollArea.scrollTop = els.chatScrollArea.scrollHeight;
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

  init();
})();
