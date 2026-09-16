/**
 * CRM Dashboard — Client-side logic
 * Fetches leads from GET /api/leads, renders a sorted table, handles status updates.
 */

const API_BASE = "https://lead-scorer-backend-5d4y.onrender.com";

// ── State ───────────────────────────────────────────────────
let allLeads = [];

const STATUS_OPTIONS = ['Pending', 'Contacted', 'Qualified', 'Won', 'Lost'];

// ── DOM refs ────────────────────────────────────────────────
const leadsBody      = document.getElementById('leadsBody');
const emptyState     = document.getElementById('emptyState');
const searchInput    = document.getElementById('searchInput');
const refreshBtn     = document.getElementById('refreshBtn');
const toastContainer = document.getElementById('toastContainer');

// Stats
const statTotal   = document.getElementById('statTotal');
const statHot     = document.getElementById('statHot');
const statAvg     = document.getElementById('statAvg');
const statPending = document.getElementById('statPending');


// ── Load Leads ──────────────────────────────────────────────
async function loadLeads() {
  refreshBtn.classList.add('refresh-btn--spinning');

  try {
    const res = await fetch(`${API_BASE}/api/leads`);
    if (!res.ok) throw new Error(`Server error (${res.status})`);

    allLeads = await res.json();
    updateStats();
    renderLeads(allLeads);
  } catch (err) {
    showToast(err.message || 'Failed to load leads.', 'error');
  } finally {
    refreshBtn.classList.remove('refresh-btn--spinning');
  }
}


// ── Render ──────────────────────────────────────────────────
function renderLeads(leads) {
  if (leads.length === 0) {
    leadsBody.innerHTML = '';
    emptyState.style.display = 'block';
    document.getElementById('leadsTable').style.display = 'none';
    return;
  }

  emptyState.style.display = 'none';
  document.getElementById('leadsTable').style.display = '';

  leadsBody.innerHTML = leads.map((lead, i) => {
    const scoreClass = lead.score >= 85 ? 'hot' : lead.score >= 50 ? 'warm' : 'cold';
    const scoreIcon  = lead.score >= 85 ? '🔥' : lead.score >= 50 ? '🌤️' : '❄️';
    const date = new Date(lead.created_at).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    });
    const time = new Date(lead.created_at).toLocaleTimeString('en-US', {
      hour: '2-digit', minute: '2-digit'
    });

    const statusOptions = STATUS_OPTIONS.map(s =>
      `<option value="${s}" ${s === lead.status ? 'selected' : ''}>${s}</option>`
    ).join('');

    return `
      <tr style="animation-delay: ${i * 30}ms">
        <td>
          <div class="lead-name">${lead.name || 'Anonymous'}</div>
          <div class="lead-email">${lead.email || '—'}</div>
        </td>
        <td>${lead.lead_origin}</td>
        <td>${lead.lead_source}</td>
        <td>${lead.total_visits}</td>
        <td>${formatTime(lead.total_time_spent)}</td>
        <td>
          <span class="score-badge score-badge--${scoreClass}">
            ${scoreIcon} ${lead.score.toFixed(1)}%
          </span>
        </td>
        <td>
          <select
            class="status-select"
            onchange="updateStatus(${lead.id}, this.value)"
          >${statusOptions}</select>
        </td>
        <td>
          <div class="lead-date">${date}</div>
          <div class="lead-date">${time}</div>
        </td>
      </tr>
    `;
  }).join('');
}


// ── Stats ───────────────────────────────────────────────────
function updateStats() {
  const total   = allLeads.length;
  const hot     = allLeads.filter(l => l.score >= 85).length;
  const avg     = total > 0 ? allLeads.reduce((s, l) => s + l.score, 0) / total : 0;
  const pending = allLeads.filter(l => l.status === 'Pending').length;

  animateCounter(statTotal,   total);
  animateCounter(statHot,     hot);
  animateCounter(statPending, pending);
  statAvg.textContent = `${avg.toFixed(1)}%`;
}

function animateCounter(el, target) {
  let current = 0;
  const step = Math.max(1, Math.floor(target / 20));
  const interval = setInterval(() => {
    current += step;
    if (current >= target) {
      current = target;
      clearInterval(interval);
    }
    el.textContent = current;
  }, 30);
}


// ── Status Update ───────────────────────────────────────────
async function updateStatus(leadId, newStatus) {
  try {
    const res = await fetch(`${API_BASE}/api/leads/${leadId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    });

    if (!res.ok) throw new Error('Failed to update status');

    // Update local state
    const lead = allLeads.find(l => l.id === leadId);
    if (lead) lead.status = newStatus;
    updateStats();

    showToast(`Lead #${leadId} → ${newStatus}`, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}


// ── Delete All Leads ─────────────────────────────────────────
async function deleteAllLeads() {
  if (!confirm('⚠️ Are you sure you want to delete ALL leads? This cannot be undone.')) return;

  const btn = document.getElementById('deleteAllBtn');
  btn.disabled = true;
  btn.textContent = 'Deleting…';

  try {
    const res = await fetch(`${API_BASE}/api/leads`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete leads');
    const data = await res.json();
    showToast(data.message, 'success');
    allLeads = [];
    updateStats();
    renderLeads([]);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '🗑️ Delete All';
  }
}


// ── Search / Filter ─────────────────────────────────────────
function filterLeads() {
  const query = searchInput.value.toLowerCase().trim();
  if (!query) {
    renderLeads(allLeads);
    return;
  }

  const filtered = allLeads.filter(l =>
    (l.name || '').toLowerCase().includes(query) ||
    (l.email || '').toLowerCase().includes(query) ||
    l.lead_origin.toLowerCase().includes(query) ||
    l.lead_source.toLowerCase().includes(query) ||
    l.status.toLowerCase().includes(query)
  );

  renderLeads(filtered);
}


// ── Helpers ─────────────────────────────────────────────────
function formatTime(seconds) {
  if (seconds < 60)   return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
}

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.innerHTML = `
    <span>${type === 'error' ? '⚠️' : type === 'success' ? '✅' : 'ℹ️'}</span>
    <span>${message}</span>
  `;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('toast--exit');
    toast.addEventListener('animationend', () => toast.remove());
  }, 4000);
}


// ── Init ────────────────────────────────────────────────────
loadLeads();
