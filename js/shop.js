// ══════════════════════════════════════════════════════════════
//  FurniCraft — Shop Selection (Supabase-powered)
// ══════════════════════════════════════════════════════════════

/* ─── Helpers ─── */
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function starHTML(rating) {
  return Array.from({ length: 5 }, (_, i) =>
    `<i class="fas fa-star" style="color:${i < rating ? '#f59e0b' : '#cbd5e1'}"></i>`
  ).join('');
}

/* ─── Render a shop card from a DB row ─── */
function renderShopCard(shop) {
  const materials = Array.isArray(shop.materials) ? shop.materials : [];
  const flagBadge = shop.is_flagship
    ? `<span class="flagship-badge"><i class="fas fa-crown"></i> FurniCraft Flagship</span>` : '';
  const matTags = materials.map(m => `<span class="material-tag">${m}</span>`).join('');

  return `
    <div class="shop-card"
      data-is-flagship="${shop.is_flagship}"
      data-lat="${shop.latitude || 0}"
      data-lng="${shop.longitude || 0}"
      data-shop-id="${shop.id}">
      ${flagBadge}
      <div class="shop-info">
        <div class="shop-name">${shop.name}</div>
        <div class="shop-location"><i class="fas fa-map-marker-alt"></i> ${shop.address}</div>
        ${shop.specialty ? `<div class="shop-specialty"><i class="fas fa-tools"></i> ${shop.specialty}</div>` : ''}
        <div class="shop-distance distance-badge" style="display:none;"></div>
        <div class="shop-materials">${matTags}</div>
      </div>
      <div class="select-btn">
        <button onclick="selectShop('${shop.id}', '${shop.name.replace(/'/g, "\\'")}')">
          <i class="fas fa-store"></i> Select Shop
        </button>
      </div>
    </div>`;
}

/* ─── Show shop T&C modal ─── */
const defaultPolicies = [
  "Standard <b>30-Day Turnaround</b> for custom furniture orders.",
  "<b>1 Year Structural Warranty</b> covering defects in workmanship.",
  "<b>Local Pickup</b> available; shipping calculated at checkout.",
  "<b>50% Down Payment</b> required to initiate production."
];

let _pendingShopId = null;
let _pendingShopName = null;
let _pendingMaterials = [];

function selectShop(id, name) {
  _pendingShopId = id;
  _pendingShopName = name;

  // Collect materials from the card
  const card = document.querySelector(`[data-shop-id="${id}"]`);
  _pendingMaterials = card
    ? Array.from(card.querySelectorAll('.material-tag')).map(t => t.innerText.trim())
    : [];

  const tcShopName = document.getElementById('tcShopName');
  const tcList = document.getElementById('tcList');
  const modal = document.getElementById('tcModal');

  if (tcShopName) tcShopName.innerText = name;
  if (tcList) {
    tcList.innerHTML = '';
    defaultPolicies.forEach(p => {
      const li = document.createElement('li');
      li.innerHTML = `<i class="fas fa-check-circle"></i> <span>${p}</span>`;
      tcList.appendChild(li);
    });
  }
  if (modal) modal.classList.add('open');
  const agreeBtn = document.getElementById('agreeBtn');
  if (agreeBtn) agreeBtn.onclick = () => finalizeSelection(_pendingShopId, _pendingShopName);
}

function closeTC() {
  const modal = document.getElementById('tcModal');
  if (modal) modal.classList.remove('open');
}

function finalizeSelection(id, name) {
  sessionStorage.setItem('selectedShopId', String(id));
  sessionStorage.setItem('selectedShopName', String(name));
  sessionStorage.setItem('selectedShopMaterials', JSON.stringify(_pendingMaterials));
  window.location.href = 'main.html';
}

function skipShopSelection() {
  sessionStorage.setItem('selectedShopId', '0');
  sessionStorage.setItem('selectedShopName', 'Global Artisan Network');
  sessionStorage.setItem('selectedShopMaterials', JSON.stringify(['Narra', 'Mahogany', 'Oak', 'Steel', 'Fabric', 'Glass', 'Pine']));
  window.location.href = 'main.html';
}

