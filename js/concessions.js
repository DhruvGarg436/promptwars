/* ============================================
   FlowState Stadium — Concession Smart-Ordering
   TTF = walkTime + queueWait + prepTime
   ============================================ */

const STANDS = [
  { id: 's1', name: 'Grill House', location: 'Gate A · Level 1', section: 105, queue: 8,  avgService: 40, menu: [
    { id: 'm1', name: 'Classic Burger', price: 12.50, prep: 180 },
    { id: 'm2', name: 'Loaded Fries', price: 8.00, prep: 120 },
    { id: 'm3', name: 'Hot Dog Combo', price: 10.00, prep: 90 },
  ]},
  { id: 's2', name: 'Pizza Corner', location: 'Gate B · Level 1', section: 112, queue: 14, avgService: 50, menu: [
    { id: 'm4', name: 'Pepperoni Slice', price: 7.00, prep: 60 },
    { id: 'm5', name: 'Margherita Slice', price: 6.50, prep: 60 },
    { id: 'm6', name: 'Garlic Knots (6)', price: 5.00, prep: 45 },
  ]},
  { id: 's3', name: 'Taco Stand', location: 'Gate C · Level 2', section: 203, queue: 5,  avgService: 35, menu: [
    { id: 'm7', name: 'Beef Tacos (3)', price: 11.00, prep: 150 },
    { id: 'm8', name: 'Nachos Grande', price: 9.50, prep: 120 },
    { id: 'm9', name: 'Churros', price: 6.00, prep: 60 },
  ]},
  { id: 's4', name: 'Drinks Bar', location: 'Gate D · Level 1', section: 120, queue: 20, avgService: 25, menu: [
    { id: 'm10', name: 'Craft Beer', price: 14.00, prep: 30 },
    { id: 'm11', name: 'Lemonade', price: 6.00, prep: 20 },
    { id: 'm12', name: 'Water Bottle', price: 4.00, prep: 10 },
  ]},
  { id: 's5', name: 'Sushi Express', location: 'Gate A · Level 2', section: 208, queue: 3, avgService: 55, menu: [
    { id: 'm13', name: 'Salmon Roll (8pc)', price: 16.00, prep: 240 },
    { id: 'm14', name: 'Edamame', price: 7.00, prep: 60 },
    { id: 'm15', name: 'Miso Soup', price: 5.50, prep: 45 },
  ]},
];

function sectionDistance(from, to) {
  return Math.abs(from - to) * 12 + 30; // meters (simplified)
}

function calcTTF(stand) {
  const walkDist = sectionDistance(USER.section, stand.section);
  const walkTime = walkDist / USER.walkSpeedMPS;
  const queueWait = stand.queue * stand.avgService;
  const prepTime = Math.max(...stand.menu.map(m => m.prep));
  return { walkTime: Math.round(walkTime), queueWait, prepTime, total: Math.round(walkTime + queueWait + prepTime) };
}

function formatTime(secs) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return m + ':' + String(s).padStart(2, '0');
}

function ttfColorClass(total) {
  if (total < 300) return 'text-green';
  if (total < 480) return 'text-amber';
  return 'text-red';
}

function queueColorClass(q) {
  if (q < 8) return 'meta-item--green';
  if (q < 15) return 'meta-item--amber';
  return 'meta-item--red';
}

