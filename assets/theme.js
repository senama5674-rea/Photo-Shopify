(function(){
  let lastFocus = null;
  const money = (cents) => {
    if (window.Shopify && Shopify.formatMoney) return Shopify.formatMoney(cents, window.WBTheme.moneyFormat);
    return '$' + (cents / 100).toFixed(2);
  };
  const focusableSelector = 'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';
  const setBodyLock = (locked) => document.body.classList.toggle('drawer-open', locked);
  const initScrollReveal = () => {
    if (document.body.dataset.scrollReveal !== 'true') return;
    if (!('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const revealSelector = [
      '.hero__content',
      '.section-header',
      '.products-header',
      '.product-card',
      '.category-card',
      '.trust-bar-item',
      '.testimonial-card',
      '.benefit-item',
      '.why-buy__image',
      '.editorial-split__media',
      '.editorial-split__content',
      '.collection-spotlight__item',
      '.gallery-grid__item',
      '.featured-review__image',
      '.featured-review > div',
      '.contact-chooser__card',
      '.logo-strip__item',
      '.newsletter-band__inner',
      '.final-cta__inner > *',
      '.product-details',
      '.product-media',
      '.product-accordions__panel',
      '.product-accordions__image',
      '.collection-hero > *',
      '.simple-page > *',
      '.cart-page > *',
      '.footer-grid > *',
      '.footer-email-row > *'
    ].join(',');
    const nodes = Array.from(document.querySelectorAll(revealSelector))
      .filter((node) => !node.closest('.site-header, .announce, .mobile-drawer, .cart-drawer, .popup, .predictive-search'));

    nodes.forEach((node, index) => {
      node.classList.add('scroll-reveal');
      if (node.matches('.editorial-split__media,.featured-review__image,.product-media,.product-accordions__image')) {
        node.classList.add('scroll-reveal--left');
      }
      if (node.matches('.editorial-split__content,.product-details,.product-accordions__panel')) {
        node.classList.add('scroll-reveal--right');
      }
      if (node.matches('.product-card,.category-card,.testimonial-card,.trust-bar-item,.benefit-item,.gallery-grid__item,.contact-chooser__card,.logo-strip__item')) {
        node.classList.add('scroll-reveal-child');
        node.style.setProperty('--reveal-index', String(index % 8));
      }
    });

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          entry.target.classList.remove('is-exiting');
        } else if (entry.target.classList.contains('is-visible')) {
          entry.target.classList.remove('is-visible');
          entry.target.classList.add('is-exiting');
        }
      });
    }, { threshold: 0.16, rootMargin: '0px 0px -8% 0px' });

    nodes.forEach((node) => observer.observe(node));
  };
  const initReferenceReveal = () => {
    const reveals = Array.from(document.querySelectorAll('.reveal'));
    if (!reveals.length) return;
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      reveals.forEach((node) => node.classList.add('visible'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach((node) => observer.observe(node));
  };
  const initThemeInteractions = () => {
    const settings = window.WBTheme?.interactions || {};
    const hoverSound = settings.hoverSound || document.body.dataset.hoverSound === 'true';
    const clickSound = settings.clickSound || document.body.dataset.clickSound === 'true';
    const customCursor = settings.customCursor || document.body.classList.contains('custom-theme-cursor');
    const interactiveSelector = 'a[href], button:not([disabled]), summary, label[for], select, input[type="button"], input[type="submit"], [role="button"], .button, .icon-button';
    let audioContext = null;
    let lastHover = 0;

    const getAudioContext = () => {
      if (!audioContext) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return null;
        audioContext = new AudioContext();
      }
      if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
      return audioContext;
    };

    const playTone = (type) => {
      const context = getAudioContext();
      if (!context) return;
      const now = context.currentTime;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type === 'click' ? 'triangle' : 'sine';
      oscillator.frequency.setValueAtTime(type === 'click' ? 210 : 520, now);
      oscillator.frequency.exponentialRampToValueAtTime(type === 'click' ? 145 : 690, now + 0.08);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(type === 'click' ? 0.045 : 0.026, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (type === 'click' ? 0.12 : 0.075));
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + (type === 'click' ? 0.13 : 0.085));
    };

    if (hoverSound) {
      document.addEventListener('pointerover', (event) => {
        if (event.pointerType === 'touch') return;
        const target = event.target.closest(interactiveSelector);
        if (!target || target.contains(event.relatedTarget)) return;
        const now = Date.now();
        if (now - lastHover < 90) return;
        lastHover = now;
        playTone('hover');
      });
    }

    if (clickSound) {
      document.addEventListener('pointerdown', (event) => {
        if (event.button && event.button !== 0) return;
        if (event.target.closest(interactiveSelector)) playTone('click');
      });
    }

    if (customCursor && window.matchMedia('(pointer:fine)').matches) {
      const cursor = document.createElement('span');
      cursor.className = 'theme-cursor';
      cursor.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cursor);

      document.addEventListener('pointermove', (event) => {
        cursor.style.setProperty('--cursor-x', `${event.clientX}px`);
        cursor.style.setProperty('--cursor-y', `${event.clientY}px`);
        cursor.classList.add('is-visible');
      }, { passive: true });
      document.addEventListener('pointerdown', () => cursor.classList.add('is-active'));
      document.addEventListener('pointerup', () => cursor.classList.remove('is-active'));
      document.addEventListener('mouseleave', () => cursor.classList.remove('is-visible'));
    }
  };
  const initProductFunWidgets = () => {
    const randomInt = (min, max) => {
      const low = Number.isFinite(min) ? min : 1;
      const high = Number.isFinite(max) ? max : low;
      const floor = Math.min(low, high);
      const ceiling = Math.max(low, high);
      return Math.floor(Math.random() * (ceiling - floor + 1)) + floor;
    };
    const listFromData = (value) => String(value || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    const replaceToken = (text, token, value) => String(text).split(token).join(value);
    const formatTime = (minutes) => {
      if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'}`;
      const hours = Math.max(1, Math.round(minutes / 60));
      return `${hours} hour${hours === 1 ? '' : 's'}`;
    };

    document.querySelectorAll('[data-live-widget]').forEach((widget) => {
      const text = widget.querySelector('[data-live-widget-text]');
      if (!text) return;
      const min = Number(widget.dataset.min);
      const max = Number(widget.dataset.max);
      const template = widget.dataset.template || '[count] people are viewing this.';
      const update = () => {
        text.textContent = replaceToken(template, '[count]', String(randomInt(min, max)));
      };
      update();
      window.setInterval(update, randomInt(9000, 16000));
    });

    document.querySelectorAll('[data-recent-buyer-widget]').forEach((widget) => {
      const text = widget.querySelector('[data-recent-buyer-text]');
      if (!text) return;
      const names = listFromData(widget.dataset.names);
      const locations = listFromData(widget.dataset.locations);
      const min = Number(widget.dataset.min);
      const max = Number(widget.dataset.max);
      const template = widget.dataset.template || '[name] bought this [time] ago.';
      const name = names.length ? names[randomInt(0, names.length - 1)] : 'Someone';
      const location = locations.length ? locations[randomInt(0, locations.length - 1)] : 'nearby';
      const time = formatTime(randomInt(min, max));
      text.textContent = replaceToken(
        replaceToken(
          replaceToken(template, '[name]', name),
          '[location]',
          location
        ),
        '[time]',
        time
      );
    });
  };
  const trapFocus = (container, event) => {
    if (event.key !== 'Tab') return;
    const nodes = Array.from(container.querySelectorAll(focusableSelector)).filter((node) => node.offsetParent !== null);
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };
  const cartDrawer = () => document.querySelector('[data-cart-drawer]');
  initScrollReveal();
  initReferenceReveal();
  initThemeInteractions();
  initProductFunWidgets();
  const openCart = () => {
    const drawer = cartDrawer();
    if (!drawer) return;
    lastFocus = document.activeElement;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    setBodyLock(true);
    const panel = drawer.querySelector('.cart-drawer__panel');
    window.setTimeout(() => panel?.focus(), 30);
  };
  const closeCart = () => {
    const drawer = cartDrawer();
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    setBodyLock(false);
    if (lastFocus) lastFocus.focus();
  };
  const refreshCartDrawer = async () => {
    const drawer = cartDrawer();
    if (!drawer) return;
    const response = await fetch(window.location.pathname + '?section_id=cart-drawer');
    const html = await response.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const fresh = doc.querySelector('[data-cart-drawer-content]');
    const current = drawer.querySelector('[data-cart-drawer-content]');
    if (fresh && current) current.innerHTML = fresh.innerHTML;
    const freshUpsells = doc.querySelector('[data-cart-drawer-upsells]');
    const currentUpsells = drawer.querySelector('[data-cart-drawer-upsells]');
    if (freshUpsells && currentUpsells) {
      currentUpsells.className = freshUpsells.className;
      currentUpsells.innerHTML = freshUpsells.innerHTML;
    }
    const countResponse = await fetch(window.WBTheme.routes.cartUrl + '.js');
    const cart = await countResponse.json();
    document.querySelectorAll('.cart-badge').forEach((badge) => { badge.textContent = cart.item_count; });
  };
  const changeCartLine = async (line, quantity) => {
    await fetch(window.WBTheme.routes.cartChange + '.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ line: Number(line), quantity: Number(quantity) })
    });
    await refreshCartDrawer();
  };

  document.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-mobile-menu-toggle]');
    if (toggle) {
      const drawer = document.querySelector('[data-mobile-drawer]');
      const open = !drawer.classList.contains('is-open');
      drawer.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      setBodyLock(open);
    }
    const mobileDrawerLink = event.target.closest('[data-mobile-drawer] a');
    if (mobileDrawerLink) {
      const drawer = document.querySelector('[data-mobile-drawer]');
      const toggleButton = document.querySelector('[data-mobile-menu-toggle]');
      drawer?.classList.remove('is-open');
      toggleButton?.setAttribute('aria-expanded', 'false');
      setBodyLock(false);
    }
    const cartOpen = event.target.closest('[data-cart-open]');
    if (cartOpen && cartDrawer()) {
      event.preventDefault();
      openCart();
    }
    if (event.target.closest('[data-cart-close]')) closeCart();
    const searchOpen = event.target.closest('[data-search-open]');
    if (searchOpen && document.body.dataset.predictiveSearch === 'true') {
      event.preventDefault();
      const modal = document.querySelector('[data-predictive-search-modal]');
      modal?.classList.add('is-open');
      modal?.setAttribute('aria-hidden', 'false');
      setBodyLock(true);
      window.setTimeout(() => modal?.querySelector('input')?.focus(), 20);
    }
    if (event.target.closest('[data-search-close]') || event.target.matches('[data-predictive-search-modal]')) {
      const modal = document.querySelector('[data-predictive-search-modal]');
      modal?.classList.remove('is-open');
      modal?.setAttribute('aria-hidden', 'true');
      setBodyLock(false);
    }
    const remove = event.target.closest('[data-cart-remove]');
    if (remove) changeCartLine(remove.dataset.line, 0);

    const faqQuestion = event.target.closest('.faq-question');
    if (faqQuestion) {
      const item = faqQuestion.closest('.faq-item');
      document.querySelectorAll('.faq-item[open]').forEach((openItem) => {
        if (openItem !== item) openItem.removeAttribute('open');
      });
    }
    const productAccordionSummary = event.target.closest('[data-product-accordion] summary');
    if (productAccordionSummary) {
      const item = productAccordionSummary.closest('details');
      productAccordionSummary.closest('[data-product-accordion]')?.querySelectorAll('details[open]').forEach((openItem) => {
        if (openItem !== item) openItem.removeAttribute('open');
      });
    }

    const thumb = event.target.closest('[data-product-thumb]');
    if (thumb) {
      const section = thumb.closest('[data-product-section]');
      const main = section.querySelector('[data-product-main-image]');
      section.querySelectorAll('[data-product-thumb]').forEach((btn) => btn.classList.remove('is-active'));
      thumb.classList.add('is-active');
      main.src = thumb.dataset.src;
      main.srcset = thumb.dataset.srcset || '';
      main.alt = thumb.dataset.alt || main.alt;
    }

    const modalOpen = event.target.closest('[data-room-open]');
    if (modalOpen) {
      const modal = document.querySelector('[data-room-modal]');
      modal?.classList.add('is-open');
      modal?.setAttribute('aria-hidden', 'false');
      setBodyLock(true);
    }
    const modalClose = event.target.closest('[data-room-close]');
    if (modalClose || event.target.matches('[data-room-modal]')) {
      const modal = document.querySelector('[data-room-modal]');
      modal?.classList.remove('is-open');
      modal?.setAttribute('aria-hidden', 'true');
      setBodyLock(false);
    }
    const guideOpen = event.target.closest('[data-size-guide-open]');
    if (guideOpen) {
      const modal = document.querySelector('[data-size-guide-modal]');
      modal?.classList.add('is-open');
      modal?.setAttribute('aria-hidden', 'false');
      setBodyLock(true);
    }
    const guideClose = event.target.closest('[data-size-guide-close]');
    if (guideClose || event.target.matches('[data-size-guide-modal]')) {
      const modal = document.querySelector('[data-size-guide-modal]');
      modal?.classList.remove('is-open');
      modal?.setAttribute('aria-hidden', 'true');
      setBodyLock(false);
    }
    const stickySubmit = event.target.closest('[data-sticky-submit]');
    if (stickySubmit) document.querySelector('[data-product-form]')?.closest('form')?.requestSubmit();

    const popupClose = event.target.closest('[data-popup-close]');
    if (popupClose || event.target.matches('[data-newsletter-popup]')) {
      const popup = document.querySelector('[data-newsletter-popup]');
      popup?.classList.remove('is-open');
      try { localStorage.setItem('wb_popup_closed', '1'); } catch(e) {}
    }
  });
  document.addEventListener('change', (event) => {
    const qty = event.target.closest('[data-cart-quantity]');
    if (qty) changeCartLine(qty.dataset.line, qty.value);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      const mobileDrawer = document.querySelector('[data-mobile-drawer]');
      const mobileToggle = document.querySelector('[data-mobile-menu-toggle]');
      mobileDrawer?.classList.remove('is-open');
      mobileToggle?.setAttribute('aria-expanded', 'false');
      closeCart();
      document.querySelector('[data-room-modal]')?.classList.remove('is-open');
      document.querySelector('[data-newsletter-popup]')?.classList.remove('is-open');
      document.querySelector('[data-predictive-search-modal]')?.classList.remove('is-open');
      setBodyLock(false);
    }
    const drawer = cartDrawer();
    if (drawer?.classList.contains('is-open')) trapFocus(drawer, event);
  });

  document.querySelectorAll('[data-product-form]').forEach((container) => {
    const form = container.closest('form');
    const variants = JSON.parse(container.querySelector('[data-variants-json]').textContent);
    const idInput = form.querySelector('[name="id"]');
    const priceEl = form.closest('[data-product-section]').querySelector('[data-product-price]');
    const addButton = container.querySelector('[data-add-to-cart]');
    const optionInputs = container.querySelectorAll('[data-option-input]');
    const selectedSummary = container.querySelector('[data-selected-summary-text]');
    const roomSizeOptions = document.querySelector('[data-room-size-options]');
    const roomArt = document.querySelector('[data-room-scale-art]');
    const inventoryScarcity = form.closest('[data-product-section]').querySelector('[data-inventory-scarcity]');
    const scarcityWrap = form.closest('[data-product-section]').querySelector('[data-product-scarcity]');

    function selectedOptions() {
      const selected = [];
      container.querySelectorAll('[data-option-position]').forEach((group) => {
        const checked = group.querySelector('[data-option-input]:checked');
        selected[Number(group.dataset.optionPosition) - 1] = checked ? checked.value : '';
      });
      return selected;
    }

    function parseSize(value) {
      const match = String(value || '').match(/(\d+(?:\.\d+)?)\s*(?:x|\u00d7|by)\s*(\d+(?:\.\d+)?)/i);
      if (!match) return null;
      return { width: Number(match[1]), height: Number(match[2]), label: value };
    }

    function setRoomScale(label) {
      if (!roomArt) return;
      const size = parseSize(label);
      if (!size) return;
      const widthScale = Math.min(Math.max(size.width / 48, 0.34), 1.05);
      const ratio = Math.min(Math.max(size.height / size.width, 0.62), 1.55);
      roomArt.style.setProperty('--room-art-width', `${Math.round(widthScale * 100)}%`);
      roomArt.style.setProperty('--room-art-ratio', String(ratio));
      roomArt.setAttribute('data-size-label', size.label);
      roomSizeOptions?.querySelectorAll('[data-room-size]').forEach((button) => {
        button.classList.toggle('is-active', button.dataset.roomSize === label);
      });
    }

    function initRoomSizes() {
      if (!roomSizeOptions || roomSizeOptions.dataset.initialized === 'true') return;
      const sizeGroup = Array.from(container.querySelectorAll('[data-option-position]')).find((group) => (
        String(group.dataset.optionName || '').toLowerCase().includes('size')
      ));
      if (!sizeGroup) return;
      const sizes = Array.from(sizeGroup.querySelectorAll('[data-option-input]')).map((input) => input.value);
      roomSizeOptions.innerHTML = '';
      sizes.forEach((size) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.roomSize = size;
        button.textContent = size;
        roomSizeOptions.appendChild(button);
      });
      roomSizeOptions.dataset.initialized = 'true';
      const checked = sizeGroup.querySelector('[data-option-input]:checked');
      setRoomScale(checked?.value || sizes[0]);
    }

    function updateVariant() {
      const options = selectedOptions();
      const hasOptionGroups = container.querySelector('[data-option-position]');
      const variant = hasOptionGroups
        ? variants.find((item) => item.options.every((value, index) => value === options[index]))
        : variants.find((item) => String(item.id) === String(idInput.value)) || variants[0];
      if (!variant) {
        if (addButton) {
          addButton.disabled = true;
          addButton.textContent = addButton.dataset.unavailableText;
        }
        return;
      }
      idInput.value = variant.id;
      const prefix = priceEl?.dataset.pricePrefix || '';
      const suffix = priceEl?.dataset.priceSuffix || '';
      const formattedPrice = `${prefix}${money(variant.price)}${suffix}`;
      if (priceEl) priceEl.textContent = formattedPrice;
      if (selectedSummary) {
        const selectionText = options.filter(Boolean).join(' / ');
        selectedSummary.textContent = selectionText ? `${selectionText} / ${formattedPrice}` : formattedPrice;
      }
      const stickyPrice = document.querySelector('[data-sticky-price]');
      if (stickyPrice) stickyPrice.textContent = formattedPrice;
      if (window.history && variant.id) {
        const url = new URL(window.location.href);
        url.searchParams.set('variant', variant.id);
        window.history.replaceState({}, '', url.toString());
      }
      if (addButton) {
        addButton.disabled = !variant.available;
        addButton.textContent = variant.available ? addButton.dataset.addText : addButton.dataset.soldOutText;
      }
      const threshold = Number(scarcityWrap?.dataset.lowStockThreshold || 0);
      if (inventoryScarcity && threshold > 0) {
        const quantity = Number(variant.inventory_quantity || 0);
        inventoryScarcity.hidden = !(quantity > 0 && quantity <= threshold);
        if (!inventoryScarcity.hidden) inventoryScarcity.textContent = `${quantity} ${scarcityWrap?.dataset.lowStockLabel || 'left in this option'}`;
      }
      const sizeGroup = Array.from(container.querySelectorAll('[data-option-position]')).find((group) => (
        String(group.dataset.optionName || '').toLowerCase().includes('size')
      ));
      const selectedSize = sizeGroup?.querySelector('[data-option-input]:checked')?.value;
      if (selectedSize) setRoomScale(selectedSize);
    }

    initRoomSizes();
    optionInputs.forEach((input) => input.addEventListener('change', updateVariant));
    updateVariant();

    form.addEventListener('submit', async (event) => {
      if (!document.body.dataset.ajaxCart || document.body.dataset.ajaxCart === 'false') return;
      event.preventDefault();
      if (addButton) addButton.disabled = true;
      try {
        const response = await fetch(window.WBTheme.routes.cartAdd + '.js', {
          method: 'POST',
          headers: { 'Accept': 'application/json' },
          body: new FormData(form)
        });
        if (!response.ok) throw new Error('Cart add failed');
        await refreshCartDrawer();
        openCart();
      } catch(e) {
        form.submit();
      }
      finally {
        updateVariant();
      }
    });
  });

  document.addEventListener('click', (event) => {
    const roomSize = event.target.closest('[data-room-size]');
    if (!roomSize) return;
    const art = document.querySelector('[data-room-scale-art]');
    if (!art) return;
    const match = String(roomSize.dataset.roomSize || '').match(/(\d+(?:\.\d+)?)\s*(?:x|\u00d7|by)\s*(\d+(?:\.\d+)?)/i);
    if (!match) return;
    const width = Number(match[1]);
    const height = Number(match[2]);
    art.style.setProperty('--room-art-width', `${Math.round(Math.min(Math.max(width / 48, 0.34), 1.05) * 100)}%`);
    art.style.setProperty('--room-art-ratio', String(Math.min(Math.max(height / width, 0.62), 1.55)));
    art.setAttribute('data-size-label', roomSize.dataset.roomSize);
    roomSize.closest('[data-room-size-options]')?.querySelectorAll('[data-room-size]').forEach((button) => {
      button.classList.toggle('is-active', button === roomSize);
    });
  });

  const popup = document.querySelector('[data-newsletter-popup]');
  if (popup) {
    let shown = false;
    const show = () => {
      if (shown) return;
      try { if (localStorage.getItem('wb_popup_closed') === '1') return; } catch(e) {}
      shown = true;
      popup.classList.add('is-open');
    };
    document.addEventListener('mouseleave', (e) => {
      if (e.clientY < 60 && window.matchMedia('(pointer:fine)').matches) show();
    });
    let mobileTimer = window.setTimeout(() => {
      if (window.scrollY > 500 || window.innerWidth < 768) show();
    }, Number(popup.dataset.mobileDelay || 18000));
    window.addEventListener('scroll', () => {
      if (window.innerWidth < 768 && window.scrollY > document.body.scrollHeight * 0.35) {
        clearTimeout(mobileTimer);
        show();
      }
    }, { passive: true });
  }
  document.querySelectorAll('[data-product-recommendations]').forEach(async (section) => {
    const grid = section.querySelector('[data-recommendations-grid]');
    if (!section.dataset.url || !grid) return;
    try {
      const response = await fetch(section.dataset.url);
      if (!response.ok) return;
      const html = await response.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const fresh = doc.querySelector('[data-recommendations-grid]');
      if (fresh && fresh.children.length) grid.innerHTML = fresh.innerHTML;
    } catch(e) {}
  });
  const predictiveInput = document.querySelector('[data-predictive-search-input]');
  let predictiveTimer = null;
  predictiveInput?.addEventListener('input', () => {
    clearTimeout(predictiveTimer);
    predictiveTimer = window.setTimeout(async () => {
      const results = document.querySelector('[data-predictive-search-results]');
      const q = predictiveInput.value.trim();
      if (!results || q.length < 2) {
        if (results) results.innerHTML = '';
        return;
      }
      try {
        const response = await fetch(`/search/suggest.json?q=${encodeURIComponent(q)}&resources[type]=product,collection,page&resources[limit]=6`);
        const data = await response.json();
        const products = data.resources.results.products || [];
        results.innerHTML = products.map((item) => `
          <a class="predictive-search__item" href="${item.url}">
            ${item.image ? `<img src="${item.image}" alt="">` : '<span></span>'}
            <span>${item.title}</span>
          </a>
        `).join('');
      } catch(e) {}
    }, 180);
  });
})();
