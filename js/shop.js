function skipShopSelection() {
  sessionStorage.setItem("selectedShopId", "0");
  sessionStorage.setItem("selectedShopName", "Global Artisan Network");
  sessionStorage.setItem("selectedShopMaterials", JSON.stringify(["Narra", "Mahogany", "Oak", "Steel", "Fabric", "Glass", "Pine"]));
  window.location.href = "main.html";
}

const shopPolicies = {
  1: [
    "Agreement to <b>30-45 Day Lead Time</b> for solid wood and rattan production.",
    "<b>1 Year Limited Warranty</b> on wood joints and structural integrity.",
    "<b>Free Delivery</b> within Puerto Princesa city limits.",
    "<b>50% Down Payment</b> required to commence artisan crafting."
  ],
  2: [
    "Lead time of <b>3-4 Weeks</b> for hand-woven tropical pieces.",
    "<b>6-Month Warranty</b> on rattan weaving and bamboo frames.",
    "Delivery available with <b>Standard Shipping Rates</b> across Palawan.",
    "<b>60% Down Payment</b> required for custom resort-style orders."
  ],
  3: [
    "Standard production time of <b>14-21 Days</b> for upholstered sofas.",
    "<b>1 Year Warranty</b> on foam density and frame construction.",
    "<b>White Glove Delivery</b> and assembly included for city residents.",
    "<b>40% Down Payment</b> to secure fabric materials and schedule."
  ],
  4: [
    "Modular cabinetry requires <b>25-35 Days</b> for precision milling.",
    "<b>2 Year Warranty</b> on all hinges, sliders, and laminate finishes.",
    "<b>Installation Fee</b> applied for on-site kitchen/closet fitting.",
    "<b>50% Down Payment</b> required before material procurement."
  ],
  6: [
    "Epoxy curing and finishing requires a strict <b>40-Day Period</b>.",
    "<b>3 Year Warranty</b> against resin delamination or yellowing.",
    "<b>Insured Freight Shipping</b> required for heavy resin slabs.",
    "<b>70% Down Payment</b> due to high cost of imported resin materials."
  ],
  7: [
    "Ornate hand-carving requires <b>60-90 Days</b> of dedicated labor.",
    "<b>Lifetime Warranty</b> on authentic Kamagong and Narra carvings.",
    "<b>Hand-Carried Delivery</b> only to ensure protection of details.",
    "<b>50% Non-Refundable Deposit</b> for bespoke classical designs."
  ],
  8: [
    "Modern rattan export grade takes <b>30-40 Days</b> for processing.",
    "<b>1 Year Warranty</b> on both steel frames and rattan weaving.",
    "<b>Worldwide Shipping</b> available (Freight costs calculated later).",
    "<b>50% Down Payment</b> required for international-grade orders."
  ],
  9: [
    "Industrial metal fabrication lead time is <b>14-25 Days</b>.",
    "<b>5 Year Anti-Rust Warranty</b> on all black iron and steel frames.",
    "<b>Installation Support</b> provided for built-in industrial fixtures.",
    "<b>40% Down Payment</b> to secure raw metal and glass stock."
  ],
  10: [
    "Large hardwood slabs require <b>45-60 Days</b> for final curing.",
    "<b>2 Year Warranty</b> against wood warping or natural splitting.",
    "<b>Heavy Load Delivery</b> (Trucking) service required for solid slabs.",
    "<b>50% Down Payment</b> for heritage Mindanao Ironwood pieces."
  ],
  11: [
    "Rustic pine furniture production time is <b>15-20 Days</b>.",
    "<b>1 Year Warranty</b> on wood treatment and rustic finishes.",
    "<b>Baguio-Wide Delivery</b> or pickup from Session Road workshop.",
    "<b>30% Down Payment</b> to initiate cabin-style furniture crafting."
  ],
  default: [
    "Standard <b>30-Day Turnaround</b> for custom furniture orders.",
    "<b>1 Year Structural Warranty</b> covering defects in workmanship.",
    "<b>Local Pickup</b> available; shipping calculated at checkout.",
    "<b>50% Down Payment</b> required to initiate production."
  ]
};

function selectShop(id, name) {
  showTC(id, name);
}

