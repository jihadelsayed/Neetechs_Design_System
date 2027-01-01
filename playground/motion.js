import * as ui from '/dist/index.js';

const root = document.documentElement;
const bind = (id, apply) => document.getElementById(id).addEventListener('change', (e) => apply(e.target.value));
bind('ctl-theme', (v) => root.setAttribute('data-nt-theme', v));
bind('ctl-accent', (v) => root.setAttribute('data-nt-accent', v));
bind('ctl-dir', (v) => { root.dir = v; });
bind('ctl-motion', (v) => root.setAttribute('data-nt-motion', v));

const wait = (ms, signal) => new Promise((resolve, reject) => {
  const t = setTimeout(resolve, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); reject(new Error('aborted')); });
});

const PLATFORMS = (web, qml, py, swift, kotlin) => ({ Web: web, 'Qt/QML': qml, 'Python/PySide6': py, SwiftUI: swift, Compose: kotlin });

const patterns = [
  {
    id: 'tap', name: 'Tap feedback', purpose: 'Feedback',
    doc: 'A 0.97 press dip in 120 ms confirms the control heard the input. Opt-in; never on high-frequency keyboard flows.',
    html: '<button class="nt-button nt-button--secondary nt-tap">Press me</button>',
    source: '<button class="nt-button nt-tap">Press me</button>',
    platforms: PLATFORMS('tested', 'NButton.tapFeedback (tested)', 'N/A (style owns press)', 'planned', 'planned'),
  },
  {
    id: 'squash', name: 'Toggle squash and stretch', purpose: 'Feedback',
    doc: 'The switch thumb stretches while pressed and settles on release. State is still shown by position and fill.',
    html: '<label class="nt-switch nt-switch--squash"><input class="nt-switch__input" type="checkbox" role="switch"><span class="nt-switch__track"><span class="nt-switch__thumb"></span></span><span class="nt-switch__body"><span class="nt-switch__label">Notifications</span></span></label>',
    source: '<label class="nt-switch nt-switch--squash">…</label>',
    platforms: PLATFORMS('CSS (no browser test)', 'NSwitch.squash (tested)', 'N/A', 'planned', 'planned'),
  },
  {
    id: 'hold', name: 'Hold to confirm', purpose: 'Preventing a mistake',
    doc: 'Linear fill while held, instant snap-back on release or leaving the button. A click, Enter or screen-reader press only asks the app to show its own confirmation; this never replaces authentication.',
    html: '<button class="nt-button nt-button--danger nt-hold"><span class="nt-hold__fill"></span>Hold to delete</button><span class="mg-status" role="status"></span>',
    source: "ntCreateHoldToConfirm({ element, duration: 1200,\n  onConfirm, onCancel, onAlternate /* explicit confirm dialog */ });",
    platforms: PLATFORMS('tested', 'NHoldButton (tested)', 'HoldToConfirmButton (tested)', 'planned', 'planned'),
    mount(demo) {
      const status = demo.querySelector('.mg-status');
      const c = ui.ntCreateHoldToConfirm({
        element: demo.querySelector('.nt-hold'), duration: 1200,
        onConfirm: () => { status.textContent = 'Confirmed by holding'; },
        onCancel: () => { status.textContent = 'Cancelled'; },
        onAlternate: () => { status.textContent = 'Asked for explicit confirmation (no hold)'; },
      });
      return () => c.destroy();
    },
  },
  {
    id: 'action', name: 'Button to progress', purpose: 'State indication',
    doc: 'Pending shows real progress (or an indeterminate bar); success and failure appear only after the operation settles. Cancel aborts it.',
    html: '<button class="nt-button nt-button--primary nt-action"><span class="nt-action__bar"></span>Save</button><button class="nt-button nt-button--ghost" data-act="cancel">Cancel</button><button class="nt-button nt-button--ghost" data-act="fail">Save (will fail)</button><span class="mg-status" role="status"></span>',
    source: "const action = ntCreateActionButton({ element });\nawait action.run(async ({ progress, signal }) => { /* real work */ });",
    platforms: PLATFORMS('tested', 'NProgressButton.outcome (tested)', 'ActionButton (tested)', 'planned', 'planned'),
    mount(demo) {
      const status = demo.querySelector('.mg-status');
      const c = ui.ntCreateActionButton({ element: demo.querySelector('.nt-action'), onStateChange: (s) => { status.textContent = s; } });
      const job = (fail) => c.run(async ({ progress, signal }) => {
        for (let i = 1; i <= 5; i += 1) { await wait(350, signal); progress(i / 5); }
        if (fail) throw new Error('Server refused');
      });
      const main = demo.querySelector('.nt-action');
      main.addEventListener('click', () => job(false));
      demo.querySelector('[data-act=fail]').addEventListener('click', () => job(true));
      demo.querySelector('[data-act=cancel]').addEventListener('click', () => c.cancel());
      return () => c.destroy();
    },
  },
  {
    id: 'origin', name: 'Origin-aware popover', purpose: 'Spatial consistency',
    doc: 'The popover grows from the button that opened it; it exits faster than it enters and is unreachable while closed. Modals stay centred.',
    html: '<button class="nt-button nt-button--secondary" aria-expanded="false" aria-controls="mg-pop">Open popover</button><div id="mg-pop" class="nt-card nt-card--padded nt-origin" style="position:relative;inline-size:14rem">Grows from its trigger.</div>',
    source: "ntSetOverlayOrigin(overlay, trigger);\noverlay.dataset.state = 'open';",
    platforms: PLATFORMS('CSS + helper (tested)', 'gap', 'gap', 'planned', 'planned'),
    mount(demo) {
      const trigger = demo.querySelector('button'); const pop = demo.querySelector('.nt-origin');
      const toggle = () => {
        const open = pop.dataset.state !== 'open';
        if (open) ui.ntSetOverlayOrigin(pop, trigger);
        pop.dataset.state = open ? 'open' : 'closed';
        trigger.setAttribute('aria-expanded', String(open));
      };
      trigger.addEventListener('click', toggle);
      return () => trigger.removeEventListener('click', toggle);
    },
  },
  {
    id: 'search', name: 'Search expand and collapse', purpose: 'Spatial consistency',
    doc: 'The field opens out of its button and takes focus. Escape clears text first, then collapses and returns focus; an empty field collapses on blur.',
    html: '<div class="nt-search-expand"><button class="nt-button nt-button--ghost" aria-label="Search">Search</button><div class="nt-search-expand__field"><input class="nt-input" aria-label="Search query" placeholder="Search"></div></div>',
    source: 'ntCreateSearchExpand({ container, input, trigger });',
    platforms: PLATFORMS('tested', 'NSearchExpand (tested)', 'SearchExpand (tested)', 'planned', 'planned'),
    mount(demo) {
      const c = demo.querySelector('.nt-search-expand');
      const ctl = ui.ntCreateSearchExpand({ container: c, input: c.querySelector('input'), trigger: c.querySelector('button') });
      return () => ctl.destroy();
    },
  },
  {
    id: 'pill', name: 'Pill glide (segmented control)', purpose: 'Spatial consistency',
    doc: 'The selection pill travels between options; measured once, animated by CSS transform, so rapid changes retarget from the current position.',
    html: '<div class="nt-segmented-control nt-segmented-control--sliding" role="radiogroup" aria-label="Density"><label class="nt-segmented-control__item"><input class="nt-segmented-control__input" type="radio" name="mg-d" value="compact"><span class="nt-segmented-control__label">Compact</span></label><label class="nt-segmented-control__item"><input class="nt-segmented-control__input" type="radio" name="mg-d" value="comfortable" checked><span class="nt-segmented-control__label">Comfortable</span></label><label class="nt-segmented-control__item"><input class="nt-segmented-control__input" type="radio" name="mg-d" value="spacious"><span class="nt-segmented-control__label">Spacious</span></label></div>',
    source: 'ntCreateSelectionIndicator({ container });',
    platforms: PLATFORMS('pre-existing', 'gap', 'gap', 'planned', 'planned'),
    mount(demo) { const c = ui.ntCreateSelectionIndicator({ container: demo.querySelector('.nt-segmented-control') }); return () => c.destroy(); },
  },
  {
    id: 'handoff', name: 'Skeleton to content handoff', purpose: 'Preventing a jarring change',
    doc: 'Skeleton and content share one grid cell so nothing reflows; the skeleton leaves the tab order and the accessibility tree once the data is really there.',
    html: '<div class="nt-handoff" data-nt-loaded="false" style="min-inline-size:14rem"><div class="nt-handoff__skeleton" aria-hidden="true"><div class="nt-skeleton nt-skeleton--text"></div></div><div class="nt-handoff__content">Invoice #1042 — paid</div></div><button class="nt-button nt-button--secondary">Load</button>',
    source: 'ntHandoffSkeleton(container, true); // only after the data arrived',
    platforms: PLATFORMS('tested', 'NSkeletonHandoff (tested)', 'SkeletonHandoff (tested)', 'planned', 'planned'),
    mount(demo) {
      const box = demo.querySelector('.nt-handoff'); const btn = demo.querySelector('button');
      const click = async () => { ui.ntHandoffSkeleton(box, false); await wait(900); ui.ntHandoffSkeleton(box, true); };
      btn.addEventListener('click', click);
      return () => btn.removeEventListener('click', click);
    },
  },
  {
    id: 'heart', name: 'Liquid heart favourite', purpose: 'Delight (rare)',
    doc: 'A soft pop plays only when the item becomes a favourite. Reflect the saved state: toggle aria-pressed after the save succeeds.',
    html: '<button class="nt-button nt-button--ghost nt-heart" aria-pressed="false" aria-label="Favourite">♥ Favourite</button>',
    source: "btn.setAttribute('aria-pressed', String(saved)); // after the request resolves",
    platforms: PLATFORMS('CSS (no browser test)', 'NFavoriteButton (tested)', 'FavoriteButton (tested)', 'planned', 'planned'),
    mount(demo) {
      const b = demo.querySelector('.nt-heart');
      const click = async () => { const next = b.getAttribute('aria-pressed') !== 'true'; await wait(250); b.setAttribute('aria-pressed', String(next)); };
      b.addEventListener('click', click);
      return () => b.removeEventListener('click', click);
    },
  },
  {
    id: 'magnetic', name: 'Magnetic button and velocity tilt', purpose: 'Delight (opt-in)',
    doc: 'Decorative and bounded. Only with a fine pointer and full motion; inert on touch and under reduced motion. Never on credential or consent controls.',
    html: '<button class="nt-button nt-button--secondary nt-magnetic">Magnetic</button><div class="nt-card nt-card--padded nt-tilt" style="inline-size:10rem">Tilt card</div><span class="mg-status"></span>',
    source: 'ntCreateMagnetic({ element, strength: 0.25 }); ntCreateTilt({ element, maxDegrees: 6 });',
    platforms: PLATFORMS('tested (inert cases)', 'N/A (desktop: low value)', 'N/A', 'N/A on touch', 'N/A on touch'),
    mount(demo) {
      const m = ui.ntCreateMagnetic({ element: demo.querySelector('.nt-magnetic') });
      const t = ui.ntCreateTilt({ element: demo.querySelector('.nt-tilt') });
      demo.querySelector('.mg-status').textContent = m.active ? 'active (fine pointer, full motion)' : 'inert (touch or reduced motion)';
      return () => { m.destroy(); t.destroy(); };
    },
  },
];

const host = document.getElementById('patterns');
const disposers = [];
for (const p of patterns) {
  const card = document.createElement('section');
  card.className = 'mg-card';
  card.id = `pattern-${p.id}`;
  card.setAttribute('aria-labelledby', `h-${p.id}`);
  const rows = Object.entries(p.platforms).map(([k, v]) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join('');
  card.innerHTML = `<h2 id="h-${p.id}"></h2><p></p><div class="mg-demo" data-demo>${p.html}</div>
    <pre><code></code></pre>
    <table class="mg-table"><caption class="nt-visually-hidden"></caption><thead><tr><th scope="col">Platform</th><th scope="col">Status</th></tr></thead><tbody>${rows}</tbody></table>`;
  card.querySelector('h2').textContent = `${p.name} — ${p.purpose}`;
  card.querySelector('p').textContent = p.doc;
  card.querySelector('code').textContent = p.source;
  card.querySelector('caption').textContent = `${p.name} platform support`;
  host.append(card);
  if (p.mount) disposers.push(p.mount(card.querySelector('[data-demo]')));
}
window.motionGallery = { count: patterns.length, dispose: () => disposers.forEach((d) => d()) };
