document.addEventListener('DOMContentLoaded',()=>{const toggle=document.querySelector('.menu-toggle'),nav=document.querySelector('#main-nav');if(toggle&&nav){toggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open))});document.addEventListener('keydown',e=>{if(e.key==='Escape'){nav.classList.remove('open');toggle.setAttribute('aria-expanded','false')}})}document.querySelectorAll('[data-share]').forEach(btn=>btn.addEventListener('click',async()=>{try{if(navigator.share){await navigator.share({title:document.title,url:location.href})}else if(navigator.clipboard){await navigator.clipboard.writeText(location.href);(btn.querySelector('[data-share-label]')||btn).textContent='LINK COPIED'}else{window.prompt('Copy this link',location.href)}}catch(e){if(e.name!=='AbortError')window.prompt('Copy this link',location.href)}}))});

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-cart-stepper]').forEach(stepper => {
    const input = stepper.querySelector('input[type="number"]');
    if (!input) return;
    stepper.querySelectorAll('[data-cart-step]').forEach(button => {
      button.hidden = false;
      button.addEventListener('click', () => {
        const current = Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : 0;
        input.value = String(Math.max(0, Math.trunc(current) + Number(button.dataset.cartStep)));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
    });
  });
});

// Shopify Forms renders its controls inside an open shadow root. Apply only
// visual styles there; Shopify still handles consent, validation and submission.
(() => {
  const wrapperSelector = '.news-shopify-forms';
  const hostSelector = 'shopify-forms-embed';
  const styledRoots = new WeakSet();
  const watchedWrappers = new WeakSet();
  const pendingHosts = new WeakSet();
  const styleSelector = 'style[data-bugle-news-style]';
  const formCSS = `
    :host {
      --bugle-form-text: clamp(16px, 1.23vw, 20px);
      --bugle-form-heading: clamp(18px, 1.35vw, 22px);
      --bugle-form-small: clamp(13px, 1vw, 16px);
      --bugle-form-gap: clamp(14px, 1.2vw, 20px);
      --bugle-form-font: var(--body-font, "Bugle Inter", Arial, sans-serif);
      font-family: var(--bugle-form-font);
      font-size: var(--bugle-form-text);
      line-height: 1.5;
    }
    form, form :is(div, span, p, label, legend, fieldset, a),
    :is(input, textarea, select, option), p {
      font-family: var(--bugle-form-font) !important;
      font-size: var(--bugle-form-text) !important;
      line-height: 1.5;
    }
    :is(h1, h2, h3, h4, h5, h6) {
      font-family: var(--bugle-form-font) !important;
      font-size: var(--bugle-form-heading) !important;
      font-weight: 500;
      line-height: 1.4;
    }
    :is(legend, [role="group"] > label) {
      font-weight: 500;
    }
    /* Space the form rows, including apps that nest fields in a wrapper. */
    form,
    form :is(div, fieldset):has(> :is(div, label, fieldset) :is(input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]), select, textarea)):has(> :is(div, label, fieldset) ~ :is(div, label, fieldset) :is(input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]), select, textarea)) {
      row-gap: var(--bugle-form-gap) !important;
    }
    /* Keep the checkbox columns intact, while opening up each option row. */
    form label:has(input:is([type="checkbox"], [type="radio"])),
    form input:is([type="checkbox"], [type="radio"]) + label {
      padding-block: 4px;
    }
    form :is(fieldset, [role="group"]):has(input:is([type="checkbox"], [type="radio"])) {
      margin-block: 6px;
      row-gap: 8px;
    }
    form legend {
      margin-bottom: 8px;
    }
    input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]), select {
      min-height: 48px;
    }
    input::placeholder, textarea::placeholder {
      font-family: var(--bugle-form-font) !important;
      font-size: var(--bugle-form-text) !important;
    }
    input:is([type="checkbox"], [type="radio"]) {
      flex-shrink: 0;
      width: 16px;
      height: 16px;
    }
    :is(small, [data-testid="form-disclaimer"], [data-testid="form-disclaimer"] *) {
      font-family: var(--bugle-form-font) !important;
      font-size: var(--bugle-form-small) !important;
      line-height: 1.5;
    }
    button[type="submit"][data-testid="btn-form-submit"] {
      background: var(--yellow, linear-gradient(105deg, #ffeb00 0%, #f79316 50%, #ffed00 100%));
      color: #171411;
      font: 700 clamp(20px, 2.44vw, 37px)/1 var(--heading, "Bugle Bebas", "Arial Narrow", sans-serif);
      font-synthesis: none;
      letter-spacing: 0;
      text-transform: uppercase;
      min-height: max(44px, 4.15vw);
      padding: .55vw 1vw;
      margin-top: 8px;
      border: 0;
      border-radius: 0;
      align-items: center;
    }
    button[type="submit"][data-testid="btn-form-submit"]:focus-visible {
      outline: 3px solid #ffdb00;
      outline-offset: 4px;
    }
    button[type="submit"][data-testid="btn-form-submit"] :is(span, div) {
      font: inherit !important;
    }
    @media (max-width: 800px) {
      button[type="submit"][data-testid="btn-form-submit"] { padding: 9px 12px; }
    }
  `;

  function styleHost(host) {
    if (!host.isConnected) return;
    const root = host.shadowRoot;
    if (!root) {
      if (pendingHosts.has(host)) return;
      pendingHosts.add(host);
      customElements.whenDefined(hostSelector).then(() => {
        // The app may attach its shadow root asynchronously after upgrade.
        let retries = 40;
        const waitForRoot = () => {
          if (!host.isConnected) return;
          if (host.shadowRoot) styleHost(host);
          else if (retries-- > 0) setTimeout(waitForRoot, 250);
        };
        waitForRoot();
      });
      return;
    }

    const ensureStyle = () => {
      if (root.querySelector(styleSelector)) return;
      const style = document.createElement('style');
      style.setAttribute('data-bugle-news-style', '');
      style.textContent = formCSS;
      root.appendChild(style);
    };
    ensureStyle();
    if (!styledRoots.has(root)) {
      styledRoots.add(root);
      // Restore the style if the app replaces its rendered content.
      new MutationObserver(ensureStyle).observe(root, { childList: true });
    }
  }

  function initialize(scope = document) {
    const wrappers = [...scope.querySelectorAll(wrapperSelector)];
    if (scope.matches?.(wrapperSelector)) wrappers.push(scope);
    wrappers.forEach(wrapper => {
      if (watchedWrappers.has(wrapper)) return;
      watchedWrappers.add(wrapper);
      const scan = () => wrapper.querySelectorAll(hostSelector).forEach(styleHost);
      new MutationObserver(scan).observe(wrapper, { childList: true, subtree: true });
      scan();
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initialize(), { once: true });
  } else initialize();
  document.addEventListener('shopify:section:load', event => initialize(event.target));
})();
