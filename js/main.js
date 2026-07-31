/* ══════════════════════════════════════
   CONSTANTS — must match export_area.html
══════════════════════════════════════ */
const SHOP_ID = sessionStorage.getItem('selectedShopId') || 1;
const SHOP_NAME = sessionStorage.getItem('selectedShopName') || 'AFMB Valeza Rattan Furniture and Fixtures';
const COMM_KEY = `projectProposals_shop_${SHOP_ID}`;
const CHAT_KEY = `chatMessages_shop_${SHOP_ID}`;

/* ── Supabase realtime channels (initialized after DOMContentLoaded) ── */
let _realtimeOrderChannel = null;
let _realtimeChatChannel = null;
let _currentUserId = null;   // Set after session check
let _dbOrders = [];          // Cache of Supabase orders

function showUpdateToast(orderId, noteText) {
  const toast = document.getElementById('updateToast');
  const msg = document.getElementById('toastMsg');
  if (msg && noteText) msg.textContent = noteText;
  
  if (toast) {
    toast.style.display = 'flex';
    // Auto hide after 8s
    setTimeout(() => { toast.style.display = 'none'; }, 8000);
  }
  
  // Optionally play a subtle sound or flash the "Transactions" card
  const txCard = document.querySelector('.card:has(#txHistory)');
  if (txCard) {
    txCard.style.outline = '2px solid #10b981';
    setTimeout(() => txCard.style.outline = 'none', 3000);
  }
}

/* ── helpers ── */
function fmtDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
}
function fmtTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' });
}
function money(txt) { const s = String(txt || '').trim(); return s || '₱0'; }

function pillClass(st) {
  const map = {
    pending: 'pill-pending', approved: 'pill-progress', payment_verifying: 'pill-progress',
    in_progress: 'pill-progress', completed: 'pill-success', declined: 'pill-cancelled'
  };
  return map[st] || 'pill-unknown';
}
function pillLabel(st) {
  const map = {
    pending: 'Pending', approved: 'Approved', payment_verifying: 'Verifying',
    in_progress: 'In Progress', completed: 'Completed', declined: 'Declined'
  };
  return map[st] || st?.toUpperCase() || 'Unknown';
}

/* ── customer identity ── */
function getCustName() {
  const name = localStorage.getItem('currentUserName');
  if (name) return name;
  const email = localStorage.getItem('currentUserEmail');
  if (email) return email.split('@')[0];
  const expId = sessionStorage.getItem('currentExportId') || 'exp_unknown';
  return 'Client (' + expId.substring(0, 6) + ')';
}

/* ══════════════════════════════════════
   LOAD ALL TRANSACTIONS  
   Sources:
    1. localStorage projectProposals_shop_X  (export_area commissions)
    2. localStorage order_*                  (FurniCraft.saveOrder keys)
══════════════════════════════════════ */
function getAllTx() {
  const rows = [];

  /* Source 1 — Supabase DB orders (live cache) */
  _dbOrders.forEach(o => {
    const details = o.customization_details || {};
    rows.push({
      id: o.id,
      name: o.project_name || details.projectName || 'Custom Furniture',
      shop: (o.shops && o.shops.name) ? o.shops.name : (o.shop_id || 'Unknown Shop'),
      price: o.total_price ? '₱' + Number(o.total_price).toLocaleString() : '₱0',
      status: o.status || 'pending',
      ref: o.reference_number || '',
      date: o.created_at || '',
      cadState: details.cadState || null,
      previewImage: details.previewImage || null,
      progressUpdates: details.progressUpdates || [],
      acceptedAt: details.acceptedAt || null,
      source: 'supabase'
    });
  });

  /* Source 2 — export_area localStorage proposals (legacy) */
  try {
    const proposals = JSON.parse(localStorage.getItem(COMM_KEY) || '[]');
    proposals.forEach(p => {
      rows.push({
        ...p,
        id: p.id,
        name: p.description || 'Custom Design',
        shop: SHOP_NAME,
        price: p.price ? '₱' + Number(p.price).toLocaleString() : '₱0',
        status: p.status || 'pending',
        ref: p.referenceNumber || '',
        date: p.submittedAt || '',
        source: 'export'
      });
    });
  } catch (e) { }

  /* Source 3 — order_* localStorage keys (legacy) */
  Object.keys(localStorage)
    .filter(k => k.startsWith('order_'))
    .forEach(k => {
      try {
        const o = JSON.parse(localStorage.getItem(k));
        rows.push({
          ...o,
          id: k,
          name: o.projectName || 'Custom Furniture',
          shop: o.shopName || 'Unknown Shop',
          price: o.estimated || '₱0',
          status: o.status || 'pending',
          ref: '',
          date: o.placedAt || '',
          source: 'order'
        });
      } catch (e) { }
    });

  /* newest first */
  return rows.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
}

/* ══════════════════════════════════════
   PAGINATION STATE
══════════════════════════════════════ */
let ordersPage = 1;
const ordersSize = 3; // Show 3 items per page to keep card compact