function showTC(id, name) {
  const modal = document.getElementById('tcModal');
  const agreeBtn = document.getElementById('agreeBtn');
  const tcList = document.getElementById('tcList');
  const tcShopName = document.getElementById('tcShopName');
  
  if (tcShopName) tcShopName.innerText = name;
  if (tcList) {
    tcList.innerHTML = "";
    const policies = shopPolicies[id] || shopPolicies.default;
    policies.forEach(policy => {
      const li = document.createElement('li');
      li.innerHTML = `<i class="fas fa-check-circle"></i> <span>${policy}</span>`;
      tcList.appendChild(li);
    });
  }

  if (modal) modal.classList.add('open');
  if (agreeBtn) {
    agreeBtn.onclick = () => {
      finalizeSelection(id, name);
    };
  }
}

function closeTC() {
  const modal = document.getElementById('tcModal');
  if (modal) modal.classList.remove('open');
}

function finalizeSelection(id, name) {
  const cards = document.querySelectorAll('.shop-card');
  let materials = [];
  cards.forEach(card => {
    const nameEl = card.querySelector('.shop-name');
    if (nameEl && nameEl.innerText.trim() === name.trim()) {
      const matTags = card.querySelectorAll('.material-tag');
      matTags.forEach(tag => materials.push(tag.innerText.trim()));
    }
  });
  sessionStorage.setItem("selectedShopId", String(id));
  sessionStorage.setItem("selectedShopName", String(name));
  sessionStorage.setItem("selectedShopMaterials", JSON.stringify(materials));
  window.location.href = "main.html";
}

