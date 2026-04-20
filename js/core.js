/* ============================================
   FlowState Stadium — Core App Controller
   ============================================ */

// ── Navigation ──────────────────────────
const navItems = document.querySelectorAll('.nav-item');
const panels = document.querySelectorAll('.tab-panel');

navItems.forEach(item => {
  item.addEventListener('click', () => {
    const tab = item.dataset.tab;
    navItems.forEach(n => n.classList.remove('active'));
    panels.forEach(p => p.classList.remove('active'));
    item.classList.add('active');
    document.getElementById('panel-' + tab).classList.add('active');
  });
});

// ── Toast Notifications ─────────────────
function showToast(title, body, icon = '🟢') {
  const toast = document.getElementById('toast');
  document.getElementById('toastTitle').textContent = title;
  document.getElementById('toastBody').textContent = body;
  toast.querySelector('.toast__icon').textContent = icon;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 6000);
}

document.getElementById('toastDismiss').addEventListener('click', () => {
  document.getElementById('toast').classList.add('hidden');
});

// ── Simulated User State ────────────────
const USER = {
  section: 205,
  seat: 'R12-S8',
  walkSpeedMPS: 1.2,
  preferredTransit: 'parking'
};
