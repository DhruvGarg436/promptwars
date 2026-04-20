/* ============================================
   FlowState Stadium — Micro-Community Chat Zones
   ============================================ */

const CHAT_ROOMS = [
  { id: 'sec-101', label: 'Sec 101-105', active: 347 },
  { id: 'sec-106', label: 'Sec 106-110', active: 289 },
  { id: 'sec-201', label: 'Sec 201-205', active: 412 },
  { id: 'sec-206', label: 'Sec 206-210', active: 198 },
  { id: 'sec-301', label: 'Sec 301-305', active: 156 },
];

const SIM_NAMES = ['Seat 203-R4', 'Seat 105-R12', 'Seat 201-R8', 'Seat 110-R2', 'Seat 302-R15', 'Seat 208-R6', 'Seat 104-R9', 'Seat 207-R11'];
const SIM_MSGS = [
  'What a play! 🔥', 'Ref needs glasses 😤', 'Anyone know the score in the other game?',
  'This atmosphere is INSANE 🙌', 'Halftime snack run — who wants nachos?',
  'That was definitely offside lol', 'GOOOAAAAL!!! ⚽🎉', 'Great seats up here!',
  'Wave starting from section 101! 🌊', 'They need to sub #7, come on coach',
  'Best game of the season no doubt', 'Lol that replay 😂', 'Defense is solid today 💪',
  'Can someone tell 203-R1 to sit down 😂', 'Let\'s gooooo! 🚀'
];

let currentRoom = CHAT_ROOMS[2].id; // default to user section
let messages = {};

// Initialize messages for each room
CHAT_ROOMS.forEach(room => {
  messages[room.id] = [
    { sender: SIM_NAMES[0], text: 'Game day! Let\'s go! 🏟️', time: '4:45 PM', self: false },
    { sender: SIM_NAMES[2], text: 'Great energy in this section tonight', time: '4:47 PM', self: false },
    { sender: 'You', text: 'Amazing atmosphere! First time here 🙌', time: '4:48 PM', self: true },
    { sender: SIM_NAMES[4], text: 'Welcome! You picked a great game', time: '4:49 PM', self: false },
  ];
});

function renderChatRooms() {
  const container = document.getElementById('chatRoomSelector');
  container.innerHTML = CHAT_ROOMS.map(room => `
    <button class="room-chip ${room.id === currentRoom ? 'active' : ''}" data-room="${room.id}">
      ${room.label} · <span style="color:var(--green);">${room.active}</span>
    </button>
  `).join('');

  container.querySelectorAll('.room-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      currentRoom = chip.dataset.room;
      renderChatRooms();
      renderMessages();
    });
  });
}

function getInitials(name) {
  if (name === 'You') return 'U';
  const parts = name.replace('Seat ', '').split('-');
  return parts[0].slice(-2);
}

function renderMessages() {
  const container = document.getElementById('chatMessages');
  const msgs = messages[currentRoom] || [];
  container.innerHTML = msgs.map(msg => `
    <div class="chat-msg ${msg.self ? 'chat-msg--self' : ''}">
      <div class="chat-msg__avatar">${getInitials(msg.sender)}</div>
      <div class="chat-msg__bubble">
        <div class="chat-msg__sender">${msg.sender}</div>
        <div class="chat-msg__text">${msg.text}</div>
        <div class="chat-msg__time">${msg.time}</div>
      </div>
    </div>
  `).join('');
  container.scrollTop = container.scrollHeight;
}

function sendMessage() {
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if (!text) return;

  const now = new Date();
  const time = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  messages[currentRoom].push({ sender: 'You', text, time, self: true });
  input.value = '';
  renderMessages();
}

document.getElementById('chatSend').addEventListener('click', sendMessage);
document.getElementById('chatInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendMessage();
});

// Simulate incoming messages
setInterval(() => {
  if (Math.random() > 0.5) return;
  const sender = SIM_NAMES[Math.floor(Math.random() * SIM_NAMES.length)];
  const text = SIM_MSGS[Math.floor(Math.random() * SIM_MSGS.length)];
  const now = new Date();
  const time = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const roomId = CHAT_ROOMS[Math.floor(Math.random() * CHAT_ROOMS.length)].id;
  messages[roomId].push({ sender, text, time, self: false });

  // Keep only last 50 messages per room
  if (messages[roomId].length > 50) messages[roomId] = messages[roomId].slice(-50);

  if (roomId === currentRoom) renderMessages();

  // Update active user counts
  CHAT_ROOMS.forEach(r => {
    r.active = Math.max(50, r.active + Math.round((Math.random() - 0.48) * 5));
  });
  renderChatRooms();
}, 4000);

renderChatRooms();
renderMessages();
