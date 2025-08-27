/* =========================================================
   FEMZONED Castle — Merged & Improved Admin JS
   - Grant/Revoke Admin (with confirmation + self-protect)
   - Row actions + input box support
   - Gold crowns in messages and admin table
   - Auto-refresh after actions
   - Safer event handling (no implicit `event`)
   - Minor bug fixes & consistency improvements
   ========================================================= */

/* ------------ Global State (from your original) ------------ */
let users = {};
let userSessions = JSON.parse(localStorage.getItem('femzoned-users')) || {};
let currentUserSession = localStorage.getItem('femzoned-current-user');
let currentUser = null;

let currentAttachments = [];
let typingTimeout;
let editingMessageId = null;
let selectedMessageId = null;

// 🎭 GIF Integration
let currentGifQuery = '';
const TENOR_API_KEY = 'AIzaSyAyimkuYQYF_FXVALexPuGHctgl7LEKx9k'; // demo key
const TENOR_API_URL = 'https://tenor.googleapis.com/v2/search';

/* ------------ Utilities & Persistence ------------ */
const USERS_LS_KEY = 'femzoned-users';
const CURR_LS_KEY  = 'femzoned-current-user';

function saveUsersToLS() {
  localStorage.setItem(USERS_LS_KEY, JSON.stringify(userSessions));
}
function setCurrentUser(id) {
  currentUser = id;
  localStorage.setItem(CURR_LS_KEY, id);
}
function syncUsersFromSessions() {
  users = { ...userSessions };
}
function getMe() {
  return users[currentUser];
}

/* ------------ Seed Defaults (unchanged content) ------------ */
function initializeUsers() {
  const defaultUsers = {
    "admin1": {
      userId: "admin1",
      username: "GoddessQueen",
      email: "admin@femzoned.com",
      password: "admin123",
      avatarUrl: "https://via.placeholder.com/80/f4b0c9/ffffff?text=GQ",
      devotionLevel: 100,
      joinDate: "2023-01-01",
      customTitle: "Supreme Goddess",
      postCount: 250,
      isAdmin: true
    },
    "user1": {
      userId: "user1",
      username: "DevotedFollower",
      email: "user1@example.com",
      password: "password123",
      avatarUrl: "https://via.placeholder.com/80/f4b0c9/ffffff?text=DF",
      devotionLevel: 15,
      joinDate: "2023-05-12",
      customTitle: "Loyal Worshipper",
      postCount: 120,
      isAdmin: false
    },
    "user2": {
      userId: "user2",
      username: "FaithfulServant",
      email: "user2@example.com",
      password: "password123",
      avatarUrl: "https://via.placeholder.com/80/f4b0c9/ffffff?text=FS",
      devotionLevel: 8,
      joinDate: "2023-08-20",
      customTitle: "New Believer",
      postCount: 45,
      isAdmin: false
    }
  };

  Object.entries(defaultUsers).forEach(([userId, user]) => {
    if (!userSessions[userId]) userSessions[userId] = user;
  });

  saveUsersToLS();
  syncUsersFromSessions();
}

/* ------------ Messages/Channels (unchanged data) ------------ */
let messages = {
  "announcements":[{id:1,userId:"admin1",content:"📢 Welcome to FEMZONED Castle! Important announcements will be posted here.",timestamp:new Date().toISOString(),channel:"announcements",reactions:{},attachments:[]}],
  "updates":[{id:2,userId:"admin1",content:"🆕 Castle Update: New channels have been added for better organization!",timestamp:new Date().toISOString(),channel:"updates",reactions:{},attachments:[]}],
  "naya-treats":[{id:3,userId:"admin1",content:"🎁 Special treats and rewards for our most devoted followers will be shared here!",timestamp:new Date().toISOString(),channel:"naya-treats",reactions:{},attachments:[]}],
  "weekly-tasks":[{id:4,userId:"admin1",content:"📋 This week's task: Show appreciation to someone special in your life ✨",timestamp:new Date().toISOString(),channel:"weekly-tasks",reactions:{},attachments:[]}],
  "devoted-chat":[
    {id:5,userId:"admin1",content:"Welcome to our devoted chat! Share your thoughts and connect with fellow believers 👑",timestamp:new Date().toISOString(),channel:"devoted-chat",reactions:{},attachments:[]},
    {id:6,userId:"user1",content:"Thank you for creating this sacred space, Goddess! 🙏",timestamp:new Date().toISOString(),channel:"devoted-chat",reactions:{},attachments:[]}
  ],
  "inner-circle":[{id:7,userId:"admin1",content:"👑 Welcome to the inner circle, my most devoted followers. This is our sacred sanctuary ✨",timestamp:new Date().toISOString(),channel:"inner-circle",reactions:{},attachments:[]}],
  "suggestions":[{id:8,userId:"admin1",content:"💡 Share your suggestions to make our castle even better! Your voice matters here 🏰",timestamp:new Date().toISOString(),channel:"suggestions",reactions:{},attachments:[]}],
  "daily-devotion":[{id:9,userId:"admin1",content:"🙏 Today's devotion: Practice gratitude for the beauty that surrounds you every day 🌸",timestamp:new Date().toISOString(),channel:"daily-devotion",reactions:{},attachments:[]}],
  "intro":[
    {id:10,userId:"admin1",content:"👋 Welcome! Please introduce yourself here. Tell us about your journey and what brought you to our castle!",timestamp:new Date().toISOString(),channel:"intro",reactions:{},attachments:[]},
    {id:11,userId:"user2",content:"Hi everyone! I'm a new believer excited to be part of this amazing community! ✨",timestamp:new Date().toISOString(),channel:"intro",reactions:{},attachments:[]}
  ],
  "humour":[
    {id:12,userId:"user2",content:"Why don't scientists trust atoms? Because they make up everything! 😂",timestamp:new Date().toISOString(),channel:"humour",reactions:{},attachments:[]},
    {id:13,userId:"user1",content:"What do you call a fake noodle? An impasta! 🍝😄",timestamp:new Date().toISOString(),channel:"humour",reactions:{},attachments:[]}
  ],
  "pets":[{id:14,userId:"admin1",content:"🐾 Share photos and stories of your adorable pets here! They bring so much joy to our lives 💖",timestamp:new Date().toISOString(),channel:"pets",reactions:{},attachments:[]}],
  "food":[
    {id:15,userId:"user1",content:"🍕 What's everyone's favorite comfort food? I'm craving some homemade pasta right now!",timestamp:new Date().toISOString(),channel:"food",reactions:{},attachments:[]},
    {id:16,userId:"user2",content:"Nothing beats a warm cup of hot chocolate on a cold day ☕✨",timestamp:new Date().toISOString(),channel:"food",reactions:{},attachments:[]}
  ],
  "travels":[{id:17,userId:"admin1",content:"✈️ Share your travel adventures and dream destinations! Where has your journey taken you?",timestamp:new Date().toISOString(),channel:"travels",reactions:{},attachments:[]}],
  "toys":[{id:18,userId:"user2",content:"🧸 What toys or collectibles bring you the most joy? I love my vintage teddy bear collection!",timestamp:new Date().toISOString(),channel:"toys",reactions:{},attachments:[]}],
  "sports":[{id:19,userId:"admin1",content:"⚽ Let's talk sports! What's your favorite physical activity or sport to watch/play?",timestamp:new Date().toISOString(),channel:"sports",reactions:{},attachments:[]}],
  "game-chat":[
    {id:20,userId:"admin1",content:"🎮 Welcome game slaves! Let's chat about our gaming adventures and favorite titles!",timestamp:new Date().toISOString(),channel:"game-chat",reactions:{},attachments:[]},
    {id:21,userId:"user1",content:"Just finished an epic raid! Anyone else playing online tonight? 🕹️",timestamp:new Date().toISOString(),channel:"game-chat",reactions:{},attachments:[]}
  ],
  "media":[{id:22,userId:"user1",content:"📸 Share your epic gaming screenshots, clips, and achievements here! Show off those victories! 🏆",timestamp:new Date().toISOString(),channel:"media",reactions:{},attachments:[]}],
  "minecraft":[
    {id:23,userId:"user2",content:"⛏️ Anyone want to build a massive castle together in Minecraft? I have some epic blueprints!",timestamp:new Date().toISOString(),channel:"minecraft",reactions:{},attachments:[]},
    {id:24,userId:"user1",content:"I just discovered diamonds at Y-level 12! The mining grind is real 💎",timestamp:new Date().toISOString(),channel:"minecraft",reactions:{},attachments:[]}
  ],
  "pokemon-game":[
    {id:25,userId:"admin1",content:"🐱 Gotta catch 'em all! Share your Pokemon adventures, favorite teams, and trading requests!",timestamp:new Date().toISOString(),channel:"pokemon-game",reactions:{},attachments:[]},
    {id:26,userId:"user2",content:"Just caught a shiny Charizard! My childhood dream finally came true! ✨🔥",timestamp:new Date().toISOString(),channel:"pokemon-game",reactions:{},attachments:[]}
  ]
};