/* ─── Main init ─── */
document.addEventListener('DOMContentLoaded', async () => {
  // Auth guard
  const session = await getSession();
  if (!session) { window.location.href = 'login.html'; return; }

  const shopGrid = document.getElementById('shopGrid');
  const noResults = document.getElementById('noResults');
  const searchInput = document.getElementById('searchInput');
  const nearMeBtn = document.getElementById('nearMeBtn');

  /* ─── Load shops from Supabase ─── */
  let allShops = [];

  async function loadShops() {
    if (shopGrid) shopGrid.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-muted);"><i class="fas fa-spinner fa-spin fa-2x"></i><br><br>Loading shops…</div>';

    const { data, error } = await getShops();

    if (error || !data || data.length === 0) {
      // Fall back to showing placeholder if DB is empty
      if (shopGrid) shopGrid.innerHTML = `
        <div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--text-muted);">
          <i class="fas fa-store-slash fa-3x" style="margin-bottom:16px;"></i>
          <h3 style="margin-bottom:8px;">No shops registered yet</h3>
          <p>Be the first to <a href="createshop.html" style="color:var(--accent-color);">create a shop</a>!</p>
        </div>`;
      return;
    }

    allShops = data;
    renderGrid(allShops);
    injectReviews();
  }

  function renderGrid(shops) {
    if (!shopGrid) return;
    if (shops.length === 0) {
      shopGrid.innerHTML = '';
      if (noResults) noResults.style.display = 'block';
      return;
    }
    if (noResults) noResults.style.display = 'none';
    shopGrid.innerHTML = shops.map(renderShopCard).join('');
    injectReviews();
  }

  /* ─── Search ─── */
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const term = searchInput.value.trim().toLowerCase();
      if (!term) { renderGrid(allShops); return; }
      const filtered = allShops.filter(s =>
        s.name.toLowerCase().includes(term) ||
        (s.specialty || '').toLowerCase().includes(term) ||
        (s.address || '').toLowerCase().includes(term)
      );
      renderGrid(filtered);
    });
  }

  /* ─── Near Me ─── */
  if (nearMeBtn) {
    nearMeBtn.addEventListener('click', () => {
      nearMeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Locating…';
      if (!('geolocation' in navigator)) {
        alert('Geolocation is not supported by your browser.');
        nearMeBtn.innerHTML = '<i class="fas fa-location-crosshairs"></i> Find Near Me';
        return;
      }
      navigator.geolocation.getCurrentPosition(pos => {
        const { latitude: uLat, longitude: uLng } = pos.coords;
        const shopsWithDist = allShops.map(s => ({
          ...s,
          _dist: calculateDistance(uLat, uLng, s.latitude || 0, s.longitude || 0)
        })).sort((a, b) => a._dist - b._dist);

        if (!shopGrid) return;
        shopGrid.innerHTML = shopsWithDist.map(s => {
          const card = renderShopCard(s);
          return card;
        }).join('');

        // Inject distances into badges
        shopsWithDist.forEach(s => {
          const card = shopGrid.querySelector(`[data-shop-id="${s.id}"] .distance-badge`);
          if (card) {
            card.style.display = 'block';
            card.innerText = s._dist < 1
              ? `${(s._dist * 1000).toFixed(0)} m away`
              : `${s._dist.toFixed(1)} km away`;
          }
        });

        injectReviews();
        nearMeBtn.innerHTML = '<i class="fas fa-check"></i> Sorted by Distance';
        nearMeBtn.classList.add('active');
        if (searchInput) searchInput.value = '';
        if (noResults) noResults.style.display = 'none';
      }, () => {
        alert('Unable to retrieve your location. Please check your browser permissions.');
        nearMeBtn.innerHTML = '<i class="fas fa-location-crosshairs"></i> Find Near Me';
      });
    });
  }

  /* ─── Reviews (mix of DB real + dummy) ─── */
  const dummyReviews = [
    { customerName: 'Maria S.', rating: 5, reviewText: 'Incredible craftsmanship. The joints are flawless!' },
    { customerName: 'John D.', rating: 5, reviewText: 'Highly professional and delivered exactly what I designed.' },
    { customerName: 'Elena V.', rating: 4, reviewText: 'Great quality overall. Very sturdy materials.' },
    { customerName: 'Carlos R.', rating: 5, reviewText: "I'm amazed at the detail in the finish. Highly recommended!" }
  ];

  function injectReviews() {
    document.querySelectorAll('.shop-card').forEach(card => {
      if (card.querySelector('.shop-reviews')) return; // already injected
      const shopId = card.getAttribute('data-shop-id');
      const shuffled = [...dummyReviews].sort(() => .5 - Math.random()).slice(0, 2 + Math.floor(Math.random() * 2));
      const realReviews = JSON.parse(localStorage.getItem(`shopReviews_${shopId}`) || '[]');
      const all = [...realReviews.slice().reverse(), ...shuffled];
      if (all.length === 0) return;

      const avg = (all.reduce((s, r) => s + (r.rating || 5), 0) / all.length).toFixed(1);
      const reviewsDiv = document.createElement('div');
      reviewsDiv.className = 'shop-reviews';
      reviewsDiv.innerHTML = `<h4><i class="fas fa-star" style="color:#f59e0b;"></i> Feedback (${avg}/5.0)</h4>`;

      const wrap = document.createElement('div');
      wrap.style.cssText = 'max-height:150px;overflow-y:auto;padding-right:4px;';
      all.forEach(r => {
        const dateStr = r.date ? new Date(r.date).toLocaleDateString() : 'Recently';
        const verified = r.id ? '<span style="color:#10b981;font-size:.7rem;margin-left:5px;"><i class="fas fa-check-circle"></i> Verified</span>' : '';
        wrap.innerHTML += `
          <div class="review-bubble" style="border-left:3px solid var(--accent-color);padding:12px;margin-bottom:12px;background:rgba(255,255,255,.7);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <div><strong style="font-size:.85rem;">${r.customerName}${verified}</strong><br>
                <span style="font-size:.65rem;color:var(--text-muted);">${dateStr}</span>
              </div>
              <div>${starHTML(r.rating || 5)}</div>
            </div>
            <div style="line-height:1.4;color:var(--text-main);font-size:.85rem;margin-top:6px;font-style:italic;">
              ${r.reviewText ? `"${r.reviewText}"` : '<span style="opacity:.5;">No written comment.</span>'}
            </div>
          </div>`;
      });
      reviewsDiv.appendChild(wrap);

      const selectBtn = card.querySelector('.select-btn');
      if (selectBtn) card.insertBefore(reviewsDiv, selectBtn);
    });
  }

  await loadShops();
});