function renderConcessions() {
  const sorted = [...STANDS].sort((a, b) => calcTTF(a).total - calcTTF(b).total);
  const container = document.getElementById('concessionList');
  container.innerHTML = sorted.map(stand => {
    const ttf = calcTTF(stand);
    return `
      <div class="concession-card" data-stand="${stand.id}">
        <div class="concession-card__info">
          <div class="concession-card__name">${stand.name}</div>
          <div class="concession-card__location">📍 ${stand.location}</div>
          <div class="concession-card__meta">
            <span class="meta-item ${queueColorClass(stand.queue)}">👥 ${stand.queue} in line</span>
            <span class="meta-item">🚶 ${formatTime(ttf.walkTime)} walk</span>
          </div>
        </div>
        <div class="concession-card__ttf">
          <div class="ttf-value ${ttfColorClass(ttf.total)}">${formatTime(ttf.total)}</div>
          <div class="ttf-label">TTF</div>
        </div>
      </div>`;
  }).join('');

  // Click handlers
  container.querySelectorAll('.concession-card').forEach(card => {
    card.addEventListener('click', () => openOrderModal(card.dataset.stand));
  });

  // Update stats
  const avgTTF = Math.round(sorted.reduce((s, st) => s + calcTTF(st).total, 0) / sorted.length);
  document.getElementById('statAvgTTF').textContent = formatTime(avgTTF);
  document.getElementById('statOpenStands').textContent = STANDS.length;
  document.getElementById('statActiveOrders').textContent = Math.round(300 + Math.random() * 100);
}

// ── Order Modal ─────────────────────────
let currentStand = null;
const orderQty = {};

function openOrderModal(standId) {
  currentStand = STANDS.find(s => s.id === standId);
  if (!currentStand) return;
  orderQty[standId] = orderQty[standId] || {};
  currentStand.menu.forEach(m => { if (!orderQty[standId][m.id]) orderQty[standId][m.id] = 0; });

  document.getElementById('modalStandName').textContent = currentStand.name;
  renderModalMenu();
  updateModalTTF();
  document.getElementById('orderModal').classList.add('active');
}

function renderModalMenu() {
  const container = document.getElementById('modalMenu');
  container.innerHTML = currentStand.menu.map(item => {
    const qty = orderQty[currentStand.id][item.id] || 0;
    return `
      <div class="menu-item">
        <div class="menu-item__info">
          <div class="menu-item__name">${item.name}</div>
          <div class="menu-item__price">$${item.price.toFixed(2)} · Prep ${formatTime(item.prep)}</div>
        </div>
        <div class="menu-item__qty">
          <button class="qty-btn" data-item="${item.id}" data-dir="-1" aria-label="Decrease quantity">−</button>
          <span class="qty-count">${qty}</span>
          <button class="qty-btn" data-item="${item.id}" data-dir="1" aria-label="Increase quantity">+</button>
        </div>
      </div>`;
  }).join('');

  container.querySelectorAll('.qty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.item;
      const dir = parseInt(btn.dataset.dir);
      orderQty[currentStand.id][id] = Math.max(0, (orderQty[currentStand.id][id] || 0) + dir);
      renderModalMenu();
      updateModalTTF();
    });
  });
}

function updateModalTTF() {
  const selected = currentStand.menu.filter(m => (orderQty[currentStand.id][m.id] || 0) > 0);
  if (selected.length === 0) {
    document.getElementById('modalTTF').textContent = '—';
    return;
  }
  const walkDist = sectionDistance(USER.section, currentStand.section);
  const walkTime = Math.round(walkDist / USER.walkSpeedMPS);
  const queueWait = currentStand.queue * currentStand.avgService;
  const prepTime = Math.max(...selected.map(m => m.prep));
  const total = walkTime + queueWait + prepTime;
  document.getElementById('modalTTF').textContent = formatTime(total);
  document.getElementById('modalTTF').className = 'ttf-value ' + ttfColorClass(total);
}

document.getElementById('modalClose').addEventListener('click', () => {
  document.getElementById('orderModal').classList.remove('active');
});

document.getElementById('orderModal').addEventListener('click', (e) => {
  if (e.target === document.getElementById('orderModal')) {
    document.getElementById('orderModal').classList.remove('active');
  }
});

document.getElementById('modalOrder').addEventListener('click', () => {
  document.getElementById('orderModal').classList.remove('active');
  showToast('Order Placed! 🍕', 'Walk to ' + currentStand.name + ' — your food will be ready on arrival.', '✅');
});

// Simulate queue changes
setInterval(() => {
  STANDS.forEach(s => {
    s.queue = Math.max(1, Math.min(25, s.queue + Math.round((Math.random() - 0.45) * 3)));
  });
  renderConcessions();
}, 5000);

renderConcessions();
