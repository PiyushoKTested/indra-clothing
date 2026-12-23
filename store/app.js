
(() => {
const $ = s => document.querySelector(s), app = $('#app'), C = window.CONFIG;

const load = k => {
  try { return JSON.parse(localStorage.getItem(k)) || [] }
  catch { return [] }
};

const save = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)) } catch {}
};

let bag = load('bag'), liked = load('liked'), sub = '', q = '', priceFilter = 'all', sizeFilter = 'all', checkoutItems = null;

const find = c => PRODUCTS.find(p => p.code === c);

bag = bag.filter(i => find(i.code));

const real = t =>
  t && !/^(Add |Sample content)/.test(t) ? `<p>${t}</p>` : '';

const toast = m => {
  const t = $('#toast');
  t.textContent = m;
  t.className = 'on';
  setTimeout(() => t.className = '', 1800);
};

// Image fallback
window.fallback = i => {
  if (i.dataset.art) {
    i.src = i.dataset.art;
    i.dataset.art = '';
  } else {
    i.remove();
  }
};

const pic = (p, src = p.images[0]) => `
  <div class="pic">
    <span>${p.name}</span>
    <img
      src="${src}"
      data-art="${p.art || ''}"
      alt="${p.name}"
      loading="lazy"
      onerror="fallback(this)"
    >
  </div>
`;

const wa = text =>
  window.open(
    `https://wa.me/${C.whatsappNumber}?text=${encodeURIComponent(text)}`,
    '_blank',
    'noopener'
  );

const isHenley = (p, code = '') => {
  const identity = [code, p?.code, p?.name, p?.sub, p?.category]
    .map(value => String(value || '').toLowerCase())
    .join(' ');
  return identity.includes('henley');
};
const henleyOfferNote = `<span class="henley-offer-note">BUY 3 FOR ₹1,000</span>`;

const card = p => `
  <div class="card">
    <button class="open" data-open="${p.code}">
      ${pic(p)}
      <b>${p.name}</b><br>
      <span class="card-price">${price(p)}</span>
      ${isHenley(p) ? henleyOfferNote : ""}
    </button>
    <button
      class="heart"
      data-like="${p.code}"
      aria-label="Save ${p.name}"
      aria-pressed="${liked.includes(p.code)}"
    >♥</button>
  </div>
`;

const d = document.body.appendChild(
  document.createElement('dialog')
);

// PRODUCT GRID
function grid() {
  const cat = decodeURIComponent(
    location.hash.split('/')[1] || ''
  );

  // Categories with subcategories show their subcategory choices first.
  // Product cards appear only after the shopper selects a subcategory.
  const activeSubcategories = (SUBCATEGORIES[cat] || []).filter(s => PRODUCTS.some(p => p.category === cat && p.sub === s && Number.isFinite(Number(p.price)) && p.images?.length));
  if (activeSubcategories.length && !sub) {
    $('#grid').innerHTML = '';
    return;
  }

  const list = PRODUCTS.filter(p =>
    (!cat ||
      (cat === 'Saved'
        ? liked.includes(p.code)
        : p.category === cat
      )
    ) &&
    (!sub || p.sub === sub) &&
    (p.name + ' ' + p.category + ' ' + p.sub)
      .toLowerCase()
      .includes(q.toLowerCase()) &&
    (priceFilter === 'all' ||
      (Number.isFinite(Number(p.price)) && (
        (priceFilter === 'under-500' && Number(p.price) < 500) ||
        (priceFilter === '500-999' && Number(p.price) >= 500 && Number(p.price) <= 999) ||
        (priceFilter === '1000-plus' && Number(p.price) >= 1000)
      ))
    ) &&
    (sizeFilter === 'all' || (Array.isArray(p.sizes) && p.sizes.map(String).includes(sizeFilter)))
  );

  $('#grid').innerHTML =
    (cat === 'T-shirts' && sub === 'Henley'
      ? '<div class="henley-category-offer"><strong>HENLEY SPECIAL</strong><span>BUY ANY 3 FOR ₹1,000</span><small>Mix and match your favourite Henley styles. Offer is applied automatically in your bag.</small></div>'
      : '') +
    (list.map(card).join('') ||
    `<p>No pieces listed here yet.
      <a href="https://wa.me/${C.whatsappNumber}"
         target="_blank" rel="noopener">
        Ask us on WhatsApp
      </a>
    </p>`);
}

