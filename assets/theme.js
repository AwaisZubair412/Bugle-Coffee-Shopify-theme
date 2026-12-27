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

// Shopify Forms owns the submit button inside an open shadow root. Apply only
// visual styles there; Shopify still handles consent, validation and submission.
(() => {
  const wrapperSelector = '.news-shopify-forms';
  const hostSelector = 'shopify-forms-embed';
  const styledRoots = new WeakSet();
  const watchedWrappers = new WeakSet();
  const pendingHosts = new WeakSet();
  const styleSelector = 'style[data-bugle-news-submit]';
  const buttonCSS = `
    button[type="submit"][data-testid="btn-form-submit"] {
      background: var(--yellow, linear-gradient(105deg, #ffeb00 0%, #f79316 50%, #ffed00 100%));
      color: #171411;
      font: 700 clamp(20px, 2.44vw, 37px)/1 var(--heading, "Bugle Bebas", "Arial Narrow", sans-serif);
      font-synthesis: none;
      letter-spacing: 0;
      text-transform: uppercase;
      min-height: max(44px, 4.15vw);
      padding: .55vw 1vw;
      border: 0;
      border-radius: 0;
      align-items: center;
    }
    button[type="submit"][data-testid="btn-form-submit"]:focus-visible {
      outline: 3px solid #ffdb00;
      outline-offset: 4px;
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
      style.setAttribute('data-bugle-news-submit', '');
      style.textContent = buttonCSS;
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
