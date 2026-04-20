/* ============================================
   FlowState Stadium — Green-Path Exit Strategy
   ============================================ */

const EXIT_GATES = [
  { id: 'gA', name: 'Gate A — North Lot',     type: 'parking',    congestion: 0.32, throughput: 280, transit: ['North Parking Garage'],           clearTime: 360,  coords: { x: 0.5, y: 0.08 } },
  { id: 'gB', name: 'Gate B — Metro East',     type: 'transit',    congestion: 0.71, throughput: 450, transit: ['Metro Line 4', 'Bus 22A'],        clearTime: 720,  coords: { x: 0.92, y: 0.5 } },
  { id: 'gC', name: 'Gate C — South Walk',     type: 'pedestrian', congestion: 0.18, throughput: 350, transit: ['Pedestrian Bridge'],              clearTime: 240,  coords: { x: 0.5, y: 0.92 } },
  { id: 'gD', name: 'Gate D — West Rideshare', type: 'rideshare',  congestion: 0.55, throughput: 200, transit: ['Uber/Lyft Pickup Zone'],          clearTime: 540,  coords: { x: 0.08, y: 0.5 } },
  { id: 'gE', name: 'Gate E — NE Express',     type: 'parking',    congestion: 0.45, throughput: 310, transit: ['East Parking', 'Express Shuttle'],clearTime: 420,  coords: { x: 0.85, y: 0.15 } },
  { id: 'gF', name: 'Gate F — SW Transit Hub', type: 'transit',    congestion: 0.82, throughput: 500, transit: ['Metro Line 7', 'Bus 15B'],        clearTime: 900,  coords: { x: 0.15, y: 0.85 } },
];

const TRANSIT_ICONS = { parking: '🅿️', transit: '🚇', pedestrian: '🚶', rideshare: '🚗' };

function scoreGate(gate) {
  const w1 = 0.40, w2 = 0.25, w3 = 0.20, w4 = 0.15;
  const transitMatch = gate.type === USER.preferredTransit ? 1 : 0;
  const walkDist = Math.sqrt(Math.pow(gate.coords.x - 0.5, 2) + Math.pow(gate.coords.y - 0.5, 2));
  return w1 * (1 - gate.congestion) + w2 * (1 / (walkDist + 0.1)) + w3 * transitMatch + w4 * (1 / (gate.clearTime / 300));
}

function congestionColor(c) {
  if (c < 0.4) return 'var(--green)';
  if (c < 0.7) return 'var(--amber)';
  return 'var(--red)';
}

function renderExitGates() {
  const scored = EXIT_GATES.map(g => ({ ...g, score: scoreGate(g) })).sort((a, b) => b.score - a.score);
  const bestId = scored[0].id;
  const container = document.getElementById('exitList');

  container.innerHTML = scored.map(gate => {
    const isBest = gate.id === bestId;
    const pct = Math.round(gate.congestion * 100);
    const etaMin = Math.ceil(gate.clearTime / 60);
    return `
      <div class="exit-card ${isBest ? 'exit-card--recommended' : ''}">
        <div class="exit-card__header">
          <div>
            <div class="exit-card__name">${TRANSIT_ICONS[gate.type]} ${gate.name}</div>
            <div class="exit-card__type">${gate.type} · ${gate.transit.join(', ')}</div>
          </div>
        </div>
        <div class="congestion-bar">
          <div class="congestion-bar__fill" style="width:${pct}%; background:${congestionColor(gate.congestion)};"></div>
        </div>
        <div class="exit-card__details">
          <span>Congestion: <strong style="color:${congestionColor(gate.congestion)}">${pct}%</strong></span>
          <span>Throughput: ${gate.throughput}/min</span>
          <span>Clear in: <strong>${etaMin} min</strong></span>
        </div>
      </div>`;
  }).join('');

  // Update stats
  const bestETA = Math.ceil(scored[0].clearTime / 60);
  document.getElementById('statBestETA').textContent = bestETA + ':' + String(Math.round(scored[0].clearTime % 60)).padStart(2,'0');
  document.getElementById('statGatesOpen').textContent = EXIT_GATES.length;
  document.getElementById('statExiting').textContent = (Math.round(8000 + Math.random() * 1000)).toLocaleString();
}

// Final whistle simulation
document.getElementById('btnTriggerExit').addEventListener('click', () => {
  EXIT_GATES.forEach(g => {
    g.congestion = Math.min(0.98, g.congestion + Math.random() * 0.3);
  });
  renderExitGates();

  const best = EXIT_GATES.map(g => ({ ...g, score: scoreGate(g) })).sort((a, b) => b.score - a.score)[0];
  showToast(
    '🏁 Final Whistle — Green-Path Active!',
    `Head to ${best.name} (${Math.round(best.congestion * 100)}% congestion). Fastest exit!`,
    '🟢'
  );
});

// Simulate congestion changes
setInterval(() => {
  EXIT_GATES.forEach(g => {
    g.congestion = Math.max(0.05, Math.min(0.95, g.congestion + (Math.random() - 0.5) * 0.06));
    g.clearTime = Math.max(120, Math.min(1200, g.clearTime + Math.round((Math.random() - 0.5) * 60)));
  });
  renderExitGates();
}, 4000);

renderExitGates();