// INFORMATION PAGES
const text = {
  about: [
    'About Indra Clothing',
    `<div class="about-story">
      <p class="about-lead">Welcome to <strong>Indra Clothing</strong> — your destination for stylish, comfortable and affordable men’s fashion.</p>
      <p>From everyday essentials to standout seasonal layers, discover a versatile collection of jeans, shirts, trousers, sportswear, track pants, lowers, T-shirts and more.</p>
      <p>Our focus is simple: bring you quality clothing, fresh styles and pocket-friendly prices, so you can look and feel your best without spending more.</p>
      <div class="about-values" aria-label="Our values">
        <span>STYLE</span><i>✦</i><span>COMFORT</span><i>✦</i><span>QUALITY</span><i>✦</i><span>AFFORDABILITY</span>
      </div>
      <p class="about-signoff">Indra Clothing — Everyday Fashion. Everyday Value.</p>
      <p class="about-location">Visit us at ${C.address}, or connect with us on WhatsApp.</p>
      <div class="about-social-links">
        <a class="btn" href="https://wa.me/${C.whatsappNumber}" target="_blank" rel="noopener">CHAT WITH INDRA</a>
      </div>
    </div>`
  ],

  shipping: [
    'Shipping and returns',
    '<div class="shipping-policy"><p class="shipping-policy-lead">DELIVERING ACROSS INDIA</p><h2>One flat shipping fee. Every order.</h2><p>Shipping is a flat <strong>₹100</strong> anywhere in India. Your checkout total includes this charge before you confirm your order on WhatsApp.</p><p>Our team will confirm product availability, dispatch details and payment options with you directly.</p></div>'
  ],

  contact: [
    'Contact',
    `<p>WhatsApp only, no calls.</p>
     <p>${C.address}</p>
     <p>
       <a class="btn"
          href="https://www.google.com/maps/dir/?api=1&amp;destination=Indra%20Clothing%2C%20Shop%20No.%2036%2C%20Karan%20Singh%20Market%2C%20Techzone%204%2C%20Greater%20Noida"
          target="_blank" rel="noopener">
          Get directions
       </a>
     </p>
     <p>
       <a class="btn"
          href="https://wa.me/${C.whatsappNumber}"
          target="_blank" rel="noopener">
          Chat on WhatsApp
       </a>
     </p>
     <p class="contact-instagram">
       Follow our latest arrivals and updates:
       <a href="https://www.instagram.com/indraclothing96/" target="_blank" rel="noopener noreferrer">@indraclothing96 ↗</a>
     </p>`
  ]
};

// COLLECTION VIDEOS: only one video plays at a time
function setupCollectionVideos() {
  const section = $('.home-video-edit');
  if (!section) return;

  const videos = [...section.querySelectorAll('video')];
  if (!videos.length) return;

  let current = 0;
  let visible = false;

  videos.forEach(video => {
    video.autoplay = false;
    video.loop = false;
    video.pause();
  });

  const playCurrent = () => {
    if (!visible || !videos[current]) return;

    videos.forEach((video, index) => {
      if (index !== current) video.pause();
    });

    const playback = videos[current].play();

    if (playback && typeof playback.catch === 'function') {
      playback.catch(() => {});
    }
  };

  // Handle manual Play buttons too
  videos.forEach((video, index) => {

    video.addEventListener('play', () => {
      current = index;

      videos.forEach((other, otherIndex) => {
        if (otherIndex !== index) {
          other.pause();
        }
      });
    });

    // Play the next video when the current one ends
    video.addEventListener('ended', () => {
      if (!visible || index !== current) return;

      if (current < videos.length - 1) {
        current++;
        playCurrent();
      }
    });
  });

  // Pause all videos when scrolled away
  const observer = new IntersectionObserver(entries => {
    const entry = entries[0];

    visible = entry.isIntersecting &&
              entry.intersectionRatio >= 0.35;

    if (visible) {
      playCurrent();
    } else {
      videos.forEach(video => video.pause());
    }
  }, { threshold: [0, 0.35, 0.6] });

  observer.observe(section);
}

