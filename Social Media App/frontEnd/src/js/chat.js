const API_BASE_URL = "http://localhost:3000";
const token = localStorage.getItem('token');
const me = JSON.parse(localStorage.getItem('user') || 'null');
if (!token || !me) location.href = '../src/index.html';

// ---------- State ----------
const state = {
    friends: [],
    groups: [],
    active: null, // { type: 'private' | 'group', id, name }
    unread: {}, // key -> count
};
const keyOf = (type, id) => `${type}:${id}`;

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const friendsList = $('friendsList');
const groupsList = $('groupsList');
const messagesEl = $('messages');
const form = $('messageForm');
const input = $('messageInput');
const typingEl = $('typing');
$('meName').textContent = me.firstName+" "+me.lastName;

function logout() {
    localStorage.clear();
    location.href = '../src/index.html';
}

$('logoutBtn').addEventListener('click', logout);

// ---------- HTTP helper ----------
async function api(path) {
    const res = await fetch(`${API_BASE_URL}${path}`, {headers: {Authorization: `Bearer ${token}`}});
    if (res.status === 401) return logout();
    return res.json();
}

// ---------- Render ----------
function renderLists() {
    friendsList.innerHTML = '';
    state.friends.forEach((f) => {
        const li = document.createElement('li');
        li.className = state.active?.type === 'private' && state.active.id === f.id ? 'active' : '';
        li.innerHTML = `<span class="dot ${f.online ? 'on' : ''}"></span><span class="name"></span><span class="badge"></span>`;
        li.querySelector('.name').textContent = f.userName;
        li.querySelector('.badge').textContent = state.unread[keyOf('private', f._id)] || '';
        li.onclick = () => openChat('private', f._id, f.userName);
        friendsList.appendChild(li);
    });

    groupsList.innerHTML = '';
    state.groups.forEach((g) => {
        const li = document.createElement('li');
        li.className = state.active?.type === 'group' && state.active.id === g.id ? 'active' : '';
        li.innerHTML = `<span class="group-icon">#</span><span class="name"></span><span class="badge"></span>`;
        li.querySelector('.name').textContent = `${g.name} (${g.membersCount})`;
        li.querySelector('.badge').textContent = state.unread[keyOf('group', g.id)] || '';
        li.onclick = () => openChat('group', g._id, g.name);
        groupsList.appendChild(li);
    });
}

function appendMessage(msg) {
    const div = document.createElement('div');
    const mine = msg.from._id === me.id;
    div.className = `msg ${mine ? 'mine' : ''}`;

    const meta = document.createElement('div');
    meta.className = 'meta';
    const time = new Date(msg.createdAt).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
    meta.textContent = mine ? time : `${msg.from.userName} · ${time}`;

    const text = document.createElement('div');
    text.textContent = msg.text; // textContent => safe from XSS

    div.append(meta, text);
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
}

async function openChat(type, id, name) {
    state.active = {type, id, name};
    state.unread[keyOf(type, id)] = 0;
    $('chatTitle').textContent = type === 'group' ? `# ${name}` : name;
    typingEl.textContent = '';
    form.hidden = false;
    renderLists();

    messagesEl.innerHTML = '';

    const history = await api(`/api/message/${type}/${id}`);
    (history || []).forEach(appendMessage);
    input.focus();
}

// ---------- Socket ----------
const socket = io(`${API_BASE_URL}`,{auth: {token}});

socket.on('connect', () => setStatus(true));
socket.on('disconnect', () => setStatus(false));
socket.on("connect_error", (err) => {
    console.error("Socket connection error:", err.message);

    if (err.message === "UNAUTHORIZED") {
        logout();
    }
});

function setStatus(online) {
    const el = $('connStatus');
    el.textContent = online ? 'online' : 'offline';
    el.className = `status ${online ? 'online' : 'offline'}`;
}

function handleIncoming(type, msg) {
    // For private chats, the "other side" is whoever isn't me
    const chatId = type === 'group' ? msg.to : msg.from.id === me.id ? msg.to : msg.from.id;

    if (state.active?.type === type && state.active.id === chatId) {
        appendMessage(msg);
        typingEl.textContent = '';
    } else {
        const k = keyOf(type, chatId);
        state.unread[k] = (state.unread[k] || 0) + 1;
        renderLists();
    }
}

socket.on('private:message', (msg) => handleIncoming('private', msg));
socket.on('group:message', (msg) => handleIncoming('group', msg));

socket.on('presence:online', ({userId}) => setFriendOnline(userId, true));
socket.on('presence:offline', ({userId}) => setFriendOnline(userId, false));

function setFriendOnline(userId, online) {
    const f = state.friends.find((x) => x.id === userId);
    if (f) {
        f.online = online;
        renderLists();
    }
}

let typingTimer;
socket.on('typing', ({from, groupId}) => {
    const a = state.active;
    const relevant = groupId ? a?.type === 'group' && a.id === groupId : a?.type === 'private' && a.id === from.id;
    if (!relevant) return;
    typingEl.textContent = `${from.name} is typing...`;
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => (typingEl.textContent = ''), 1500);
});

// ---------- Send ----------
form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || !state.active) return;

    const {type, id} = state.active;
    const event = type === 'group' ? 'group:send' : 'private:send';
    const payload = type === 'group' ? {groupId: id, text} : {to: id, text};

    // The ack callback = server confirmation
    socket.emit(event, payload, (res) => {
        if (!res.ok) return alert(res.error);
        // Group messages come back through the room broadcast; private ones too (sender room).
    });
    input.value = '';
});

let lastTyping = 0;
input.addEventListener('input', () => {
    if (!state.active || Date.now() - lastTyping < 800) return; // throttle
    lastTyping = Date.now();
    const {type, id} = state.active;
    socket.emit('typing', type === 'group' ? {groupId: id} : {to: id});
});

// ---------- Init ----------
(async function init() {
    try {
        const [friends, groups] = await Promise.all([
            api('/api/user/friends'),
            api('/api/user/groups')
        ]);

        if (!friends || !groups) return;

      state.friends = (friends.data.friends ?? [])
    .filter(item => item.friend)
    .map(({ friend }) => ({
        _id: friend._id,
        id: friend._id,
        userName: `${friend.firstName} ${friend.lastName}`,
        online: false
    }));

        state.groups = (groups.data.groups ?? []).map(group => ({
            _id: group._id,
            id: group._id,
            name: group.name,
            membersCount: group.users.length
        }));

        console.log('Friends:', state.friends);
        console.log('Groups:', state.groups);

        renderLists();

    } catch (error) {
        console.error('Failed to load chat data:', error);
    }
})();