// Ported from og files/NavigationManager.cs and og files/EquipmentDetails.cs
// Provides an interactive Catalogue & Equipment Details overlay inside the game:
// - Catalogue view: search by name, filter across all 6 categories (41 entries)
// - Details view: large sprite, category badge, full description, attached Behavior & AI effect,
//   "Equip & Place" button, Back (preserves filter/search), and Home (resets to all 41 entries).

import {
    EQUIPMENT_CATEGORIES,
    BEHAVIOR_INFO,
    getCategoryDisplayName,
    searchEquipmentByName
} from '../systems/EquipmentCatalogue.js';
import audioManager from '../systems/AudioManager.js';

export default class EquipmentDetailsPanel {
    constructor(onEquipCallback) {
        this.onEquip = onEquipCallback || (() => {});
        this.isOpen = false;
        this.view = 'catalogue'; // 'catalogue' | 'details'
        this.selectedCategory = 'ALL';
        this.searchQuery = '';
        this.selectedEquipment = null;
        this.destroyed = false;

        this.triggerEl = null;
        this.modalEl = null;

        this.createTriggerButton();
    }

    createTriggerButton() {
        this.destroyUI();

        const btn = document.createElement('button');
        btn.id = 'archiplex-catalogue-btn';
        btn.textContent = 'EQUIPMENT INFO (41)';
        btn.style.cssText = [
            'position: fixed',
            'top: 78px',
            'right: 14px',
            'z-index: 9996',
            'background: #1f333a',
            'color: #d8f3ff',
            'border: 1px solid #639eb5',
            'padding: 5px 10px',
            'font-family: monospace',
            'font-size: 10px',
            'font-weight: bold',
            'cursor: pointer',
            'border-radius: 3px',
            'user-select: none'
        ].join(';');

        ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'wheel', 'click'].forEach(evt => {
            btn.addEventListener(evt, e => e.stopPropagation());
        });

        btn.onclick = () => {
            audioManager.playSfx('click', 0.5);
            this.toggle();
        };