// ROUTING
function route() {
  const [page, raw] = (
    location.hash.slice(1) || 'home'
  ).split('/');

  const cat = decodeURIComponent(raw || '');

  sub = '';

  $('#nav').classList.remove('open');
  $('#menu').setAttribute('aria-expanded', 'false');

  if (text[page]) {
    app.innerHTML = `
      <section class="${page === 'about' ? 'about-page' : ''}">
        <h1>${text[page][0]}</h1>
        ${text[page][1]}
      </section>
    `;
  }

  // SHOP PAGE
  else if (page === 'shop') {

    const activeCategories = CATEGORIES.filter(c => PRODUCTS.some(p => p.category === c && Number.isFinite(Number(p.price)) && p.images?.length));
    const activeSubcategories = (SUBCATEGORIES[cat] || []).filter(s => PRODUCTS.some(p => p.category === cat && p.sub === s && Number.isFinite(Number(p.price)) && p.images?.length));

    const chip = c => `
      <a class="btn"
         style="${c === cat
           ? ''
           : 'background:#fff;color:#4b2c22'
         }"
         href="#shop${c ? '/' + encodeURIComponent(c) : ''}">
        ${c || 'All'}
      </a>
    `;

    // SUBCATEGORY IMAGE CARDS
    const subCard = s => {
      const product = PRODUCTS.find(
        p => p.category === cat && p.sub === s
      );

      const src =
        (window.SUBCOVERS?.[cat] || {})[s] ||
        product?.images?.[0] ||
        '';

      return `
        <button
          class="subcat-card"
          type="button"
          data-sub="${s}"
          aria-pressed="false"
        >
          <div class="subcat-image">
            ${
              src
                ? `<img
                     src="${src}"
                     alt="${s}"
                     loading="lazy"
                     onerror="this.style.display='none'"
                   >`
                : `<span>${s}</span>`
            }
          </div>

          <span class="subcat-name">${s}</span>
        </button>
      `;
    };

    app.innerHTML = `
      <section>

        <h1>${cat || 'Shop'}</h1>

        <div class="shop-tools">
          <input
            id="q"
            type="search"
            placeholder="Search jeans, hoodies..."
            aria-label="Search products"
          >
          <label class="price-filter">
            <span>FILTER BY PRICE</span>
            <select id="price-filter" aria-label="Filter products by price">
              <option value="all">All prices</option>
              <option value="under-500">Under ₹500</option>
              <option value="500-999">₹500 – ₹999</option>
              <option value="1000-plus">₹1,000 and above</option>
            </select>
          </label>
          <label class="price-filter">
            <span>FILTER BY SIZE</span>
            <select id="size-filter" aria-label="Filter products by size">
              <option value="all">All sizes</option>
              <option value="S">S</option>
              <option value="M">M</option>
              <option value="L">L</option>
              <option value="XL">XL</option>
              <option value="28">28</option>
              <option value="30">30</option>
              <option value="32">32</option>
              <option value="34">34</option>
              <option value="36">36</option>
            </select>
          </label>
        </div>

        <div class="chips">
          ${['', ...activeCategories, 'Saved']
            .map(chip)
            .join('')}
        </div>

        ${
          activeSubcategories.length
            ? `
              <div class="subcat-grid">
                ${activeSubcategories
                  .map(subCard)
                  .join('')}
              </div>
            `
            : ''
        }

        <div class="grid" id="grid"></div>

      </section>
    `;

    $('#q').value = q;
    $('#price-filter').value = priceFilter;
    $('#size-filter').value = sizeFilter;

    $('#q').oninput = e => {
      q = e.target.value;
      grid();
    };

    $('#price-filter').onchange = e => {
      priceFilter = e.target.value;
      grid();
    };

    $('#size-filter').onchange = e => {
      sizeFilter = e.target.value;
      grid();
    };

    grid();
  }

  // HOMEPAGE
  else {
    const spotlightProducts = PRODUCTS.filter(p => p.images && p.images.length).slice(0, 8);
    const firstSpotlight = spotlightProducts[0] || null;

    app.innerHTML = `
      <section class="hero hero-campaign hero-image-only" aria-label="INDRA CLOTHING — The New Era campaign">
        <a class="hero-campaign-image-link" href="#shop" aria-label="Shop the INDRA collection">
          <picture class="hero-campaign-picture">
            
            <img src="${window.HOME_BANNER || '/images/hero.jpg'}" alt="INDRA CLOTHING — The New Era campaign" fetchpriority="high" onerror="this.style.display='none'">
          </picture>
        </a>
      </section>

      <ul class="usp" aria-label="Shopping highlights">
        <li>ALL INDIA DELIVERY</li>
        <li>ORDER ON WHATSAPP</li>
        <li>QUALITY CHECKED</li>
        <li>EVERYDAY STYLE</li>
        <li>LIMITED FINDS</li>
      </ul>

      <section class="home-intro">
        <span class="section-eyebrow">A NOTE FROM INDRA</span>
        <h2>Good style is in<br><em>the details.</em></h2>
        <p>From easy everyday essentials to the layers you reach for all season, explore a considered edit made to fit your style.</p>
        <a class="text-link" href="#shop">FIND YOUR NEXT FAVOURITE <span aria-hidden="true">↗</span></a>
      </section>

      <section class="home-collections">
        <div class="section-heading">
          <div>
            <span class="section-eyebrow">FIND YOUR FIT</span>
            <h2>Shop by <em>collection.</em></h2>
          </div>
          <a class="text-link" href="#shop">VIEW ALL COLLECTIONS <span aria-hidden="true">↗</span></a>
        </div>

        <div class="rail">
          ${CATEGORIES.filter(c => PRODUCTS.some(p => p.category === c && Number.isFinite(Number(p.price)) && p.images?.length))
            .sort((a, b) => !COVERS[a] - !COVERS[b])
            .map(c => `
              <a class="cat"
                 href="#shop/${encodeURIComponent(c)}">
                ${pic({ name: c, art: '' }, COVERS[c] || '')}
                <span class="cat-label">${c}</span>
                <span class="cat-arrow" aria-hidden="true">↗</span>
              </a>
            `)
            .join('')}
        </div>
      </section>

      <section class="home-video-edit">
        <div class="section-heading">
          <div>
            <span class="section-eyebrow">A CLOSER LOOK</span>
            <h2>See Our <em>Collection.</em></h2>
            <p class="section-description">Explore the latest styles and details from INDRA.</p>
          </div>
          <a class="text-link" href="#shop">SHOP THE COLLECTION <span aria-hidden="true">↗</span></a>
        </div>
        <div class="home-video-grid">
          <article class="home-video-card">
            <video src="videos/First%20Video.mp4" playsinline controls preload="metadata" onerror="this.parentElement.hidden=true"></video>
            <h3>THE INDRA EDIT</h3>
          </article>
          <article class="home-product-spotlight">
            <a class="home-product-spotlight-link" href="#shop" aria-label="Explore featured INDRA products">
              <div class="home-product-spotlight-image">
                <img
                  id="home-spotlight-image"
                  src="${firstSpotlight ? firstSpotlight.images[0] : ''}"
                  alt="${firstSpotlight ? firstSpotlight.name : 'INDRA featured collection'}"
                  loading="lazy"
                  onerror="this.style.display='none'"
                >
                <span class="home-product-spotlight-index">01 / ${String(spotlightProducts.length).padStart(2, '0')}</span>
              </div>
              <div class="home-product-spotlight-copy">
                <span>THE INDRA SELECTION</span>
                <h3 id="home-spotlight-name">${firstSpotlight ? firstSpotlight.name : 'Featured pieces'}</h3>
                <p>Discover the pieces worth a closer look.</p>
                <b>EXPLORE THE COLLECTION ↗</b>
              </div>
            </a>
          </article>
          <article class="home-video-card">
            <video src="videos/Hoodies.mp4" playsinline controls preload="metadata" onerror="this.parentElement.hidden=true"></video>
            <h3>HOODIE COLLECTION</h3>
          </article>
        </div>
      </section>

      ${
        PRODUCTS.length
          ? `
            <section class="home-arrivals">
              <div class="section-heading">
                <div>
                  <span class="section-eyebrow">JUST LANDED</span>
                  <h2>Fresh finds. <em>New favourites.</em></h2>
                  <p class="section-description">A few pieces worth a closer look.</p>
                </div>
                <a class="text-link" href="#shop">SHOP EVERYTHING <span aria-hidden="true">↗</span></a>
              </div>

              <div class="grid">
                ${PRODUCTS
                  .filter(p => p.isNew)
                  .slice(0, 8)
                  .map(card)
                  .join('')}
              </div>
            </section>
          `
          : ''
      }

      <section class="home-promise">
        <span class="section-eyebrow">THE INDRA WAY</span>
        <h2>Style should feel<br><em>like you.</em></h2>
        <p>Explore at your own pace. Found something you love? Our team is just a WhatsApp message away.</p>
        <a class="btn" href="https://wa.me/${C.whatsappNumber}" target="_blank" rel="noopener">CHAT WITH INDRA</a>
      </section>
    `;
  }

  scrollTo(0, 0);
  setupCollectionVideos();
  setupProductSpotlight();
}