let currentChannel = 'devoted-chat';

/* ------------ Landing & Auth UI ------------ */
function showLandingPage() {
  const landingPage = document.getElementById('landing-page');
  const appContainer = document.querySelector('.app-container');
  if (landingPage) landingPage.style.display = 'block';
  if (appContainer) appContainer.style.display = 'none';
}
function hideLandingPage() {
  const landingPage = document.getElementById('landing-page');
  const appContainer = document.querySelector('.app-container');
  if (landingPage) landingPage.style.display = 'none';
  if (appContainer) appContainer.style.display = 'flex';
}

function showLoginFromLanding() { showLogin(); }
function showRegisterFromLanding() { showRegister(); }

document.addEventListener('DOMContentLoaded', function() {
  initializeUsers();

  if (currentUserSession && userSessions[currentUserSession]) {
    currentUser = currentUserSession;
    hideLandingPage();
    showUserMenu();
    loadMessages();
    populateUserSelect();
    checkAdminRights();
  } else {
    showLandingPage();
    showAuthButtons();
  }

  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const avatarInput = document.getElementById('register-avatar');
  const messageInput = document.getElementById('message-input');

  if (loginForm) loginForm.addEventListener('submit', handleLogin);
  if (registerForm) registerForm.addEventListener('submit', handleRegistration);
  if (avatarInput) avatarInput.addEventListener('change', previewAvatar);

  if (messageInput) {
    messageInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') sendMessage();
    });
    messageInput.addEventListener('input', showTyping);
  }

  // Render table on load (if visible)
  try { populateUserSelect(); } catch(e) {}
});

function showAuthButtons() {
  const authButtons = document.getElementById('auth-buttons');
  const userMenu = document.getElementById('user-menu');
  if (authButtons) authButtons.style.display = 'flex';
  if (userMenu) userMenu.style.display = 'none';
}

function showUserMenu() {
  const authButtons = document.getElementById('auth-buttons');
  const userMenu = document.getElementById('user-menu');
  if (authButtons) authButtons.style.display = 'none';
  if (userMenu) userMenu.style.display = 'block';

  const me = getMe();
  if (me) {
    const userAvatar = document.getElementById('user-avatar');
    const userName = document.getElementById('user-display-name');
    if (userAvatar) userAvatar.src = me.avatarUrl;
    if (userName) userName.textContent = me.username;
  }
}

/* ------------ Auth Modals ------------ */
function showLogin() {
  const overlay = document.getElementById('auth-overlay');
  const loginModal = document.getElementById('login-modal');
  const registerModal = document.getElementById('register-modal');
  if (overlay) { overlay.classList.add('visible'); overlay.style.display = 'flex'; }
  if (loginModal) loginModal.style.display = 'block';
  if (registerModal) registerModal.style.display = 'none';
}

function showRegister() {
  const overlay = document.getElementById('auth-overlay');
  const loginModal = document.getElementById('login-modal');
  const registerModal = document.getElementById('register-modal');
  if (overlay) { overlay.classList.add('visible'); overlay.style.display = 'flex'; }
  if (loginModal) loginModal.style.display = 'none';
  if (registerModal) registerModal.style.display = 'block';
}

function closeAuthModal() {
  const overlay = document.getElementById('auth-overlay');
  if (overlay) {
    overlay.classList.remove('visible');
    setTimeout(() => { overlay.style.display = 'none'; }, 300);
  }
}

function switchToLogin() {
  const loginModal = document.getElementById('login-modal');
  const registerModal = document.getElementById('register-modal');
  if (loginModal) loginModal.style.display = 'block';
  if (registerModal) registerModal.style.display = 'none';
}
function switchToRegister() {
  const loginModal = document.getElementById('login-modal');
  const registerModal = document.getElementById('register-modal');
  if (loginModal) loginModal.style.display = 'none';
  if (registerModal) registerModal.style.display = 'block';
}

function togglePassword(inputId) {
  const input = document.getElementById(inputId);
  const button = input ? input.nextElementSibling : null;
  if (input && button) {
    if (input.type === 'password') { input.type = 'text'; button.textContent = '🙈'; }
    else { input.type = 'password'; button.textContent = '👁️'; }
  }
}