document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('searchInput');
  const shopCards = Array.from(document.querySelectorAll('.shop-card'));
  const noResults = document.getElementById('noResults');
  const shopGrid = document.getElementById('shopGrid');
  const nearMeBtn = document.getElementById('nearMeBtn');

  function initDefaultView() {
    shopCards.forEach(card => {
      if (card.getAttribute('data-is-flagship') === 'true') {
        card.style.display = 'flex';
      } else {
        card.style.display = 'none';
      }
    });
  }

  if (shopCards.length > 0) {
    initDefaultView();
  }

  if (searchInput) {
    searchInput.addEventListener('input', function (e) {
      const searchTerm = e.target.value.toLowerCase();

      if (searchTerm === "") {
        initDefaultView();
        if (noResults) noResults.style.display = 'none';
        return;
      }

      let visibleCount = 0;

      shopCards.forEach(card => {
        const nameEl = card.querySelector('.shop-name');
        const shopName = nameEl ? nameEl.innerText.toLowerCase() : '';

        if (shopName.includes(searchTerm)) {
          card.style.display = 'flex';
          visibleCount++;
        } else {
          card.style.display = 'none';
        }
      });

      if (noResults) {
        if (visibleCount === 0) {
          noResults.style.display = 'block';
        } else {
          noResults.style.display = 'none';
        }
      }
    });
  }

  function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  if (nearMeBtn) {
    nearMeBtn.addEventListener('click', () => {
      const icon = nearMeBtn.querySelector('i');
      if (icon) icon.className = 'fas fa-spinner fa-spin';
      nearMeBtn.innerText = ' Locating...';

      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition((position) => {
          const userLat = position.coords.latitude;
          const userLng = position.coords.longitude;

          shopCards.forEach(card => {
            const shopLat = parseFloat(card.getAttribute('data-lat'));
            const shopLng = parseFloat(card.getAttribute('data-lng'));
            const dist = calculateDistance(userLat, userLng, shopLat, shopLng);

            card.dataset.distance = dist;

            const badge = card.querySelector('.distance-badge');
            if (badge) {
              badge.style.display = 'block';

              if (dist < 1) {
                badge.innerText = `${(dist * 1000).toFixed(0)} m away`;
              } else {
                badge.innerText = `${dist.toFixed(1)} km away`;
              }
            }

            card.style.display = 'flex';
          });

          shopCards.sort((a, b) => parseFloat(a.dataset.distance) - parseFloat(b.dataset.distance));

          if (shopGrid) {
            shopCards.forEach(card => shopGrid.appendChild(card));
          }

          nearMeBtn.innerHTML = '<i class="fas fa-check"></i> Sorted by Distance';
          nearMeBtn.classList.add('active');
          if (searchInput) searchInput.value = "";
          if (noResults) noResults.style.display = 'none';

        }, (error) => {
          alert("Unable to retrieve your location. Please check your browser permissions.");
          nearMeBtn.innerHTML = '<i class="fas fa-location-crosshairs"></i> Find Near Me';
        });
      } else {
        alert("Geolocation is not supported by your browser.");
        nearMeBtn.innerHTML = '<i class="fas fa-location-crosshairs"></i> Find Near Me';
      }
    });
  }

  function injectReviews() {
    const dummyReviews = [
      { customerName: "Maria S.", rating: 5, reviewText: "Incredible craftsmanship. The joints are flawless!" },
      { customerName: "John D.", rating: 5, reviewText: "Highly professional and delivered exactly what I designed." },
      { customerName: "Elena V.", rating: 4, reviewText: "Great quality overall. Very sturdy materials." },
      { customerName: "Carlos R.", rating: 5, reviewText: "I'm amazed at the detail in the finish. Highly recommended!" }
    ];

    document.querySelectorAll('.shop-card').forEach(card => {
      const btn = card.querySelector('.select-btn button');
      if (!btn) return;
      const matchAttr = btn.getAttribute('onclick');
      if (!matchAttr) return;
      const match = matchAttr.match(/selectShop\((\d+)/);
      if (!match) return;
      const shopId = match[1];

      let allReviews = [];
      const shuffledDummies = dummyReviews.sort(() => 0.5 - Math.random()).slice(0, 2 + Math.floor(Math.random() * 2));
      allReviews.push(...shuffledDummies);

      const realReviews = JSON.parse(localStorage.getItem(`shopReviews_${shopId}`) || '[]');
      allReviews.push(...realReviews);

      if (allReviews.length > 0) {
        const reviewsDiv = document.createElement('div');
        reviewsDiv.className = 'shop-reviews';

        let sum = 0;
        allReviews.forEach(r => sum += (r.rating || 5));
        const avg = (sum / allReviews.length).toFixed(1);

        reviewsDiv.innerHTML = `<h4><i class="fas fa-star" style="color:#f59e0b;"></i> Feedback (${avg}/5.0)</h4>`;

        const containerDiv = document.createElement('div');
        containerDiv.style.maxHeight = '150px';
        containerDiv.style.overflowY = 'auto';
        containerDiv.style.paddingRight = '4px';

        const presentationList = [...realReviews.reverse(), ...shuffledDummies];

        presentationList.forEach(r => {
          let starsHTML = '';
          const rval = r.rating || 5;
          for (let i = 0; i < 5; i++) {
            starsHTML += `<i class="fas fa-star" style="color: ${i < rval ? '#f59e0b' : '#cbd5e1'}"></i>`;
          }
          
          const dateStr = r.date ? new Date(r.date).toLocaleDateString() : 'Recently';
          const isVerified = r.id ? '<span style="color:#10b981; font-size:0.7rem; margin-left:5px;"><i class="fas fa-check-circle"></i> Verified</span>' : '';

          containerDiv.innerHTML += `
                      <div class="review-bubble" style="border-left: 3px solid var(--accent-color); padding: 12px; margin-bottom: 12px; background: rgba(255,255,255,0.7);">
                          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                              <div style="display:flex; flex-direction:column;">
                                  <strong style="font-size:0.85rem;">${r.customerName}${isVerified}</strong>
                                  <span style="font-size:0.65rem; color:var(--text-muted);">${dateStr}</span>
                              </div>
                              <div class="stars" style="margin:0;">${starsHTML}</div>
                          </div>
                          <div style="line-height:1.4; color:var(--text-main); font-size:0.85rem; margin-top:6px; font-style: italic;">
                              ${r.reviewText ? `"${r.reviewText}"` : '<span style="opacity:0.5;">No written comment.</span>'}
                          </div>
                      </div>
                  `;
        });
        reviewsDiv.appendChild(containerDiv);

        const selectBtnDiv = card.querySelector('.select-btn');
        if (selectBtnDiv) {
          card.insertBefore(reviewsDiv, selectBtnDiv);
        }
      }
    });
  }

  injectReviews();
});