// Automatically rotate through real product photos in the collection feature
function setupProductSpotlight() {
  if (window.__homeSpotlightTimer) {
    clearInterval(window.__homeSpotlightTimer);
    window.__homeSpotlightTimer = null;
  }

  const image = $('#home-spotlight-image');
  const name = $('#home-spotlight-name');
  if (!image || !name) return;

  const featured = PRODUCTS.filter(p => p.images && p.images.length).slice(0, 8);
  if (featured.length < 2) return;

  let index = 0;
  const showNext = () => {
    index = (index + 1) % featured.length;
    const item = featured[index];
    image.classList.add('is-changing');

    window.setTimeout(() => {
      image.src = item.images[0];
      image.alt = item.name;
      name.textContent = item.name;
      const counter = document.querySelector('.home-product-spotlight-index');
      if (counter) counter.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(featured.length).padStart(2, '0');
      image.classList.remove('is-changing');
    }, 380);
  };

  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.__homeSpotlightTimer = window.setInterval(showNext, 3800);
  }
}

// PRODUCT DETAILS
function product(p) {
  const v = VIDEOS[p.code];

  d.innerHTML = `
    <button data-close>Close</button>

    <div class="two">

      <div>
        ${pic(p)}

        <div class="chips">
          ${p.images.map((s, n) => `
            <button data-img="${s}">
              Photo ${n + 1}
            </button>
          `).join('')}
        </div>

        ${v
          ? `<video src="${v}" controls playsinline></video>`
          : ''
        }
      </div>

      <div>
        <h2>${p.name}</h2>
        <h3>${price(p)}</h3>
        ${isHenley(p) ? `<p class="henley-offer-banner">SPECIAL OFFER: BUY ANY 3 HENLEY T-SHIRTS FOR ₹1,000</p>` : ""}

        <p>Product code: ${p.code}</p>

        ${real(p.description)}
        ${real(p.measurements)}
        ${real(p.condition)}

        <p>Choose your size</p>

        <div class="chips">
          ${p.sizes.map(s => `
            <button
              data-size="${s}"
              aria-pressed="false">
              ${s}
            </button>
          `).join('')}
        </div>

        <div class="product-actions">
          <button class="solid" data-add="${p.code}">
            ADD TO BAG
          </button>
          <button class="product-whatsapp" data-order-now="${p.code}">
            ORDER THIS PIECE ON WHATSAPP <span>↗</span>
          </button>
          <p class="product-help">Not sure about sizing? Message us and we'll help you choose.</p>
        </div>

      </div>
    </div>
  `;

  d.showModal();
}