function previewAvatar(e) {
  const file = e.target.files[0];
  const preview = document.getElementById('avatar-preview-img');
  if (file && preview) {
    const reader = new FileReader();
    reader.onload = (ev) => { preview.src = ev.target.result; preview.style.display = 'block'; };
    reader.readAsDataURL(file);
  }
}

function handleRegistration(e) {
  e.preventDefault();
  const username = document.getElementById('register-username').value.trim();
  const email    = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value;
  const customTitle = (document.getElementById('register-title').value.trim() || 'New Believer');
  const avatarFile = document.getElementById('register-avatar').files[0];

  if (username.length < 3) return alert('Username must be at least 3 characters long!');
  if (password.length < 6) return alert('Password must be at least 6 characters long!');

  const existingUser = Object.values(userSessions).find(u =>
    u.username.toLowerCase() === username.toLowerCase() || u.email === email
  );
  if (existingUser) return alert('Username or email already exists!');

  const userId = 'user_' + Date.now();
  let avatarUrl = `https://via.placeholder.com/80/f4b0c9/ffffff?text=${username.charAt(0).toUpperCase()}`;

  const complete = () => {
    const newUser = {
      userId, username, email, password,
      avatarUrl, devotionLevel: 1, joinDate: new Date().toISOString().split('T')[0],
      customTitle, postCount: 0, isAdmin: false
    };
    userSessions[userId] = newUser; syncUsersFromSessions(); saveUsersToLS();
    setCurrentUser(userId);
    closeAuthModal(); hideLandingPage(); showUserMenu(); populateUserSelect(); loadMessages(); checkAdminRights();
    document.getElementById('register-form').reset();
    const preview = document.getElementById('avatar-preview-img'); if (preview) preview.style.display = 'none';
    alert(`Welcome to FEMZONED Castle, ${username}! 👑`);
  };

  if (avatarFile) {
    const reader = new FileReader();
    reader.onload = (ev) => { avatarUrl = ev.target.result; complete(); };
    reader.readAsDataURL(avatarFile);
  } else complete();
}

function handleLogin(e) {
  e.preventDefault();
  const idOrEmail = document.getElementById('login-email').value.trim();
  const password  = document.getElementById('login-password').value;

  const user = Object.values(userSessions).find(u =>
    (u.email === idOrEmail || u.username.toLowerCase() === idOrEmail.toLowerCase()) && u.password === password
  );
  if (!user) return alert('Invalid credentials! Please check your email/username and password.');

  syncUsersFromSessions();
  setCurrentUser(user.userId);
  closeAuthModal(); hideLandingPage(); showUserMenu(); checkAdminRights(); loadMessages();
  document.getElementById('login-form').reset();
  alert(`Welcome back, ${user.username}! 🏰`);
}

function toggleUserDropdown() {
  const dropdown = document.getElementById('user-dropdown');
  const arrow = document.querySelector('.dropdown-arrow');
  if (dropdown) {
    dropdown.classList.toggle('visible');
    if (arrow) arrow.style.transform = dropdown.classList.contains('visible') ? 'rotate(180deg)' : 'rotate(0deg)';
  }
}
function showProfile(userId, ev) {
  const user = users[userId];
  if (!user) return;
  const popup = document.getElementById('profile-popup');
  popup.innerHTML = `
    <img src="${user.avatarUrl}" alt="${user.username}" class="profile-avatar">
    <div class="profile-username">${user.username}</div>
    <div class="profile-info">Devotion Level: <span class="profile-devotion">${user.devotionLevel}</span></div>
    <div class="profile-info">Joined: ${user.joinDate}</div>
    <div class="profile-info">Title: ${user.customTitle}</div>
    <div class="profile-info">Posts: ${user.postCount}</div>
    ${user.isAdmin ? '<div class="profile-info" style="color: #f4b0c9;">👑 Administrator</div>' : ''}
  `;
  popup.style.left = `${ev.pageX + 10}px`;
  popup.style.top  = `${ev.pageY + 10}px`;
  popup.classList.add('visible');
}
function showSettings() { alert('Settings panel coming soon! ⚙️'); toggleUserDropdown(); }
function logout() {
  if (!confirm('Are you sure you want to log out?')) return;
  currentUser = null;
  localStorage.removeItem(CURR_LS_KEY);
  showLandingPage(); showAuthButtons(); checkAdminRights(); toggleUserDropdown();
  alert('You have been logged out successfully! 👋');
}

/* ------------ Channels ------------ */
function switchChannel(channelName, ev) {
  document.querySelectorAll('.channel').forEach(ch => ch.classList.remove('active'));
  if (ev && ev.currentTarget) ev.currentTarget.classList.add('active');

  currentChannel = channelName;
  const h = document.getElementById('current-channel');
  const input = document.getElementById('message-input');
  if (h) h.textContent = `# ${channelName}`;
  if (input) input.placeholder = `Message #${channelName}`;
  loadMessages();
}

function toggleCategory(categoryName, ev) {
  const el = ev?.currentTarget?.closest('.category');
  if (el) el.classList.toggle('collapsed');
}

/* ------------ Messages ------------ */
function loadMessages() {
  const container = document.getElementById('messages-container');
  const channelMessages = messages[currentChannel] || [];
  container.innerHTML = '';

  channelMessages.forEach((msg, idx) => {
    const user = users[msg.userId];
    if (!user) return;

    const messageEl = document.createElement('div');
    messageEl.className = 'message';
    messageEl.dataset.messageId = msg.id;
    messageEl.addEventListener('contextmenu', (e) => showContextMenu(e, msg.id));
    if (user.isAdmin) messageEl.classList.add('admin-message');

    let attachmentsHtml = '';
    if (msg.attachments?.length) {
      attachmentsHtml = msg.attachments.map(att => {
        if (att.type === 'image') {
          return `<div class="message-media"><img src="${att.url}" alt="${att.name}" onclick="openImageModal('${att.url}')"></div>`;
        } else if (att.type === 'video') {
          return `<div class="message-media"><video src="${att.url}" controls></video></div>`;
        } else {
          return `<div class="message-file" onclick="downloadFile('${att.url}', '${att.name}')">
            <div class="file-icon">📎</div>
            <div class="file-info"><div class="file-name">${att.name}</div><div class="file-size">${att.size}</div></div>
          </div>`;
        }
      }).join('');
    }

    let reactionsHtml = '';
    if (msg.reactions && Object.keys(msg.reactions).length > 0) {
      reactionsHtml = '<div class="message-reactions">' +
        Object.entries(msg.reactions).map(([emoji, userList]) => {
          const isUserReacted = userList.includes(currentUser);
          return `<div class="reaction ${isUserReacted ? 'user-reacted' : ''}" onclick="toggleReaction('${msg.id}', '${emoji}')">
            ${emoji} <span class="reaction-count">${userList.length}</span>
          </div>`;
        }).join('') + '</div>';
    }

    messageEl.innerHTML = `
      <img src="${user.avatarUrl}" alt="${user.username}" class="message-avatar" onclick="showProfile('${msg.userId}', event)">
      <div class="message-content">
        <div class="message-bubble">
          <div class="message-header">
            <span class="username" onclick="showProfile('${msg.userId}', event)" data-user-id="${msg.userId}">${user.username}</span>
            ${user.isAdmin ? '<span class="admin-crown">👑</span>' : ''}
            <span class="devotion-badge">Lvl ${user.devotionLevel}</span>
            <span class="timestamp">${formatTimestamp(msg.timestamp)}</span>
            ${msg.edited ? '<span class="edited">(edited)</span>' : ''}
          </div>
          <div class="message-text">${msg.content}</div>
          <input type="text" class="edit-input" value="${msg.originalContent || msg.content}">
          <div class="edit-actions">
            <button class="edit-btn save-edit" onclick="saveMessageEdit('${msg.id}')">Save</button>
            <button class="edit-btn cancel-edit" onclick="cancelMessageEdit('${msg.id}')">Cancel</button>
          </div>
          ${reactionsHtml}
        </div>
        ${attachmentsHtml}
      </div>
    `;
    container.appendChild(messageEl);
    setTimeout(() => { messageEl.style.opacity = '1'; }, idx * 50);
  });

  container.scrollTop = container.scrollHeight;
}