        this.triggerEl = btn;
        document.body.appendChild(btn);
    }

    toggle() {
        this.isOpen = !this.isOpen;
        if (this.isOpen) {
            this.showCatalogueView();
        } else {
            this.closeModal();
        }
    }

    // NavigationManager API
    navigateHome() {
        this.selectedCategory = 'ALL';
        this.searchQuery = '';
        this.showCatalogueView();
    }

    navigateBack() {
        this.showCatalogueView();
    }

    showCatalogueView() {
        this.view = 'catalogue';
        this.isOpen = true;
        this.renderModal();
    }

    showDetailsView(equipment) {
        if (!equipment) return;
        this.selectedEquipment = equipment;
        this.view = 'details';
        this.isOpen = true;
        this.renderModal();
    }

    closeModal() {
        this.isOpen = false;
        if (this.modalEl && this.modalEl.parentNode) {
            this.modalEl.parentNode.removeChild(this.modalEl);
        }
        this.modalEl = null;
    }

    renderModal() {
        if (this.destroyed) return;
        if (!this.modalEl) {
            const backdrop = document.createElement('div');
            backdrop.id = 'archiplex-catalogue-modal';
            backdrop.style.cssText = [
                'position: fixed',
                'inset: 0',
                'z-index: 10050',
                'background: rgba(8, 14, 18, 0.72)',
                'display: flex',
                'align-items: center',
                'justify-content: center',
                'padding: 20px',
                'font-family: monospace',
                'color: #eaf4ee'
            ].join(';');

            ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'wheel', 'click'].forEach(evt => {
                backdrop.addEventListener(evt, e => e.stopPropagation());
            });

            backdrop.onclick = e => {
                if (e.target === backdrop) {
                    audioManager.playSfx('click_return', 0.45);
                    this.closeModal();
                }
            };

            this.modalEl = backdrop;
            document.body.appendChild(backdrop);
        }

        const box = document.createElement('div');
        box.style.cssText = [
            'width: min(820px, 95vw)',
            'max-height: min(620px, 88vh)',
            'display: flex',
            'flex-direction: column',
            'background: #142024',
            'border: 2px solid #5e9478',
            'border-radius: 6px',
            'box-shadow: 0 12px 36px rgba(0,0,0,0.65)',
            'overflow: hidden'
        ].join(';');

        // Header bar
        const header = document.createElement('div');
        header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:#1c2d33;border-bottom:1px solid #416258;';

        const title = document.createElement('div');
        title.textContent = this.view === 'details'
            ? 'EQUIPMENT DETAILS'
            : 'ROAD & DRAINAGE EQUIPMENT CATALOGUE (41)';
        title.style.cssText = 'font-weight:bold;font-size:13px;letter-spacing:1px;color:#9de0b3;';
        header.appendChild(title);

        const navBtns = document.createElement('div');
        navBtns.style.cssText = 'display:flex;gap:6px;';

        const mkHeadBtn = (label, onClick, bg = '#2b4249') => {
            const b = document.createElement('button');
            b.textContent = label;
            b.style.cssText = `background:${bg};color:#fff;border:1px solid #638b7d;border-radius:3px;padding:4px 10px;font-family:monospace;font-size:10px;font-weight:bold;cursor:pointer;`;
            b.onclick = onClick;
            return b;
        };

        if (this.view === 'details') {
            navBtns.appendChild(mkHeadBtn('‹ BACK', () => {
                audioManager.playSfx('click_return', 0.45);
                this.navigateBack();
            }));
        }
        navBtns.appendChild(mkHeadBtn('HOME', () => {
            audioManager.playSfx('click', 0.45);
            this.navigateHome();
        }));
        navBtns.appendChild(mkHeadBtn('CLOSE ×', () => {
            audioManager.playSfx('click_return', 0.45);
            this.closeModal();
        }, '#6b2c35'));

        header.appendChild(navBtns);
        box.appendChild(header);

        if (this.view === 'details' && this.selectedEquipment) {
            box.appendChild(this.buildDetailsContent(this.selectedEquipment));
        } else {
            box.appendChild(this.buildCatalogueContent());
        }

        this.modalEl.innerHTML = '';
        this.modalEl.appendChild(box);
    }

    buildCatalogueContent() {
        const wrap = document.createElement('div');
        wrap.style.cssText = 'display:flex;flex-direction:column;flex:1;min-height:0;padding:12px 14px;gap:10px;';

        // Search & category filter row
        const controls = document.createElement('div');
        controls.style.cssText = 'display:flex;flex-direction:column;gap:8px;';

        const searchInput = document.createElement('input');
        searchInput.type = 'text';
        searchInput.placeholder = 'Search equipment by name, description, or behavior...';
        searchInput.value = this.searchQuery;
        searchInput.style.cssText = 'width:100%;box-sizing:border-box;padding:7px 10px;background:#0e171a;border:1px solid #4c7560;border-radius:4px;color:#fff;font-family:monospace;font-size:11px;outline:none;';

        const catRow = document.createElement('div');
        catRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;';

        const categories = [
            { id: 'ALL', label: 'All (41)' },
            { id: EQUIPMENT_CATEGORIES.RoadSigns, label: 'Road Signs' },
            { id: EQUIPMENT_CATEGORIES.TrafficManagementEquipment, label: 'Traffic Mgmt' },
            { id: EQUIPMENT_CATEGORIES.RoadSurfaceEquipmentAndMarkings, label: 'Road Surface' },
            { id: EQUIPMENT_CATEGORIES.DrainageEquipment, label: 'Drainage' },
            { id: EQUIPMENT_CATEGORIES.UndergroundSewerInfrastructure, label: 'Sewer' },
            { id: EQUIPMENT_CATEGORIES.GeneralWorkers, label: 'Workers' }
        ];

        for (const cat of categories) {
            const active = this.selectedCategory === cat.id;
            const cb = document.createElement('button');
            cb.textContent = cat.label;
            cb.style.cssText = `padding:4px 9px;font-family:monospace;font-size:10px;font-weight:bold;border-radius:3px;cursor:pointer;background:${active ? '#46805a' : '#223238'};color:#fff;border:1px solid ${active ? '#9de0b3' : '#415b63'};`;
            cb.onclick = () => {
                audioManager.playSfx('click', 0.4);
                this.selectedCategory = cat.id;
                this.renderModal();
            };
            catRow.appendChild(cb);
        }

        const grid = document.createElement('div');
        grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(145px,1fr));gap:8px;overflow-y:auto;padding-right:4px;flex:1;min-height:0;';

        const populateGrid = () => {
            grid.innerHTML = '';
            const items = searchEquipmentByName(this.searchQuery, this.selectedCategory);
            if (items.length === 0) {
                const empty = document.createElement('div');
                empty.textContent = 'No matching equipment found.';
                empty.style.cssText = 'grid-column:1/-1;text-align:center;color:#8fa69b;padding:24px;';
                grid.appendChild(empty);
                return;
            }
            for (const item of items) {
                const card = document.createElement('button');
                card.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 8px;background:#1c2c31;border:1px solid #3f5d5a;border-radius:5px;color:#fff;font-family:monospace;cursor:pointer;text-align:center;';
                card.onmouseenter = () => { card.style.borderColor = '#8ce0aa'; card.style.background = '#23383e'; };
                card.onmouseleave = () => { card.style.borderColor = '#3f5d5a'; card.style.background = '#1c2c31'; };

                const img = document.createElement('img');
                img.src = item.image;
                img.alt = item.equipmentName;
                img.style.cssText = 'width:48px;height:48px;object-fit:contain;image-rendering:pixelated;pointer-events:none;';
                card.appendChild(img);

                const name = document.createElement('div');
                name.textContent = item.equipmentName;
                name.style.cssText = 'font-size:10px;font-weight:bold;line-height:1.25;color:#eefaf2;';
                card.appendChild(name);

                const badge = document.createElement('div');
                badge.textContent = getCategoryDisplayName(item.category);
                badge.style.cssText = 'font-size:8.5px;color:#93c5b2;background:#122024;padding:2px 5px;border-radius:3px;';
                card.appendChild(badge);

                card.onclick = () => {
                    audioManager.playSfx('click', 0.45);
                    this.showDetailsView(item);
                };
                grid.appendChild(card);
            }
        };

        searchInput.oninput = () => {
            this.searchQuery = searchInput.value;
            populateGrid();
        };

        controls.appendChild(searchInput);
        controls.appendChild(catRow);
        wrap.appendChild(controls);
        wrap.appendChild(grid);
        populateGrid();

        // Keep focus smooth without losing cursor
        setTimeout(() => {
            if (this.view === 'catalogue' && this.searchQuery) {
                searchInput.focus();
                searchInput.setSelectionRange(this.searchQuery.length, this.searchQuery.length);
            }
        }, 0);

        return wrap;
    }

    buildDetailsContent(equipment) {
        const wrap = document.createElement('div');
        wrap.style.cssText = 'display:flex;gap:18px;padding:18px;align-items:flex-start;flex-wrap:wrap;overflow-y:auto;';

        const imgBox = document.createElement('div');
        imgBox.style.cssText = 'width:190px;height:190px;flex-shrink:0;background:#0f191d;border:1px solid #4c7560;border-radius:6px;display:flex;align-items:center;justify-content:center;padding:14px;';
        const img = document.createElement('img');
        img.src = equipment.image;
        img.alt = equipment.equipmentName;
        img.style.cssText = 'max-width:100%;max-height:100%;object-fit:contain;image-rendering:pixelated;';
        imgBox.appendChild(img);
        wrap.appendChild(imgBox);

        const info = document.createElement('div');
        info.style.cssText = 'flex:1;min-width:240px;display:flex;flex-direction:column;gap:10px;';

        const name = document.createElement('div');
        name.textContent = equipment.equipmentName;
        name.style.cssText = 'font-size:18px;font-weight:bold;color:#ffffff;';
        info.appendChild(name);

        const badge = document.createElement('span');
        badge.textContent = getCategoryDisplayName(equipment.category);
        badge.style.cssText = 'align-self:flex-start;background:#2b5442;border:1px solid #79c496;color:#c9f7da;padding:3px 9px;border-radius:12px;font-size:10px;font-weight:bold;';
        info.appendChild(badge);

        const desc = document.createElement('div');
        desc.textContent = equipment.description;
        desc.style.cssText = 'font-size:12px;line-height:1.55;color:#d6e6de;';
        info.appendChild(desc);

        const beh = BEHAVIOR_INFO[equipment.behavior];
        const behCard = document.createElement('div');
        behCard.style.cssText = 'background:#101c20;border:1px solid #3f6370;border-radius:5px;padding:10px;font-size:11px;line-height:1.45;';
        behCard.innerHTML = `
            <div style="color:#78d5f5;font-weight:bold;margin-bottom:4px;">ATTACHED BEHAVIOR: ${equipment.behavior}</div>
            <div style="color:#cfe6dc;margin-bottom:4px;">${beh ? beh.summary : ''}</div>
            <div style="color:#a7f3be;"><b>Runtime Effect:</b> ${equipment.effectSummary}</div>
        `;
        info.appendChild(behCard);

        const equipBtn = document.createElement('button');
        equipBtn.textContent = 'EQUIP & PLACE ON MAP';
        equipBtn.style.cssText = 'align-self:flex-start;margin-top:4px;padding:9px 18px;background:#3a7d56;color:#fff;border:2px solid #8ce0aa;border-radius:4px;font-family:monospace;font-size:12px;font-weight:bold;cursor:pointer;';
        equipBtn.onclick = () => {
            audioManager.playSfx('click', 0.6);
            this.onEquip(equipment.catalogId);
            this.closeModal();
        };
        info.appendChild(equipBtn);

        wrap.appendChild(info);
        return wrap;
    }

    destroyUI() {
        this.closeModal();
        if (this.triggerEl && this.triggerEl.parentNode) {
            this.triggerEl.parentNode.removeChild(this.triggerEl);
        }
        this.triggerEl = null;
    }

    destroy() {
        this.destroyed = true;
        this.destroyUI();
        this.onEquip = () => {};
    }
}