// SHOPPING BAG
function showBag() {
  d.innerHTML = `
    <button data-close>Close</button>

    <h2>Your bag</h2>

    ${
      bag.map((i, n) => `
        <div class="row">
          <span>
            ${find(i.code).name}, size ${i.size}
            <br>
            ${price(find(i.code))}
          </span>

          <button data-remove="${n}">
            Remove
          </button>
        </div>
      `).join('')
      ||
      '<p>Your bag is empty. Add a piece and choose its size.</p>'
    }

    ${bag.some(i => isHenley(find(i.code), i.code)) ? `<p class="henley-offer-banner">BUY 3 HENLEY T-SHIRTS FOR ₹1,000 — applied automatically at checkout.</p>` : ""}
    ${
      bag.length
        ? '<p><button class="solid" data-checkout>CONTINUE TO CHECKOUT</button></p>'
        : ''
    }
  `;

  if (!d.open) d.showModal();
}

// CUSTOMER DETAILS + WHATSAPP CHECKOUT
const SHIPPING_CHARGE = 100;
const HENLEY_BUNDLE_SIZE = 3;
const HENLEY_BUNDLE_PRICE = 1000;
const money = amount => '₹' + Number(amount || 0).toLocaleString('en-IN');
const orderPricing = items => {
  const henleys = items.filter(item => isHenley(find(item.code), item.code));
  const regularItems = items.filter(item => !isHenley(find(item.code), item.code));
  const bundleCount = Math.floor(henleys.length / HENLEY_BUNDLE_SIZE);
  const henleyRemainder = henleys.length % HENLEY_BUNDLE_SIZE;
  const remainderItems = henleyRemainder ? henleys.slice(-henleyRemainder) : [];
  const hasUnpriced = regularItems.some(item => find(item.code)?.price == null || !Number.isFinite(Number(find(item.code)?.price))) || remainderItems.some(item => find(item.code)?.price == null || !Number.isFinite(Number(find(item.code)?.price)));
  const regularTotal = regularItems.reduce((sum, item) => sum + (Number(find(item.code)?.price) || 0), 0);
  const remainderTotal = remainderItems.reduce((sum, item) => sum + (Number(find(item.code)?.price) || 0), 0);
  return { subtotal: regularTotal + bundleCount * HENLEY_BUNDLE_PRICE + remainderTotal, bundleCount, henleyCount: henleys.length, hasUnpriced };
};
const orderSubtotal = items => orderPricing(items).subtotal;