function sendMessage() {
  const input = document.getElementById('message-input');
  const content = input.value.trim();
  if (!content && currentAttachments.length === 0) return;
  if (!currentUser) return;

  const adminOnly = ['announcements', 'updates', 'naya-treats', 'weekly-tasks'];
  if (adminOnly.includes(currentChannel) && !users[currentUser]?.isAdmin)
    return alert('Only admins can post in this channel!');

  const processedContent = processMentions(content);
  const newMessage = {
    id: Date.now(), userId: currentUser, content: processedContent, originalContent: content,
    timestamp: new Date().toISOString(), channel: currentChannel,
    attachments: [...currentAttachments], reactions: {}, edited: false
  };

  if (!messages[currentChannel]) messages[currentChannel] = [];
  messages[currentChannel].push(newMessage);

  users[currentUser].postCount++;
  userSessions[currentUser].postCount++;
  saveUsersToLS();

  input.value = '';
  currentAttachments = [];
  showAttachmentPreview();
  loadMessages();
  stopTyping();

  input.style.transform = 'scale(0.98)';
  setTimeout(() => { input.style.transform = 'scale(1)'; }, 100);
}

/* ------------ GIF Picker ------------ */
function toggleGifPicker() {
  const overlay = document.getElementById('gif-picker-overlay');
  if (!overlay) return;
  overlay.classList.toggle('visible');
  if (overlay.classList.contains('visible')) loadTrendingGifs();
}
function closeGifPicker() {
  const overlay = document.getElementById('gif-picker-overlay');
  if (overlay) overlay.classList.remove('visible');
}
function handleGifSearch(e) { if (e.key === 'Enter') searchGifs(); }
function searchGifs() {
  const query = document.getElementById('gif-search-input').value.trim();
  if (query) { currentGifQuery = query; fetchGifs(query); }
}
function searchGifCategory(category) {
  currentGifQuery = category;
  const input = document.getElementById('gif-search-input');
  if (input) input.value = category;
  fetchGifs(category);
}
function loadTrendingGifs() { currentGifQuery = 'trending'; fetchGifs('excited celebration magic crown'); }

async function fetchGifs(query) {
  const resultsContainer = document.getElementById('gif-results');
  if (!resultsContainer) return;
  resultsContainer.innerHTML = '<div class="gif-loading">Searching for magical GIFs... ✨</div>';
  try {
    const url = `${TENOR_API_URL}?key=${TENOR_API_KEY}&q=${encodeURIComponent(query)}&limit=20&media_filter=gif`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    const data = await response.json();
    displayGifs(data.results);
  } catch (error) {
    resultsContainer.innerHTML = '<div class="gif-error">Oops! Could not load GIFs. Try again! 🎭<br><small>Check your internet connection</small></div>';
  }
}
function displayGifs(gifs) {
  const resultsContainer = document.getElementById('gif-results');
  if (!gifs || gifs.length === 0) {
    resultsContainer.innerHTML = '<div class="gif-error">No GIFs found! Try a different search ✨</div>';
    return;
  }
  resultsContainer.innerHTML = '';
  gifs.forEach(gif => {
    const wrap = document.createElement('div');
    wrap.className = 'gif-item';
    wrap.onclick = () => sendGif(gif);
    const img = document.createElement('img');
    img.src = gif.media_formats.tinygif?.url || gif.media_formats.gif?.url;
    img.alt = gif.content_description || 'GIF';
    img.loading = 'lazy';
    img.onerror = () => { wrap.style.display = 'none'; };
    wrap.appendChild(img);
    resultsContainer.appendChild(wrap);
  });
}
function sendGif(gif) {
  if (!currentUser) return alert('Please log in to send GIFs! 🎭');
  const gifUrl = gif.media_formats.gif?.url || gif.media_formats.tinygif?.url;
  const gifTitle = gif.content_description || 'Magical GIF';
  if (!gifUrl) return alert('Sorry, this GIF is not available! 😔');

  const newMessage = {
    id: Date.now(),
    userId: currentUser,
    content: `<div class="gif-message"><img src="${gifUrl}" alt="${gifTitle}" class="chat-gif" onclick="openImageModal('${gifUrl}')"><div class="gif-caption">${gifTitle}</div></div>`,
    originalContent: `[GIF: ${gifTitle}]`,
    timestamp: new Date().toISOString(),
    channel: currentChannel,
    attachments: [],
    reactions: {},
    edited: false,
    type: 'gif'
  };
  if (!messages[currentChannel]) messages[currentChannel] = [];
  messages[currentChannel].push(newMessage);

  users[currentUser].postCount++;
  userSessions[currentUser].postCount++;
  saveUsersToLS();

  loadMessages();
  closeGifPicker();
}

