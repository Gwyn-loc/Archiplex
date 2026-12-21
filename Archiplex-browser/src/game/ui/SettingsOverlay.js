// Standalone Settings gear icon (top-right of screen) + Audio Settings popup
// Controls SFX volume ("SOUNDS") and background music volume ("MUSIC") independently,
// usable from the main menu, level select, and inside any simulation.

import audioManager from '../systems/AudioManager.js';

export default class SettingsOverlay {
    constructor() {
        this.isOpen = false;
        this.gearBtn = null;
        this.modalEl = null;
        this.init();
    }

    init() {
        if (typeof document === 'undefined' || document.getElementById('archiplex-settings-gear')) {
            return;
        }

        const btn = document.createElement('button');
        btn.id = 'archiplex-settings-gear';
        btn.title = 'Settings (Sounds & Music)';
        btn.style.cssText = [
            'position: fixed',
            'top: 6px',
            'right: 10px',
            'z-index: 10030',
            'width: 36px',
            'height: 36px',
            'padding: 2px',
            'background: transparent',
            'border: none',
            'cursor: pointer',
            'user-select: none',
            'transition: transform 0.18s ease, filter 0.15s ease',
            'display: flex',
            'align-items: center',
            'justify-content: center'
        ].join(';');

        const img = document.createElement('img');
        img.src = '/assets/menu/settings-gear.png';
        img.alt = 'Settings';
        img.draggable = false;
        img.style.cssText = 'width:100%;height:100%;object-fit:contain;image-rendering:pixelated;pointer-events:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,0.65));';
        btn.appendChild(img);

        btn.onmouseenter = () => {
            btn.style.transform = 'rotate(28deg) scale(1.08)';
            btn.style.filter = 'brightness(1.15)';
        };
        btn.onmouseleave = () => {
            btn.style.transform = 'rotate(0deg) scale(1)';
            btn.style.filter = 'none';
        };

        ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'wheel', 'click'].forEach(evt => {
            btn.addEventListener(evt, e => e.stopPropagation());
        });

        btn.onclick = () => {
            audioManager.playSfx('click', 0.55);
            this.toggle();
        };

