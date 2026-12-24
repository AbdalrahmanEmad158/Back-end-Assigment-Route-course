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
const idOf = value => typeof value === 'string' ? value : value?._id ?? value?.id;
const myId = idOf(me);
const isMine = msg => Boolean(myId) && idOf(msg.from) === myId;
const drafts = new Map();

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
    const res = await fetch(`${API_BASE_URL}${path}`, {
        credentials: 'omit',
        headers: {Authorization: `Bearer ${token}`}
    });
 
    if (res.status === 401) return logout();
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Request failed');
    return data;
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
    if (typeof msg?.text !== 'string') return;
    const id = idOf(msg);
    if (id && state.active.rendered.has(id)) return;
    if (id) state.active.rendered.add(id);
    const div = document.createElement('div');
    const mine = isMine(msg);
    div.className = `msg ${mine ? 'mine' : ''}`;

    const meta = document.createElement('div');
    meta.className = 'meta';
    const date = new Date(msg.createdAt);
    const time = Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
    const sender = [msg.from?.firstName, msg.from?.lastName].filter(Boolean).join(' ')
        || msg.from?.name || 'Unknown sender';
    meta.textContent = mine ? time : [sender, time].filter(Boolean).join(' · ');

    const text = document.createElement('div');
    text.dir = 'auto';
    text.textContent = msg.text; // textContent => safe from XSS

    div.append(meta, text);
    messagesEl.appendChild(div);
}

async function openChat(type, id, name) {
    if (state.active) drafts.set(state.active.key, input.value);
    const chat = {type, id, name, key: keyOf(type, id), rendered: new Set(), pending: []};
    state.active = chat;
    input.value = drafts.get(chat.key) || '';
    state.unread[keyOf(type, id)] = 0;
    $('chatTitle').textContent = type === 'group' ? `# ${name}` : name;
    typingEl.textContent = '';
    form.hidden = false;
    renderLists();

    messagesEl.innerHTML = '';

    input.focus();
    let history = [];
    try {
        const result = await api(`/api/user/messages/${type}/${id}`);
        const messages = result?.data?.messages ?? [];
        if (!Array.isArray(messages)) throw new Error('Invalid history');
        history = messages;
    } catch (error) {
        if (state.active !== chat) return;
        messagesEl.textContent = 'Unable to load messages. Reopen the conversation to retry.';
    }
    if (state.active !== chat) return;
    history.concat(chat.pending)
        .sort((a, b) => Date.parse(a?.createdAt) - Date.parse(b?.createdAt))
        .forEach(appendMessage);
    chat.pending = null;
    messagesEl.scrollTop = messagesEl.scrollHeight;
}

// ---------- Socket ----------
const socket = io(`${API_BASE_URL}`,{auth: {token}});

socket.on('connect', () => {
    setStatus(true);
    const chat = state.active;
    if (chat) openChat(chat.type, chat.id, chat.name);
});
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
    if (typeof msg?.text !== 'string') return;
    const chatId = idOf(type === 'group' || isMine(msg) ? msg.to : msg.from);
    if (!chatId) return;

    if (state.active?.type === type && state.active.id === chatId) {
        if (state.active.pending) state.active.pending.push(msg);
        else {
            appendMessage(msg);
            messagesEl.scrollTop = messagesEl.scrollHeight;
        }
        typingEl.textContent = '';
    } else if (!isMine(msg)) {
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

    if (!socket.connected) return alert('You are offline. Try again when connected.');
    const {type, id, key} = state.active;
    const event = type === 'group' ? 'group:send' : 'private:send';
    const payload = type === 'group' ? {groupId: id, text} : {to: id, text};

    input.value = '';
    socket.timeout(10000).emit(event, payload, (err, res) => {
        if (!err && res?.ok) return;
        const current = state.active?.key === key;
        const draft = current ? input.value : drafts.get(key);
        const restored = [text, draft].filter(Boolean).join(' ');
        if (current) input.value = restored;
        else drafts.set(key, restored);
        alert(res?.error || 'Delivery not confirmed. Check the chat before retrying.');
    });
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

        renderLists();

    } catch (error) {
        console.error('Failed to load chat data:', error);
    }
})();