/* ------------ Uploads ------------ */
function triggerFileUpload() { document.getElementById('file-upload').click(); }
function triggerImageUpload() { document.getElementById('image-upload').click(); }
function handleFileUpload(e) {
  const file = e.target.files[0]; if (!file) return;
  const attachment = { id: Date.now(), file, type: 'file', name: file.name, size: formatFileSize(file.size), url: URL.createObjectURL(file) };
  currentAttachments.push(attachment); showAttachmentPreview();
}
function handleImageUpload(e) {
  const file = e.target.files[0]; if (!file) return;
  const attachment = { id: Date.now(), file, type: file.type.startsWith('video/') ? 'video' : 'image', name: file.name, size: formatFileSize(file.size), url: URL.createObjectURL(file) };
  currentAttachments.push(attachment); showAttachmentPreview();
}
function showAttachmentPreview() {
  const container = document.getElementById('attachment-preview'); if (!container) return;
  container.innerHTML = '';
  if (!currentAttachments.length) { container.classList.remove('visible'); return; }
  container.classList.add('visible');
  currentAttachments.forEach(att => {
    const item = document.createElement('div'); item.className = 'attachment-item';
    if (att.type === 'image') {
      item.innerHTML = `<img src="${att.url}" alt="${att.name}"><button class="attachment-remove" onclick="removeAttachment('${att.id}')">×</button>`;
    } else if (att.type === 'video') {
      item.innerHTML = `<video src="${att.url}" controls></video><button class="attachment-remove" onclick="removeAttachment('${att.id}')">×</button>`;
    } else {
      item.innerHTML = `<div class="file-preview"><div class="file-icon">📎</div><div class="file-info"><div class="file-name">${att.name}</div><div class="file-size">${att.size}</div></div></div><button class="attachment-remove" onclick="removeAttachment('${att.id}')">×</button>`;
    }
    container.appendChild(item);
  });
}
function removeAttachment(id) { currentAttachments = currentAttachments.filter(a => a.id != id); showAttachmentPreview(); }

/* ------------ Emoji Picker ------------ */
function toggleEmojiPicker() {
  const picker = document.getElementById('emoji-picker');
  if (picker) picker.classList.toggle('visible');
}
function insertEmoji(emoji) {
  const input = document.getElementById('message-input'); if (!input) return;
  const { selectionStart:start, selectionEnd:end, value:text } = input;
  input.value = text.substring(0, start) + emoji + text.substring(end);
  input.setSelectionRange(start + emoji.length, start + emoji.length);
  input.focus();
  const picker = document.getElementById('emoji-picker'); if (picker) picker.classList.remove('visible');
}

/* ------------ Context Menu & Reactions ------------ */
function showContextMenu(e, messageId) {
  e.preventDefault();
  const message = (messages[currentChannel] || []).find(m => m.id == messageId);
  if (!message) return;

  const menu = document.getElementById('context-menu');
  selectedMessageId = messageId;
  const canEditDelete = (message.userId === currentUser) || users[currentUser]?.isAdmin;

  menu.innerHTML = `
    <div class="context-item" onclick="showReactionPicker(event)">😊 Add Reaction</div>
    ${canEditDelete ? '<div class="context-item" onclick="editMessage()">✏️ Edit Message</div>' : ''}
    ${canEditDelete ? '<div class="context-item" onclick="deleteMessage()">🗑️ Delete Message</div>' : ''}
    <div class="context-item" onclick="copyMessage()">📋 Copy Text</div>
  `;
  menu.style.display = 'block';
  menu.style.left = `${e.pageX}px`;
  menu.style.top  = `${e.pageY}px`;
  menu.classList.add('visible');
}
function showReactionPicker(e) {
  e.stopPropagation();
  hideContextMenu();
  const rp = document.createElement('div');
  rp.id = 'reaction-picker'; rp.className = 'reaction-picker';
  rp.innerHTML = `
    <div class="reaction-section">
      <h4>React with:</h4>
      <div class="reaction-emoji-grid">
        ${['👑','💖','🙏','✨','⭐','💎','🌸','💐','😊','😂','❤️','🔥','👏','🎉','💯','🥰'].map(x=>`<span class="reaction-emoji" onclick="quickReact('${x}')">${x}</span>`).join('')}
      </div>
    </div>`;
  let left = e.pageX, top = e.pageY - 10;
  if (left + 300 > window.innerWidth) left = window.innerWidth - 320;
  if (top + 200 > window.innerHeight) top = e.pageY - 220;
  if (left < 10) left = 10; if (top < 10) top = 10;
  rp.style.position = 'fixed'; rp.style.left = `${left}px`; rp.style.top = `${top}px`; rp.style.zIndex = '2001';
  document.body.appendChild(rp);
  setTimeout(() => closeReactionPicker(), 15000);
}
function quickReact(emoji) {
  if (!selectedMessageId) { alert('No message selected!'); return closeReactionPicker(); }
  if (!currentUser) { alert('Please log in to react to messages.'); return closeReactionPicker(); }
  toggleReaction(selectedMessageId, emoji);
  closeReactionPicker();
}
function closeReactionPicker() {
  const picker = document.getElementById('reaction-picker');
  if (picker) { picker.style.animation = 'reactionPickerDisappear .2s ease'; setTimeout(() => picker.remove(), 200); }
  setTimeout(() => { selectedMessageId = null; }, 300);
}
function editMessage() {
  if (!selectedMessageId) return;
  const messageEl = document.querySelector(`[data-message-id="${selectedMessageId}"]`);
  if (messageEl) {
    messageEl.classList.add('editing');
    editingMessageId = selectedMessageId;
    const input = messageEl.querySelector('.edit-input'); if (input) input.focus();
  }
  hideContextMenu();
}
function deleteMessage() {
  if (!selectedMessageId) return;
  if (!confirm('Are you sure you want to delete this message?')) { hideContextMenu(); return; }
  const idx = (messages[currentChannel] || []).findIndex(m => m.id == selectedMessageId);
  if (idx > -1) { messages[currentChannel].splice(idx, 1); loadMessages(); }
  hideContextMenu();
}
function copyMessage() {
  if (!selectedMessageId) return;
  const msg = (messages[currentChannel] || []).find(m => m.id == selectedMessageId);
  if (msg) { navigator.clipboard.writeText(msg.originalContent || msg.content); alert('Message copied to clipboard!'); }
  hideContextMenu();
}
function hideContextMenu() {
  const menu = document.getElementById('context-menu');
  if (menu) { menu.style.display = 'none'; menu.classList.remove('visible'); }
}
function toggleReaction(messageId, emoji) {
  const message = (messages[currentChannel] || []).find(m => m.id == messageId);
  if (!message) return;
  if (!message.reactions) message.reactions = {};
  if (!message.reactions[emoji]) message.reactions[emoji] = [];
  const i = message.reactions[emoji].indexOf(currentUser);
  if (i > -1) {
    message.reactions[emoji].splice(i, 1);
    if (message.reactions[emoji].length === 0) delete message.reactions[emoji];
  } else {
    message.reactions[emoji].push(currentUser);
  }
  loadMessages();
}
function saveMessageEdit(messageId) {
  const el = document.querySelector(`[data-message-id="${messageId}"]`);
  const input = el?.querySelector('.edit-input');
  const newContent = input?.value.trim();
  if (!newContent) return;
  const msg = (messages[currentChannel] || []).find(m => m.id == messageId);
  if (msg) { msg.originalContent = newContent; msg.content = processMentions(newContent); msg.edited = true; }
  el?.classList.remove('editing');
  editingMessageId = null; loadMessages();
}
function cancelMessageEdit(messageId) {
  const el = document.querySelector(`[data-message-id="${messageId}"]`);
  el?.classList.remove('editing'); editingMessageId = null;
}