        document.body.appendChild(btn);
        this.gearBtn = btn;
    }

    toggle(forceState) {
        this.isOpen = typeof forceState === 'boolean' ? forceState : !this.isOpen;
        if (this.isOpen) {
            this.openModal();
        } else {
            this.closeModal();
        }
    }

    openModal() {
        this.closeModal();
        this.isOpen = true;

        const backdrop = document.createElement('div');
        backdrop.id = 'archiplex-settings-modal';
        backdrop.style.cssText = [
            'position: fixed',
            'inset: 0',
            'z-index: 10060',
            'background: rgba(8, 12, 16, 0.65)',
            'display: flex',
            'align-items: center',
            'justify-content: center',
            'font-family: ui-monospace, Consolas, monospace',
            'user-select: none'
        ].join(';');

        ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'wheel', 'click'].forEach(evt => {
            backdrop.addEventListener(evt, e => e.stopPropagation());
        });

        backdrop.onclick = e => {
            if (e.target === backdrop) {
                audioManager.playSfx('click_return', 0.5);
                this.closeModal();
            }
        };

        const card = document.createElement('div');
        card.style.cssText = [
            'width: min(380px, 90vw)',
            'background: #6c5f55',
            'border: 4px solid #2b231e',
            'border-radius: 6px',
            'box-shadow: 0 12px 36px rgba(0,0,0,0.7), inset 0 2px 0 #9f8f82',
            'padding: 18px 20px 16px',
            'color: #f6efe9',
            'position: relative'
        ].join(';');

        const titleBar = document.createElement('div');
        titleBar.style.cssText = 'text-align:center;margin-top:-32px;margin-bottom:14px;';
        const titleBadge = document.createElement('span');
        titleBadge.textContent = 'SETTINGS';
        titleBadge.style.cssText = 'display:inline-block;background:#594c42;border:3px solid #241c17;padding:5px 22px;font-size:18px;font-weight:bold;letter-spacing:2px;color:#fff;box-shadow:0 3px 0 #1e1712;';
        titleBar.appendChild(titleBadge);
        card.appendChild(titleBar);

        const mkVolumeRow = (labelText, icon, initialVal, onChange, onRelease) => {
            const box = document.createElement('div');
            box.style.cssText = 'background:#4f443b;border:2px solid #2d251f;border-radius:4px;padding:10px 12px;margin-bottom:10px;';

            const head = document.createElement('div');
            head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:12px;font-weight:bold;letter-spacing:1px;';
            const left = document.createElement('span');
            left.textContent = `${icon} ${labelText}`;
            const pct = document.createElement('span');
            pct.textContent = `${Math.round(initialVal * 100)}%`;
            pct.style.color = '#ffd166';
            head.appendChild(left);
            head.appendChild(pct);

            const sliderWrap = document.createElement('div');
            sliderWrap.style.cssText = 'position:relative;height:18px;display:flex;align-items:center;';

            const track = document.createElement('div');
            track.style.cssText = 'position:relative;width:100%;height:10px;background:#26201b;border:2px solid #1a1511;border-radius:3px;overflow:hidden;';

            const fill = document.createElement('div');
            fill.style.cssText = `height:100%;width:${Math.round(initialVal * 100)}%;background:linear-gradient(90deg,#4ea8de 0%,#f08c2b 100%);`;
            track.appendChild(fill);

            const input = document.createElement('input');
            input.type = 'range';
            input.min = '0';
            input.max = '100';
            input.step = '1';
            input.value = String(Math.round(initialVal * 100));
            input.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;margin:0;';

            input.oninput = () => {
                const p = Number(input.value);
                pct.textContent = `${p}%`;
                fill.style.width = `${p}%`;
                onChange(p / 100);
            };
            input.onchange = () => {
                if (onRelease) onRelease(Number(input.value) / 100);
            };

            sliderWrap.appendChild(track);
            sliderWrap.appendChild(input);

            const scale = document.createElement('div');
            scale.style.cssText = 'display:flex;justify-content:space-between;font-size:9px;color:#cbbdb1;margin-top:3px;';
            scale.innerHTML = '<span>0%</span><span>100%</span>';

            box.appendChild(head);
            box.appendChild(sliderWrap);
            box.appendChild(scale);
            return box;
        };

        card.appendChild(mkVolumeRow(
            'SOUNDS (SFX)',
            '🔊',
            audioManager.sfxVolume,
            val => audioManager.setSfxVolume(val),
            val => { if (val > 0) audioManager.playSfx('click', 0.8); }
        ));

        card.appendChild(mkVolumeRow(
            'MUSIC',
            '♪',
            audioManager.musicMuted ? 0 : audioManager.musicVolume,
            val => audioManager.setMusicVolume(val)
        ));

        const backRow = document.createElement('div');
        backRow.style.cssText = 'display:flex;justify-content:center;margin-top:12px;';
        const backBtn = document.createElement('button');
        backBtn.textContent = 'BACK';
        backBtn.style.cssText = 'background:#594c42;color:#fff;border:3px solid #241c17;padding:7px 30px;font-family:inherit;font-size:13px;font-weight:bold;letter-spacing:2px;cursor:pointer;box-shadow:0 3px 0 #1e1712;';
        backBtn.onclick = () => {
            audioManager.playSfx('click_return', 0.55);
            this.closeModal();
        };
        backRow.appendChild(backBtn);
        card.appendChild(backRow);

        backdrop.appendChild(card);
        document.body.appendChild(backdrop);
        this.modalEl = backdrop;
    }

    closeModal() {
        this.isOpen = false;
        if (this.modalEl && this.modalEl.parentNode) {
            this.modalEl.parentNode.removeChild(this.modalEl);
        }
        this.modalEl = null;
    }
}