/* ══════════════════════════════════════
   RENDER DASHBOARD PANELS
══════════════════════════════════════ */
function renderDashboard() {
  const all = getAllTx();
  const curEl = document.getElementById('currentOrders');
  const pagEl = document.getElementById('ordersPagination');
  const hisEl = document.getElementById('txHistory');
  const pBadge = document.getElementById('pendingCount');
  const tBadge = document.getElementById('txCount');
  const clrBtn = document.getElementById('clearBtn');
  const vaBtn = document.getElementById('viewAllBtn');

  if (!curEl || !hisEl) return;

  // 1. Gather all current items (drafts + pending/in-progress)
  let currentItems = [];
  const shopDraft = sessionStorage.getItem('selectedShopName');
  if (shopDraft) {
    currentItems.push({ name: 'Custom Furniture Draft', shop: shopDraft, status: 'draft', date: '' });
  }

  all.forEach(tx => {
    const st = (tx.status || '').toLowerCase();
    if (['pending', 'approved', 'payment_verifying', 'in_progress'].includes(st)) {
      currentItems.push(tx);
    }
  });

  const totalCurrent = currentItems.length;
  if (pBadge) {
    pBadge.textContent = totalCurrent;
    pBadge.style.display = totalCurrent > 0 ? 'inline-flex' : 'none';
  }

  // 2. Paginate Current Orders
  const maxPages = Math.ceil(totalCurrent / ordersSize);
  if (ordersPage > maxPages && maxPages > 0) ordersPage = maxPages;

  const startIdx = (ordersPage - 1) * ordersSize;
  const pageItems = currentItems.slice(startIdx, startIdx + ordersSize);

  let curHTML = pageItems.map(item => txRow(item, item.status === 'draft')).join('');
  curEl.innerHTML = curHTML || '<div class="empty">No active orders yet.</div>';

  // 3. Render Pagination UI
  if (pagEl) {
    if (totalCurrent > ordersSize) {
      pagEl.style.display = 'flex';
      let pagHTML = `
        <button class="page-link" ${ordersPage === 1 ? 'disabled' : ''} onclick="changeOrdersPage(${ordersPage - 1})">
          <i class="fas fa-chevron-left"></i>
        </button>
      `;
      for (let i = 1; i <= maxPages; i++) {
        pagHTML += `<button class="page-link ${i === ordersPage ? 'active' : ''}" onclick="changeOrdersPage(${i})">${i}</button>`;
      }
      pagHTML += `
        <button class="page-link" ${ordersPage === maxPages ? 'disabled' : ''} onclick="changeOrdersPage(${ordersPage + 1})">
          <i class="fas fa-chevron-right"></i>
        </button>
      `;
      pagEl.innerHTML = pagHTML;
    } else {
      pagEl.style.display = 'none';
    }
  }

  // 4. Render Transaction History (Simplified dashboard view)
  let hisHTML = '', tCount = 0;
  all.forEach(tx => {
    const st = (tx.status || '').toLowerCase();
    if (!['pending', 'approved', 'payment_verifying', 'in_progress'].includes(st)) {
      if (tCount < 5) hisHTML += txRow(tx, false); // Limit history on dashboard
      tCount++;
    }
  });

  if (tCount > 0) {
    hisEl.innerHTML = hisHTML;
    if (tBadge) { tBadge.textContent = tCount; tBadge.style.display = 'inline-flex'; }
    if (clrBtn) clrBtn.style.display = 'flex';
    if (vaBtn) vaBtn.style.display = 'flex';
  } else {
    hisEl.innerHTML = '<div class="empty">No previous transactions.</div>';
    if (tBadge) tBadge.style.display = 'none';
    if (clrBtn) clrBtn.style.display = 'none';
    if (vaBtn) vaBtn.style.display = 'none';
  }
}

function changeOrdersPage(p) {
  ordersPage = p;
  renderDashboard();
}

function txRow(tx, isDraft) {
  const st = isDraft ? 'draft' : (tx.status || 'pending').toLowerCase();
  const isClickableStatus = ['pending', 'approved', 'payment_verifying', 'in_progress', 'payment_received'].includes(st);
  
  const pill = isDraft
    ? '<span class="pill pill-pending">DRAFT</span>'
    : `<span class="pill ${pillClass(st)}" ${isClickableStatus ? `style="cursor:pointer;" onclick="goToOrder('${tx.id}', '${tx.exportId || ''}')"` : ''}>${pillLabel(st)}</span>`;
  
  const btn = isDraft
    ? `<button class="continue-btn" onclick="location.href='craft.html'">CONTINUE</button>`
    : (isClickableStatus
      ? `<button class="continue-btn" onclick="goToOrder('${tx.id}', '${tx.exportId || ''}')">VIEW</button>`
      : '');

  let modBtn = '';
  if (tx.acceptedAt && !tx.modifyRequest) {
      const acceptedTime = new Date(tx.acceptedAt).getTime();
      const now = Date.now();
      const diffDays = (now - acceptedTime) / (1000 * 60 * 60 * 24);
      if (diffDays <= 3 && ['approved', 'payment_received', 'payment_verifying', 'in_progress'].includes(st)) {
          modBtn = `<button class="btn-specs" style="background:rgba(178,106,56,0.08); color:var(--accent); border-color:var(--accent);" onclick="modifyOrderFromDash('${tx.id}', '${tx.furnitureType || 'bed'}', '${tx.cadState ? 'hasState' : ''}')"><i class="fas fa-wand-magic-sparkles"></i> Modify</button>`;
      }
  }

  return `<div class="tx-row" ${tx.modifyRequest ? 'style="border-left: 3px solid var(--accent);"' : ''}>
<div class="tx-info">
  <b>${tx.name} ${tx.modifyRequest ? '<span style="font-size:0.6rem; background:var(--accent); color:#fff; padding:2px 6px; border-radius:4px; margin-left:5px;">UPDATE PENDING</span>' : ''}</b>
  <small><i class="fas fa-store"></i> ${tx.shop || '—'}</small>
  ${tx.price ? `<small><i class="fas fa-tag"></i> ${money(tx.price)}</small>` : ''}
  ${tx.date ? `<small><i class="fas fa-calendar-alt"></i> ${fmtDate(tx.date)}</small>` : ''}
  <div style="margin-top:8px; display:flex; gap:8px;">
    <button class="btn-specs" onclick="openSpecModal('${tx.id}')"><i class="fas fa-sliders-h"></i> Specs</button>
    ${modBtn}
  </div>
</div>
<div class="tx-right">${pill}${btn}</div>
</div>`;
}