/* ------------ Admin Panel ------------ */
function toggleAdminPanel() {
  // Only admins can open
  if (!getMe()?.isAdmin) return alert('Admin access only.');
  const panel = document.getElementById('admin-panel');
  if (panel) panel.style.display = (panel.style.display === 'block') ? 'none' : 'block';
}

function checkAdminRights() {
  const adminToggle = document.querySelector('.admin-toggle');
  if (!adminToggle) return;
  adminToggle.style.display = users[currentUser]?.isAdmin ? 'block' : 'none';
}

/* Grant/Revoke by input box (and used by row actions) */
function grantAdmin() {
  const input = document.getElementById('admin-username-input');
  const value = (input?.value || '').trim();
  const me = getMe();
  if (!me?.isAdmin) return alert('Only admins can grant admin powers!');
  if (!value) return alert('Please enter a username or email!');

  const target = Object.values(userSessions).find(u =>
    (u.username && u.username.toLowerCase() === value.toLowerCase()) ||
    (u.email && u.email.toLowerCase() === value.toLowerCase())
  );
  if (!target) return alert('User not found!');
  if (target.isAdmin) return alert(`${target.username} is already an admin!`);

  target.isAdmin = true;
  userSessions[target.userId] = target; syncUsersFromSessions(); saveUsersToLS();
  alert(`✅ ${target.username} is now an admin! 👑`);
  if (input) input.value = '';
  populateUserSelect(); loadMessages(); checkAdminRights();
}

function revokeAdmin() {
  const input = document.getElementById('admin-username-input');
  const value = (input?.value || '').trim();
  const me = getMe();
  if (!me?.isAdmin) return alert('Only admins can revoke admin powers!');
  if (!value) return alert('Please enter a username or email!');

  const target = Object.values(userSessions).find(u =>
    (u.username && u.username.toLowerCase() === value.toLowerCase()) ||
    (u.email && u.email.toLowerCase() === value.toLowerCase())
  );
  if (!target) return alert('User not found!');
  if (!target.isAdmin) return alert(`${target.username} is not an admin.`);
  if (target.userId === currentUser) return alert('❌ You cannot revoke your own admin rights!');
  if (!confirm(`Revoke admin from ${target.username}?`)) return;

  target.isAdmin = false;
  userSessions[target.userId] = target; syncUsersFromSessions(); saveUsersToLS();
  alert(`⚠️ ${target.username} is no longer an admin.`);
  if (input) input.value = '';
  populateUserSelect(); loadMessages(); checkAdminRights();
}

/* Admin Table: crowns, role badge, row Grant/Revoke, update devotion */
function populateUserSelect() {
  const container = document.getElementById('user-select-table');
  if (!container) return;

  container.innerHTML = `
    <tr>
      <th>User</th>
      <th>Email</th>
      <th>Devotion</th>
      <th>Role</th>
      <th style="text-align:right;">Actions</th>
    </tr>
  `;

  Object.values(users).forEach(u => {
    if (!u) return;
    const tr = document.createElement('tr');

    const tdName = document.createElement('td');
    tdName.textContent = u.username || '(no name)';
    if (u.isAdmin) {
      const crown = document.createElement('span');
      crown.textContent = '👑';
      crown.className = 'admin-crown';
      tdName.appendChild(crown);
    }

    const tdEmail = document.createElement('td');
    tdEmail.textContent = u.email || '';

    const tdDev = document.createElement('td');
    tdDev.innerHTML = `<input type="number" min="1" class="dev-level-input" value="${u.devotionLevel ?? 1}" id="dev-level-${u.userId}">`;

    const tdRole = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = 'role-badge';
    badge.innerHTML = u.isAdmin ? '<span class="crown">👑</span> Admin' : 'Member';
    tdRole.appendChild(badge);

    const tdAct = document.createElement('td');
    tdAct.style.textAlign = 'right';
    const wrap = document.createElement('div');
    wrap.className = 'row-action';

    const grantBtn = document.createElement('button');
    grantBtn.textContent = 'Grant';
    grantBtn.onclick = () => { const input = document.getElementById('admin-username-input'); if (input) input.value = u.username || u.email || ''; grantAdmin(); };
    if (u.isAdmin) grantBtn.disabled = true;

    const revokeBtn = document.createElement('button');
    revokeBtn.textContent = 'Revoke';
    revokeBtn.onclick = () => { const input = document.getElementById('admin-username-input'); if (input) input.value = u.username || u.email || ''; revokeAdmin(); };
    if (u.userId === currentUser) revokeBtn.style.display = 'none';

    const saveBtn = document.createElement('button');
    saveBtn.textContent = 'Save';
    saveBtn.onclick = () => updateUserAdminLevel(u.userId);

    wrap.appendChild(grantBtn);
    wrap.appendChild(revokeBtn);
    wrap.appendChild(saveBtn);
    tdAct.appendChild(wrap);

    tr.appendChild(tdName);
    tr.appendChild(tdEmail);
    tr.appendChild(tdDev);
    tr.appendChild(tdRole);
    tr.appendChild(tdAct);

    container.appendChild(tr);
  });
}

/* Save devotion + (legacy) admin status via checkbox (kept compat) */
function updateUserAdminLevel(userId) {
  const levelInput = document.getElementById(`dev-level-${userId}`);
  const newLevel = parseInt(levelInput?.value ?? 'NaN', 10);
  if (isNaN(newLevel)) return alert('Please enter a valid devotion level!');
  if (!users[currentUser]?.isAdmin) return alert('Only admins can update users!');

  users[userId].devotionLevel = newLevel;
  if (userSessions[userId]) userSessions[userId].devotionLevel = newLevel;

  saveUsersToLS(); syncUsersFromSessions();
  populateUserSelect(); loadMessages();
  alert(`User "${users[userId].username}" updated!`);
}