function showCheckout(items) {
  checkoutItems = items.map(i => ({ code: i.code, size: i.size }));
  const pricing = orderPricing(checkoutItems);
  const { subtotal, hasUnpriced, bundleCount } = pricing;
  let henleySummaryIndex = 0;
  const summary = checkoutItems.map(i => {
    const p = find(i.code);
    const includedInBundle = isHenley(p) && henleySummaryIndex++ < bundleCount * HENLEY_BUNDLE_SIZE;
    return `<div class="checkout-line"><span><strong>${p.name}</strong><small>Size ${i.size}${includedInBundle ? " · Included in Henley 3-for-₹1,000 offer" : ""}</small></span><b>${price(p)}</b></div>`;
  }).join('');
  d.innerHTML = `
    <button data-close>Close</button>
    <div class="checkout-head">
      <span class="checkout-kicker">INDRA / YOUR ORDER</span>
      <h2>Checkout</h2>
      <p>Enter your delivery details. Your order will be sent directly to our team on WhatsApp.</p>
      <div class="checkout-steps"><span class="is-current">01 <b>DELIVERY DETAILS</b></span><i></i><span>02 <b>WHATSAPP CONFIRMATION</b></span></div>
    </div>
    <div class="checkout-layout">
      <form id="checkout-form" class="checkout-form">
        <h3>Where should we deliver?</h3>
        <label for="checkout-name">Full name</label>
        <input id="checkout-name" name="customerName" autocomplete="name" required placeholder="Your full name">
        <label for="checkout-phone">Mobile number</label>
        <input id="checkout-phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" pattern="[6-9][0-9]{9}" maxlength="10" required placeholder="10-digit mobile number">
        <label for="checkout-address">House no. / Street / Area</label>
        <textarea id="checkout-address" name="address" autocomplete="street-address" required placeholder="Complete delivery address"></textarea>
        <div class="checkout-field-pair">
          <div><label for="checkout-city">City</label><input id="checkout-city" name="city" autocomplete="address-level2" required placeholder="City"></div>
          <div><label for="checkout-state">State</label><input id="checkout-state" name="state" autocomplete="address-level1" required placeholder="State"></div>
        </div>
        <label for="checkout-pin">PIN code</label>
        <input id="checkout-pin" name="pincode" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="postal-code" required placeholder="6-digit PIN code">
        <button class="solid checkout-primary" type="submit">SEND ORDER ON WHATSAPP ↗</button>
        <p class="checkout-disclaimer">Your order is confirmed only after you send the WhatsApp message and our team verifies availability and payment.</p>
      </form>
      <aside class="checkout-order">
        <span class="checkout-kicker">ORDER SUMMARY</span>
        <h3>Your selection</h3>
        <div class="checkout-lines">${summary}</div>
        <div class="checkout-totals">
          ${bundleCount ? `<div><span>Henley offer (${bundleCount * 3} pieces)</span><strong>${money(bundleCount * HENLEY_BUNDLE_PRICE)}</strong></div>` : ""}
          <div><span>Subtotal</span><strong>${hasUnpriced ? 'To be confirmed' : money(subtotal)}</strong></div>
          <div><span>All-India shipping</span><strong>₹100</strong></div>
          <div class="checkout-grand-total"><span>Total</span><strong>${hasUnpriced ? 'To be confirmed' : money(subtotal + SHIPPING_CHARGE)}</strong></div>
        </div>
        <div class="checkout-delivery-promise"><span>✦</span><p><strong>Delivery across India</strong><br>Flat ₹100 shipping on every order.</p></div>
      </aside>
    </div>`;
  if (!d.open) d.showModal();
}
// BAG COUNT
const count = () => {
  $('#count').textContent = bag.length;
  save('bag', bag);
};