function modifyOrderFromDash(orderId, type, hasState) {
    if (!confirm("This will take you back to the design tool to tweak your order. Continue?")) return;
    
    const all = getAllTx();
    const order = all.find(x => String(x.id) === String(orderId));
    if (!order) return;
    
    sessionStorage.setItem('modifyingOrderId', order.id);
    if (order.cadState) sessionStorage.setItem('cadState', typeof order.cadState === 'string' ? order.cadState : JSON.stringify(order.cadState));
    
    location.href = (type || 'bed').toLowerCase() + '.html';
}

function goToOrder(id, exportId) {
  if (exportId) {
    sessionStorage.setItem('currentExportId', exportId);
  }
  location.href = 'export_area.html';
}

/* ══════════════════════════════════════
   CLEAR HISTORY
══════════════════════════════════════ */
function clearHistory(fromModal = false) {
  if (!confirm('Clear all completed transactions? This cannot be undone.')) return;
  /* Clear completed export proposals */
  try {
    const props = JSON.parse(localStorage.getItem(COMM_KEY) || '[]')
      .filter(p => !['completed', 'declined'].includes(p.status));
    localStorage.setItem(COMM_KEY, JSON.stringify(props));
  } catch (e) { }
  /* Clear completed order_* keys */
  Object.keys(localStorage).filter(k => k.startsWith('order_')).forEach(k => {
    try {
      const o = JSON.parse(localStorage.getItem(k));
      if (o.status && !['pending'].includes(o.status.toLowerCase()))
        localStorage.removeItem(k);
    } catch (e) { }
  });
  renderDashboard();
  if (fromModal) renderTxTable();
}

/* ══════════════════════════════════════
   FULL TRANSACTION MODAL
══════════════════════════════════════ */
let txFilter = 'all';

function openTxModal() {
  const modal = document.getElementById('txModalScrim');
  if (modal) modal.classList.add('open');
  const search = document.getElementById('txSearch');
  if (search) search.value = '';
  txFilter = 'all';
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  const defaultBtn = document.querySelector('.filter-btn[data-filter="all"]');
  if (defaultBtn) defaultBtn.classList.add('active');
  renderTxTable();
}
function closeTxModal(e) {
  if (!e || e.target === document.getElementById('txModalScrim')) {
    const modal = document.getElementById('txModalScrim');
    if (modal) modal.classList.remove('open');
  }
}
function filterTx(btn) {
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  txFilter = btn.dataset.filter;
  renderTxTable();
}

function renderTxTable() {
  const searchEl = document.getElementById('txSearch');
  const q = searchEl ? (searchEl.value || '').toLowerCase() : '';
  let rows = getAllTx();

  if (txFilter !== 'all') {
    const map = {
      pending: ['pending'], in_progress: ['approved', 'payment_verifying', 'in_progress'],
      completed: ['completed'], declined: ['declined']
    };
    const allowed = map[txFilter] || [txFilter];
    rows = rows.filter(r => allowed.includes((r.status || '').toLowerCase()));
  }
  if (q) rows = rows.filter(r => (r.name + r.shop + r.ref).toLowerCase().includes(q));

  const tbody = document.getElementById('txTableBody');
  const noRes = document.getElementById('txNoResults');
  const count = document.getElementById('txFooterCount');

  if (!tbody) return;

  if (!rows.length) {
    tbody.innerHTML = '';
    if (noRes) noRes.style.display = 'block';
    if (count) count.textContent = '0 items';
    return;
  }
  if (noRes) noRes.style.display = 'none';
  if (count) count.textContent = rows.length + ' item' + (rows.length !== 1 ? 's' : '');

  tbody.innerHTML = rows.map(tx => {
    const st = (tx.status || 'pending').toLowerCase();
    return `<tr>
  <td>
    <div class="tx-name">${tx.name}</div>
  </td>
  <td><div class="tx-shop"><i class="fas fa-store" style="margin-right:5px;opacity:.5;"></i>${tx.shop}</div></td>
  <td class="tx-price">${money(tx.price)}</td>
  <td><span class="pill ${pillClass(st)}">${pillLabel(st)}</span></td>
  <td class="tx-ref">${tx.ref || '—'}</td>
  <td class="tx-date">${fmtDate(tx.date)}<br><span style="font-size:.75rem;color:var(--muted);">${fmtTime(tx.date)}</span></td>
  <td>
    <div style="display:flex; gap:8px; align-items:center;">
      <button class="btn-specs" onclick="openSpecModal('${tx.id}')"><i class="fas fa-sliders-h"></i> Specs</button>
      ${st === 'completed' || st === 'declined' ? ''
        : `<button class="continue-btn" onclick="location.href='export_area.html'">View</button>`}
    </div>
  </td>
</tr>`;
  }).join('');
}