/* ------------ Typing Indicator ------------ */
function showTyping() {
  if (typingTimeout) clearTimeout(typingTimeout);
  const indicator = document.getElementById('typing-indicator');
  if (indicator && currentUser && users[currentUser]) {
    indicator.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;color:#f4b0c9;">
        <div style="display:flex;gap:3px;">
          <div style="width:6px;height:6px;background:#f4b0c9;border-radius:50%;animation:typingDot 1.4s infinite ease-in-out;"></div>
          <div style="width:6px;height:6px;background:#f4b0c9;border-radius:50%;animation:typingDot 1.4s infinite ease-in-out .2s;"></div>
          <div style="width:6px;height:6px;background:#f4b0c9;border-radius:50%;animation:typingDot 1.4s infinite ease-in-out .4s;"></div>
        </div>
        <span>${users[currentUser].username} is typing...</span>
      </div>`;
    if (!document.getElementById('typing-animation-style')) {
      const style = document.createElement('style'); style.id = 'typing-animation-style';
      style.textContent = `@keyframes typingDot{0%,80%,100%{transform:scale(.8);opacity:.5}40%{transform:scale(1.2);opacity:1}}`;
      document.head.appendChild(style);
    }
    typingTimeout = setTimeout(stopTyping, 3000);
  }
}
function stopTyping() {
  const indicator = document.getElementById('typing-indicator');
  if (indicator) indicator.innerHTML = '';
  if (typingTimeout) clearTimeout(typingTimeout);
}

/* ------------ Misc Utils ------------ */
function formatTimestamp(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024, sizes = ['Bytes','KB','MB','GB'];
  const i = Math.floor(Math.log(bytes)/Math.log(k));
  return parseFloat((bytes/Math.pow(k,i)).toFixed(2)) + ' ' + sizes[i];
}
function processMentions(content) {
  return content.replace(/@(\w+)/g, (match, username) => {
    const u = Object.values(users).find(x => x.username.toLowerCase() === username.toLowerCase());
    return u ? `<span class="mention" data-user-id="${u.userId}">@${u.username}</span>` : match;
  });
}
function openImageModal(url) {
  const modal = document.createElement('div');
  modal.className = 'image-modal';
  modal.style.cssText = `position:fixed;inset:0;background:rgba(0,0,0,.9);display:flex;align-items:center;justify-content:center;z-index:2000;cursor:pointer;`;
  modal.innerHTML = `<img src="${url}" style="max-width:90%;max-height:90%;border-radius:8px;">`;
  modal.onclick = () => modal.remove();
  document.body.appendChild(modal);
}
function downloadFile(url, name) { const a = document.createElement('a'); a.href = url; a.download = name; a.click(); }
function switchUser(userId) { setCurrentUser(userId); syncUsersFromSessions(); checkAdminRights(); loadMessages(); }

/* ------------ Global click/keydown handlers ------------ */
document.addEventListener('click', function(e) {
  const popup = document.getElementById('profile-popup');
  const userMenu = document.getElementById('user-menu');
  const dropdown = document.getElementById('user-dropdown');
  const emojiPicker = document.getElementById('emoji-picker');
  const contextMenu = document.getElementById('context-menu');
  const reactionPicker = document.getElementById('reaction-picker');
  const gifOverlay = document.getElementById('gif-picker-overlay');

  if (popup && !e.target.closest('.username') && !e.target.closest('.message-avatar') && !popup.contains(e.target)) {
    popup.classList.remove('visible');
  }
  if (userMenu && dropdown && !userMenu.contains(e.target)) {
    dropdown.classList.remove('visible');
    const arrow = document.querySelector('.dropdown-arrow'); if (arrow) arrow.style.transform = 'rotate(0deg)';
  }
  if (emojiPicker && !e.target.closest('#emoji-picker') && !e.target.closest('[onclick*="toggleEmojiPicker"]')) {
    emojiPicker.classList.remove('visible');
  }
  if (contextMenu && !contextMenu.contains(e.target)) hideContextMenu();
  if (reactionPicker && !reactionPicker.contains(e.target) && !e.target.closest('.context-item')) closeReactionPicker();
  if (gifOverlay && gifOverlay.classList.contains('visible') && !e.target.closest('.gif-picker-modal') && !e.target.closest('[onclick*="toggleGifPicker"]')) {
    closeGifPicker();
  }
});
document.addEventListener('keydown', function(e) {
  if (e.key === 'Enter' && editingMessageId && e.target.classList.contains('edit-input')) { e.preventDefault(); saveMessageEdit(editingMessageId); }
  if (e.key === 'Escape' && editingMessageId) { cancelMessageEdit(editingMessageId); }
  if (e.key === 'Escape') {
    const gifOverlay = document.getElementById('gif-picker-overlay');
    if (gifOverlay && gifOverlay.classList.contains('visible')) closeGifPicker();
  }
});

/* =========================================================
   COMPATIBILITY GLUE — Admin Panel + User Menu visibility
   Paste at the very bottom of your script
   ========================================================= */

/**
 * Ensure we have the pieces the JS expects:
 * - .admin-toggle (button that opens admin panel)
 * - #admin-panel (the panel itself)
 * - #user-menu (top-right menu for logged-in user)
 *
 * If any are missing, we don't create new HTML (so we don't break your layout),
 * we only avoid errors and try to show/hide gracefully.
 */
function _exists(sel) { return document.querySelector(sel) !== null; }

/**
 * Show/hide the user menu block when a user is logged in/out.
 * NOTE: this does not create markup — it only toggles visibility
 * for #user-menu and #auth-buttons if they exist in your HTML.
 */
function updateAuthUI() {
  const loggedIn = !!currentUser && users && users[currentUser];
  const landing = document.getElementById('landing-page');
  const app = document.querySelector('.app-container');
  if (landing) landing.style.display = loggedIn ? 'none' : 'block';
  if (app) app.style.display = loggedIn ? 'flex' : 'none';

  const userMenu = document.getElementById('user-menu');
  const authBtns = document.getElementById('auth-buttons');

  if (loggedIn) {
    if (userMenu) userMenu.style.display = 'block';
    if (authBtns) authBtns.style.display = 'none';
    const nameEl = document.getElementById('user-display-name');
    if (nameEl) nameEl.textContent = users[currentUser].username;
    const avatarEl = document.getElementById('user-avatar');
    if (avatarEl && users[currentUser].avatarUrl) avatarEl.src = users[currentUser].avatarUrl;
  } else {
    if (userMenu) userMenu.style.display = 'none';
    if (authBtns) authBtns.style.display = 'flex';
  }
}

/**
 * Show the admin toggle button only if the current user is admin.
 * Works whether your HTML uses a floating button or not.
 */
function checkAdminRights() {
  const me = users && users[currentUser];
  const btn = document.querySelector('.admin-toggle');
  if (!btn) return; // don't error if your HTML has no button
  btn.style.display = (me && me.isAdmin) ? 'block' : 'none';
}

/**
 * Open/close the Admin Panel. We support BOTH patterns:
 *  - style.display toggling, or
 *  - adding/removing the .open class (CSS friendly)
 */
function toggleAdminPanel() {
  const me = users && users[currentUser];
  if (!me || !me.isAdmin) return alert('Admin access only.');

  const panel = document.getElementById('admin-panel');
  if (!panel) return; // your HTML might not include it on this page

  // prefer class toggle if your CSS has .admin-panel.open { display:block; }
  if (panel.classList) {
    panel.classList.toggle('open');
  }

  // also set inline display (covers CSS that only uses display:none)
  panel.style.display = (panel.style.display === 'block') ? 'none' : 'block';

  // bring to front if a modal overlay was covering it
  panel.style.zIndex = panel.classList.contains('open') || panel.style.display === 'block' ? '2000' : '';
}

/**
 * Grant admin power by username/email -> sets isAdmin true and refreshes UI.
 */
function grantAdmin() {
  const input = document.getElementById('admin-username-input');
  const value = (input?.value || '').trim();

  const me = users && users[currentUser];
  if (!me?.isAdmin) return alert('Only admins can grant admin powers!');
  if (!value) return alert('Please enter a username or email!');

  const target = Object.values(userSessions || {}).find(u =>
    (u.username && u.username.toLowerCase() === value.toLowerCase()) ||
    (u.email && u.email.toLowerCase() === value.toLowerCase())
  );
  if (!target) return alert('User not found!');
  if (target.isAdmin) return alert(`${target.username} is already an admin!`);

  target.isAdmin = true;
  userSessions[target.userId] = target;
  localStorage.setItem('femzoned-users', JSON.stringify(userSessions));

  // reflect in runtime mirror 'users'
  if (users[target.userId]) users[target.userId].isAdmin = true;

  alert(`✅ ${target.username} is now an admin! 👑`);
  if (input) input.value = '';

  // 🔄 Refresh all the UI bits that depend on admin state
  if (typeof populateUserSelect === 'function') try { populateUserSelect(); } catch(e) {}
  try { checkAdminRights(); } catch(e) {}
  try { loadMessages(); } catch(e) {}
}

/**
 * Revoke admin with a confirmation. Protect against self-demote.
 */
function revokeAdmin() {
  const input = document.getElementById('admin-username-input');
  const value = (input?.value || '').trim();

  const me = users && users[currentUser];
  if (!me?.isAdmin) return alert('Only admins can revoke admin powers!');
  if (!value) return alert('Please enter a username or email!');

  const target = Object.values(userSessions || {}).find(u =>
    (u.username && u.username.toLowerCase() === value.toLowerCase()) ||
    (u.email && u.email.toLowerCase() === value.toLowerCase())
  );
  if (!target) return alert('User not found!');
  if (!target.isAdmin) return alert(`${target.username} is not an admin.`);
  if (target.userId === currentUser) return alert('❌ You cannot revoke your own admin rights!');
  if (!confirm(`Revoke admin from ${target.username}?`)) return;

  target.isAdmin = false;
  userSessions[target.userId] = target;
  localStorage.setItem('femzoned-users', JSON.stringify(userSessions));

  if (users[target.userId]) users[target.userId].isAdmin = false;

  alert(`⚠️ ${target.username} is no longer an admin.`);
  if (input) input.value = '';

  if (typeof populateUserSelect === 'function') try { populateUserSelect(); } catch(e) {}
  try { checkAdminRights(); } catch(e) {}
  try { loadMessages(); } catch(e) {}
}

/**
 * Render the user table with crowns and row actions.
 * If you already have a version, keep yours and only merge the bits:
 *   - crown 👑 near admins (span.admin-crown)
 *   - hide Revoke for yourself
 *   - disable Grant if user is already admin
 */
function populateUserSelect() {
  const table = document.getElementById('user-select-table');
  if (!table) return;
  table.innerHTML = `
    <tr>
      <th>User</th>
      <th>Email</th>
      <th>Role</th>
      <th style="text-align:right;">Actions</th>
    </tr>`;

  Object.values(users || {}).forEach(u => {
    if (!u) return;
    const tr = document.createElement('tr');

    const tdName = document.createElement('td');
    tdName.textContent = u.username || '(no name)';
    if (u.isAdmin) {
      const crown = document.createElement('span');
      crown.textContent = '👑';
      crown.className = 'admin-crown';
      tdName.appendChild(crown);
    }

    const tdEmail = document.createElement('td');
    tdEmail.textContent = u.email || '';

    const tdRole = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = 'role-badge';
    badge.innerHTML = u.isAdmin ? '<span class="crown">👑</span> Admin' : 'Member';
    tdRole.appendChild(badge);

    const tdAct = document.createElement('td');
    tdAct.style.textAlign = 'right';
    const wrap = document.createElement('div');
    wrap.className = 'row-action';

    const grantBtn = document.createElement('button');
    grantBtn.textContent = 'Grant';
    grantBtn.onclick = () => {
      const input = document.getElementById('admin-username-input');
      if (input) input.value = u.username || u.email || '';
      grantAdmin();
    };
    if (u.isAdmin) grantBtn.disabled = true;

    const revokeBtn = document.createElement('button');
    revokeBtn.textContent = 'Revoke';
    revokeBtn.onclick = () => {
      const input = document.getElementById('admin-username-input');
      if (input) input.value = u.username || u.email || '';
      revokeAdmin();
    };
    if (u.userId === currentUser) revokeBtn.style.display = 'none';

    wrap.appendChild(grantBtn);
    wrap.appendChild(revokeBtn);
    tdAct.appendChild(wrap);

    tr.appendChild(tdName);
    tr.appendChild(tdEmail);
    tr.appendChild(tdRole);
    tr.appendChild(tdAct);
    table.appendChild(tr);
  });
}

/* ----- Boot-time safety calls: keep UI in sync even if order differs ----- */
document.addEventListener('DOMContentLoaded', () => {
  // If your code already calls these elsewhere, calling again is harmless.
  try { updateAuthUI(); } catch(e) {}
  try { checkAdminRights(); } catch(e) {}
  try { populateUserSelect(); } catch(e) {}
  // Also refresh after a short delay in case your HTML mounts late
  setTimeout(() => {
    try { updateAuthUI(); } catch(e) {}
    try { checkAdminRights(); } catch(e) {}
  }, 100);
});
