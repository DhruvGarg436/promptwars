/* ============================================
   FlowState Stadium — Canvas Heatmap
   ============================================ */

const ZONES = [
  { id: 'north-100', label: 'North 100s', sections: '101-108', density: 0.72, angle: -90, ring: 0 },
  { id: 'north-200', label: 'North 200s', sections: '201-208', density: 0.58, angle: -90, ring: 1 },
  { id: 'east-100',  label: 'East 100s',  sections: '109-116', density: 0.85, angle: 0,   ring: 0 },
  { id: 'east-200',  label: 'East 200s',  sections: '209-216', density: 0.44, angle: 0,   ring: 1 },
  { id: 'south-100', label: 'South 100s', sections: '117-124', density: 0.91, angle: 90,  ring: 0 },
  { id: 'south-200', label: 'South 200s', sections: '217-224', density: 0.63, angle: 90,  ring: 1 },
  { id: 'west-100',  label: 'West 100s',  sections: '125-132', density: 0.39, angle: 180, ring: 0 },
  { id: 'west-200',  label: 'West 200s',  sections: '225-232', density: 0.52, angle: 180, ring: 1 },
];

function densityColor(d) {
  if (d < 0.4) return { r: 0, g: 230, b: 118 };
  if (d < 0.7) return { r: 255, g: 171, b: 0 };
  return { r: 255, g: 23, b: 68 };
}

function lerpColor(d) {
  const c = densityColor(d);
  return `rgb(${c.r},${c.g},${c.b})`;
}

function lerpColorAlpha(d, a) {
  const c = densityColor(d);
  return `rgba(${c.r},${c.g},${c.b},${a})`;
}

const canvas = document.getElementById('heatmapCanvas');
const ctx = canvas.getContext('2d');
let animFrame;
let pulsePhase = 0;

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width * window.devicePixelRatio;
  canvas.height = 360 * window.devicePixelRatio;
  canvas.style.height = '360px';
  ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

function drawStadium() {
  const W = canvas.width / window.devicePixelRatio;
  const H = canvas.height / window.devicePixelRatio;
  const cx = W / 2, cy = H / 2;
  const outerRx = W * 0.44, outerRy = H * 0.42;
  const innerRx = W * 0.22, innerRy = H * 0.20;
  const midRx = (outerRx + innerRx) / 2, midRy = (outerRy + innerRy) / 2;

  ctx.clearRect(0, 0, W, H);

  // Background field
  ctx.beginPath();
  ctx.ellipse(cx, cy, innerRx - 4, innerRy - 4, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#0a2e1a';
  ctx.fill();

  // Field lines
  ctx.strokeStyle = 'rgba(0,230,118,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(cx, cy, innerRx * 0.35, innerRy * 0.35, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy - innerRy + 8);
  ctx.lineTo(cx, cy + innerRy - 8);
  ctx.stroke();

  // Draw zone segments
  const segAngle = Math.PI / 2;
  ZONES.forEach(zone => {
    const startAngle = (zone.angle - 45) * Math.PI / 180;
    const endAngle = (zone.angle + 45) * Math.PI / 180;
    const rOuter = zone.ring === 0 ? { x: midRx, y: midRy } : { x: outerRx, y: outerRy };
    const rInner = zone.ring === 0 ? { x: innerRx, y: innerRy } : { x: midRx, y: midRy };

    ctx.beginPath();
    for (let i = 0; i <= 30; i++) {
      const a = startAngle + (endAngle - startAngle) * (i / 30);
      const x = cx + Math.cos(a) * rOuter.x;
      const y = cy + Math.sin(a) * rOuter.y;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    for (let i = 30; i >= 0; i--) {
      const a = startAngle + (endAngle - startAngle) * (i / 30);
      const x = cx + Math.cos(a) * rInner.x;
      const y = cy + Math.sin(a) * rInner.y;
      ctx.lineTo(x, y);
    }
    ctx.closePath();

    // Pulsing glow for hot zones
    const pulse = zone.density > 0.7 ? 0.15 * Math.sin(pulsePhase * 2 + zone.angle) : 0;
    ctx.fillStyle = lerpColorAlpha(zone.density, 0.35 + pulse);
    ctx.fill();
    ctx.strokeStyle = lerpColorAlpha(zone.density, 0.6);
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Label
    const labelAngle = zone.angle * Math.PI / 180;
    const labelR = zone.ring === 0
      ? { x: (midRx + innerRx) / 2, y: (midRy + innerRy) / 2 }
      : { x: (outerRx + midRx) / 2, y: (outerRy + midRy) / 2 };
    const lx = cx + Math.cos(labelAngle) * labelR.x;
    const ly = cy + Math.sin(labelAngle) * labelR.y;

    ctx.fillStyle = '#fff';
    ctx.font = '600 10px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(Math.round(zone.density * 100) + '%', lx, ly);
  });

  // Outer stadium border
  ctx.beginPath();
  ctx.ellipse(cx, cy, outerRx + 2, outerRy + 2, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(240,244,248,0.15)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // "FIELD" label
  ctx.fillStyle = 'rgba(0,230,118,0.5)';
  ctx.font = '700 12px Inter, sans-serif';
  ctx.fillText('FIELD', cx, cy);
}

function animateHeatmap() {
  pulsePhase += 0.02;
  drawStadium();
  animFrame = requestAnimationFrame(animateHeatmap);
}
animateHeatmap();

// Simulate density changes every 3 seconds
function simulateSensors() {
  ZONES.forEach(z => {
    z.density = Math.max(0.1, Math.min(0.98, z.density + (Math.random() - 0.48) * 0.08));
  });
  updateZoneList();
  updateHeatmapStats();
}

function updateHeatmapStats() {
  const avg = ZONES.reduce((s, z) => s + z.density, 0) / ZONES.length;
  const hotspots = ZONES.filter(z => z.density > 0.75).length;
  const attendance = Math.round(48000 + Math.random() * 600);
  document.getElementById('statAttendance').textContent = attendance.toLocaleString();
  document.getElementById('statAvgDensity').textContent = Math.round(avg * 100) + '%';
  document.getElementById('statHotspots').textContent = hotspots;
}

function updateZoneList() {
  const container = document.getElementById('zoneList');
  container.innerHTML = ZONES.map(z => {
    const pct = Math.round(z.density * 100);
    const color = lerpColor(z.density);
    return `
      <div class="zone-row">
        <div class="zone-row__label">${z.label}</div>
        <div class="zone-row__bar">
          <div class="zone-row__bar-fill" style="width:${pct}%; background:${color};"></div>
        </div>
        <div class="zone-row__pct" style="color:${color}">${pct}%</div>
      </div>`;
  }).join('');
}

updateZoneList();
updateHeatmapStats();
setInterval(simulateSensors, 3000);