/* ══════════════════════════════════════
   SPECIFICATIONS MODAL LOGIC
══════════════════════════════════════ */
function openSpecModal(orderId) {
  const all = getAllTx();
  const order = all.find(x => String(x.id) === String(orderId));
  if (!order) return;

  const content = document.getElementById('specContent');
  if (!content) return;

  let specHTML = `
    <div class="spec-header">
      ${order.previewImage ? `<img src="${order.previewImage}" onclick="zoomImage('${order.previewImage}')" class="spec-image" title="Click to Expand" />` : ''}
      <div style="flex:1;">
        <h3 style="font-family:'Playfair Display', serif; margin-bottom:0.5rem; font-size:1.5rem;">${order.projectName || order.description || 'Custom Build'}</h3>
        <p style="color:var(--muted); font-size:0.9rem;">Shop: <b>${order.shopName || order.shop || '—'}</b></p>
        <p style="color:var(--muted); font-size:0.8rem; margin-top:0.2rem;">Ordered: <b>${fmtDate(order.date)} ${fmtTime(order.date)}</b></p>
        <p style="color:var(--muted); font-size:0.9rem; margin-top:0.4rem;">Price: <b style="color:var(--accent);">${money(order.price || order.estimated)}</b></p>
        <div style="margin-top:1rem;">
           <span class="pill ${pillClass(order.status || 'pending')}">${pillLabel(order.status || 'Pending')}</span>
        </div>
      </div>
    </div>
  `;

  let parsed = null;
  try { parsed = order.cadState ? (typeof order.cadState === 'string' ? JSON.parse(order.cadState) : order.cadState) : null; } catch(e){}

  if (parsed && parsed.items && parsed.items.length) {
    const item = parsed.items[0];
    const gs = item.globalScale || {x:1,y:1,z:1};
    const dims = item.dims || {};
    const materials = item.materials || {};
    const parts = Object.keys(dims);

    specHTML += `
      <h4 style="margin-bottom:1rem; border-bottom:1px solid var(--border); padding-bottom:0.5rem; font-family:'Playfair Display', serif; font-size:1.2rem;">Dimension & Material Specifications</h4>
      <p style="font-size:0.8rem; color:var(--muted); margin-bottom:1rem;">Scale: ${Math.round(gs.x*100)}% / ${Math.round(gs.y*100)}% / ${Math.round(gs.z*100)}%</p>
      <div style="overflow-x:auto;">
        <table class="spec-table">
          <thead>
            <tr>
              <th>Component Part</th>
              <th>Material Used</th>
              <th>Width (cm)</th>
              <th>Height (cm)</th>
              <th>Depth (cm)</th>
            </tr>
          </thead>
          <tbody>
            ${parts.map(part => {
              const d = dims[part] || {w:0,h:0,d:0};
              return `
                <tr>
                  <td><b>${part}</b></td>
                  <td><span class="mat-tag">${materials[part] || 'Standard Wood'}</span></td>
                  <td>${(d.w * gs.x).toFixed(0)}</td>
                  <td>${(d.h * gs.y).toFixed(0)}</td>
                  <td>${(d.d * gs.z).toFixed(0)}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    if (item.config) {
      const configItems = [];
      Object.keys(item.config).forEach(k => {
        const val = item.config[k];
        if (val === true) configItems.push(`${k.replace('has', '')}: Yes`);
        else if (typeof val === 'string') configItems.push(`${k}: ${val}`);
        else if (typeof val === 'number') configItems.push(`${k}: ${val}`);
      });
      
      if (configItems.length) {
        specHTML += `
          <div style="margin-top:1.5rem; padding:1.2rem; background:rgba(178,106,56,0.05); color:#8B5A2B; border-radius:12px; font-size:0.85rem; border: 1px solid rgba(178,106,56,0.1);">
            <i class="fas fa-cogs"></i> <b>Design Features:</b> ${configItems.join(' &nbsp;|&nbsp; ')}
          </div>
        `;
      }
    }

    // Build Progress Gallery
    if (order.progressUpdates && order.progressUpdates.length) {
      specHTML += `
        <h4 style="margin-top:2.5rem; margin-bottom:1rem; border-bottom:1px solid var(--border); padding-bottom:0.5rem; font-family:'Playfair Display', serif; font-size:1.2rem;">Build Progress & Photos</h4>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(200px, 1fr)); gap:15px; margin-top:1rem;">
          ${order.progressUpdates.slice().reverse().map(upd => `
            <div style="background:#f8f5f2; border-radius:12px; overflow:hidden; border:1px solid rgba(0,0,0,0.05);">
              ${upd.image ? `<img src="${upd.image}" onclick="zoomImage('${upd.image}')" style="width:100%; height:150px; object-fit:cover; cursor:zoom-in;" />` : ''}
              <div style="padding:10px;">
                <p style="font-size:0.85rem; line-height:1.4; margin-bottom:5px;">${upd.note}</p>
                <div style="font-size:0.7rem; color:var(--muted);">${new Date(upd.timestamp).toLocaleDateString()} at ${new Date(upd.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</div>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }
  } else {
    specHTML += `<div style="text-align:center; padding:3rem; color:var(--muted); font-style:italic;">No detailed specification data found for this order.</div>`;
  }

  content.innerHTML = specHTML;
  const specModal = document.getElementById('specModalScrim');
  if (specModal) specModal.classList.add('open');
}

function closeSpecModal(e) {
  if (!e || e.target === document.getElementById('specModalScrim') || (e.currentTarget && e.currentTarget.classList.contains('modal-close'))) {
    const specModal = document.getElementById('specModalScrim');
    if (specModal) specModal.classList.remove('open');
  }
}

function zoomImage(src) {
  const zoomedImg = document.getElementById('zoomedImg');
  const imageZoom = document.getElementById('imageZoom');
  if (zoomedImg) zoomedImg.src = src;
  if (imageZoom) imageZoom.classList.add('open');
}

/* ══════════════════════════════════════
   LIVE CHAT  (same localStorage as export_area)
══════════════════════════════════════ */
let chatOpen = false;

function openChat(e) {
  if (e) e.preventDefault();
  const shopName = sessionStorage.getItem('selectedShopName');
  const shopId = sessionStorage.getItem('selectedShopId');
  if (!shopName || shopId === '0') {
    alert('Please select a workshop from Shop Selection first to initiate a secure live chat session.');
    window.location.href = 'shop.html';
    return;
  }
  chatOpen = true;
  const scrim = document.getElementById('chatScrim');
  if (scrim) scrim.classList.add('open');
  loadChat();
  const input = document.getElementById('chatInput');
  if (input) input.focus();
  resetBadge();
}
function closeChat() {
  chatOpen = false;
  const scrim = document.getElementById('chatScrim');
  if (scrim) scrim.classList.remove('open');
}
function closeChatOnScrim(e) { if (e.target === document.getElementById('chatScrim')) closeChat(); }

function loadChat() {
  const box = document.getElementById('chatMessages');
  if (!box) return;
  box.innerHTML = '';
  const selectedShop = sessionStorage.getItem('selectedShopName') || SHOP_NAME;
  const msgs = JSON.parse(localStorage.getItem(CHAT_KEY) || '[]');
  const myMsgs = msgs.filter(m => m.customerName === getCustName());
  const nameEl = document.getElementById('chatShopName');
  if (nameEl) nameEl.textContent = selectedShop;

  if (!myMsgs.length) {
    appendChat('shop', `Greeting! You are now connected to ${selectedShop}. Our artisans are currently in the workshop, but I am here to help you canvas designs or answer essential shop questions.`);
  } else {
    myMsgs.forEach(m => appendChat(m.sender, m.text));
  }
  box.scrollTop = box.scrollHeight;
}

function appendChat(role, text) {
  const box = document.getElementById('chatMessages');
  if (!box) return;
  const d = document.createElement('div');
  d.className = 'msg ' + (role === 'user' ? 'user' : 'shop');
  d.textContent = text;
  box.appendChild(d);
  box.scrollTop = box.scrollHeight;
}

/* ══════════════════════════════════════
   QUICK INQUIRY SYSTEM
══════════════════════════════════════ */
const quickQuestions = [
  { q: "Available Woods?", a: "We primarily work with Mahogany, Acacia, Gmelina, and Narra. Each offers unique grain patterns and strength profiles suitable for different types of furniture." },
  { q: "Design Canvas Process?", a: "You can start by picking a Pre-made Template from the dashboard, or build a custom design in the 3D builder. Once submitted, we will review the technical feasibility." },
  { q: "Estimated Production Time?", a: "Most custom pieces take between 2 to 4 weeks. Hardwood pieces with intricate carvings may require slightly longer to ensure structural integrity." },
  { q: "How to get a Quote?", a: "Simply finalize your 3D design and click 'Send to Shop'. Our manager will calculate the costs for materials and labor and send you a formal offer." }
];

function renderQuickQuestions() {
  const box = document.getElementById('quickInquiryBox');
  if (!box) return;
  box.innerHTML = '';
  quickQuestions.forEach(item => {
    const btn = document.createElement('button');
    btn.style = `
      background: var(--bg); border: 1px solid var(--border); color: var(--accent2);
      padding: 6px 14px; border-radius: 20px; font-size: 0.82rem; font-weight: 600;
      cursor: pointer; transition: all 0.2s; white-space: nowrap;
    `;
    btn.onmouseover = () => { btn.style.background = 'var(--accent-pale)'; btn.style.borderColor = 'var(--accent)'; };
    btn.onmouseout = () => { btn.style.background = 'var(--bg)'; btn.style.borderColor = 'var(--border)'; };
    btn.textContent = item.q;
    btn.onclick = () => handleQuickInquiry(item.q, item.a);
    box.appendChild(btn);
  });
}

function handleQuickInquiry(question, answer) {
  appendChat('user', question);
  
  // Save user question
  const msgs = JSON.parse(localStorage.getItem(CHAT_KEY) || '[]');
  msgs.push({ id: Date.now(), sender: 'user', customerName: getCustName(), text: question, timestamp: new Date().toISOString() });
  localStorage.setItem(CHAT_KEY, JSON.stringify(msgs));
  
  // Supabase realtime handles cross-device sync automatically

  // Automated Answer with follow-up
  setTimeout(() => {
    const followUp = answer + " Is there anything else from the options below that you'd like to inquire about?";
    appendChat('shop', followUp);
    
    const msgsAfter = JSON.parse(localStorage.getItem(CHAT_KEY) || '[]');
    msgsAfter.push({ id: Date.now(), sender: 'shop', customerName: getCustName(), text: followUp, timestamp: new Date().toISOString() });
    localStorage.setItem(CHAT_KEY, JSON.stringify(msgsAfter));
  }, 600);
}

function sendChat() {
  const inp = document.getElementById('chatInput');
  if (!inp) return;
  const msg = (inp.value || '').trim();
  if (!msg) return;

  const msgs = JSON.parse(localStorage.getItem(CHAT_KEY) || '[]');
  msgs.push({ id: Date.now(), sender: 'user', customerName: getCustName(), text: msg, timestamp: new Date().toISOString() });
  localStorage.setItem(CHAT_KEY, JSON.stringify(msgs));

  appendChat('user', msg);
  inp.value = '';
  
  // Supabase realtime handles cross-device sync

  // Trigger Chatbot Response
  setTimeout(() => chatbotResponse(msg), 800);
}

function chatbotResponse(userMsg) {
  const input = userMsg.toLowerCase();
  const shopName = sessionStorage.getItem('selectedShopName') || "our shop";
  let reply = "";

  if (input.includes("furniture") || input.includes("design") || input.includes("canvas")) {
    reply = `You can canvas all our available designs in the 'Pre-made Templates' section of your dashboard, or use our 3D builder to start a fresh custom craft for ${shopName} to evaluate.`;
  } else if (input.includes("material") || input.includes("wood") || input.includes("finish") || input.includes("rattan")) {
    reply = `As AFMB Valeza Rattan specialists, we primarily work with high-quality, sustainable Rattan and woven materials. We also use premium wood for structural frames to ensure your furniture lasts for generations.`;
  } else if (input.includes("price") || input.includes("cost") || input.includes("budget")) {
    reply = `Once you finalize a design in the 3D builder and 'Send to Shop', our manager will provide a precise quotation based on your selected dimensions and wood type.`;
  } else if (input.includes("hello") || input.includes("hi") || input.includes("hey")) {
    reply = `Hello! How can the ${shopName} team assist you with your furniture needs today?`;
  } else if (input.includes("time") || input.includes("duration") || input.includes("long")) {
    reply = `Typical production takes 2-4 weeks depending on complexity. We will update your order status right here on your dashboard as we progress!`;
  } else {
    reply = `That's an excellent question. I've logged this for our shop manager to review. In the meantime, feel free to explore our templates or start a new 3D craft!`;
  }

  const finalReply = reply + " Would you like to check our wood types or get a quote next?";
  appendChat('shop', finalReply);

  const msgsAfter = JSON.parse(localStorage.getItem(CHAT_KEY) || '[]');
  msgsAfter.push({ id: Date.now(), sender: 'shop', customerName: getCustName(), text: finalReply, timestamp: new Date().toISOString() });
  localStorage.setItem(CHAT_KEY, JSON.stringify(msgsAfter));

  // Supabase realtime handles sync across devices
}

/* Badge logic — show unread shop messages */
let lastSeenCount = 0;
function checkUnread() {
  if (chatOpen) return;
  const msgs = JSON.parse(localStorage.getItem(CHAT_KEY) || '[]');
  const shopMsgs = msgs.filter(m => m.customerName === getCustName() && m.sender === 'shop');
  if (shopMsgs.length > lastSeenCount) {
    const badge = document.getElementById('fabBadge');
    if (badge) {
      badge.textContent = shopMsgs.length - lastSeenCount;
      badge.classList.add('show');
    }
  }
}
function resetBadge() {
  const msgs = JSON.parse(localStorage.getItem(CHAT_KEY) || '[]');
  lastSeenCount = msgs.filter(m => m.customerName === getCustName() && m.sender === 'shop').length;
  const badge = document.getElementById('fabBadge');
  if (badge) badge.classList.remove('show');
}

/* ══════════════════════════════════════
   TEMPLATE CARD — dynamic per selected shop
══════════════════════════════════════ */
function updateTemplateCard() {
  const shopName = sessionStorage.getItem('selectedShopName');
  const shopId = sessionStorage.getItem('selectedShopId');
  const card = document.getElementById('templateCard');
  const icon = document.getElementById('templateIcon');
  const title = document.getElementById('templateTitle');
  const desc = document.getElementById('templateDesc');
  const btn = document.getElementById('templateBtn');
  const notice = document.getElementById('noShopNotice');
  const statusTag = document.getElementById('shopStatusTag');

  if (!card) return;

  /* Update Page Status Tag */
  if (statusTag) {
    statusTag.style.display = 'inline-flex';
    if (shopName && shopId !== '0') {
      statusTag.innerHTML = `<span class="shop-name-tag" style="margin-bottom:0;"><i class="fas fa-store"></i> ${shopName} Partner</span>`;
    } else {
      statusTag.innerHTML = `<span class="shop-name-tag" style="margin-bottom:0; background:rgba(0,0,0,0.05); color:var(--muted); border-style:dashed;"><i class="fas fa-globe"></i> Global Artisan Network</span>`;
    }
  }

  /* Update sidebar nav label too */
  const navLabel = document.getElementById('navTemplatesLabel');
  if (navLabel) navLabel.textContent = (shopName && shopId !== '0') ? `${shopName} Templates` : 'Pre-made Templates';

  if (shopName && shopId !== '0') {
    /* Shop IS selected — active state */
    card.classList.remove('locked');
    if (icon) icon.innerHTML = '<i class="fas fa-store"></i>';

    /* Show shop name tag above the card title specifically for the template card */
    const existing = card.querySelector('.shop-name-tag-card');
    if (existing) existing.remove();
    const tag = document.createElement('div');
    tag.className = 'shop-name-tag shop-name-tag-card';
    tag.innerHTML = `<i class="fas fa-map-marker-alt"></i> ${shopName}`;
    if (title && title.parentNode) title.parentNode.insertBefore(tag, title);

    if (title) title.textContent = 'Pre-made Templates';
    if (desc) desc.textContent = `Browse ${shopName}'s curated 3D furniture designs — ready-to-build pieces crafted by their workshop.`;
    if (btn) { btn.textContent = `View ${shopName} Templates`; btn.disabled = false; }
    if (notice) notice.style.display = 'none';
  } else {
    /* No shop selected — locked state */
    card.classList.add('locked');
    if (icon) icon.innerHTML = (shopId === '0') ? '<i class="fas fa-lock"></i>' : '<i class="fas fa-ban"></i>';

    const existing = card.querySelector('.shop-name-tag-card');
    if (existing) existing.remove();

    if (title) title.textContent = 'Pre-made Templates';
    if (desc) desc.textContent = (shopId === '0') 
      ? 'You have skipped shop selection. Please select a verified shop in Shop Selection to unlock and browse their exclusive furniture designs.'
      : 'Choose a verified furniture shop in Shop Selection to unlock and browse that shop\'s exclusive 3D furniture designs.';
    if (btn) { btn.textContent = 'Browse Templates'; btn.disabled = true; }
    if (notice) notice.style.display = 'flex';
  }
}

function goToTemplates() {
  const shopName = sessionStorage.getItem('selectedShopName');
  const shopId = sessionStorage.getItem('selectedShopId');
  if (!shopName || shopId === '0') return; /* locked — do nothing */
  window.location.href = 'templates.html';
}

function navToTemplates(e) {
  if (e) e.preventDefault();
  const shopName = sessionStorage.getItem('selectedShopName');
  const shopId = sessionStorage.getItem('selectedShopId');
  if (!shopName || shopId === '0') {
    alert('Please select a furniture shop first from Shop Selection.');
    closeNav();
    return;
  }
  window.location.href = 'templates.html';
}

/* ══════════════════════════════════════
   NOTIFICATIONS & TOASTS
══════════════════════════════════════ */
let notifDropdownOpen = false;
let lastKnownUnreadCount = 0;

function toggleNotifs() {
  notifDropdownOpen = !notifDropdownOpen;
  const dropdown = document.getElementById('notifDropdown');
  if (dropdown) dropdown.style.display = notifDropdownOpen ? 'block' : 'none';
  if (notifDropdownOpen) renderNotifList();
}

function getUserName() {
  const sName = sessionStorage.getItem('username');
  if (sName) return sName;
  const lName = localStorage.getItem('currentUserName');
  if (lName) return lName;
  const lEmail = localStorage.getItem('currentUserEmail');
  if (lEmail) return lEmail.split('@')[0];
  return null;
}

function loadNotifs() {
  let name = getUserName();
  if (!name) return;
  let notifs = JSON.parse(localStorage.getItem('user_notifications_' + name) || '[]');
  let unreadCount = notifs.filter(n => !n.read).length;

  const badge = document.getElementById('notifBadgeMain');
  if (badge) {
    if (unreadCount > 0) {
      if (unreadCount > lastKnownUnreadCount) {
          // New notification!
          const latestNotif = notifs[notifs.length - 1];
          showToast(latestNotif.message);
      }
      lastKnownUnreadCount = unreadCount;
      badge.textContent = unreadCount;
      badge.style.display = 'flex';
    } else {
      lastKnownUnreadCount = 0;
      badge.style.display = 'none';
    }
  }

  if (notifDropdownOpen) renderNotifList();
}

function showToast(message) {
    const name = getUserName() || 'default';
    const profile = JSON.parse(localStorage.getItem('user_profile_' + name) || '{}');
    const hasMobile = profile.mobile && profile.mobile.length > 5;
    const subtitle = hasMobile ? `Alert sent to ${profile.mobile}` : 'New Alert';

    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
        <div style="width:32px; height:32px; border-radius:50%; background:rgba(178,106,56,0.1); display:flex; align-items:center; justify-content:center; color:#B26A38;">
            <i class="fas fa-bell"></i>
        </div>
        <div style="flex:1;">
            <div style="font-weight:700; font-size:0.85rem; color:#2A1B14;">${subtitle}</div>
            <div style="font-size:0.75rem; color:#7A6960; line-height:1.4;">${message}</div>
        </div>
    `;
    toast.onclick = () => { toggleNotifs(); toast.remove(); };
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => toast.remove(), 300);
    }, 5000);
}

function markAllRead(e) {
  if(e) e.stopPropagation();
  let name = getUserName();
  if (!name) return;
  let notifs = JSON.parse(localStorage.getItem('user_notifications_' + name) || '[]');
  notifs.forEach(n => n.read = true);
  localStorage.setItem('user_notifications_' + name, JSON.stringify(notifs));
  loadNotifs();
}

function renderNotifList() {
  let name = getUserName();
  if (!name) return;
  let notifs = JSON.parse(localStorage.getItem('user_notifications_' + name) || '[]');
  let listHTML = '';

  const profile = JSON.parse(localStorage.getItem('user_profile_' + name) || '{}');
  const hasMobile = profile.mobile && profile.mobile.length > 5;

  const notifListEl = document.getElementById('notifList');
  if (!notifListEl) return;

  if (notifs.length === 0) {
    listHTML = '<div style="padding:40px 20px; text-align:center; color:#7A6960;"><i class="fas fa-bell-slash" style="font-size:2rem; opacity:0.2; margin-bottom:15px; display:block;"></i><p style="font-size:0.85rem; margin:0;">No notifications yet.</p></div>';
  } else {
    notifs.slice().reverse().forEach(n => {
      let icon = '<i class="fas fa-info-circle" style="color:#B26A38;"></i>';
      let iconBg = 'rgba(178,106,56,0.1)';
      if (n.type === 'payment') {
        icon = '<i class="fas fa-receipt" style="color:#10b981;"></i>';
        iconBg = 'rgba(16, 185, 129, 0.1)';
      } else if (n.type === 'progress') {
        icon = '<i class="fas fa-tools" style="color:#f59e0b;"></i>';
        iconBg = 'rgba(245, 158, 11, 0.1)';
      } else if (n.type === 'status') {
        icon = '<i class="fas fa-check-circle" style="color:#3b82f6;"></i>';
        iconBg = 'rgba(59, 130, 246, 0.1)';
      } else if (n.type === 'message') {
        icon = '<i class="fas fa-comments" style="color:#8b5cf6;"></i>';
        iconBg = 'rgba(139, 92, 246, 0.1)';
      }

      listHTML += `
            <div style="padding:12px 15px; border-bottom:1px solid #EAE3DE; ${!n.read ? 'background:#fdfcfb; border-left:3px solid #B26A38;' : ''} transition:background 0.2s; cursor:pointer;" onmouseover="this.style.background='#fcfaf7'" onmouseout="this.style.background='${!n.read ? '#fdfcfb' : 'transparent'}'">
                <div style="display:flex; gap:12px; align-items:flex-start;">
                    <div style="width:36px; height:36px; border-radius:10px; background:${iconBg}; display:flex; align-items:center; justify-content:center; flex-shrink:0; font-size:1rem;">
                        ${icon}
                    </div>
                    <div style="flex:1;">
                        <div style="font-size:0.85rem; color:#2A1B14; line-height:1.4; font-weight:${!n.read ? '600' : '500'};">${n.message}</div>
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px;">
                            <div style="font-size:0.7rem; color:#7A6960;">${new Date(n.date).toLocaleDateString()} ${new Date(n.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                            ${hasMobile ? `<div style="font-size:0.65rem; color:#10b981; font-weight:700; text-transform:uppercase; letter-spacing:0.5px;"><i class="fas fa-mobile-alt" style="font-size:0.6rem;"></i> SMS Sent</div>` : ''}
                        </div>
                    </div>
                </div>
            </div>`;
    });
  }
  notifListEl.innerHTML = listHTML;
}

// Close dropdown on click outside
document.addEventListener('click', (e) => {
    if(!e.target.closest('#notifDropdown') && !e.target.closest('[onclick="toggleNotifs()"]')) {
        notifDropdownOpen = false;
        const dropdown = document.getElementById('notifDropdown');
        if(dropdown) dropdown.style.display = 'none';
    }
});

function openProfileModal() {
  const name = getUserName() || 'default';
  const profile = JSON.parse(localStorage.getItem('user_profile_' + name) || '{}');
  const mob = document.getElementById('profileMobile');
  const bday = document.getElementById('profileBday');
  const modal = document.getElementById('profileModal');
  if (mob) mob.value = profile.mobile || '';
  if (bday) bday.value = profile.bday || '';
  if (modal) modal.style.display = 'flex';
}

function closeProfileModal() {
  const modal = document.getElementById('profileModal');
  if (modal) modal.style.display = 'none';
}

function saveProfile() {
  const name = getUserName() || 'default';
  const mobEl = document.getElementById('profileMobile');
  const bdayEl = document.getElementById('profileBday');
  const mobile = mobEl ? mobEl.value.trim() : '';
  const bday = bdayEl ? bdayEl.value : '';
  const profile = { mobile, bday };
  localStorage.setItem('user_profile_' + name, JSON.stringify(profile));
  closeProfileModal();
  showToast("Profile updated successfully!");
  if (notifDropdownOpen) renderNotifList(); // Refresh list to show SMS badges
}

function closeNav() {
  const sb = document.getElementById('sidebar');
  const sc = document.getElementById('scrim');
  if (sb) sb.classList.remove('open');
  if (sc) sc.classList.remove('open');
}

/* ══════════════════════════════════════
   INIT
══════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', async () => {
  /* ── Auth Guard ── */
  const session = await getSession();
  if (!session) { window.location.href = 'login.html'; return; }
  _currentUserId = session.user.id;

  /* ── Populate user info from Supabase ── */
  const { data: profile } = await getProfile(_currentUserId);
  if (profile) {
    const displayName = profile.full_name || session.user.email.split('@')[0];
    localStorage.setItem('currentUserName', displayName);
    localStorage.setItem('currentUserEmail', session.user.email);
    sessionStorage.setItem('username', displayName);
  }

  /* ── Check if user owns a shop — show dual-view toggle ── */
  const { data: myShop } = await getMyShop(_currentUserId);
  const shopToggle = document.getElementById('shopOwnerToggle');
  if (myShop && shopToggle) {
    shopToggle.style.display = 'flex';
    shopToggle.innerHTML = `<i class="fas fa-store"></i> Manage: ${myShop.name}`;
    shopToggle.onclick = () => window.location.href = 'createshop.html';
  } else if (!myShop && shopToggle) {
    shopToggle.style.display = 'flex';
    shopToggle.innerHTML = '<i class="fas fa-plus-circle"></i> Create a Shop';
    shopToggle.onclick = () => window.location.href = 'createshop.html';
  }

  /* ── Load orders from Supabase ── */
  async function refreshOrders() {
    const { data } = await getMyOrders(_currentUserId);
    if (data) _dbOrders = data;
    renderDashboard();
    loadNotifs();
  }
  await refreshOrders();

  /* ── Subscribe to Supabase Realtime order changes ── */
  _realtimeOrderChannel = subscribeToOrders('customer_id', _currentUserId, (payload) => {
    if (payload.eventType === 'UPDATE') {
      showUpdateToast(payload.new.id, `Order "${payload.new.project_name}" status changed to: ${payload.new.status}`);
    }
    refreshOrders();
  });

  /* ── Sidebar nav ── */
  const menuBtn = document.getElementById('menuBtn');
  const closeBtn = document.getElementById('closeBtn');
  const scrim = document.getElementById('scrim');
  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      const sb = document.getElementById('sidebar');
      const sc = document.getElementById('scrim');
      if (sb) sb.classList.add('open');
      if (sc) sc.classList.add('open');
    });
  }
  if (closeBtn) closeBtn.addEventListener('click', closeNav);
  if (scrim) scrim.addEventListener('click', closeNav);

  /* ── Greeting pill ── */
  const name = getUserName();
  const greetingEl = document.getElementById('greetingPill');
  if (name && greetingEl) greetingEl.textContent = `Welcome, ${name.split(' ')[0]}!`;

  updateTemplateCard();
  renderQuickQuestions();
  setInterval(checkUnread, 4000);
  setInterval(loadNotifs, 5000);

  const chatInp = document.getElementById('chatInput');
  if (chatInp) chatInp.addEventListener('keydown', e => { if (e.key === 'Enter') sendChat(); });
});

/* ── expose FurniCraft helper for craft.html compatibility ── */
window.FurniCraft = {
  async saveOrder(order) {
    /* Try Supabase first, fall back to localStorage */
    if (_currentUserId && sessionStorage.getItem('selectedShopId') && sessionStorage.getItem('selectedShopId') !== '0') {
      const { data, error } = await createOrder({
        shop_id: sessionStorage.getItem('selectedShopId'),
        project_name: order.projectName || 'Custom Furniture',
        customization_details: order,
        total_price: parseFloat(String(order.estimated || '0').replace(/[^0-9.]/g, '')) || 0,
        status: 'pending'
      });
      if (!error && data) return data.id;
    }
    /* Fallback: localStorage */
    const key = 'order_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    localStorage.setItem(key, JSON.stringify({ ...order, placedAt: new Date().toISOString() }));
    return key;
  },
  async updateOrderStatus(key, status) {
    /* Try Supabase update (UUID keys) */
    if (/^[0-9a-f-]{36}$/.test(String(key))) {
      await updateOrder(key, { status });
      return;
    }
    try { const o = JSON.parse(localStorage.getItem(key)); if (o) { o.status = status; localStorage.setItem(key, JSON.stringify(o)); } } catch (e) { }
  },
  getAllOrders() { return getAllTx(); }
};