// ALL CLICK ACTIONS
document.addEventListener('click', e => {

  const b = e.target.closest('button');

  if (!b) {
    if (e.target === d) d.close();
    return;
  }

  const k = b.dataset;

  if (b.id === 'menu') {
    b.setAttribute(
      'aria-expanded',
      $('#nav').classList.toggle('open')
    );
  }

  else if (b.id === 'bagbtn') {
    showBag();
  }

  else if (b.id === 'wa') {
    wa('Hi Indra Clothing, I have a question.');
  }

  else if (k.open) {
    product(find(k.open));
  }

  else if ('close' in k) {
    d.close();
  }

  // SAVED PRODUCTS
  else if (k.like) {
    const on = !liked.includes(k.like);

    liked = on
      ? [...liked, k.like]
      : liked.filter(c => c !== k.like);

    save('liked', liked);

    b.setAttribute('aria-pressed', on);

    toast(on ? 'Saved' : 'Removed from saved');
  }

  // SUBCATEGORY FILTER
  else if ('sub' in k) {
    sub = sub === k.sub ? '' : k.sub;

    document.querySelectorAll('[data-sub]')
      .forEach(x => {
        x.setAttribute(
          'aria-pressed',
          x.dataset.sub === sub
        );
      });

    grid();
  }

  // SIZE SELECTION
  else if (k.size) {
    d.querySelectorAll('[data-size]')
      .forEach(x => {
        x.setAttribute(
          'aria-pressed',
          x === b
        );
      });
  }

  // PRODUCT IMAGE SELECTION
  else if (k.img) {
    const code = d.querySelector('[data-add]').dataset.add;

    d.querySelector('.pic').outerHTML =
      pic(find(code), k.img);
  }

  // DIRECT WHATSAPP ORDER FROM PRODUCT DETAILS
  else if (k.orderNow) {
    const s = d.querySelector('[data-size][aria-pressed="true"]');
    if (!s) {
      toast('Please choose your size first');
      return;
    }
    showCheckout([{ code: k.orderNow, size: s.dataset.size }]);
  }

  // ADD TO BAG
  else if (k.add) {
    const s = d.querySelector(
      '[data-size][aria-pressed=true]'
    );

    if (!s) {
      return b.textContent = 'Choose a size first';
    }

    bag.push({
      code: k.add,
      size: s.dataset.size
    });

    count();
    d.close();
    showBag();
  }

  // REMOVE FROM BAG
  else if (k.remove) {
    bag.splice(+k.remove, 1);
    count();
    showBag();
  }

  // CHECKOUT
  else if ('checkout' in k) {
    showCheckout(bag);
  }

});

