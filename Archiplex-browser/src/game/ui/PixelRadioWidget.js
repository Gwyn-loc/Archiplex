// Embedded expandable Pixel Radio widget sitting at the bottom-left of the screen
// (above the construction catalog dock). Expands upward when clicked and stays
// mounted when minimized so music keeps playing smoothly.

import audioManager from '../systems/AudioManager.js';

export default class PixelRadioWidget {
    constructor() {
        this.expanded = false;
        this.loaded = false;
        this.rootEl = null;
        this.drawerEl = null;
        this.iframeEl = null;
        this.btnEl = null;
        this.init();
    }

    init() {
        if (typeof document === 'undefined' || document.getElementById('archiplex-pixel-radio')) {
            return;
        }

        const root = document.createElement('div');
        root.id = 'archiplex-pixel-radio';
        root.style.cssText = [
            'position: fixed',
            'bottom: 142px',
            'left: 14px',
            'z-index: 10020',
            'display: flex',
            'flex-direction: column-reverse',
            'align-items: flex-start',
            'font-family: ui-monospace, Consolas, monospace',
            'user-select: none',
            'pointer-events: auto'
        ].join(';');

        ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'wheel', 'click', 'contextmenu'].forEach(evt => {
            root.addEventListener(evt, e => e.stopPropagation());
        });

        // Compact bottom-left preview pill
        const pill = document.createElement('button');
        pill.style.cssText = [
            'display: flex',
            'align-items: center',
            'gap: 8px',
            'padding: 6px 12px',
            'background: linear-gradient(180deg, #1b1e28 0%, #0d0f15 100%)',
            'border: 1.5px solid #63d848',
            'border-radius: 6px',
            'color: #a8ff78',
            'font-family: ui-monospace, Consolas, monospace',
            'font-size: 10px',
            'font-weight: bold',
            'letter-spacing: 1px',
            'cursor: pointer',
            'box-shadow: 0 2px 10px rgba(0,0,0,0.5), 0 0 8px rgba(120,255,70,0.22)'
        ].join(';');

        const led = document.createElement('span');
        led.style.cssText = 'width:8px;height:8px;border-radius:50%;background:#9cff45;box-shadow:0 0 7px #9cff45;display:inline-block;';

        const txt = document.createElement('span');
        txt.dataset.role = 'label';
        txt.textContent = 'PIXEL RADIO ▴';

        pill.appendChild(led);
        pill.appendChild(txt);
        pill.onclick = () => this.toggle();

        // Persistent drawer expanding upward holding the live playable radio HTML
        const drawer = document.createElement('div');
        drawer.style.cssText = [
            'margin-bottom: 8px',
            'width: min(680px, 92vw)',
            'height: min(460px, calc(100vh - 210px))',
            'background: #07080c',
            'border: 2px solid #63d848',
            'border-radius: 8px',
            'box-shadow: 0 12px 36px rgba(0,0,0,0.8)',
            'overflow: hidden',
            'position: relative',
            'display: none'
        ].join(';');

        const bar = document.createElement('div');
        bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:5px 10px;background:#11131a;border-bottom:1px solid #2b3329;font-size:10px;color:#9cff45;';
        bar.innerHTML = '<span>PIXEL RADIO — 7 SONGS (CLICK POWER TO START)</span>';

        const hideBtn = document.createElement('button');
        hideBtn.textContent = 'MINIMIZE ▾';
        hideBtn.style.cssText = 'background:#222820;color:#b8ff85;border:1px solid #598a45;border-radius:3px;padding:2px 8px;font-family:inherit;font-size:9.5px;font-weight:bold;cursor:pointer;';
        hideBtn.onclick = () => this.toggle(false);
        bar.appendChild(hideBtn);

        const iframe = document.createElement('iframe');
        iframe.title = 'Pixel Radio Interactive';
        iframe.style.cssText = 'width:100%;height:calc(100% - 28px);border:0;background:#07080c;display:block;';
        iframe.allow = 'autoplay';

        drawer.appendChild(bar);
        drawer.appendChild(iframe);
        root.appendChild(pill);
        root.appendChild(drawer);
        document.body.appendChild(root);

        this.rootEl = root;
        this.btnEl = pill;
        this.drawerEl = drawer;
        this.iframeEl = iframe;
    }

    toggle(forceState) {
        this.expanded = typeof forceState === 'boolean' ? forceState : !this.expanded;
        if (!this.drawerEl || !this.btnEl) return;

        const txt = this.btnEl.querySelector('[data-role="label"]');

        if (this.expanded) {
            if (!this.loaded && this.iframeEl) {
                this.iframeEl.src = '/pixel_radio_with_seven_songs.html';
                this.loaded = true;
            }
            if (!audioManager.musicMuted) {
                audioManager.toggleMusicMute();
            }
            this.drawerEl.style.display = 'block';
            if (txt) txt.textContent = 'PIXEL RADIO ▾';
        } else {
            this.drawerEl.style.display = 'none';
            if (txt) txt.textContent = 'PIXEL RADIO ▴';
        }
    }

    destroy() {
        if (this.rootEl && this.rootEl.parentNode) {
            this.rootEl.parentNode.removeChild(this.rootEl);
        }
        this.rootEl = null;
        this.drawerEl = null;
        this.iframeEl = null;
        this.btnEl = null;
    }
}
