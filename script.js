(() => {
  "use strict";

  const LAYOUT_BREAKPOINT_PX = 820;
  const DRAWER_EDGE_PX = 24;
  const DRAWER_OPEN_SWIPE_PX = 70;
  const DRAWER_CLOSE_SWIPE_PX = 70;

  function isMobileUserAgent() {
    const uaData = navigator.userAgentData;
    if (uaData && typeof uaData.mobile === "boolean") {
      return uaData.mobile;
    }

    const ua = navigator.userAgent || "";
    return /Android|iPhone|iPad|iPod|Windows Phone|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  }

  function applyAutoLayout() {
    const root = document.documentElement;
    const smallScreen = window.matchMedia(`(max-width: ${LAYOUT_BREAKPOINT_PX}px)`).matches;
    const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
    const uaMobile = isMobileUserAgent();

    // Phone-first: use the responsive breakpoint; also allow mobile UA + coarse pointer
    // to force the mobile-friendly nav in some embedded webviews / unusual viewport setups.
    const isMobile = smallScreen || (uaMobile && coarsePointer);

    root.dataset.device = isMobile ? "mobile" : "desktop";
    root.dataset.layout = isMobile ? "mobile" : "desktop";
  }

  function isMobileLayout() {
    return document.documentElement.dataset.layout === "mobile";
  }

  function setDrawerOpen(open) {
    const root = document.documentElement;
    root.dataset.drawer = open ? "open" : "closed";

    const overlay = document.getElementById("drawerOverlay");
    if (overlay) {
      overlay.setAttribute("aria-hidden", open ? "false" : "true");
    }

    const toggle = document.getElementById("drawerToggle");
    if (toggle) {
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    }
  }

  function toggleDrawer() {
    const root = document.documentElement;
    const currentlyOpen = root.dataset.drawer === "open";
    setDrawerOpen(!currentlyOpen);
  }

  function ensureMobileDrawerUI() {
    if (document.getElementById("drawerToggle")) {
      return;
    }

    const toggle = document.createElement("button");
    toggle.id = "drawerToggle";
    toggle.type = "button";
    toggle.className = "drawer-toggle";
    toggle.setAttribute("aria-label", "Open navigation");
    toggle.setAttribute("aria-expanded", "false");
    toggle.addEventListener("click", () => {
      toggleDrawer();
    });

    const overlay = document.createElement("div");
    overlay.id = "drawerOverlay";
    overlay.className = "drawer-overlay";
    overlay.setAttribute("aria-hidden", "true");
    overlay.addEventListener("click", () => {
      setDrawerOpen(false);
    });

    document.body.appendChild(toggle);
    document.body.appendChild(overlay);
    setDrawerOpen(false);
  }

  function syncDrawerForLayout() {
    if (!isMobileLayout()) {
      setDrawerOpen(false);
      return;
    }

    ensureMobileDrawerUI();
  }

  function setUiMode(mode) {
    document.documentElement.dataset.ui = mode;
  }

  function setupDrawerGestures() {
    let tracking = false;
    let startX = 0;
    let startY = 0;
    let startedOnSidebar = false;

    function onStart(clientX, clientY, target) {
      if (!isMobileLayout()) {
        return;
      }

      tracking = true;
      startX = clientX;
      startY = clientY;
      startedOnSidebar = Boolean(target && target.closest && target.closest(".sidebar"));
    }

    function onMove(clientX, clientY) {
      if (!tracking || !isMobileLayout()) {
        return;
      }

      const dx = clientX - startX;
      const dy = clientY - startY;
      if (Math.abs(dy) > 60) {
        return;
      }

      const drawerOpen = document.documentElement.dataset.drawer === "open";

      // Open: swipe right starting from the left edge.
      if (!drawerOpen && startX <= DRAWER_EDGE_PX && dx >= DRAWER_OPEN_SWIPE_PX) {
        setDrawerOpen(true);
        tracking = false;
        return;
      }

      // Close: swipe left while drawer is open (preferably started on sidebar).
      if (drawerOpen && (startedOnSidebar || startX <= 320) && dx <= -DRAWER_CLOSE_SWIPE_PX) {
        setDrawerOpen(false);
        tracking = false;
      }
    }

    function onEnd() {
      tracking = false;
    }

    // Pointer Events (preferred)
    document.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "touch") {
        return;
      }
      onStart(event.clientX, event.clientY, event.target);
    }, { passive: true });

    document.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "touch") {
        return;
      }
      onMove(event.clientX, event.clientY);
    }, { passive: true });

    document.addEventListener("pointerup", onEnd, { passive: true });
    document.addEventListener("pointercancel", onEnd, { passive: true });

    // Touch Events fallback
    document.addEventListener("touchstart", (event) => {
      const touch = event.touches && event.touches[0];
      if (!touch) return;
      onStart(touch.clientX, touch.clientY, event.target);
    }, { passive: true });

    document.addEventListener("touchmove", (event) => {
      const touch = event.touches && event.touches[0];
      if (!touch) return;
      onMove(touch.clientX, touch.clientY);
    }, { passive: true });

    document.addEventListener("touchend", onEnd, { passive: true });
    document.addEventListener("touchcancel", onEnd, { passive: true });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        setDrawerOpen(false);
      }
    });
  }

  let layoutFrame = 0;
  function scheduleAutoLayout() {
    if (layoutFrame) {
      return;
    }

    layoutFrame = window.requestAnimationFrame(() => {
      layoutFrame = 0;
      applyAutoLayout();
      syncDrawerForLayout();
    });
  }

  const storageKey = "codelab-state";
  const accountsKey = "codelab-accounts";
  const sessionKey = "codelab-session";
  const appState = {
    user: "Demo User",
    nickname: "Demo User",
    email: "",
    emailVerified: false,
    phone: "",
    phoneVerified: false,
    bio: "Learning HTML and building projects.",
    avatarChoice: "wave",
    customAvatar: "",
    xp: 150,
    level: 1,
    lessonsDone: 3,
    quizzesTaken: 2,
    completedLessons: [],
    completedQuizzes: [],
    completedPuzzles: [],
    darkMode: true,
    typingBestWpm: 0,
    sessionLock: false,
    loginAlerts: true,
    lessonHints: true,
    soundEffects: false
  };

  // Apply as early as possible to reduce layout "jump" on load.
  applyAutoLayout();
  setUiMode("auth");
  syncDrawerForLayout();
  setupDrawerGestures();
  window.addEventListener("resize", scheduleAutoLayout, { passive: true });
  window.addEventListener("orientationchange", scheduleAutoLayout, { passive: true });

  const basePuzzleData = [
    {
      title: "Starter Semantics",
      difficulty: "Beginner",
      description: "Match the most common HTML tags to what they do on a page.",
      hint: "Pair each element name with the job it does in a basic layout.",
      xp: 10,
      pairs: [
        { label: "<h1>", match: "Main page heading" },
        { label: "<p>", match: "Paragraph text" },
        { label: "<img>", match: "Displays an image" },
        { label: "<a>", match: "Creates a link" }
      ]
    },
    {
      title: "Page Structure",
      difficulty: "Beginner",
      description: "Learn the semantic tags that shape the main parts of a website.",
      hint: "Think about where navigation, main content, and side notes belong.",
      xp: 12,
      pairs: [
        { label: "<nav>", match: "Navigation menu area" },
        { label: "<main>", match: "Primary page content" },
        { label: "<footer>", match: "Bottom section of a page" },
        { label: "<aside>", match: "Secondary side content" }
      ]
    },
    {
      title: "Media and Tables",
      difficulty: "Intermediate",
      description: "Connect media and table tags with their specific jobs.",
      hint: "Some tags hold media players, while others build table structure.",
      xp: 14,
      pairs: [
        { label: "<audio>", match: "Embeds sound playback" },
        { label: "<video>", match: "Embeds video playback" },
        { label: "<th>", match: "Table header cell" },
        { label: "<td>", match: "Table data cell" }
      ]
    },
    {
      title: "Form Builder",
      difficulty: "Intermediate",
      description: "Match the form tags that make input experiences accessible and useful.",
      hint: "Labels explain inputs, forms wrap the whole submission area.",
      xp: 16,
      pairs: [
        { label: "<form>", match: "Wraps user input fields" },
        { label: "<label>", match: "Names an input for users" },
        { label: "<button>", match: "Triggers an action" },
        { label: "<input>", match: "Collects user data" }
      ]
    },
    {
      title: "Document Basics",
      difficulty: "Intermediate",
      description: "Match core document tags that define the structure of an HTML file.",
      hint: "Think: page language, head metadata, and visible body content.",
      xp: 18,
      pairs: [
        { label: "<!DOCTYPE html>", match: "Declares HTML5 document type" },
        { label: "<html>", match: "Root element of the page" },
        { label: "<head>", match: "Metadata and links to resources" },
        { label: "<body>", match: "Visible content of the page" }
      ]
    },
    {
      title: "Text and Emphasis",
      difficulty: "Intermediate",
      description: "Match text tags that affect meaning and readability.",
      hint: "Some tags stress meaning, others represent strong importance.",
      xp: 20,
      pairs: [
        { label: "<h2>", match: "Section heading" },
        { label: "<strong>", match: "Strong importance" },
        { label: "<em>", match: "Emphasis / stress" },
        { label: "<small>", match: "Fine print / side notes" }
      ]
    },
    {
      title: "Lists and Items",
      difficulty: "Advanced",
      description: "Match list tags to their roles in structured content.",
      hint: "Ordered lists are numbered, unordered lists are bulleted.",
      xp: 22,
      pairs: [
        { label: "<ul>", match: "Unordered list" },
        { label: "<ol>", match: "Ordered list" },
        { label: "<li>", match: "List item" },
        { label: "<dl>", match: "Description list" }
      ]
    },
    {
      title: "Tables Deep Dive",
      difficulty: "Advanced",
      description: "Match table container tags and their responsibilities.",
      hint: "Some tags group rows, others define the table caption.",
      xp: 24,
      pairs: [
        { label: "<table>", match: "Table container" },
        { label: "<tr>", match: "Table row" },
        { label: "<thead>", match: "Header row group" },
        { label: "<caption>", match: "Table title/caption" }
      ]
    },
    {
      title: "Forms and Input Types",
      difficulty: "Advanced",
      description: "Match common input types and helpers used in forms.",
      hint: "Placeholders hint, required enforces, and types validate.",
      xp: 26,
      pairs: [
        { label: 'type="email"', match: "Validates email format" },
        { label: 'type="password"', match: "Hides typed characters" },
        { label: "required", match: "Prevents empty submission" },
        { label: "placeholder", match: "Shows example input text" }
      ]
    },
    {
      title: "Accessibility Essentials",
      difficulty: "Advanced",
      description: "Match attributes and tags that improve accessibility.",
      hint: "Alt text describes images; labels and ARIA aid navigation.",
      xp: 28,
      pairs: [
        { label: "alt", match: "Image alternative text" },
        { label: "aria-label", match: "Accessible label for controls" },
        { label: "<label>", match: "Accessible name for inputs" },
        { label: "<button>", match: "Keyboard-focusable action" }
      ]
    }
  ];

  function createSeededRng(seed) {
    let state = (seed >>> 0) || 1;
    return () => {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return (state >>> 0) / 0xffffffff;
    };
  }

  function buildGeneratedPuzzleLevels(totalLevels) {
    const pool = [
      { label: "<header>", match: "Intro section of a page" },
      { label: "<section>", match: "Thematic grouping of content" },
      { label: "<article>", match: "Self-contained content unit" },
      { label: "<figure>", match: "Groups media with caption" },
      { label: "<figcaption>", match: "Caption for a figure" },
      { label: "<span>", match: "Inline generic container" },
      { label: "<div>", match: "Block-level generic container" },
      { label: "<br>", match: "Line break" },
      { label: "<hr>", match: "Thematic break" },
      { label: "<code>", match: "Inline code snippet" },
      { label: "<pre>", match: "Preformatted text block" },
      { label: "<blockquote>", match: "Quoted section" },
      { label: "<time>", match: "Machine-readable date/time" },
      { label: "<mark>", match: "Highlighted text" },
      { label: "<sup>", match: "Superscript text" },
      { label: "<sub>", match: "Subscript text" },
      { label: "<meta>", match: "Metadata tag in head" },
      { label: "<link>", match: "Links external resources" },
      { label: "<script>", match: "Runs JavaScript" },
      { label: "<style>", match: "Inline CSS styles" },
      { label: "<source>", match: "Media source definition" },
      { label: "<track>", match: "Subtitles/captions track" },
      { label: "<thead>", match: "Header row group" },
      { label: "<tbody>", match: "Body row group" },
      { label: "<tfoot>", match: "Footer row group" },
      { label: "<caption>", match: "Table title/caption" },
      { label: "<textarea>", match: "Multiline text input" },
      { label: "<select>", match: "Dropdown input" },
      { label: "<option>", match: "Select choice item" },
      { label: "<fieldset>", match: "Groups form controls" },
      { label: "<legend>", match: "Title for a fieldset" },
      { label: "<datalist>", match: "Autocomplete options list" },
      { label: "<summary>", match: "Clickable details summary" },
      { label: "<details>", match: "Disclosure widget" },
      { label: "<progress>", match: "Progress indicator" },
      { label: "<meter>", match: "Scalar measurement gauge" },
      { label: "<canvas>", match: "Draw graphics via JS" },
      { label: "<svg>", match: "Vector graphics container" },
      { label: "lang", match: "Document language code" },
      { label: "charset", match: "Character encoding declaration" },
      { label: "viewport", match: "Mobile viewport settings" },
      { label: "rel", match: "Relationship for link tag" },
      { label: "href", match: "Hyperlink reference URL" },
      { label: "src", match: "Media/source URL" },
      { label: "id", match: "Unique element identifier" },
      { label: "class", match: "Reusable CSS class name" },
      { label: "tabindex", match: "Keyboard focus order" },
      { label: "aria-hidden", match: "Hide from assistive tech" },
      { label: "role", match: "Explicit accessibility role" },
      { label: "autocomplete", match: "Input autofill behavior" }
    ];

    const generated = [];
    const levelsToGenerate = Math.max(0, totalLevels - basePuzzleData.length);

    for (let i = 0; i < levelsToGenerate; i += 1) {
      const levelIndex = basePuzzleData.length + i;
      const rng = createSeededRng(0xC0DE1234 ^ levelIndex);
      const pick = shufflePuzzleDeck(pool.map((item) => item), rng);
      const pairs = pick.slice(0, 4);

      const difficulty =
        levelIndex < 15 ? "Beginner" :
        levelIndex < 35 ? "Intermediate" :
        "Advanced";
      const xp = Math.min(40, 10 + Math.floor(levelIndex / 2));

      generated.push({
        title: `Semantic Match ${levelIndex + 1}`,
        difficulty,
        description: "Match tags and attributes to their meanings as fast as you can.",
        hint: "Look for semantic clues in the wording and pick the most precise match.",
        xp,
        pairs: pairs.map((pair) => ({ label: pair.label, match: pair.match }))
      });
    }

    return generated;
  }

  function shufflePuzzleDeck(items, rng = Math.random) {
    const deck = [...items];
    for (let i = deck.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  const puzzleData = [...basePuzzleData, ...buildGeneratedPuzzleLevels(60)];

  const typingWords = [
    "html", "element", "attribute", "heading", "section", "article",
    "header", "footer", "button", "semantic", "accessibility", "layout"
  ];

  const rushQuestions = [
    { title: "Main page title", prompt: "Which tag should hold the most important page heading?", options: ["<h1>", "<p>", "<small>", "<span>"], answer: "<h1>" },
    { title: "Navigation links", prompt: "Which semantic tag is best for a group of navigation links?", options: ["<nav>", "<aside>", "<footer>", "<main>"], answer: "<nav>" },
    { title: "Clickable action", prompt: "Which tag is best for a form action like Submit?", options: ["<button>", "<div>", "<label>", "<strong>"], answer: "<button>" },
    { title: "Image accessibility", prompt: "Which tag displays an image on a page?", options: ["<img>", "<picture-text>", "<media>", "<figureimg>"], answer: "<img>" },
    { title: "Standalone article", prompt: "Which tag fits a blog post or news card?", options: ["<article>", "<section>", "<span>", "<em>"], answer: "<article>" },
    { title: "Grouped content", prompt: "Which tag is ideal for a thematic section of a page?", options: ["<section>", "<mark>", "<b>", "<legend>"], answer: "<section>" },
    { title: "Form field caption", prompt: "Which tag labels an input for accessibility?", options: ["<label>", "<caption>", "<legend>", "<tag>"], answer: "<label>" },
    { title: "Table row data", prompt: "Which tag represents one data cell inside a table row?", options: ["<td>", "<tr>", "<th>", "<cell>"], answer: "<td>" },
    { title: "Audio player", prompt: "Which tag embeds audio with controls?", options: ["<audio>", "<sound>", "<media>", "<voice>"], answer: "<audio>" },
    { title: "External page embed", prompt: "Which tag embeds another page inside your page?", options: ["<iframe>", "<embedpage>", "<portal>", "<window>"], answer: "<iframe>" }
  ];

  const avatarPresets = {
    wave: buildAvatarDataUri({
      backgroundStart: "#34c3ff",
      backgroundEnd: "#7ef2c2",
      hair: "#122033",
      shirt: "#ffffff",
      skin: "#ffd7b8"
    }),
    sunset: buildAvatarDataUri({
      backgroundStart: "#ff9a62",
      backgroundEnd: "#ffd166",
      hair: "#5d2e46",
      shirt: "#fff7ed",
      skin: "#f7c59f"
    }),
    forest: buildAvatarDataUri({
      backgroundStart: "#44b78b",
      backgroundEnd: "#b8f28d",
      hair: "#214d3a",
      shirt: "#f5fff8",
      skin: "#f1c7a3"
    })
  };

  let currentLessonGroup = null;
  let currentTopic = null;
  let currentQuiz = null;
  let currentPuzzleIndex = 0;
  let puzzleDeck = [];
  let puzzleFlippedCards = [];
  let puzzleMoves = 0;
  let puzzleMatchedPairs = 0;
  let puzzleLocked = false;
  let puzzleStartedAt = 0;
  let puzzleTimer = null;
  let typingTimer = null;
  let typingStartedAt = 0;
  let typingDuration = 60;
  let typingTargetText = "";
  let typingPaused = false;
  let remainingTypingSeconds = typingDuration;
  let typingGameInitialized = false;
  let typingTestActive = false;
  let audioContext = null;
  let rushTimer = null;
  let rushRoundDuration = 45;
  let rushTimeLeft = 45;
  let rushScore = 0;
  let rushStreak = 0;
  let currentRushQuestion = null;
  let rushRoundActive = false;
  let rushPaused = false;

  function buildAvatarDataUri(palette) {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
        <defs>
          <linearGradient id="avatarBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${palette.backgroundStart}" />
            <stop offset="100%" stop-color="${palette.backgroundEnd}" />
          </linearGradient>
        </defs>
        <rect width="160" height="160" rx="40" fill="url(#avatarBg)" />
        <circle cx="80" cy="63" r="30" fill="${palette.skin}" />
        <path d="M51 60c4-23 19-34 42-34 16 0 28 7 36 23-3 5-8 9-15 11-7-8-17-12-29-12-13 0-23 4-34 12-5 0-10-1-15 0z" fill="${palette.hair}" />
        <path d="M46 137c8-26 29-39 62-39s54 13 62 39v23H46z" fill="${palette.shirt}" fill-opacity=".92" />
        <circle cx="68" cy="66" r="4" fill="${palette.hair}" />
        <circle cx="92" cy="66" r="4" fill="${palette.hair}" />
        <path d="M69 81c7 6 15 6 22 0" stroke="#d07a5c" stroke-width="4" stroke-linecap="round" fill="none" />
      </svg>
    `;

    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }

  function safeParse(json) {
    try {
      return JSON.parse(json);
    } catch {
      return null;
    }
  }

  function loadState() {
    const saved = safeParse(localStorage.getItem(storageKey));
    if (saved && typeof saved === "object") {
      Object.assign(appState, saved);
    }
  }

  function saveState() {
    localStorage.setItem(storageKey, JSON.stringify(appState));
  }

  function getAccounts() {
    const saved = safeParse(localStorage.getItem(accountsKey));
    if (saved && typeof saved === "object") {
      return saved;
    }

    const demoAccounts = {
      demo: {
        username: "demo",
        password: "demo",
        nickname: "Demo User",
        email: "",
        emailVerified: false,
        phone: "",
        phoneVerified: false,
        bio: "Learning HTML and building projects.",
        avatarChoice: "wave",
        customAvatar: ""
      }
    };
    localStorage.setItem(accountsKey, JSON.stringify(demoAccounts));
    return demoAccounts;
  }

  function saveAccounts(accounts) {
    localStorage.setItem(accountsKey, JSON.stringify(accounts));
  }

  function isAuthenticated() {
    const username = localStorage.getItem(sessionKey);
    if (!username) {
      return false;
    }

    const accounts = getAccounts();
    return Boolean(accounts[username]);
  }

  function getSessionUser() {
    return localStorage.getItem(sessionKey) || "";
  }

  function setAuthenticated(username) {
    if (username) {
      localStorage.setItem(sessionKey, username);
      return;
    }
    localStorage.removeItem(sessionKey);
  }

  function applyAccountToState(account) {
    if (!account) {
      return;
    }

    appState.user = account.username;
    appState.nickname = account.nickname || account.username;
    appState.email = account.email || "";
    appState.emailVerified = Boolean(account.emailVerified);
    appState.phone = account.phone || "";
    appState.phoneVerified = Boolean(account.phoneVerified);
    appState.bio = account.bio || "Learning HTML and building projects.";
    appState.avatarChoice = account.avatarChoice || "wave";
    appState.customAvatar = account.customAvatar || "";
  }

  function saveCurrentAccount() {
    const username = appState.user;
    if (!username) {
      return;
    }

    const accounts = getAccounts();
    const existing = accounts[username];
    if (!existing) {
      return;
    }

    accounts[username] = {
      ...existing,
      username,
      nickname: appState.nickname,
      email: appState.email,
      emailVerified: appState.emailVerified,
      phone: appState.phone,
      phoneVerified: appState.phoneVerified,
      bio: appState.bio,
      avatarChoice: appState.avatarChoice,
      customAvatar: appState.customAvatar
    };
    saveAccounts(accounts);
  }

  function getCurrentAvatarSrc() {
    if (appState.avatarChoice === "custom" && appState.customAvatar) {
      return appState.customAvatar;
    }

    return avatarPresets[appState.avatarChoice] || avatarPresets.wave;
  }

  function renderAvatar() {
    const avatarSrc = getCurrentAvatarSrc();
    const label = `${appState.nickname || appState.user || "User"} profile picture`;
    const avatarElements = ["sidebarAvatar", "settingsAvatarPreview"]
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    avatarElements.forEach((element) => {
      element.textContent = "";
      element.style.backgroundImage = `url("${avatarSrc}")`;
      element.setAttribute("aria-label", label);
    });
  }

  function syncAvatarPickerUI() {
    document.querySelectorAll(".avatar-option").forEach((button) => {
      const choice = button.dataset.avatarChoice;
      const src = avatarPresets[choice] || avatarPresets.wave;
      button.style.backgroundImage = `url("${src}")`;
      button.classList.toggle("active", appState.avatarChoice !== "custom" && appState.avatarChoice === choice);
    });
  }

  function setProfileStatus(message) {
    const profileStatus = document.getElementById("profileStatus");
    if (profileStatus) {
      profileStatus.textContent = message;
    }
  }

  function selectAvatarPreset(choice) {
    if (!avatarPresets[choice]) {
      return;
    }

    appState.avatarChoice = choice;
    renderAvatar();
    syncAvatarPickerUI();
    setProfileStatus("Avatar selected. Save profile to keep it.");
  }

  function clearCustomAvatar() {
    if (appState.avatarChoice === "custom") {
      appState.avatarChoice = "wave";
      appState.customAvatar = "";
    }

    const uploadInput = document.getElementById("avatarUpload");
    if (uploadInput) {
      uploadInput.value = "";
    }

    renderAvatar();
    syncAvatarPickerUI();
    setProfileStatus("Using a built-in avatar. Save profile to keep it.");
  }

  function handleAvatarUpload(event) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setProfileStatus("Please choose an image file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setProfileStatus("That image could not be loaded.");
        return;
      }

      appState.customAvatar = reader.result;
      appState.avatarChoice = "custom";
      renderAvatar();
      syncAvatarPickerUI();
      setProfileStatus("Custom picture loaded. Save profile to keep it.");
    };
    reader.readAsDataURL(file);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));
  }

  function getLessonData() {
    if (Array.isArray(window.htmlLessons) && window.htmlLessons.length) {
      return window.htmlLessons;
    }

    const baseLessons = [
      {
        id: 1,
        title: "HTML Foundations",
        difficulty: "Beginner",
        intro: "Learn how a strong HTML page is structured from the first line to the visible content.",
        topics: [
          {
            id: 1,
            title: "Page Structure",
            difficulty: "Beginner",
            xp: 50,
            description: "Every HTML document needs a doctype, html root, head, and body.",
            steps: [
              "Start with <!DOCTYPE html>.",
              "Add the html element with lang=\"en\".",
              "Create a head with a title.",
              "Place visible content inside body."
            ],
            code: "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <title>My Page</title>\n</head>\n<body>\n  <h1>Hello World</h1>\n</body>\n</html>",
            activityPrompt: "Build a complete HTML skeleton with an h1 inside the body.",
            activityStarter: "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <title>Practice</title>\n</head>\n<body>\n  <h1>Hello World</h1>\n</body>\n</html>",
            activityHint: "Make sure you include both the head and body sections.",
            validateActivity: (code) => code.includes("<!DOCTYPE html>") && code.includes("<body>") && code.includes("<h1>")
          },
          {
            id: 2,
            title: "Text Elements",
            difficulty: "Beginner",
            xp: 50,
            description: "Headings and paragraphs create readable content hierarchy.",
            steps: [
              "Use one main h1 for the page.",
              "Add supporting paragraphs with p tags.",
              "Keep the content short and clear."
            ],
            code: "<h1>About Me</h1>\n<p>I am learning HTML.</p>",
            activityPrompt: "Create one heading and one paragraph.",
            activityStarter: "<h1>My Topic</h1>\n<p>Write a short description here.</p>",
            activityHint: "Use both an h1 and a p tag.",
            validateActivity: (code) => code.includes("<h1") && code.includes("<p")
          }
        ]
      },
      {
        id: 2,
        title: "Links and Media",
        difficulty: "Beginner",
        intro: "Add navigation and visual content that makes pages feel complete.",
        topics: [
          {
            id: 3,
            title: "Links",
            difficulty: "Beginner",
            xp: 60,
            description: "Links connect pages and external resources.",
            steps: [
              "Use the a element.",
              "Add an href value.",
              "Write clear link text."
            ],
            code: '<a href="https://example.com">Visit Example</a>',
            activityPrompt: "Create a link to https://example.com.",
            activityStarter: '<a href="https://example.com">Visit Example</a>',
            activityHint: "The href should point to https://example.com.",
            validateActivity: (code) => code.includes("<a") && code.includes('href="https://example.com"')
          },
          {
            id: 4,
            title: "Images",
            difficulty: "Beginner",
            xp: 60,
            description: "Images should always include helpful alt text.",
            steps: [
              "Use the img element.",
              "Set src and alt attributes.",
              "Keep alt text descriptive."
            ],
            code: '<img src="photo.jpg" alt="A sample landscape">',
            activityPrompt: "Create an image tag with any src and alt text.",
            activityStarter: '<img src="photo.jpg" alt="Describe the image">',
            activityHint: "Include both src and alt attributes.",
            validateActivity: (code) => code.includes("<img") && code.includes("alt=")
          }
        ]
      },
      {
        id: 3,
        title: "Forms and Inputs",
        difficulty: "Intermediate",
        intro: "Forms let users send information and interact with the page.",
        topics: [
          {
            id: 5,
            title: "Basic Inputs",
            difficulty: "Intermediate",
            xp: 75,
            description: "Inputs collect text, email, passwords, and more.",
            steps: [
              "Wrap fields in a form.",
              "Use labels for accessibility.",
              "Choose the correct input type."
            ],
            code: '<label for="email">Email</label>\n<input id="email" type="email">',
            activityPrompt: "Create a labeled email input.",
            activityStarter: '<label for="email">Email</label>\n<input id="email" type="email">',
            activityHint: "Match the label for value with the input id.",
            validateActivity: (code) => code.includes("<label") && code.includes('type="email"')
          }
        ]
      },
      {
        id: 4,
        title: "Lists and Navigation",
        difficulty: "Beginner",
        intro: "Organize content and build simple navigation using HTML lists and menu links.",
        topics: [
          {
            id: 6,
            title: "Unordered Lists",
            difficulty: "Beginner",
            xp: 55,
            description: "Unordered lists group related items with bullet points.",
            steps: [
              "Create a ul container.",
              "Add list items using li tags.",
              "Keep list text short and clear."
            ],
            code: "<ul>\n  <li>HTML</li>\n  <li>CSS</li>\n  <li>JavaScript</li>\n</ul>",
            activityPrompt: "Create an unordered list with at least 3 list items.",
            activityStarter: "<ul>\n  <li>Item One</li>\n  <li>Item Two</li>\n  <li>Item Three</li>\n</ul>",
            activityHint: "Use one ul tag and multiple li tags inside it.",
            validateActivity: (code) => code.includes("<ul") && (code.match(/<li/g) || []).length >= 3
          },
          {
            id: 7,
            title: "Ordered Lists",
            difficulty: "Beginner",
            xp: 55,
            description: "Ordered lists are useful for steps, instructions, and rankings.",
            steps: [
              "Start with an ol element.",
              "Place each step in an li element.",
              "Use ordered lists for sequences."
            ],
            code: "<ol>\n  <li>Open the file</li>\n  <li>Edit the code</li>\n  <li>Save the page</li>\n</ol>",
            activityPrompt: "Create an ordered list with 3 steps.",
            activityStarter: "<ol>\n  <li>Step One</li>\n  <li>Step Two</li>\n  <li>Step Three</li>\n</ol>",
            activityHint: "Use ol if the order matters.",
            validateActivity: (code) => code.includes("<ol") && (code.match(/<li/g) || []).length >= 3
          },
          {
            id: 8,
            title: "Navigation Menus",
            difficulty: "Beginner",
            xp: 65,
            description: "Simple HTML navigation menus combine nav, ul, li, and a elements.",
            steps: [
              "Wrap the menu inside a nav element.",
              "Use a list to group links.",
              "Add anchor tags for each destination."
            ],
            code: "<nav>\n  <ul>\n    <li><a href=\"#home\">Home</a></li>\n    <li><a href=\"#about\">About</a></li>\n  </ul>\n</nav>",
            activityPrompt: "Create a nav element with 2 links inside a list.",
            activityStarter: "<nav>\n  <ul>\n    <li><a href=\"#home\">Home</a></li>\n    <li><a href=\"#contact\">Contact</a></li>\n  </ul>\n</nav>",
            activityHint: "Use nav, ul, li, and a together.",
            validateActivity: (code) => code.includes("<nav") && code.includes("<a") && code.includes("<ul")
          }
        ]
      },
      {
        id: 5,
        title: "Tables and Data",
        difficulty: "Intermediate",
        intro: "Present structured data cleanly with tables, headings, and readable rows.",
        topics: [
          {
            id: 9,
            title: "Basic Tables",
            difficulty: "Intermediate",
            xp: 70,
            description: "Tables display information in rows and columns.",
            steps: [
              "Create the table element.",
              "Add rows with tr.",
              "Use td for standard cells."
            ],
            code: "<table>\n  <tr><td>Name</td><td>Score</td></tr>\n  <tr><td>Ana</td><td>95</td></tr>\n</table>",
            activityPrompt: "Create a table with 2 rows and 2 columns.",
            activityStarter: "<table>\n  <tr><td>Row 1 A</td><td>Row 1 B</td></tr>\n  <tr><td>Row 2 A</td><td>Row 2 B</td></tr>\n</table>",
            activityHint: "Use table, tr, and td.",
            validateActivity: (code) => code.includes("<table") && (code.match(/<tr/g) || []).length >= 2 && (code.match(/<td/g) || []).length >= 4
          },
          {
            id: 10,
            title: "Table Headings",
            difficulty: "Intermediate",
            xp: 75,
            description: "Table headings label columns so data is easier to understand.",
            steps: [
              "Add a first row for headers.",
              "Use th instead of td for labels.",
              "Keep header labels short."
            ],
            code: "<table>\n  <tr><th>Name</th><th>Grade</th></tr>\n  <tr><td>Lia</td><td>A</td></tr>\n</table>",
            activityPrompt: "Create a table with a heading row using th.",
            activityStarter: "<table>\n  <tr><th>Name</th><th>Grade</th></tr>\n  <tr><td>Sam</td><td>A</td></tr>\n</table>",
            activityHint: "Use th in the first row.",
            validateActivity: (code) => code.includes("<table") && code.includes("<th")
          },
          {
            id: 11,
            title: "Captions",
            difficulty: "Intermediate",
            xp: 75,
            description: "Captions give tables a short title or description.",
            steps: [
              "Place a caption inside the table.",
              "Write a short helpful label.",
              "Keep the data below the caption."
            ],
            code: "<table>\n  <caption>Monthly Sales</caption>\n  <tr><th>Month</th><th>Total</th></tr>\n</table>",
            activityPrompt: "Create a table that includes a caption.",
            activityStarter: "<table>\n  <caption>Student Scores</caption>\n  <tr><th>Name</th><th>Score</th></tr>\n</table>",
            activityHint: "Use a caption tag right after the opening table tag.",
            validateActivity: (code) => code.includes("<table") && code.includes("<caption")
          }
        ]
      },
      {
        id: 6,
        title: "Semantic HTML",
        difficulty: "Intermediate",
        intro: "Semantic elements describe meaning and help browsers, developers, and screen readers.",
        topics: [
          {
            id: 12,
            title: "Header and Footer",
            difficulty: "Intermediate",
            xp: 70,
            description: "Header and footer define the top and bottom areas of a page or section.",
            steps: [
              "Use header for the top intro area.",
              "Use footer for closing information.",
              "Keep content relevant to the section."
            ],
            code: "<header><h1>My Blog</h1></header>\n<footer><p>Copyright 2026</p></footer>",
            activityPrompt: "Create a page header and footer.",
            activityStarter: "<header>\n  <h1>Site Title</h1>\n</header>\n<footer>\n  <p>Footer text</p>\n</footer>",
            activityHint: "Use both header and footer tags.",
            validateActivity: (code) => code.includes("<header") && code.includes("<footer")
          },
          {
            id: 13,
            title: "Main and Section",
            difficulty: "Intermediate",
            xp: 75,
            description: "Main holds the primary content while section groups related content blocks.",
            steps: [
              "Wrap the core content in main.",
              "Use section to divide ideas.",
              "Include a heading inside each section."
            ],
            code: "<main>\n  <section>\n    <h2>Features</h2>\n    <p>Simple and clean.</p>\n  </section>\n</main>",
            activityPrompt: "Create a main area with one section and a heading.",
            activityStarter: "<main>\n  <section>\n    <h2>My Section</h2>\n    <p>Section text.</p>\n  </section>\n</main>",
            activityHint: "Use main outside section.",
            validateActivity: (code) => code.includes("<main") && code.includes("<section") && code.includes("<h2")
          },
          {
            id: 14,
            title: "Article and Aside",
            difficulty: "Intermediate",
            xp: 80,
            description: "Article is for self-contained content while aside is for supporting information.",
            steps: [
              "Use article for the main story or post.",
              "Use aside for notes or related links.",
              "Keep each block meaningful on its own."
            ],
            code: "<article>\n  <h2>News Update</h2>\n  <p>New lesson released.</p>\n</article>\n<aside>\n  <p>Related: HTML Forms</p>\n</aside>",
            activityPrompt: "Create an article and an aside.",
            activityStarter: "<article>\n  <h2>Article Title</h2>\n  <p>Main content.</p>\n</article>\n<aside>\n  <p>Extra note.</p>\n</aside>",
            activityHint: "Use article for main content and aside for supporting content.",
            validateActivity: (code) => code.includes("<article") && code.includes("<aside")
          }
        ]
      },
      {
        id: 7,
        title: "Forms Deep Dive",
        difficulty: "Intermediate",
        intro: "Go beyond simple inputs with grouped controls, choices, and validation-friendly HTML.",
        topics: [
          {
            id: 15,
            title: "Textarea and Button",
            difficulty: "Intermediate",
            xp: 70,
            description: "Textarea handles longer text and buttons submit or trigger actions.",
            steps: [
              "Add a textarea for multi-line content.",
              "Use a button for form actions.",
              "Keep labels clear."
            ],
            code: "<label for=\"message\">Message</label>\n<textarea id=\"message\"></textarea>\n<button>Send</button>",
            activityPrompt: "Create a labeled textarea and a button.",
            activityStarter: "<label for=\"message\">Message</label>\n<textarea id=\"message\"></textarea>\n<button>Send</button>",
            activityHint: "Use both textarea and button elements.",
            validateActivity: (code) => code.includes("<textarea") && code.includes("<button")
          },
          {
            id: 16,
            title: "Checkboxes",
            difficulty: "Intermediate",
            xp: 75,
            description: "Checkboxes let users choose one or more options.",
            steps: [
              "Use input type checkbox.",
              "Pair each box with a label.",
              "Group related choices together."
            ],
            code: "<label><input type=\"checkbox\"> HTML</label>\n<label><input type=\"checkbox\"> CSS</label>",
            activityPrompt: "Create 2 checkboxes with labels.",
            activityStarter: "<label><input type=\"checkbox\"> Option 1</label>\n<label><input type=\"checkbox\"> Option 2</label>",
            activityHint: "Use type=\"checkbox\" twice.",
            validateActivity: (code) => (code.match(/type="checkbox"/g) || []).length >= 2
          },
          {
            id: 17,
            title: "Radio Buttons",
            difficulty: "Intermediate",
            xp: 75,
            description: "Radio buttons let the user choose only one option from a group.",
            steps: [
              "Use input type radio.",
              "Give grouped radios the same name.",
              "Label each choice clearly."
            ],
            code: "<label><input type=\"radio\" name=\"level\"> Beginner</label>\n<label><input type=\"radio\" name=\"level\"> Advanced</label>",
            activityPrompt: "Create 2 radio buttons that share the same name.",
            activityStarter: "<label><input type=\"radio\" name=\"choice\"> A</label>\n<label><input type=\"radio\" name=\"choice\"> B</label>",
            activityHint: "Radio buttons in one set should use the same name value.",
            validateActivity: (code) => (code.match(/type="radio"/g) || []).length >= 2 && code.includes('name=')
          }
        ]
      },
      {
        id: 8,
        title: "Media and Embeds",
        difficulty: "Intermediate",
        intro: "Add audio, video, and embedded content using HTML media elements.",
        topics: [
          {
            id: 18,
            title: "Audio",
            difficulty: "Intermediate",
            xp: 80,
            description: "The audio element embeds sound directly on the page.",
            steps: [
              "Add the audio element.",
              "Use the controls attribute.",
              "Point to a source file."
            ],
            code: "<audio controls>\n  <source src=\"song.mp3\" type=\"audio/mpeg\">\n</audio>",
            activityPrompt: "Create an audio element with controls.",
            activityStarter: "<audio controls>\n  <source src=\"sound.mp3\" type=\"audio/mpeg\">\n</audio>",
            activityHint: "Use audio and source together.",
            validateActivity: (code) => code.includes("<audio") && code.includes("controls")
          },
          {
            id: 19,
            title: "Video",
            difficulty: "Intermediate",
            xp: 80,
            description: "Video lets users watch media directly on your page.",
            steps: [
              "Add a video element.",
              "Use controls to make it interactive.",
              "Add a source element inside."
            ],
            code: "<video controls width=\"320\">\n  <source src=\"movie.mp4\" type=\"video/mp4\">\n</video>",
            activityPrompt: "Create a video element with controls.",
            activityStarter: "<video controls width=\"320\">\n  <source src=\"clip.mp4\" type=\"video/mp4\">\n</video>",
            activityHint: "Use video with a source tag.",
            validateActivity: (code) => code.includes("<video") && code.includes("<source")
          },
          {
            id: 20,
            title: "Iframes",
            difficulty: "Intermediate",
            xp: 85,
            description: "Iframes embed another page or resource inside your layout.",
            steps: [
              "Use an iframe element.",
              "Provide a src attribute.",
              "Set width and height for clarity."
            ],
            code: "<iframe src=\"https://example.com\" width=\"300\" height=\"200\"></iframe>",
            activityPrompt: "Create an iframe with a src, width, and height.",
            activityStarter: "<iframe src=\"https://example.com\" width=\"300\" height=\"200\"></iframe>",
            activityHint: "Use iframe and include src.",
            validateActivity: (code) => code.includes("<iframe") && code.includes("src=") && code.includes("width=")
          }
        ]
      },
      {
        id: 9,
        title: "HTML Metadata and Accessibility",
        difficulty: "Advanced",
        intro: "Improve page meaning and usability with strong metadata and accessible markup choices.",
        topics: [
          {
            id: 21,
            title: "Meta Tags",
            difficulty: "Advanced",
            xp: 85,
            description: "Meta tags provide browser and search engines with useful information about the page.",
            steps: [
              "Place meta tags in the head.",
              "Add charset and viewport.",
              "Use description for page context."
            ],
            code: "<head>\n  <meta charset=\"UTF-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n  <meta name=\"description\" content=\"My page description\">\n</head>",
            activityPrompt: "Add charset, viewport, and description meta tags.",
            activityStarter: "<head>\n  <meta charset=\"UTF-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n  <meta name=\"description\" content=\"Describe your page\">\n</head>",
            activityHint: "Put all meta tags inside head.",
            validateActivity: (code) => code.includes("charset") && code.includes("viewport") && code.includes("description")
          },
          {
            id: 22,
            title: "Alt Text",
            difficulty: "Advanced",
            xp: 85,
            description: "Alternative text helps screen readers describe image meaning.",
            steps: [
              "Use the alt attribute on every meaningful image.",
              "Describe the image purpose, not every tiny detail.",
              "Keep it short and useful."
            ],
            code: "<img src=\"team.jpg\" alt=\"A web design team at work\">",
            activityPrompt: "Create an image with useful alt text.",
            activityStarter: "<img src=\"photo.jpg\" alt=\"Describe the image meaning\">",
            activityHint: "Use an img tag with a descriptive alt attribute.",
            validateActivity: (code) => code.includes("<img") && code.includes("alt=")
          },
          {
            id: 23,
            title: "Labels and Accessibility",
            difficulty: "Advanced",
            xp: 90,
            description: "Labels make forms easier to use for everyone, especially keyboard and screen reader users.",
            steps: [
              "Pair labels with inputs.",
              "Use for and id to connect them.",
              "Write clear visible text."
            ],
            code: "<label for=\"name\">Full Name</label>\n<input id=\"name\" type=\"text\">",
            activityPrompt: "Create a properly labeled text input.",
            activityStarter: "<label for=\"username\">Username</label>\n<input id=\"username\" type=\"text\">",
            activityHint: "Match the label for value to the input id.",
            validateActivity: (code) => code.includes("<label") && code.includes("for=") && code.includes("id=")
          }
        ]
      }
    ];

    const extraLessonTemplates = [
      {
        title: "Inline Text and Formatting",
        difficulty: "Beginner",
        intro: "Use inline HTML tags to add emphasis, importance, and small semantic meaning.",
        topics: [
          ["Bold and Strong", "Use strong to mark important text.", "<p>This is <strong>important</strong>.</p>", (code) => code.includes("<strong")],
          ["Italic and Emphasis", "Use em to add emphasis within a sentence.", "<p>I <em>really</em> like HTML.</p>", (code) => code.includes("<em")],
          ["Line Breaks", "Use br to force a line break inside text.", "<p>Hello<br>World</p>", (code) => code.includes("<br")]
        ]
      },
      {
        title: "HTML Containers",
        difficulty: "Beginner",
        intro: "Group content using general HTML containers before moving into CSS layout.",
        topics: [
          ["Div Containers", "Use div to group related content blocks.", "<div><h2>Card Title</h2><p>Card text.</p></div>", (code) => code.includes("<div")],
          ["Span Elements", "Use span for small inline pieces of text.", "<p>Save <span>20%</span> today.</p>", (code) => code.includes("<span")],
          ["Nested Structure", "Build one container inside another container.", "<div><section><p>Nested content</p></section></div>", (code) => code.includes("<div") && code.includes("<section")]
        ]
      },
      {
        title: "HTML Head Essentials",
        difficulty: "Intermediate",
        intro: "Strengthen the document head with titles, icons, and useful page metadata.",
        topics: [
          ["Page Titles", "Every HTML page should have a clear title element.", "<head><title>My Portfolio</title></head>", (code) => code.includes("<title>")],
          ["Favicons", "Use a link element to connect a favicon.", "<link rel=\"icon\" href=\"favicon.ico\">", (code) => code.includes("rel=\"icon\"")],
          ["Theme Color", "Use meta theme-color to style the browser UI on supported devices.", "<meta name=\"theme-color\" content=\"#111111\">", (code) => code.includes("theme-color")]
        ]
      },
      {
        title: "Buttons and Actions",
        difficulty: "Beginner",
        intro: "Create clear interactive controls with native HTML buttons and input actions.",
        topics: [
          ["Button Types", "Buttons can be used for submit, reset, and generic actions.", "<button type=\"button\">Click Me</button>", (code) => code.includes("<button")],
          ["Submit Buttons", "Use a submit button inside a form.", "<form><button type=\"submit\">Send</button></form>", (code) => code.includes("type=\"submit\"")],
          ["Reset Buttons", "A reset button returns form fields to their initial state.", "<form><button type=\"reset\">Reset</button></form>", (code) => code.includes("type=\"reset\"")]
        ]
      },
      {
        title: "Input Types",
        difficulty: "Intermediate",
        intro: "Learn more useful HTML input types for common forms.",
        topics: [
          ["Password Inputs", "Password fields hide characters as users type.", "<input type=\"password\" placeholder=\"Password\">", (code) => code.includes("type=\"password\"")],
          ["Number Inputs", "Number fields are useful for ages, quantities, and totals.", "<input type=\"number\" min=\"1\" max=\"10\">", (code) => code.includes("type=\"number\"")],
          ["Date Inputs", "Date inputs give users a calendar picker in modern browsers.", "<input type=\"date\">", (code) => code.includes("type=\"date\"")]
        ]
      },
      {
        title: "Selection Controls",
        difficulty: "Intermediate",
        intro: "Offer users choices with select menus and grouped fields.",
        topics: [
          ["Select Menus", "Use select and option to build dropdown choices.", "<select><option>HTML</option><option>CSS</option></select>", (code) => code.includes("<select") && code.includes("<option")],
          ["Fieldsets", "Fieldsets group related form inputs together.", "<fieldset><legend>Account</legend><input type=\"text\"></fieldset>", (code) => code.includes("<fieldset") && code.includes("<legend")],
          ["Option Groups", "Use optgroup to organize dropdown options.", "<select><optgroup label=\"Frontend\"><option>HTML</option></optgroup></select>", (code) => code.includes("<optgroup")]
        ]
      },
      {
        title: "Advanced Semantics",
        difficulty: "Advanced",
        intro: "Use more descriptive HTML to make content easier to understand and maintain.",
        topics: [
          ["Figure and Figcaption", "Pair media with a caption using figure and figcaption.", "<figure><img src=\"cat.jpg\" alt=\"Cat\"><figcaption>Office cat</figcaption></figure>", (code) => code.includes("<figure") && code.includes("<figcaption")],
          ["Time Element", "Use time to represent dates and times in semantic HTML.", "<time datetime=\"2026-04-04\">April 4, 2026</time>", (code) => code.includes("<time")],
          ["Address Element", "Use address for contact information.", "<address>Email: hello@example.com</address>", (code) => code.includes("<address")]
        ]
      },
      {
        title: "Interactive HTML",
        difficulty: "Advanced",
        intro: "Add built-in interaction using native HTML elements before reaching for JavaScript.",
        topics: [
          ["Details and Summary", "Use details and summary to create collapsible content.", "<details><summary>More Info</summary><p>Hidden text</p></details>", (code) => code.includes("<details") && code.includes("<summary")],
          ["Progress Element", "Show task progress with the progress element.", "<progress value=\"60\" max=\"100\"></progress>", (code) => code.includes("<progress")],
          ["Meter Element", "Use meter for scalar measurements like scores or ranges.", "<meter value=\"0.7\">70%</meter>", (code) => code.includes("<meter")]
        ]
      },
      {
        title: "HTML Utilities",
        difficulty: "Advanced",
        intro: "Use smaller HTML tools like comments, entities, and code elements for cleaner documents.",
        topics: [
          ["Comments", "Comments let you annotate HTML without affecting the page output.", "<!-- Main hero section -->", (code) => code.includes("<!--")],
          ["HTML Entities", "Entities render reserved characters like < and > safely.", "<p>&lt;h1&gt;Hello&lt;/h1&gt;</p>", (code) => code.includes("&lt;")],
          ["Code and Pre", "Use code and pre to show code samples clearly.", "<pre><code>&lt;h1&gt;Hello&lt;/h1&gt;</code></pre>", (code) => code.includes("<pre") && code.includes("<code")]
        ]
      }
    ];

    let nextLessonId = baseLessons.length + 1;
    let nextTopicId = baseLessons.reduce((maxId, lesson) => {
      const lessonMax = Math.max(...lesson.topics.map((topic) => topic.id));
      return Math.max(maxId, lessonMax);
    }, 0) + 1;

    const extraLessons = extraLessonTemplates.map((template) => ({
      id: nextLessonId++,
      title: template.title,
      difficulty: template.difficulty,
      intro: template.intro,
      topics: template.topics.map(([title, description, starter, validator], index) => {
        const topicId = nextTopicId++;
        return {
          id: topicId,
          title,
          difficulty: template.difficulty,
          xp: template.difficulty === "Advanced" ? 95 : template.difficulty === "Intermediate" ? 80 : 60,
          description,
          steps: [
            "Read the example structure carefully.",
            "Type the matching HTML elements in the editor.",
            "Run and check the result before completing the topic."
          ],
          code: starter,
          activityPrompt: `Create a working example for ${title.toLowerCase()}.`,
          activityStarter: starter,
          activityHint: `Use the correct HTML tags for ${title.toLowerCase()}.`,
          validateActivity: validator
        };
      })
    }));

    return baseLessons.concat(extraLessons);
  }

  function totalCompletedLessons() {
    return appState.completedLessons.length || appState.lessonsDone;
  }

  function calculateLevel() {
    return Math.max(1, Math.floor(appState.xp / 200) + 1);
  }

  function getTotalTopicCount() {
    return getLessonData().reduce((total, lesson) => total + (lesson.topics?.length || 0), 0);
  }

  function getQuizData() {
    const lessons = getLessonData();
    const allTopics = lessons.flatMap((lesson) => lesson.topics.map((topic) => topic.title));
    const fallbackTags = ["div", "section", "article", "nav", "form", "table", "img", "audio", "video", "label"];

    return lessons.map((lesson) => {
      const unlocked = lesson.topics.every((topic) => appState.completedLessons.includes(topic.id));
      const completed = appState.completedQuizzes.includes(lesson.id);
      const questions = lesson.topics.slice(0, 3).map((topic, index) => {
        const tagMatch = topic.code.match(/<\s*([a-z0-9]+)/i);
        const correctTag = tagMatch ? tagMatch[1].toLowerCase() : fallbackTags[index % fallbackTags.length];
        const tagOptions = Array.from(new Set([correctTag, ...fallbackTags.filter((tag) => tag !== correctTag).slice(0, 3)]));
        const topicOptions = Array.from(new Set([
          topic.title,
          ...allTopics.filter((title) => title !== topic.title).slice(index * 2, index * 2 + 3)
        ])).slice(0, 4);

        if (index === 0) {
          return {
            question: `Which HTML tag is most closely connected to "${topic.title}"?`,
            options: tagOptions.map((tag) => `<${tag}>`),
            answer: `<${correctTag}>`
          };
        }

        if (index === 1) {
          const correctXp = topic.xp;
          const xpOptions = Array.from(new Set([correctXp, correctXp - 10, correctXp + 10, correctXp + 20])).filter((value) => value > 0);
          return {
            question: `How much XP does "${topic.title}" reward when completed?`,
            options: xpOptions.map((value) => `${value} XP`),
            answer: `${correctXp} XP`
          };
        }

        return {
          question: `Which topic belongs to the "${lesson.title}" lesson group?`,
          options: topicOptions,
          answer: topic.title
        };
      });

      return {
        id: lesson.id,
        title: `${lesson.title} Quiz`,
        difficulty: lesson.difficulty,
        intro: `Answer these questions to prove you understood the ${lesson.title.toLowerCase()} lesson topics.`,
        unlocked,
        completed,
        lessonTitle: lesson.title,
        questionCount: questions.length,
        questions
      };
    });
  }

  function renderAnalytics() {
    const totalTopics = getTotalTopicCount();
    const completedLessons = totalCompletedLessons();
    const nextLevelXp = appState.level * 200;
    const xpToNext = Math.max(0, nextLevelXp - appState.xp);
    const completionRate = totalTopics ? Math.round((completedLessons / totalTopics) * 100) : 0;
    const puzzleTotal = puzzleData.length;
    const puzzleDone = appState.completedPuzzles.length;
    const activityScore = Math.round(
      (appState.xp * 0.35) +
      (completedLessons * 12) +
      (appState.typingBestWpm * 3) +
      (puzzleDone * 20)
    );
    const streak = Math.max(1, Math.min(14, completedLessons + puzzleDone));
    const accountStatus =
      appState.level >= 5 ? "Elite" :
      appState.level >= 3 ? "Advanced" :
      "Standard";
    const lessonPercent = Math.max(0, Math.min(100, totalTopics ? Math.round((completedLessons / totalTopics) * 100) : 0));
    const puzzlePercent = Math.max(0, Math.min(100, puzzleTotal ? Math.round((puzzleDone / puzzleTotal) * 100) : 0));
    const typingPercent = Math.max(0, Math.min(100, Math.round((appState.typingBestWpm / 100) * 100)));
    const quizPercent = Math.max(0, Math.min(100, Math.round((appState.quizzesTaken / 10) * 100)));
    const weeklySeries = [
      Math.max(8, Math.round(lessonPercent * 0.35)),
      Math.max(12, Math.round(lessonPercent * 0.45)),
      Math.max(16, Math.round(quizPercent * 0.5)),
      Math.max(20, Math.round(puzzlePercent * 0.65)),
      Math.max(24, Math.round(typingPercent * 0.75)),
      Math.max(28, Math.round((lessonPercent + quizPercent) / 2)),
      Math.max(30, Math.round((lessonPercent + puzzlePercent + typingPercent) / 3))
    ];
    const lastPoint = weeklySeries[weeklySeries.length - 1];
    const previousPoint = weeklySeries[weeklySeries.length - 2] || lastPoint;
    const chartDelta = previousPoint ? Math.round(((lastPoint - previousPoint) / previousPoint) * 100) : 0;

    const setText = (id, value) => {
      const element = document.getElementById(id);
      if (element) {
        element.textContent = value;
      }
    };

    const setBar = (id, valueId, percent) => {
      const fill = document.getElementById(id);
      const text = document.getElementById(valueId);
      if (fill) {
        fill.style.width = `${percent}%`;
      }
      if (text) {
        text.textContent = `${percent}%`;
      }
    };

    setText("analyticsCompletionRate", `${completionRate}%`);
    setText("analyticsXpToNext", `${xpToNext} XP`);
    setText("analyticsTypingPeak", `${appState.typingBestWpm} WPM`);
    setText("analyticsPuzzleProgress", `${puzzleDone}/${puzzleTotal}`);
    setText("analyticsStudyStreak", `${streak} day${streak === 1 ? "" : "s"}`);
    setText("analyticsActivityScore", activityScore);
    setText("analyticsAccountStatus", accountStatus);
    setText("analyticsChartDelta", `${chartDelta >= 0 ? "+" : ""}${chartDelta}%`);

    setBar("analyticsBarLessons", "analyticsBarLessonsValue", lessonPercent);
    setBar("analyticsBarPuzzles", "analyticsBarPuzzlesValue", puzzlePercent);
    setBar("analyticsBarTyping", "analyticsBarTypingValue", typingPercent);
    setBar("analyticsBarQuizzes", "analyticsBarQuizzesValue", quizPercent);

    const linePoints = weeklySeries.map((value, index) => {
      const x = (index / (weeklySeries.length - 1)) * 320;
      const y = 150 - (value / 100) * 120;
      return `${x},${y}`;
    }).join(" ");

    const lineGlow = document.getElementById("analyticsLineGlow");
    const linePath = document.getElementById("analyticsLinePath");
    const dots = document.getElementById("analyticsLineDots");
    if (lineGlow) lineGlow.setAttribute("points", linePoints);
    if (linePath) linePath.setAttribute("points", linePoints);
    if (dots) {
      dots.innerHTML = weeklySeries.map(() => '<span class="line-dot"></span>').join("");
    }
  }

  function updateDashboard() {
    appState.level = calculateLevel();

    const nextLevelXp = appState.level * 200;
    const previousLevelXp = (appState.level - 1) * 200;
    const progressWithinLevel = ((appState.xp - previousLevelXp) / (nextLevelXp - previousLevelXp)) * 100;

    const setText = (id, value) => {
      const element = document.getElementById(id);
      if (element) {
        element.textContent = value;
      }
    };

    setText("sidebarUsername", appState.nickname || appState.user);
    setText("sidebarLevel", appState.level);
    setText("level", appState.level);
    setText("xp", appState.xp);
    setText("lessonsDone", totalCompletedLessons());
    setText("quizzesTaken", appState.quizzesTaken);
    setText("nextLevelDisplay", appState.level + 1);
    setText("xpProgressLabel", `${appState.xp}/${nextLevelXp} XP`);

    renderAvatar();

    const progress = document.getElementById("progress");
    if (progress) {
      progress.style.width = `${Math.max(8, Math.min(100, progressWithinLevel))}%`;
    }

    renderBadges();
    renderAchievements();
    renderAnalytics();
    updateProfileFields();
    saveState();
  }

  function renderBadges() {
    const badges = document.getElementById("badges");
    if (!badges) {
      return;
    }

    const items = [
      { label: "Fast Learner", value: `${appState.xp} XP` },
      { label: "Lessons", value: `${totalCompletedLessons()} done` },
      { label: "Typing Best", value: `${appState.typingBestWpm} WPM` }
    ];

    badges.innerHTML = items.map((item) => `
      <div class="badge-item">
        <strong>${item.label}</strong>
        <span>${item.value}</span>
      </div>
    `).join("");
  }

  function renderAchievements() {
    const grid = document.querySelector(".achievements-grid");
    const count = document.getElementById("achievementsCount");
    if (!grid || !count) {
      return;
    }

    const completedLessons = totalCompletedLessons();
    const achievements = [];

    const pushGenerated = (prefix, emojiSet, thresholds, currentValue, suffix, descriptionPrefix) => {
      thresholds.forEach((threshold, index) => {
        achievements.push({
          emoji: emojiSet[index % emojiSet.length],
          name: `${prefix} ${index + 1}`,
          unlocked: currentValue >= threshold,
          description: `${descriptionPrefix} ${threshold} ${suffix}.`
        });
      });
    };

    pushGenerated("Lesson Trail", ["🌱", "📘", "📚", "🧠", "🏗️", "🛠️", "🧭", "🎓", "📖", "🏛️"], [1,2,3,4,5,6,7,8,9,10,12,14,16,18,20], completedLessons, "lessons", "Complete");
    pushGenerated("XP Milestone", ["⚡", "💠", "💎", "🏦", "🌟", "🏵️", "🔷", "🪙", "✨", "🌠"], [100,200,300,400,500,600,700,800,900,1000,1200,1400,1600,1800,2000], appState.xp, "XP", "Reach");
    pushGenerated("Level Climb", ["🚀", "👑", "🏅", "🌌", "🪐", "🌠", "🎖️", "🏔️", "☄️", "🦅"], [2,3,4,5,6,7,8,9,10,11,12,13,14,15,16], appState.level, "levels", "Reach");
    pushGenerated("Typing Pace", ["⌨️", "🔥", "💨", "⚙️", "🚄", "🎯", "🧿", "📈", "🏎️", "🪄"], [10,15,20,25,30,35,40,45,50,55,60,70,80,90,100], appState.typingBestWpm, "WPM", "Reach");
    pushGenerated("Puzzle Path", ["🧩", "🏆", "🗝️", "🧪", "🛡️", "🔮", "🎲", "🧱", "🕹️", "🎮"], [1,2,3,4,5,6,7,8,9,10], appState.completedPuzzles.length, "puzzles", "Finish");
    pushGenerated("Quiz Track", ["🎯", "📝", "🏹", "📌", "🧾", "📍", "🧪", "🎲", "📎", "📊"], [1,2,3,4,5,6,7,8,9,10], appState.quizzesTaken, "quizzes", "Take");

    achievements.push(
      { emoji: "🔐", name: "Secure Setup", unlocked: appState.sessionLock, description: "Turn on session lock in settings." },
      { emoji: "🔔", name: "Alert Ready", unlocked: appState.loginAlerts, description: "Keep login alerts enabled." },
      { emoji: "💡", name: "Guided Learner", unlocked: appState.lessonHints, description: "Use lesson hints while learning." },
      { emoji: "🔊", name: "Sound Check", unlocked: appState.soundEffects, description: "Turn on sound effects in settings." },
      { emoji: "👤", name: "Profile Keeper", unlocked: Boolean(appState.nickname && appState.email), description: "Add a nickname and email to your profile." },
      { emoji: "🪪", name: "Bio Writer", unlocked: Boolean(appState.bio && appState.bio.trim().length >= 20), description: "Write a bio with at least 20 characters." },
      { emoji: "📡", name: "Live Analyst", unlocked: appState.xp >= 150 && completedLessons >= 3, description: "Build momentum in both XP and lessons." },
      { emoji: "🧬", name: "All Rounder", unlocked: appState.xp >= 500 && appState.typingBestWpm >= 30 && appState.completedPuzzles.length >= 3, description: "Balance XP, typing, and puzzle progress." },
      { emoji: "🏁", name: "Momentum Maker", unlocked: completedLessons >= 5 && appState.quizzesTaken >= 4, description: "Push both lessons and quizzes forward." },
      { emoji: "💯", name: "Century Board", unlocked: achievements.filter((item) => item.unlocked).length >= 50, description: "Unlock 50 achievements on your way to the top." },
      { emoji: "📈", name: "Progress Watcher", unlocked: appState.xp >= 250 && appState.level >= 2, description: "Reach solid progress across XP and level." },
      { emoji: "🧱", name: "Foundation Strong", unlocked: completedLessons >= 10 && appState.xp >= 400, description: "Pair lesson depth with XP growth." },
      { emoji: "🎯", name: "Precision Path", unlocked: appState.quizzesTaken >= 3 && appState.typingBestWpm >= 25, description: "Build quiz and typing momentum together." },
      { emoji: "🧭", name: "Navigator", unlocked: completedLessons >= 12, description: "Keep moving deeper into the lesson path." },
      { emoji: "🪙", name: "Reward Seeker", unlocked: appState.xp >= 750, description: "Push your XP total into the high range." },
      { emoji: "🕹️", name: "Game Ready", unlocked: appState.completedPuzzles.length >= 2 && appState.typingBestWpm >= 15, description: "Make progress in both games areas." },
      { emoji: "🧠", name: "Knowledge Stack", unlocked: completedLessons >= 15 && appState.quizzesTaken >= 5, description: "Strengthen both study and quiz habits." },
      { emoji: "🌠", name: "Sky Climber", unlocked: appState.level >= 6, description: "Rise to level 6." },
      { emoji: "🏹", name: "Target Locked", unlocked: appState.typingBestWpm >= 50 && appState.quizzesTaken >= 5, description: "Combine speed with steady quiz practice." },
      { emoji: "🔷", name: "Polished Profile", unlocked: Boolean(appState.nickname && appState.email && appState.bio && appState.bio.trim().length >= 30), description: "Complete a fuller profile setup." }
    );

    count.textContent = `${achievements.filter((item) => item.unlocked).length}/${achievements.length}`;
    grid.innerHTML = achievements.map((item) => `
      <div class="achievement-card ${item.unlocked ? "unlocked" : "locked"}">
        <div class="achievement-icon">${item.emoji}</div>
        <h5>${item.name}</h5>
        <p>${item.description}</p>
      </div>
    `).join("");
  }

  function updateProfileFields() {
    const nickname = document.getElementById("nickname");
    const email = document.getElementById("email");
    const phone = document.getElementById("phone");
    const bio = document.getElementById("bio");
    if (nickname) nickname.value = appState.nickname;
    if (email) email.value = appState.email;
    if (phone) phone.value = appState.phone;
    if (bio) bio.value = appState.bio;
    renderAvatar();
    syncAvatarPickerUI();
    renderVerificationUI();
  }

  function syncSettingsUI() {
    const ids = {
      darkModeToggle: appState.darkMode,
      sessionLockToggle: appState.sessionLock,
      loginAlertsToggle: appState.loginAlerts,
      lessonHintsToggle: appState.lessonHints,
      soundEffectsToggle: appState.soundEffects
    };

    Object.entries(ids).forEach(([id, value]) => {
      const element = document.getElementById(id);
      if (element) {
        element.checked = value;
      }
    });
  }

  function showNotification(message, type = "info") {
    const container = document.getElementById("popupContainer");
    if (!container) {
      return;
    }

    const popup = document.createElement("div");
    popup.className = `popup ${type}`;
    popup.textContent = message;
    container.appendChild(popup);
    setTimeout(() => popup.remove(), 3000);
  }

  let pendingEmailCode = "";
  let pendingEmailExpiresAt = 0;
  let pendingPhoneCode = "";
  let pendingPhoneExpiresAt = 0;

  function setAccountStatus(message) {
    const element = document.getElementById("accountStatus");
    if (element) {
      element.textContent = message;
    }
  }

  function setVerifyHelp(id, message) {
    const element = document.getElementById(id);
    if (element) {
      element.textContent = message;
    }
  }

  function setVerifyBadge(id, verified) {
    const badge = document.getElementById(id);
    if (!badge) {
      return;
    }
    badge.textContent = verified ? "Verified" : "Unverified";
    badge.classList.toggle("verified", verified);
  }

  function renderVerificationUI() {
    setVerifyBadge("emailVerifyBadge", appState.emailVerified);
    setVerifyBadge("phoneVerifyBadge", appState.phoneVerified);
  }

  function clearPendingEmailVerification() {
    pendingEmailCode = "";
    pendingEmailExpiresAt = 0;
    const input = document.getElementById("emailVerifyCode");
    if (input) input.value = "";
    setVerifyHelp("emailVerifyHelp", "");
  }

  function clearPendingPhoneVerification() {
    pendingPhoneCode = "";
    pendingPhoneExpiresAt = 0;
    const input = document.getElementById("phoneVerifyCode");
    if (input) input.value = "";
    setVerifyHelp("phoneVerifyHelp", "");
  }

  function generateSixDigitCode() {
    const digits = new Uint32Array(1);
    crypto.getRandomValues(digits);
    return String(digits[0] % 1000000).padStart(6, "0");
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());
  }

  function normalizePhone(value) {
    return String(value).replace(/[^\d+]/g, "");
  }

  function isValidPhone(value) {
    const normalized = normalizePhone(value);
    const digitsOnly = normalized.replace(/\D/g, "");
    return digitsOnly.length >= 10 && digitsOnly.length <= 15;
  }

  function sendEmailVerificationCode() {
    const email = appState.email || document.getElementById("email")?.value.trim();
    if (!email || !isValidEmail(email)) {
      setVerifyHelp("emailVerifyHelp", "Enter a valid email first, then press Send Code.");
      return;
    }

    pendingEmailCode = generateSixDigitCode();
    pendingEmailExpiresAt = Date.now() + 5 * 60 * 1000;
    setVerifyHelp("emailVerifyHelp", "Code sent. Enter the 6-digit code to verify.");
    showNotification(`Email code sent (demo): ${pendingEmailCode}`, "info");
  }

  function verifyEmailCode() {
    if (!pendingEmailCode || Date.now() > pendingEmailExpiresAt) {
      clearPendingEmailVerification();
      setVerifyHelp("emailVerifyHelp", "Code expired. Send a new code.");
      return;
    }

    const input = document.getElementById("emailVerifyCode")?.value.trim() || "";
    if (input !== pendingEmailCode) {
      setVerifyHelp("emailVerifyHelp", "Incorrect code. Try again.");
      return;
    }

    appState.emailVerified = true;
    clearPendingEmailVerification();
    saveCurrentAccount();
    saveState();
    renderVerificationUI();
    setVerifyHelp("emailVerifyHelp", "Email verified.");
    showNotification("Email verified", "info");
  }

  function sendPhoneVerificationCode() {
    const phone = appState.phone || document.getElementById("phone")?.value.trim();
    if (!phone || !isValidPhone(phone)) {
      setVerifyHelp("phoneVerifyHelp", "Enter a valid phone number first, then press Send Code.");
      return;
    }

    pendingPhoneCode = generateSixDigitCode();
    pendingPhoneExpiresAt = Date.now() + 5 * 60 * 1000;
    setVerifyHelp("phoneVerifyHelp", "Code sent. Enter the 6-digit code to verify.");
    showNotification(`Phone code sent (demo): ${pendingPhoneCode}`, "info");
  }

  function verifyPhoneCode() {
    if (!pendingPhoneCode || Date.now() > pendingPhoneExpiresAt) {
      clearPendingPhoneVerification();
      setVerifyHelp("phoneVerifyHelp", "Code expired. Send a new code.");
      return;
    }

    const input = document.getElementById("phoneVerifyCode")?.value.trim() || "";
    if (input !== pendingPhoneCode) {
      setVerifyHelp("phoneVerifyHelp", "Incorrect code. Try again.");
      return;
    }

    appState.phoneVerified = true;
    clearPendingPhoneVerification();
    saveCurrentAccount();
    saveState();
    renderVerificationUI();
    setVerifyHelp("phoneVerifyHelp", "Phone verified.");
    showNotification("Phone verified", "info");
  }

  function changePassword() {
    setAccountStatus("");
    if (!isAuthenticated()) {
      setAccountStatus("Login first to change password.");
      return;
    }

    const current = document.getElementById("currentPassword")?.value || "";
    const next = document.getElementById("newPassword")?.value || "";
    const confirm = document.getElementById("confirmNewPassword")?.value || "";

    if (!current || next.length < 6 || next !== confirm) {
      setAccountStatus("Fill the form and make sure passwords match (6+ chars).");
      return;
    }

    const accounts = getAccounts();
    const username = getSessionUser();
    const account = accounts[username];
    if (!account || account.password !== current) {
      setAccountStatus("Current password is incorrect.");
      return;
    }

    accounts[username] = { ...account, password: next };
    saveAccounts(accounts);
    setAccountStatus("Password updated.");
    showNotification("Password changed", "info");

    document.getElementById("currentPassword").value = "";
    document.getElementById("newPassword").value = "";
    document.getElementById("confirmNewPassword").value = "";
  }

  function exportAccountData() {
    const payload = {
      exportedAt: new Date().toISOString(),
      user: appState.user,
      state: appState,
      accounts: getAccounts()
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "codelab-export.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setAccountStatus("Exported account data.");
  }

  function clearLocalData() {
    setAccountStatus("");
    const ok = confirm("This will clear local CodeLab data (accounts, progress, settings). Continue?");
    if (!ok) {
      return;
    }
    localStorage.removeItem(storageKey);
    localStorage.removeItem(accountsKey);
    localStorage.removeItem(sessionKey);
    location.reload();
  }

  function playSuccessAnimation(message, callback) {
    const overlay = document.getElementById("successOverlay");
    const text = document.getElementById("successOverlayText");

    if (!overlay || !text) {
      if (typeof callback === "function") {
        callback();
      }
      return;
    }

    text.textContent = message;
    overlay.classList.add("active");

    setTimeout(() => {
      overlay.classList.remove("active");
      if (typeof callback === "function") {
        callback();
      }
    }, 1050);
  }

  function showAuthTab(tabName) {
    const loginTab = document.getElementById("loginTabContent");
    const signupTab = document.getElementById("signupTabContent");
    if (!loginTab || !signupTab) {
      return;
    }

    loginTab.classList.toggle("active", tabName === "login");
    signupTab.classList.toggle("active", tabName === "signup");
  }

  function showAuthInterface() {
    const auth = document.getElementById("authContainer");
    const main = document.getElementById("mainInterface");
    if (auth) auth.style.display = "flex";
    if (main) main.style.display = "none";
    setUiMode("auth");
    showAuthTab("login");
  }

  function showMainInterface() {
    const auth = document.getElementById("authContainer");
    const main = document.getElementById("mainInterface");
    if (auth) auth.style.display = "none";
    if (main) main.style.display = "flex";
    setUiMode("main");
  }

  function showPage(pageId) {
    const settings = document.getElementById("settings");
    const settingsOverlay = document.getElementById("settingsOverlay");
    if (settings?.classList.contains("open")) {
      settings.classList.remove("open");
      settings.setAttribute("aria-hidden", "true");
    }
    if (settingsOverlay?.classList.contains("open")) {
      settingsOverlay.classList.remove("open");
      settingsOverlay.setAttribute("aria-hidden", "true");
    }

    document.querySelectorAll(".page").forEach((page) => {
      page.classList.remove("active");
      page.style.display = "none";
    });

    document.querySelectorAll(".nav-btn").forEach((button) => {
      button.classList.remove("active");
    });

    const page = document.getElementById(pageId);
    if (page) {
      page.classList.add("active");
      page.style.display = "block";
    }

    const activeButton = document.querySelector(`.nav-btn[onclick="showPage('${pageId}')"]`);
    if (activeButton) {
      activeButton.classList.add("active");
    }

    if (pageId === "lesson") {
      goBackToLessons();
    }
    if (pageId === "quizzes") {
      goBackToQuizzes();
    }
    if (["dashboard", "lesson", "quizzes", "achievements"].includes(pageId)) {
      triggerPageMasonry(pageId);
    }

    if (isMobileLayout()) {
      setDrawerOpen(false);
      const main = document.querySelector(".main");
      if (main) {
        try {
          main.scrollTo({ top: 0, behavior: "smooth" });
        } catch {
          main.scrollTop = 0;
        }
      }
      if (page) {
        try {
          page.scrollTo({ top: 0, behavior: "smooth" });
        } catch {
          page.scrollTop = 0;
        }
      }
    }
  }

  function setupNavigationClicks() {
    const nav = document.querySelector(".nav-links");
    if (!nav) {
      return;
    }

    // Use event delegation so taps work reliably on mobile (even if inline onclick is blocked/quirky).
    nav.addEventListener("click", (event) => {
      const button = event.target?.closest?.(".nav-btn");
      const pageId = button?.dataset?.page;
      if (!button || !pageId) {
        return;
      }
      event.preventDefault();
      showPage(pageId);
    });
  }

  function triggerPageMasonry(pageId) {
    const page = document.getElementById(pageId);
    if (!page) {
      return;
    }

    const selectorsByPage = {
      dashboard: [".page-header", ".stat-box", ".progress-container", ".badge-item", ".analytics-panel", ".analytics-card", ".analytics-mini", ".chart-card"],
      lesson: [".page-header", ".topic-card", "#lessonDetail", "#lessonDetail .lesson-header", "#lessonDetailIntro", "#lessonTopicsGrid .topic-card", "#lessonContent", "#lessonContent .lesson-header", "#lessonContent .lesson-body", "#lessonContent .activity-section"],
      quizzes: [".page-header", ".quiz-card", "#quizContent", "#quizContent .lesson-header", "#quizContent .quiz-panel", "#quizQuestions .quiz-question", "#quizResult"],
      achievements: [".page-header", ".achievement-card"]
    };

    const elements = [];
    const seen = new Set();
    (selectorsByPage[pageId] || [".page-header"]).forEach((selector) => {
      page.querySelectorAll(selector).forEach((element) => {
        const isVisible = element.offsetParent !== null || getComputedStyle(element).display !== "none";
        if (!seen.has(element) && isVisible) {
          seen.add(element);
          elements.push(element);
        }
      });
    });

    elements.forEach((element, index) => {
      const delay = Math.min(0.92, 0.04 + index * 0.08);
      element.style.setProperty("--masonry-delay", `${delay}s`);
    });

    page.classList.remove("masonry-animate");
    void page.offsetWidth;
    page.classList.add("masonry-animate");
  }

  function renderQuizzes() {
    const grid = document.getElementById("quizGrid");
    const badge = document.getElementById("quizzesCountBadge");
    if (!grid || !badge) {
      return;
    }

    const quizzes = getQuizData();
    const unlockedCount = quizzes.filter((quiz) => quiz.unlocked).length;
    badge.textContent = `${unlockedCount}/${quizzes.length} Unlocked`;

    grid.innerHTML = quizzes.map((quiz) => `
      <article class="topic-card quiz-card ${quiz.unlocked ? "" : "locked"}" data-quiz-id="${quiz.id}">
        <div>
          <div class="topic-icon">${quiz.completed ? "✓" : quiz.unlocked ? "Q" : "🔒"}</div>
          <h4>${quiz.title}</h4>
          <p>${quiz.unlocked ? quiz.intro : `Complete all topics in ${quiz.lessonTitle} to unlock this quiz.`}</p>
        </div>
        <span class="topic-xp">${quiz.completed ? "Completed" : quiz.unlocked ? `${quiz.questionCount} Questions` : "Locked"}</span>
      </article>
    `).join("");

    grid.querySelectorAll(".quiz-card").forEach((card) => {
      card.addEventListener("click", () => {
        const quizId = Number(card.dataset.quizId);
        const quiz = quizzes.find((item) => item.id === quizId);
        if (quiz) {
          loadQuizContent(quiz);
        }
      });
    });
  }

  function loadQuizContent(quiz) {
    if (!quiz.unlocked) {
      showNotification("Finish the related lesson topics first to unlock this quiz.", "error");
      return;
    }

    currentQuiz = quiz;
    document.getElementById("quizGrid").style.display = "none";
    document.getElementById("quizContent").style.display = "block";
    document.getElementById("quizTitle").textContent = quiz.title;
    document.getElementById("quizBadge").textContent = quiz.completed ? "Completed" : quiz.difficulty;
    document.getElementById("quizIntro").textContent = quiz.intro;
    document.getElementById("quizResult").textContent = "";
    document.getElementById("quizResult").className = "activity-result";

    const questionsEl = document.getElementById("quizQuestions");
    questionsEl.innerHTML = quiz.questions.map((question, index) => `
      <div class="quiz-question">
        <h5>${index + 1}. ${question.question}</h5>
        <div class="quiz-options">
          ${question.options.map((option, optionIndex) => `
            <label class="quiz-option">
              <input type="radio" name="quiz-question-${index}" value="${escapeHtml(option)}">
              <span>${option}</span>
            </label>
          `).join("")}
        </div>
      </div>
    `).join("");
  }

  function submitQuiz() {
    if (!currentQuiz) {
      return;
    }

    let score = 0;
    let answered = 0;

    currentQuiz.questions.forEach((question, index) => {
      const selected = document.querySelector(`input[name="quiz-question-${index}"]:checked`);
      if (selected) {
        answered += 1;
        if (selected.value === question.answer) {
          score += 1;
        }
      }
    });

    const result = document.getElementById("quizResult");
    if (answered !== currentQuiz.questions.length) {
      result.textContent = "Answer every question before submitting the quiz.";
      result.className = "activity-result error";
      return;
    }

    const passed = score >= Math.ceil(currentQuiz.questions.length * 0.67);
    if (passed) {
      if (!appState.completedQuizzes.includes(currentQuiz.id)) {
        appState.completedQuizzes.push(currentQuiz.id);
        appState.quizzesTaken += 1;
        appState.xp += 40;
      }
      updateDashboard();
      result.textContent = `Quiz passed. Score: ${score}/${currentQuiz.questions.length}. You earned +40 XP.`;
      result.className = "activity-result success";
      showNotification(`Quiz complete: ${currentQuiz.title}`, "xp");
      renderQuizzes();
    } else {
      result.textContent = `Score: ${score}/${currentQuiz.questions.length}. Review the lesson and try again.`;
      result.className = "activity-result error";
    }
  }

  function goBackToQuizzes() {
    currentQuiz = null;
    document.getElementById("quizContent").style.display = "none";
    document.getElementById("quizGrid").style.display = "grid";
    renderQuizzes();
  }

  function renderLessons() {
    const lessons = getLessonData();
    const grid = document.getElementById("topicGrid");
    if (!grid) {
      return;
    }

    grid.innerHTML = lessons.map((lesson) => `
      <article class="topic-card lesson-card" data-lesson-id="${lesson.id}">
        <div class="topic-icon">${lesson.difficulty === "Intermediate" ? "I" : "B"}</div>
        <h4>${lesson.title}</h4>
        <p>${lesson.intro}</p>
        <span class="topic-xp">${lesson.topics.length} topics</span>
      </article>
    `).join("");

    grid.querySelectorAll(".lesson-card").forEach((card) => {
      card.addEventListener("click", () => {
        const lessonId = Number(card.dataset.lessonId);
        const lesson = lessons.find((item) => item.id === lessonId);
        if (lesson) {
          loadLessonDetail(lesson);
        }
      });
    });
  }

  function loadLessonDetail(lesson) {
    currentLessonGroup = lesson;
    document.getElementById("topicGrid").style.display = "none";
    document.getElementById("lessonContent").style.display = "none";
    document.getElementById("lessonDetail").style.display = "block";
    document.getElementById("lessonDetailTitle").textContent = lesson.title;
    document.getElementById("lessonDetailBadge").textContent = lesson.difficulty;
    document.getElementById("lessonDetailIntro").textContent = lesson.intro;

    const grid = document.getElementById("lessonTopicsGrid");
    grid.innerHTML = lesson.topics.map((topic) => `
      <article class="topic-card lesson-topic" data-topic-id="${topic.id}">
        <div class="topic-icon">T</div>
        <h4>${topic.title}</h4>
        <p>${topic.description}</p>
        <span class="topic-xp">+${topic.xp} XP</span>
      </article>
    `).join("");

    grid.querySelectorAll(".lesson-topic").forEach((card) => {
      card.addEventListener("click", () => {
        const topicId = Number(card.dataset.topicId);
        const topic = lesson.topics.find((item) => item.id === topicId);
        if (topic) {
          loadLessonContent(topic);
        }
      });
    });
  }

  function loadLessonContent(topic) {
    currentTopic = topic;
    document.getElementById("lessonDetail").style.display = "none";
    document.getElementById("lessonContent").style.display = "block";

    document.getElementById("lessonTitle").textContent = topic.title;
    document.getElementById("lessonBadge").textContent = topic.difficulty;
    document.getElementById("lessonDescription").textContent = topic.description;

    const steps = document.getElementById("lessonSteps");
    steps.innerHTML = topic.steps.map((step) => `<li>${step}</li>`).join("");

    document.getElementById("lessonCode").innerHTML = `<pre class="code-block"><code>${escapeHtml(topic.code)}</code></pre>`;
    document.getElementById("activityPrompt").textContent = topic.activityPrompt;
    document.getElementById("activityCode").value = topic.activityStarter;
    document.getElementById("activityOutput").srcdoc = topic.activityStarter;
    document.getElementById("activityHint").textContent = topic.activityHint;
    document.getElementById("activityHint").style.display = "none";
    document.getElementById("activityResult").textContent = "";
    document.getElementById("activityResult").className = "activity-result";
    document.getElementById("completeLessonBtn").style.display = "none";
    document.getElementById("checkActivityBtn").style.display = "inline-flex";
  }

  function runActivity() {
    document.getElementById("activityOutput").srcdoc = document.getElementById("activityCode").value;
  }

  function checkActivity() {
    if (!currentTopic) {
      return;
    }

    const code = document.getElementById("activityCode").value;
    const result = document.getElementById("activityResult");
    const isCorrect = typeof currentTopic.validateActivity === "function" && currentTopic.validateActivity(code);

    if (isCorrect) {
      result.textContent = "Correct answer. You can now complete the lesson.";
      result.className = "activity-result success";
      document.getElementById("completeLessonBtn").style.display = "inline-flex";
      document.getElementById("checkActivityBtn").style.display = "none";
    } else {
      result.textContent = "That still needs a small fix. Check the hint and try again.";
      result.className = "activity-result error";
      if (appState.lessonHints) {
        document.getElementById("activityHint").style.display = "block";
      }
    }
  }

  function completeLesson() {
    if (!currentTopic) {
      return;
    }

    const code = document.getElementById("activityCode")?.value ?? "";
    const requiresValidation = typeof currentTopic.validateActivity === "function";
    const isCorrect = !requiresValidation || currentTopic.validateActivity(code);

    if (!isCorrect) {
      const result = document.getElementById("activityResult");
      if (result) {
        result.textContent = "Finish the activity first (click Check Answer) before completing the lesson.";
        result.className = "activity-result error";
      }
      if (appState.lessonHints) {
        document.getElementById("activityHint").style.display = "block";
      }
      document.getElementById("completeLessonBtn").style.display = "none";
      document.getElementById("checkActivityBtn").style.display = "inline-flex";
      return;
    }

    const alreadyCompleted = appState.completedLessons.includes(currentTopic.id);
    if (!alreadyCompleted) {
      appState.completedLessons.push(currentTopic.id);
      appState.xp += currentTopic.xp;
    }

    appState.lessonsDone = totalCompletedLessons();
    updateDashboard();
    renderQuizzes();
    showNotification(alreadyCompleted ? "Lesson already completed." : `Lesson complete: +${currentTopic.xp} XP`, alreadyCompleted ? "info" : "xp");
    goBackToTopics();
  }

  function goBackToLessons() {
    currentLessonGroup = null;
    document.getElementById("lessonContent").style.display = "none";
    document.getElementById("lessonDetail").style.display = "none";
    document.getElementById("topicGrid").style.display = "grid";
    renderLessons();
  }

  function goBackToTopics() {
    document.getElementById("lessonContent").style.display = "none";
    if (currentLessonGroup) {
      loadLessonDetail(currentLessonGroup);
    } else {
      goBackToLessons();
    }
  }

  function toggleSettings() {
    const settings = document.getElementById("settings");
    const overlay = document.getElementById("settingsOverlay");
    if (!settings || !overlay) {
      return;
    }

    const willOpen = !settings.classList.contains("open");
    syncSettingsUI();
    if (willOpen && isMobileLayout()) {
      setDrawerOpen(false);
    }
    settings.classList.toggle("open", willOpen);
    overlay.classList.toggle("open", willOpen);
    settings.setAttribute("aria-hidden", willOpen ? "false" : "true");
    overlay.setAttribute("aria-hidden", willOpen ? "false" : "true");

    if (willOpen) {
      // Small delay so the opening transition feels intentional.
      setTimeout(() => {
        const focusTarget = settings.querySelector("button, input, textarea, select");
        focusTarget?.focus?.();
      }, 60);
    }
  }

  function toggleDark() {
    appState.darkMode = !appState.darkMode;
    document.body.classList.toggle("dark", appState.darkMode);
    document.body.classList.toggle("light", !appState.darkMode);
    syncSettingsUI();
    saveState();
  }

  function toggleSetting(settingName) {
    if (!(settingName in appState)) {
      return;
    }

    appState[settingName] = !appState[settingName];
    syncSettingsUI();
    saveState();

    const labels = {
      sessionLock: "Session lock",
      loginAlerts: "Login alerts",
      lessonHints: "Lesson hints",
      soundEffects: "Sound effects"
    };

    showNotification(`${labels[settingName] || "Setting"} ${appState[settingName] ? "enabled" : "disabled"}`, "info");
  }

  function saveProfile() {
    const nextNickname = document.getElementById("nickname").value.trim() || "Demo User";
    const nextEmail = document.getElementById("email").value.trim();
    const nextPhone = document.getElementById("phone")?.value.trim() || "";
    const nextBio = document.getElementById("bio").value.trim();

    const emailChanged = nextEmail !== appState.email;
    const phoneChanged = nextPhone !== appState.phone;

    appState.nickname = nextNickname;
    appState.email = nextEmail;
    appState.phone = nextPhone;
    appState.bio = nextBio;

    if (emailChanged) {
      appState.emailVerified = false;
      clearPendingEmailVerification();
    }
    if (phoneChanged) {
      appState.phoneVerified = false;
      clearPendingPhoneVerification();
    }
    saveCurrentAccount();
    updateDashboard();
    setProfileStatus("Profile saved successfully.");
    showNotification("Profile updated", "info");
  }

  function login() {
    const username = document.getElementById("loginUsername").value.trim();
    const password = document.getElementById("loginPassword").value.trim();
    const status = document.getElementById("loginStatus");

    if (!username || !password) {
      status.textContent = "Enter your username and password.";
      return;
    }

    const accounts = getAccounts();
    const account = accounts[username];

    if (!account || account.password !== password) {
      status.textContent = "Invalid username or password.";
      return;
    }

    applyAccountToState(account);
    setAuthenticated(username);
    saveState();
    status.textContent = "";
    playSuccessAnimation("Login successful", () => {
      showMainInterface();
      showPage("dashboard");
      updateDashboard();
      showNotification("Welcome back to CodeLab", "info");
    });
  }

  function register() {
    const username = document.getElementById("signupUsername").value.trim();
    const nickname = document.getElementById("signupNickname").value.trim();
    const password = document.getElementById("signupPassword").value.trim();
    const confirm = document.getElementById("signupConfirm").value.trim();
    const status = document.getElementById("signupStatus");

    if (!username || !nickname || password.length < 6 || password !== confirm) {
      status.textContent = "Please complete the form and make sure passwords match.";
      return;
    }

    const accounts = getAccounts();
    if (accounts[username]) {
      status.textContent = "That username already exists. Please choose another one.";
      return;
    }

    accounts[username] = {
      username,
      password,
      nickname,
      email: "",
      emailVerified: false,
      phone: "",
      phoneVerified: false,
      bio: "Learning HTML and building projects.",
      avatarChoice: "wave",
      customAvatar: ""
    };
    saveAccounts(accounts);

    applyAccountToState(accounts[username]);
    setAuthenticated(username);
    saveState();
    status.textContent = "";
    document.getElementById("signupUsername").value = "";
    document.getElementById("signupNickname").value = "";
    document.getElementById("signupPassword").value = "";
    document.getElementById("signupConfirm").value = "";
    playSuccessAnimation("Account created", () => {
      showMainInterface();
      showPage("dashboard");
      updateDashboard();
      showNotification("Account created successfully", "info");
    });
  }

  function logout() {
    showNotification("Demo session cleared", "info");
    setAuthenticated("");
    const settings = document.getElementById("settings");
    const overlay = document.getElementById("settingsOverlay");
    settings?.classList.remove("open");
    overlay?.classList.remove("open");
    settings?.setAttribute("aria-hidden", "true");
    overlay?.setAttribute("aria-hidden", "true");
    showAuthInterface();
  }

  function forgotPassword() {
    document.getElementById("forgotPasswordModal").style.display = "flex";
  }

  function closeForgotPasswordModal() {
    document.getElementById("forgotPasswordModal").style.display = "none";
  }

  function sendResetCode() {
    const value = document.getElementById("forgotEmailLRN").value.trim();
    const status = document.getElementById("forgotStatus");
    status.textContent = value ? "Reset instructions sent for the demo account." : "Enter an email or LRN first.";
  }

  function showGamesMode(mode) {
    document.querySelectorAll(".games-tabs .editor-tab").forEach((button) => button.classList.remove("active"));
    document.querySelectorAll(".game-section").forEach((section) => section.classList.remove("active"));
    document.querySelector(`.games-tabs .editor-tab[onclick="showGamesMode('${mode}')"]`)?.classList.add("active");
    document.getElementById(`games${mode.charAt(0).toUpperCase()}${mode.slice(1)}`)?.classList.add("active");
  }

  function playCorrectChime() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return;
    }

    if (!audioContext) {
      audioContext = new AudioCtx();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => {});
    }

    const now = audioContext.currentTime;
    const masterGain = audioContext.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    masterGain.connect(audioContext.destination);

    const lead = audioContext.createOscillator();
    lead.type = "sine";
    lead.frequency.setValueAtTime(880, now);
    lead.frequency.exponentialRampToValueAtTime(1320, now + 0.16);
    lead.connect(masterGain);
    lead.start(now);
    lead.stop(now + 0.22);

    const sparkle = audioContext.createOscillator();
    sparkle.type = "triangle";
    sparkle.frequency.setValueAtTime(1760, now + 0.06);
    sparkle.frequency.exponentialRampToValueAtTime(2200, now + 0.24);
    sparkle.connect(masterGain);
    sparkle.start(now + 0.06);
    sparkle.stop(now + 0.28);
  }

  function playWrongBuzz() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return;
    }

    if (!audioContext) {
      audioContext = new AudioCtx();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => {});
    }

    const now = audioContext.currentTime;
    const masterGain = audioContext.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.exponentialRampToValueAtTime(0.14, now + 0.02);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    masterGain.connect(audioContext.destination);

    const osc = audioContext.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.18);
    osc.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  function updateRushStats() {
    const level = Math.max(1, Math.floor(rushScore / 120) + 1);
    document.getElementById("rushScore").textContent = rushScore;
    document.getElementById("rushStreak").textContent = rushStreak;
    document.getElementById("rushLevel").textContent = level;
    document.getElementById("rushTime").textContent = `${rushTimeLeft}s`;
  }

  function formatRushDurationLabel(seconds) {
    return seconds < 60 ? `${seconds}s` : `${Math.round(seconds / 60)}m`;
  }

  function refreshRushStartButtonLabel() {
    const startButton = document.getElementById("rushStartBtn");
    if (!startButton) {
      return;
    }

    startButton.textContent = rushRoundActive ? "↻ Restart Round" : `▶ Start Round (${formatRushDurationLabel(rushRoundDuration)})`;
  }

  function updateRushPauseButton() {
    const pauseButton = document.getElementById("rushPauseBtn");
    if (!pauseButton) {
      return;
    }

    pauseButton.style.display = rushRoundActive || rushPaused ? "inline-flex" : "none";
    pauseButton.textContent = rushPaused ? "▶ Resume" : "⏸️ Pause";
  }

  function setRushDuration(value) {
    const duration = Number(value);
    if (!Number.isFinite(duration) || duration <= 0) {
      return;
    }

    rushRoundDuration = duration;
    if (!rushRoundActive) {
      rushTimeLeft = duration;
      updateRushStats();
    }

    const select = document.getElementById("rushDurationSelect");
    if (select) {
      select.value = String(duration);
    }

    refreshRushStartButtonLabel();
  }

  function setRushResult(message, type = "", visible = true) {
    const result = document.getElementById("rushResult");
    if (!result) {
      return;
    }

    result.textContent = message;
    result.className = `activity-result${type ? ` ${type}` : ""}`;
    result.style.display = visible ? "block" : "none";
  }

  function getRandomRushQuestion() {
    return rushQuestions[Math.floor(Math.random() * rushQuestions.length)];
  }

  function renderRushQuestion() {
    if (!currentRushQuestion) {
      return;
    }

    document.getElementById("rushPromptTitle").textContent = currentRushQuestion.title;
    document.getElementById("rushPromptText").textContent = currentRushQuestion.prompt;
    const options = document.getElementById("rushOptions");
    options.innerHTML = "";
    currentRushQuestion.options.forEach((option) => {
      const button = document.createElement("button");
      button.className = "rush-option";
      button.type = "button";
      button.textContent = option;
      button.addEventListener("click", () => answerRushQuestion(option));
      options.appendChild(button);
    });
  }

  function nextRushQuestion() {
    currentRushQuestion = getRandomRushQuestion();
    renderRushQuestion();
  }

  function finishRushGame() {
    clearInterval(rushTimer);
    rushTimer = null;
    rushRoundActive = false;
    rushPaused = false;
    const xpReward = Math.max(10, Math.round(rushScore / 8));
    appState.xp += xpReward;
    setRushResult(`Round complete. Score ${rushScore}, best streak ${rushStreak}, reward +${xpReward} XP.`, "success");
    updateDashboard();
    Array.from(document.querySelectorAll(".rush-option")).forEach((button) => {
      button.disabled = true;
    });
    refreshRushStartButtonLabel();
    updateRushPauseButton();
  }

  function startRushGame() {
    clearInterval(rushTimer);
    rushTimeLeft = rushRoundDuration;
    rushScore = 0;
    rushStreak = 0;
    rushRoundActive = true;
    rushPaused = false;
    setRushResult("", "", false);
    nextRushQuestion();
    updateRushStats();
    refreshRushStartButtonLabel();
    updateRushPauseButton();

    rushTimer = setInterval(() => {
      rushTimeLeft = Math.max(0, rushTimeLeft - 1);
      updateRushStats();
      if (rushTimeLeft <= 0) {
        finishRushGame();
      }
    }, 1000);
  }

  function pauseRushGame() {
    if (!rushRoundActive && !rushPaused) {
      return;
    }

    const optionButtons = Array.from(document.querySelectorAll(".rush-option"));

    if (!rushPaused) {
      clearInterval(rushTimer);
      rushTimer = null;
      rushRoundActive = false;
      rushPaused = true;
      optionButtons.forEach((button) => {
        button.disabled = true;
      });
      setRushResult("Tag Rush paused.", "info");
      updateRushPauseButton();
      return;
    }

    rushPaused = false;
    rushRoundActive = true;
    optionButtons.forEach((button) => {
      button.disabled = false;
    });
    setRushResult("", "", false);
    updateRushPauseButton();

    rushTimer = setInterval(() => {
      rushTimeLeft = Math.max(0, rushTimeLeft - 1);
      updateRushStats();
      if (rushTimeLeft <= 0) {
        finishRushGame();
      }
    }, 1000);
  }

  function answerRushQuestion(choice) {
    if (!rushRoundActive || !currentRushQuestion) {
      return;
    }

    const buttons = Array.from(document.querySelectorAll(".rush-option"));
    const isCorrect = choice === currentRushQuestion.answer;

    buttons.forEach((button) => {
      button.disabled = true;
      if (button.textContent === currentRushQuestion.answer) {
        button.classList.add("correct");
      } else if (button.textContent === choice && !isCorrect) {
        button.classList.add("wrong");
      }
    });

    if (isCorrect) {
      rushStreak += 1;
      rushScore += 20 + (rushStreak - 1) * 5;
      playCorrectChime();
      setRushResult(`Correct. ${currentRushQuestion.answer} is the best answer.`, "success");
    } else {
      rushStreak = 0;
      playWrongBuzz();
      setRushResult(`Not quite. The best answer was ${currentRushQuestion.answer}.`, "error");
    }

    updateRushStats();
    setTimeout(() => {
      if (!rushRoundActive) {
        return;
      }
      setRushResult("", "", false);
      nextRushQuestion();
    }, 850);
  }

  function skipRushQuestion() {
    if (!rushRoundActive) {
      startRushGame();
      return;
    }

    rushStreak = 0;
    setRushResult(`Skipped. The best answer was ${currentRushQuestion.answer}.`, "info");
    updateRushStats();
    setTimeout(() => {
      if (!rushRoundActive) {
        return;
      }
      setRushResult("", "", false);
      nextRushQuestion();
    }, 700);
  }

  function escapeTypingHtml(value) {
    return String(value).replace(/[&<>"]/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;"
    }[char]));
  }

  function buildTypingText() {
    const words = [];
    for (let i = 0; i < 28; i += 1) {
      words.push(typingWords[Math.floor(Math.random() * typingWords.length)]);
    }
    typingTargetText = words.join(" ");
  }

  function getTypingInputElement() {
    return document.getElementById("typingInput");
  }

  function getTypingMetrics(inputValue = "") {
    const targetWords = typingTargetText ? typingTargetText.split(" ") : [];
    const typedWords = inputValue.trim().split(/\s+/).filter(Boolean);
    const typedChars = inputValue.length;
    const correctChars = [...inputValue].filter((char, index) => char === typingTargetText[index]).length;
    const elapsedSeconds = Math.max(1, typingDuration - remainingTypingSeconds);
    const elapsedMinutes = elapsedSeconds / 60;
    const netWpm = Math.max(0, Math.round((correctChars / 5) / elapsedMinutes));
    const wps = Number((typedWords.length / elapsedSeconds).toFixed(1));
    const accuracy = typedChars ? Math.round((correctChars / typedChars) * 100) : 100;
    const completedWords = typedWords.filter((word, index) => word === targetWords[index]).length;

    return {
      typedChars,
      correctChars,
      accuracy,
      netWpm,
      wps,
      elapsedSeconds,
      completedWords
    };
  }

  function renderTypingText(inputValue = "") {
    const display = document.getElementById("typingDisplay");
    if (!display) {
      return;
    }

    if (!typingTargetText) {
      display.textContent = 'Click "Start Test" to begin →';
      return;
    }

    const typedMarkup = [...typingTargetText.slice(0, inputValue.length)].map((char, index) => {
      const typed = inputValue[index];
      const className = typed === char ? "typing-char-correct" : "typing-char-wrong";
      const shownChar = typed === char ? char : typed;
      return `<span class="${className}">${escapeTypingHtml(shownChar)}</span>`;
    }).join("");

    if (inputValue.length >= typingTargetText.length) {
      display.innerHTML = typedMarkup;
      return;
    }

    const currentChar = escapeTypingHtml(typingTargetText[inputValue.length]);
    const pendingText = escapeTypingHtml(typingTargetText.slice(inputValue.length + 1));
    display.innerHTML = `${typedMarkup}<span class="typing-char-current">${currentChar}</span><span class="typing-char-pending">${pendingText}</span>`;
  }

  function updateTypingDashboard(metrics) {
    document.getElementById("typingWPM").textContent = metrics.netWpm;
    document.getElementById("typingAccuracy").textContent = metrics.accuracy;
    document.getElementById("typingLevel").textContent = Math.max(1, Math.ceil(metrics.netWpm / 15));
    document.getElementById("typingTimeLeft").textContent = `${remainingTypingSeconds}s`;
    document.getElementById("typingChars").textContent = metrics.typedChars;
    document.getElementById("typingWordsDone").textContent = metrics.completedWords;
  }

  function setTypingResult(message, type = "", visible = true) {
    const result = document.getElementById("typingResult");
    if (!result) {
      return;
    }

    result.textContent = message;
    result.className = `activity-result${type ? ` ${type}` : ""}`;
    result.style.display = visible ? "block" : "none";
  }

  function updateTypingResultCards(metrics) {
    document.getElementById("typingResultWpm").textContent = metrics.netWpm;
    document.getElementById("typingResultWps").textContent = metrics.wps.toFixed(1);
    document.getElementById("typingResultAccuracy").textContent = `${metrics.accuracy}%`;
    document.getElementById("typingResultCorrectChars").textContent = metrics.correctChars;
    document.getElementById("typingResultTotalChars").textContent = metrics.typedChars;
    document.getElementById("typingResultTimeUsed").textContent = `${metrics.elapsedSeconds}s`;
  }

  function setTypingResultsVisibility(visible) {
    const resultsGrid = document.getElementById("typingResultsGrid");
    if (resultsGrid) {
      resultsGrid.style.display = visible ? "grid" : "none";
    }
  }

  function formatTypingDurationLabel(seconds) {
    return seconds < 60 ? `${seconds}s` : `${Math.round(seconds / 60)}m`;
  }

  function refreshTypingStartButtonLabel() {
    const startButton = document.getElementById("typingStartBtn");
    if (!startButton) {
      return;
    }

    startButton.textContent = typingTestActive ? "↻ Restart Test" : `▶ Start Test (${formatTypingDurationLabel(typingDuration)})`;
  }

  function setTypingDuration(value) {
    const duration = Number(value);
    if (!Number.isFinite(duration) || duration <= 0) {
      return;
    }

    typingDuration = duration;
    remainingTypingSeconds = duration;
    const select = document.getElementById("typingDurationSelect");
    if (select) {
      select.value = String(duration);
    }
    document.getElementById("typingTimeLeft").textContent = `${duration}s`;
    refreshTypingStartButtonLabel();

    if (!typingTestActive && !typingPaused) {
      document.getElementById("typingProgressBar").style.width = "0%";
    }
  }

  function stopTypingTimer() {
    clearInterval(typingTimer);
    typingTimer = null;
  }

  function syncTypingProgress() {
    const elapsed = typingDuration - remainingTypingSeconds;
    const progress = Math.min(100, (elapsed / typingDuration) * 100);
    document.getElementById("typingProgressBar").style.width = `${progress}%`;
  }

  function tickTypingTimer() {
    const input = getTypingInputElement();
    const elapsedMs = Date.now() - typingStartedAt;
    remainingTypingSeconds = Math.max(0, typingDuration - Math.floor(elapsedMs / 1000));
    syncTypingProgress();
    updateTypingDashboard(getTypingMetrics(input.value));

    if (elapsedMs >= typingDuration * 1000) {
      finishTypingTest();
    }
  }

  function setupTypingGame() {
    if (typingGameInitialized) {
      return;
    }

    const input = getTypingInputElement();
    if (!input) {
      return;
    }

    input.addEventListener("input", () => {
      const limitedValue = input.value.slice(0, typingTargetText.length || input.value.length);
      if (input.value !== limitedValue) {
        input.value = limitedValue;
      }

      const metrics = getTypingMetrics(input.value);
      renderTypingText(input.value);
      updateTypingDashboard(metrics);

      if (typingTestActive && input.value === typingTargetText) {
        finishTypingTest();
      }
    });

    input.addEventListener("keydown", (event) => {
      if (event.key === "Tab") {
        event.preventDefault();
      }
    });

    typingGameInitialized = true;
    setRushDuration(rushRoundDuration);
    setTypingDuration(typingDuration);
    renderTypingText("");
    const initialMetrics = {
      typedChars: 0,
      correctChars: 0,
      accuracy: 100,
      netWpm: 0,
      wps: 0,
      elapsedSeconds: 0,
      completedWords: 0
    };
    updateTypingDashboard(initialMetrics);
    updateTypingResultCards(initialMetrics);
    setTypingResultsVisibility(false);
    refreshTypingStartButtonLabel();
  }

  function finishTypingTest() {
    if (!typingTestActive && !typingPaused) {
      return;
    }

    stopTypingTimer();
    typingPaused = false;
    typingTestActive = false;

    const input = getTypingInputElement();
    const metrics = getTypingMetrics(input.value);
    const xpReward = Math.max(5, Math.min(35, Math.round(metrics.netWpm / 2)));

    appState.typingBestWpm = Math.max(appState.typingBestWpm, metrics.netWpm);
    appState.xp += xpReward;
    remainingTypingSeconds = 0;
    syncTypingProgress();
    updateTypingDashboard(metrics);
    renderTypingText(input.value);
    input.disabled = true;
    document.getElementById("typingPauseBtn").style.display = "none";
    document.getElementById("typingPauseBtn").textContent = "⏸️ Pause";
    refreshTypingStartButtonLabel();
    updateTypingResultCards(metrics);
    setTypingResultsVisibility(true);
    setTypingResult(`Finished at ${metrics.netWpm} WPM with ${metrics.accuracy}% accuracy. You earned +${xpReward} XP.`, "success");
    showNotification(`Typing test complete: ${metrics.netWpm} WPM`, "xp");
    updateDashboard();
  }

  function startTypingTest() {
    stopTypingTimer();
    typingPaused = false;
    typingTestActive = true;
    remainingTypingSeconds = typingDuration;
    typingStartedAt = Date.now();
    buildTypingText();

    const input = getTypingInputElement();
    input.disabled = false;
    input.value = "";
    input.focus();

    renderTypingText("");
    updateTypingDashboard(getTypingMetrics(""));
    document.getElementById("typingPauseBtn").style.display = "inline-flex";
    document.getElementById("typingPauseBtn").textContent = "⏸️ Pause";
    refreshTypingStartButtonLabel();
    document.getElementById("typingProgressBar").style.width = "0%";
    setTypingResultsVisibility(false);
    setTypingResult("", "", false);
    typingTimer = setInterval(tickTypingTimer, 100);
  }

  function pauseTypingTest() {
    if (!typingTestActive && !typingPaused) {
      return;
    }

    if (!typingPaused) {
      stopTypingTimer();
      typingPaused = true;
      typingTestActive = false;
      getTypingInputElement().disabled = true;
      document.getElementById("typingPauseBtn").textContent = "▶ Resume";
      setTypingResult("", "", false);
      setTypingResultsVisibility(false);
      return;
    }

    typingPaused = false;
    typingTestActive = true;
    getTypingInputElement().disabled = false;
    getTypingInputElement().focus();
    document.getElementById("typingPauseBtn").textContent = "⏸️ Pause";
    typingStartedAt = Date.now() - ((typingDuration - remainingTypingSeconds) * 1000);
    setTypingResult("", "", false);
    typingTimer = setInterval(tickTypingTimer, 100);
  }

  function stopPuzzleTimer() {
    clearInterval(puzzleTimer);
    puzzleTimer = null;
  }

  function updatePuzzleStats() {
    const elapsedSeconds = puzzleStartedAt ? Math.floor((Date.now() - puzzleStartedAt) / 1000) : 0;
    document.getElementById("puzzleMoves").textContent = puzzleMoves;
    document.getElementById("puzzleMatches").textContent = `${puzzleMatchedPairs}/${puzzleData[currentPuzzleIndex].pairs.length}`;
    document.getElementById("puzzleTimer").textContent = `${elapsedSeconds}s`;
  }

  function createPuzzleDeck() {
    const puzzle = puzzleData[currentPuzzleIndex];
    const cards = puzzle.pairs.flatMap((pair, index) => ([
      { id: `${index}-tag`, pairId: index, type: "Tag", value: pair.label, revealed: false, matched: false },
      { id: `${index}-meaning`, pairId: index, type: "Meaning", value: pair.match, revealed: false, matched: false }
    ]));
    puzzleDeck = shufflePuzzleDeck(cards);
  }

  function isPuzzleUnlocked(index) {
    if (index < 0 || index >= puzzleData.length) {
      return false;
    }

    return index === 0 || appState.completedPuzzles.includes(index) || appState.completedPuzzles.includes(index - 1);
  }

  function renderPuzzleBoard() {
    const board = document.getElementById("puzzleBoard");
    board.innerHTML = "";

    puzzleDeck.forEach((card, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `puzzle-memory-card${card.revealed ? " revealed" : ""}${card.matched ? " matched" : ""}`;
      button.disabled = card.matched || puzzleLocked;
      button.addEventListener("click", () => flipPuzzleCard(index));

      if (card.revealed || card.matched) {
        button.innerHTML = `<span class="puzzle-card-type">${card.type}</span><span class="puzzle-card-value">${escapeHtml(card.value)}</span>`;
      } else {
        button.innerHTML = '<span class="puzzle-card-type">Hidden</span><span class="puzzle-card-value">?</span>';
      }

      board.appendChild(button);
    });
  }

  function renderPuzzle() {
    const puzzle = puzzleData[currentPuzzleIndex];
    document.getElementById("puzzleLevelNum").textContent = currentPuzzleIndex + 1;
    document.getElementById("puzzleLevelTotal").textContent = puzzleData.length;
    document.getElementById("puzzleXp").textContent = `+${puzzle.xp} XP`;
    document.getElementById("puzzleTitle").textContent = puzzle.title;
    document.getElementById("puzzleDifficulty").textContent = puzzle.difficulty;
    document.getElementById("puzzleDescription").textContent = puzzle.description;
    document.getElementById("puzzleHint").textContent = puzzle.hint;
    document.getElementById("puzzleHint").style.display = "none";
    document.getElementById("puzzleResult").textContent = "";
    document.getElementById("puzzleResult").className = "activity-result";
    document.getElementById("puzzleCompletedBadge").style.display = appState.completedPuzzles.includes(currentPuzzleIndex) ? "inline-flex" : "none";

    const levelButtons = document.getElementById("puzzleLevelButtons");
    levelButtons.innerHTML = puzzleData.map((_, index) => `
      <button
        class="puzzle-level-btn ${isPuzzleUnlocked(index) ? "unlocked" : "locked"} ${index === currentPuzzleIndex ? "active" : ""} ${appState.completedPuzzles.includes(index) ? "completed" : ""}"
        onclick="setPuzzleLevel(${index})"
        ${isPuzzleUnlocked(index) ? "" : "disabled"}
        aria-label="Level ${index + 1} ${isPuzzleUnlocked(index) ? (appState.completedPuzzles.includes(index) ? "completed" : "unlocked") : "locked"}"
      >
        <span class="puzzle-level-num">${index + 1}</span>
        <span class="puzzle-level-state">${appState.completedPuzzles.includes(index) ? "Done" : isPuzzleUnlocked(index) ? "Open" : "Locked"}</span>
      </button>
    `).join("");

    puzzleMoves = 0;
    puzzleMatchedPairs = 0;
    puzzleFlippedCards = [];
    puzzleLocked = false;
    stopPuzzleTimer();
    puzzleStartedAt = Date.now();
    createPuzzleDeck();
    renderPuzzleBoard();
    updatePuzzleStats();
    puzzleTimer = setInterval(updatePuzzleStats, 1000);
  }

  function setPuzzleLevel(index) {
    if (!isPuzzleUnlocked(index)) {
      showNotification("Finish the previous level to unlock this one.", "info");
      return;
    }

    currentPuzzleIndex = index;
    renderPuzzle();
  }

  // Level navigation happens via the level map buttons.

  function togglePuzzleHint() {
    const hint = document.getElementById("puzzleHint");
    hint.style.display = hint.style.display === "block" ? "none" : "block";
  }

  function resetPuzzleLevel() {
    renderPuzzle();
  }

  function completePuzzleLevel() {
    stopPuzzleTimer();
    const puzzle = puzzleData[currentPuzzleIndex];
    const result = document.getElementById("puzzleResult");
    result.textContent = `Board cleared in ${puzzleMoves} moves. You earned +${puzzle.xp} XP.`;
    result.className = "activity-result success";

    if (!appState.completedPuzzles.includes(currentPuzzleIndex)) {
      appState.completedPuzzles.push(currentPuzzleIndex);
      appState.xp += puzzle.xp;
    }

    document.getElementById("puzzleCompletedBadge").style.display = "inline-flex";
    updateDashboard();
    renderPuzzleBoard();
  }

  function flipPuzzleCard(index) {
    const card = puzzleDeck[index];
    if (!card || card.matched || card.revealed || puzzleLocked) {
      return;
    }

    card.revealed = true;
    puzzleFlippedCards.push(index);
    renderPuzzleBoard();

    if (puzzleFlippedCards.length < 2) {
      return;
    }

    puzzleMoves += 1;
    updatePuzzleStats();
    const [firstIndex, secondIndex] = puzzleFlippedCards;
    const firstCard = puzzleDeck[firstIndex];
    const secondCard = puzzleDeck[secondIndex];

    if (firstCard.pairId === secondCard.pairId && firstCard.type !== secondCard.type) {
      firstCard.matched = true;
      secondCard.matched = true;
      puzzleMatchedPairs += 1;
      puzzleFlippedCards = [];
      renderPuzzleBoard();
      updatePuzzleStats();

      if (puzzleMatchedPairs === puzzleData[currentPuzzleIndex].pairs.length) {
        completePuzzleLevel();
      }
      return;
    }

    puzzleLocked = true;
    setTimeout(() => {
      firstCard.revealed = false;
      secondCard.revealed = false;
      puzzleFlippedCards = [];
      puzzleLocked = false;
      renderPuzzleBoard();
    }, 800);
  }

  function initApp() {
    loadState();
    getAccounts();
    document.body.classList.toggle("dark", appState.darkMode);
    document.body.classList.toggle("light", !appState.darkMode);
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") {
        return;
      }
      const settings = document.getElementById("settings");
      if (settings?.classList.contains("open")) {
        toggleSettings();
      }
    });
    if (isAuthenticated()) {
      const account = getAccounts()[getSessionUser()];
      applyAccountToState(account);
    }
    updateDashboard();
    syncSettingsUI();
    setupNavigationClicks();
    renderLessons();
    renderQuizzes();
    renderPuzzle();
    setupTypingGame();
    updateRushStats();
    showGamesMode("rush");
    renderAvatar();
    syncAvatarPickerUI();
    if (isAuthenticated()) {
      showMainInterface();
      showPage("dashboard");
    } else {
      showAuthInterface();
    }
  }

  window.initApp = initApp;
  window.showPage = showPage;
  window.showAuthTab = showAuthTab;
  window.toggleSettings = toggleSettings;
  window.toggleDark = toggleDark;
  window.toggleSetting = toggleSetting;
  window.saveProfile = saveProfile;
  window.selectAvatarPreset = selectAvatarPreset;
  window.handleAvatarUpload = handleAvatarUpload;
  window.clearCustomAvatar = clearCustomAvatar;
  window.login = login;
  window.register = register;
  window.logout = logout;
  window.forgotPassword = forgotPassword;
  window.closeForgotPasswordModal = closeForgotPasswordModal;
  window.sendResetCode = sendResetCode;
  window.loadLessonDetail = loadLessonDetail;
  window.loadLessonContent = loadLessonContent;
  window.loadQuizContent = loadQuizContent;
  window.submitQuiz = submitQuiz;
  window.goBackToQuizzes = goBackToQuizzes;
  window.goBackToLessons = goBackToLessons;
  window.goBackToTopics = goBackToTopics;
  window.runActivity = runActivity;
  window.checkActivity = checkActivity;
  window.completeLesson = completeLesson;
  window.showNotification = showNotification;
  window.showGamesMode = showGamesMode;
  window.startRushGame = startRushGame;
  window.pauseRushGame = pauseRushGame;
  window.skipRushQuestion = skipRushQuestion;
  window.setRushDuration = setRushDuration;
  window.startTypingTest = startTypingTest;
  window.pauseTypingTest = pauseTypingTest;
  window.setTypingDuration = setTypingDuration;
  window.sendEmailVerificationCode = sendEmailVerificationCode;
  window.verifyEmailCode = verifyEmailCode;
  window.sendPhoneVerificationCode = sendPhoneVerificationCode;
  window.verifyPhoneCode = verifyPhoneCode;
  window.changePassword = changePassword;
  window.exportAccountData = exportAccountData;
  window.clearLocalData = clearLocalData;
  window.togglePuzzleHint = togglePuzzleHint;
  window.resetPuzzleLevel = resetPuzzleLevel;
  window.setPuzzleLevel = setPuzzleLevel;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
  } else {
    initApp();
  }
})();