document.addEventListener('submit', e => {
  if (e.target.id !== 'checkout-form') return;
  e.preventDefault();
  const form = e.target;
  if (!form.reportValidity()) return;
  const details = new FormData(form);
  const lines = checkoutItems.map(i => {
    const p = find(i.code);
    const imageUrl = new URL(p.images[0], window.location.href).href;
    return 'Product: ' + p.name + '\nCode: ' + p.code + '\nSize: ' + i.size + '\nPrice: ' + price(p) + '\nProduct photo: ' + imageUrl;
  });
  const pricing = orderPricing(checkoutItems);
  const { subtotal, hasUnpriced, bundleCount } = pricing;
  const message = 'Hi INDRA CLOTHING! I would like to place an order.\n\n' + lines.join('\n\n') +
    '\n\nORDER BILL' + (bundleCount ? '\nHenley offer: ' + (bundleCount * 3) + ' pieces for ' + money(bundleCount * HENLEY_BUNDLE_PRICE) : '') +
    '\nSubtotal: ' + (hasUnpriced ? 'To be confirmed' : money(subtotal)) +
    '\nAll-India shipping: ₹100' +
    '\nOrder total: ' + (hasUnpriced ? 'To be confirmed' : money(subtotal + SHIPPING_CHARGE)) +
    '\n\nCUSTOMER DETAILS\nName: ' + details.get('customerName') +
    '\nMobile: ' + details.get('phone') + '\nAddress: ' + details.get('address') +
    '\nCity: ' + details.get('city') + '\nState: ' + details.get('state') +
    '\nPIN code: ' + details.get('pincode') +
    '\n\nPlease confirm product availability and payment details.';
  wa(message);
});

// LOGO FALLBACK
document.querySelectorAll('img[alt="Indra Clothing"]')
  .forEach(i => {
    const f = () => i.replaceWith('Indra Clothing');

    if (i.complete && !i.naturalWidth) f();
    else i.onerror = f;
  });

// NAVIGATION
addEventListener('hashchange', () => {
  d.close();
  route();
});

count();
route();

})();