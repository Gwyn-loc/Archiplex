<<<<<<< Updated upstream
=======
// Scrollable HTML/CSS Construction Catalog Dock
// Tabs: ROADS, DRAINAGE, SEWER, MISC, TOOLS
// Supports left-to-right scrolling via mouse wheel, drag/trackpad, and ‹ / › buttons.

import {
    CATALOG_CATEGORIES,
    getCatalogItemsByCategory
} from '../systems/EquipmentRegistry.js';
import { getBehaviorForCatalogId } from '../systems/EquipmentCatalogue.js';
import equipmentSettings from '../systems/EquipmentSettingsManager.js';
import audioManager from '../systems/AudioManager.js';
>>>>>>> Stashed changes

export default class ConstructionToolbar {
    constructor(scene, onSelect, onSimulationToggle, simulatorConfig = null) {
        this.scene = scene;
        this.onSelect = onSelect;
        this.onSimulationToggle = onSimulationToggle;
<<<<<<< Updated upstream

        this.simulatorConfig =
            simulatorConfig || scene.simulatorConfig;

        this.selectedType =
            this.simulatorConfig.defaultConstruction || 'road';

        this.selectedCategory = null;

        this.height = 144;
        this.buttonWidth = 112;
        this.buttonHeight = 58;
        this.buttonGap = 8;

        this.buttons = [];
        this.categoryButtons = [];
        this.simulationButtons = [];

        this.simulationStates = {
            traffic: false,
            water: false
        };

        // --------------------------------------------------
        // CONSTRUCTION CATEGORIES
        // --------------------------------------------------

        this.categories = {
            roads: [
                {
                    type: 'road',
                    label: 'STANDARD',
                    description: 'Asphalt',
                    color: 0x555b5b
                },
                {
                    type: 'pedestrian',
                    label: 'PEDESTRIAN',
                    description: 'Walkway',
                    color: 0x999b91
                },
                {
                    type: 'hump',
                    label: 'SPEED HUMP',
                    description: 'Speed control',
                    color: 0xc5a64b
                }
            ],

            drainage: [
                {
                    type: 'drain',
                    label: 'DRAIN',
                    description: 'Road drainage',
                    color: 0x287da8
                },
                {
                    type: 'catch-basin',
                    label: 'CATCH BASIN',
                    description: 'Water collection',
                    color: 0x28688c
                },
                {
                    type: 'drainage-channel',
                    label: 'CHANNEL',
                    description: 'Surface flow',
                    color: 0x347eaa
                },
                {
                    type: 'storm-pipe',
                    label: 'STORM PIPE',
                    description: 'Underground',
                    color: 0x245c83
                },
                {
                    type: 'outfall',
                    label: 'OUTFALL',
                    description: 'Water discharge',
                    color: 0x1c718d
                }
            ],

            sewer: [
                {
                    type: 'sewer-pipe',
                    label: 'SEWER PIPE',
                    description: 'Main network',
                    color: 0x806044
                },
                {
                    type: 'sewer-branch',
                    label: 'SEWER BRANCH',
                    description: 'Branch line',
                    color: 0x95704e
                },
                {
                    type: 'manhole',
                    label: 'MANHOLE',
                    description: 'Access point',
                    color: 0x695744
                },
                {
                    type: 'inspection-chamber',
                    label: 'INSPECTION',
                    description: 'Inspection point',
                    color: 0x76634c
                },
                {
                    type: 'sewer-outfall',
                    label: 'SEWER OUTFALL',
                    description: 'Sewer discharge',
                    color: 0x594b3d
                }
            ],

            tools: [
                {
                    type: 'remove',
                    label: 'REMOVE',
                    description: 'Demolition',
                    color: 0x9c4545
                }
            ]
        };

        // Only categories containing permitted construction
        // tools are included in the active toolbar.
        this.activeCategories = Object.keys(this.categories)
            .filter(category => {
                return this.categories[category].some(option =>
                    this.isToolAvailable(option.type)
                );
            });

        // Find the category containing the default tool.
        const defaultCategory = this.activeCategories.find(
            category => {
                return this.categories[category].some(
                    option => option.type === this.selectedType
                );
            }
        );

        this.selectedCategory =
            defaultCategory || this.activeCategories[0];

        // --------------------------------------------------
        // MAIN TOOLBAR BACKGROUND
        // --------------------------------------------------

        this.background = scene.add.rectangle(
            0,
            0,
            100,
            this.height,
            0x202a27,
            0.98
        );

        this.background
            .setOrigin(0.5, 0.5)
            .setScrollFactor(0)
            .setDepth(1000);

        // --------------------------------------------------
        // TOOLBAR TITLE
        // --------------------------------------------------

        this.title = scene.add.text(
            0,
            0,
            `${this.simulatorConfig.title.toUpperCase()} | CONSTRUCTION`,
            {
                fontFamily: 'monospace',
                fontSize: '12px',
                color: '#dce8dc',
                fontStyle: 'bold'
            }
        );

        this.title
            .setOrigin(0.5, 0.5)
            .setScrollFactor(0)
            .setDepth(1001);

        // --------------------------------------------------
        // CREATE INTERFACE
        // --------------------------------------------------

        this.createCategoryButtons();
        this.createToolButtons();
        this.createSimulationButtons();

        this.layout();

        this.scene.scale.on(
            'resize',
            this.layout,
            this
        );

        this.scene.events.once('shutdown', () => {
            this.scene.scale.off(
                'resize',
                this.layout,
                this
            );
        });
    }

    // --------------------------------------------------
    // CONFIGURATION HELPERS
    // --------------------------------------------------

    isToolAvailable(type) {
        return this.simulatorConfig.constructionTypes
            .includes(type);
    }

    isSimulationAvailable(type) {
        return this.simulatorConfig.availableSimulations
            .includes(type);
    }

    // --------------------------------------------------
    // CATEGORY BUTTONS
    // --------------------------------------------------

    createCategoryButtons() {
        const labels = {
            roads: 'ROADS',
            drainage: 'DRAINAGE',
            sewer: 'SEWER',
            tools: 'TOOLS'
        };

        for (const category of this.activeCategories) {
            const option = {
                type: category,
                label: labels[category]
            };

            const background = this.scene.add.rectangle(
                0,
                0,
                120,
                24,
                0x35433c
            );

            background
                .setScrollFactor(0)
                .setDepth(1001)
                .setInteractive({
                    useHandCursor: true
                });

            const label = this.scene.add.text(
                0,
                0,
                option.label,
                {
                    fontFamily: 'monospace',
                    fontSize: '10px',
                    color: '#ffffff',
                    fontStyle: 'bold'
                }
            );

            label
                .setOrigin(0.5, 0.5)
                .setScrollFactor(0)
                .setDepth(1002);

            background.on('pointerdown', () => {
                this.selectCategory(option.type);
            });

            background.on('pointerover', () => {
                if (this.selectedCategory !== option.type) {
                    background.setAlpha(0.8);
                }
            });

            background.on('pointerout', () => {
                background.setAlpha(1);
            });

            this.categoryButtons.push({
                ...option,
                background,
                labelObject: label
            });
        }
    }

    // --------------------------------------------------
    // CONSTRUCTION BUTTONS
    // --------------------------------------------------

    createToolButtons() {
        for (const category of this.activeCategories) {
            for (const option of this.categories[category]) {
                if (!this.isToolAvailable(option.type)) {
                    continue;
                }

                const background = this.scene.add.rectangle(
                    0,
                    0,
                    this.buttonWidth,
                    this.buttonHeight,
                    option.color
                );

                background
                    .setScrollFactor(0)
                    .setDepth(1001)
                    .setInteractive({
                        useHandCursor: true
                    });

                const label = this.scene.add.text(
                    0,
                    0,
                    option.label,
                    {
                        fontFamily: 'monospace',
                        fontSize: '9px',
                        color: '#ffffff',
                        fontStyle: 'bold'
                    }
                );

                label
                    .setOrigin(0.5, 0.5)
                    .setScrollFactor(0)
                    .setDepth(1002);

                const description = this.scene.add.text(
                    0,
                    0,
                    option.description,
                    {
                        fontFamily: 'monospace',
                        fontSize: '8px',
                        color: '#e1e1e1'
                    }
                );

                description
                    .setOrigin(0.5, 0.5)
                    .setScrollFactor(0)
                    .setDepth(1002);

                background.on('pointerdown', () => {
                    this.select(option.type);
                });

                background.on('pointerover', () => {
                    if (this.selectedType !== option.type) {
                        background.setAlpha(0.8);
                    }
                });

                background.on('pointerout', () => {
                    background.setAlpha(1);
                });

                this.buttons.push({
                    ...option,
                    category,
                    background,
                    labelObject: label,
                    descriptionObject: description
                });
            }
        }
    }

    // --------------------------------------------------
    // SIMULATION BUTTONS
    // --------------------------------------------------

    createSimulationButtons() {
        const options = [
            {
                type: 'traffic',
                label: 'TRAFFIC: OFF',
                enabledColor: 0x397b55,
                disabledColor: 0x35433c
            },
            {
                type: 'water',
                label: 'WATER: OFF',
                enabledColor: 0x247da5,
                disabledColor: 0x35433c
            }
        ];

        for (const option of options) {
            if (!this.isSimulationAvailable(option.type)) {
                continue;
            }

            const background = this.scene.add.rectangle(
                0,
                0,
                148,
                30,
                option.disabledColor
            );

            background
                .setScrollFactor(0)
                .setDepth(1001)
                .setInteractive({
                    useHandCursor: true
                });

            const label = this.scene.add.text(
                0,
                0,
                option.label,
                {
                    fontFamily: 'monospace',
                    fontSize: '10px',
                    color: '#ffffff',
                    fontStyle: 'bold'
                }
            );

            label
                .setOrigin(0.5, 0.5)
                .setScrollFactor(0)
                .setDepth(1002);

            background.on('pointerdown', () => {
                const enabled =
                    !this.simulationStates[option.type];

                this.simulationStates[option.type] = enabled;

                label.setText(
                    `${option.type.toUpperCase()}: ${
                        enabled ? 'ON' : 'OFF'
                    }`
                );

                background.setFillStyle(
                    enabled
                        ? option.enabledColor
                        : option.disabledColor
                );

                if (this.onSimulationToggle) {
                    this.onSimulationToggle(
                        option.type,
                        enabled
                    );
                }
            });

            background.on('pointerover', () => {
                background.setAlpha(0.85);
            });

            background.on('pointerout', () => {
                background.setAlpha(1);
            });

            this.simulationButtons.push({
                ...option,
                background,
                labelObject: label
            });
        }
    }

    // --------------------------------------------------
    // SIMULATION BUTTON LAYOUT
    // --------------------------------------------------

    layoutSimulationButtons() {
        const width = this.scene.scale.width;

        const buttonWidth = 148;
        const gap = 10;

        const count = this.simulationButtons.length;

        if (count === 0) {
            return;
        }

        const totalWidth =
            buttonWidth * count + gap * (count - 1);

        const startX = Math.max(
            buttonWidth / 2 + 8,
            width - totalWidth / 2 - 16
        );

        const y = 22;

        this.simulationButtons.forEach((button, index) => {
            const x = startX + index * (buttonWidth + gap);

            button.background.setPosition(x, y);
            button.labelObject.setPosition(x, y);
        });
    }

    // --------------------------------------------------
    // CATEGORY SELECTION
    // --------------------------------------------------

    selectCategory(category) {
        if (!this.activeCategories.includes(category)) {
            return;
        }

        this.selectedCategory = category;

        const firstTool = this.buttons.find(
            item => item.category === category
        );

        if (firstTool) {
            this.select(firstTool.type);
        }

        this.updateSelection();
        this.updateLayoutVisibility();
        this.layout();
    }

    // --------------------------------------------------
    // TOOL SELECTION
    // --------------------------------------------------

    select(type) {
        const button = this.buttons.find(
            item => item.type === type
        );

        if (!button) {
            return;
        }

        this.selectedType = type;
        this.selectedCategory = button.category;

        this.updateSelection();
        this.updateLayoutVisibility();
        this.layout();

=======
        this.simulatorConfig = simulatorConfig || scene.simulatorConfig;

        this.height = 132;
        this.selectedType = 'road-straight';
        this.simulationStates = { traffic: false, water: false };

        this.activeCategories = this.computeActiveCategories();
        this.selectedCategory = this.activeCategories[0] || 'roads';

        // Default selection matching simulator mode
        if (this.simulatorConfig.id === 'drainage') {
            this.selectedCategory = 'drainage';
            this.selectedType = 'catch-basin';
        } else {
            this.selectedCategory = 'roads';
            this.selectedType = 'road-straight';
        }

        this.dockEl = null;
        this.topBarEl = null;
        this.scrollStripEl = null;
        this.configPopupEl = null;
        this.lightGlowTimer = null;
        this.destroyed = false;

        this.createDockDOM();
        this.createTopSimButtonsDOM();
    }

    computeActiveCategories() {
        const id = this.simulatorConfig?.id;
        if (id === 'traffic') {
            return ['roads', 'misc', 'tools'];
        }
        if (id === 'drainage') {
            return ['drainage', 'sewer', 'misc', 'tools'];
        }
        return ['roads', 'drainage', 'sewer', 'misc', 'tools'];
    }

    isSimulationAvailable(type) {
        return Boolean(
            this.simulatorConfig?.availableSimulations?.includes(type)
        );
    }

    createDockDOM() {
        this.destroyDockDOM();

        const dock = document.createElement('div');
        dock.id = 'archiplex-construction-dock';
        dock.style.cssText = [
            'position: fixed',
            'left: 0',
            'right: 0',
            'bottom: 0',
            `height: ${this.height}px`,
            'z-index: 9990',
            'background: rgba(18, 29, 25, 0.96)',
            'border-top: 2px solid #4c755e',
            'display: flex',
            'flex-direction: column',
            'padding: 6px 12px 8px',
            'box-sizing: border-box',
            'font-family: monospace',
            'color: #e8f2e9',
            'user-select: none',
            'box-shadow: 0 -4px 16px rgba(0,0,0,0.4)'
        ].join(';');

        // Stop pointer/wheel events from reaching Phaser canvas
        ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'wheel', 'click', 'contextmenu'].forEach(evt => {
            dock.addEventListener(evt, e => e.stopPropagation());
        });

        // Header + Tabs row
        const topRow = document.createElement('div');
        topRow.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:12px;margin-bottom:6px;flex-wrap:nowrap;';

        const title = document.createElement('span');
        title.textContent = `${(this.simulatorConfig.title || 'ARCHIPLEX').toUpperCase()} | CATALOG`;
        title.style.cssText = 'font-size:10px;font-weight:bold;letter-spacing:1px;color:#b8d8c2;white-space:nowrap;';
        topRow.appendChild(title);

        const tabsWrap = document.createElement('div');
        tabsWrap.dataset.role = 'tabs';
        tabsWrap.style.cssText = 'display:flex;gap:6px;';
        topRow.appendChild(tabsWrap);
        dock.appendChild(topRow);

        // Scrollable catalog row with left/right arrows
        const catalogRow = document.createElement('div');
        catalogRow.style.cssText = 'display:flex;align-items:center;gap:6px;flex:1;min-height:0;';

        const mkArrow = (symbol, dir) => {
            const btn = document.createElement('button');
            btn.textContent = symbol;
            btn.style.cssText = [
                'width: 28px',
                'height: 68px',
                'background: #273b33',
                'color: #e8f2e9',
                'border: 1px solid #597b60',
                'border-radius: 4px',
                'font-size: 20px',
                'font-weight: bold',
                'cursor: pointer',
                'flex-shrink: 0',
                'display: flex',
                'align-items: center',
                'justify-content: center'
            ].join(';');
            btn.onclick = () => {
                audioManager.playSfx('click', 0.45);
                if (this.scrollStripEl) {
                    this.scrollStripEl.scrollBy({ left: dir * 280, behavior: 'smooth' });
                }
            };
            return btn;
        };

        const strip = document.createElement('div');
        strip.dataset.role = 'strip';
        strip.style.cssText = [
            'display: flex',
            'align-items: center',
            'gap: 8px',
            'flex: 1',
            'overflow-x: auto',
            'overflow-y: hidden',
            'padding: 4px 2px',
            'scroll-behavior: smooth',
            'scrollbar-color: #597b60 #16231e',
            'scrollbar-width: thin'
        ].join(';');

        // Convert vertical mouse wheel inside the catalog strip into left-right horizontal scrolling
        strip.addEventListener('wheel', e => {
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.preventDefault();
                strip.scrollLeft += e.deltaY;
            }
        }, { passive: false });

        this.scrollStripEl = strip;
        catalogRow.appendChild(mkArrow('‹', -1));
        catalogRow.appendChild(strip);
        catalogRow.appendChild(mkArrow('›', 1));
        dock.appendChild(catalogRow);

        document.body.appendChild(dock);
        this.dockEl = dock;
        this.renderTabs();
        this.renderItems();
    }

    createTopSimButtonsDOM() {
        const bar = document.createElement('div');
        bar.id = 'archiplex-sim-toggles';
        bar.style.cssText = [
            'position: fixed',
            'top: 10px',
            'right: 54px',
            'z-index: 9995',
            'display: flex',
            'gap: 8px',
            'font-family: monospace',
            'user-select: none'
        ].join(';');

        ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'wheel', 'click'].forEach(evt => {
            bar.addEventListener(evt, e => e.stopPropagation());
        });

        this.topBarEl = bar;
        document.body.appendChild(bar);
        this.renderTopSimButtons();
    }

    renderTopSimButtons() {
        if (!this.topBarEl || this.destroyed) return;
        this.topBarEl.innerHTML = '';

        const options = [
            { type: 'traffic', label: 'TRAFFIC', onBg: '#397b55' },
            { type: 'water', label: 'WATER', onBg: '#247da5' }
        ];

        for (const opt of options) {
            const available = this.isSimulationAvailable(opt.type);
            const on = Boolean(this.simulationStates[opt.type]);
            const btn = document.createElement('button');
            btn.textContent = `${opt.label}: ${on ? 'ON' : 'OFF'}`;
            btn.style.cssText = [
                'width: 118px',
                'height: 28px',
                `background: ${on ? opt.onBg : '#2c3a34'}`,
                'color: #ffffff',
                `border: 1px solid ${on ? '#8fd3a8' : '#597b60'}`,
                'border-radius: 3px',
                'font-family: monospace',
                'font-size: 10px',
                'font-weight: bold',
                `cursor: ${available ? 'pointer' : 'not-allowed'}`,
                `opacity: ${available ? '1' : '0.45'}`
            ].join(';');

            btn.onclick = () => {
                if (!available) return;
                const next = !this.simulationStates[opt.type];
                this.simulationStates[opt.type] = next;
                audioManager.playSfx(opt.type === 'traffic' ? 'car' : 'click', 0.6);
                this.renderTopSimButtons();
                if (this.onSimulationToggle) {
                    this.onSimulationToggle(opt.type, next);
                }
            };
            this.topBarEl.appendChild(btn);
        }
    }

    renderTabs() {
        const wrap = this.dockEl?.querySelector('[data-role="tabs"]');
        if (!wrap) return;
        wrap.innerHTML = '';

        for (const cat of CATALOG_CATEGORIES) {
            if (!this.activeCategories.includes(cat.id)) continue;
            const active = this.selectedCategory === cat.id;
            const btn = document.createElement('button');
            btn.textContent = cat.label;
            btn.style.cssText = [
                'padding: 3px 12px',
                'font-family: monospace',
                'font-size: 10px',
                'font-weight: bold',
                'border-radius: 3px',
                'cursor: pointer',
                `background: ${active ? '#4e8a62' : '#2a3a33'}`,
                'color: #ffffff',
                `border: 1px solid ${active ? '#9de0b3' : '#4a6156'}`
            ].join(';');

            btn.onclick = () => {
                audioManager.playSfx('click', 0.55);
                this.selectCategory(cat.id);
            };
            wrap.appendChild(btn);
        }
    }

    renderItems() {
        const strip = this.scrollStripEl;
        if (!strip) return;
        strip.innerHTML = '';

        const items = getCatalogItemsByCategory(this.selectedCategory);
        for (const item of items) {
            const selected = this.selectedType === item.id;
            const card = document.createElement('button');
            card.style.cssText = [
                'width: 82px',
                'height: 70px',
                'flex-shrink: 0',
                'display: flex',
                'flex-direction: column',
                'align-items: center',
                'justify-content: center',
                'gap: 4px',
                'padding: 4px',
                'border-radius: 4px',
                'cursor: pointer',
                `background: ${selected ? '#3c5e4b' : '#24332d'}`,
                `border: ${selected ? '2px solid #ffffff' : '1px solid #4e6358'}`,
                'color: #ffffff',
                'box-sizing: border-box',
                'font-family: monospace'
            ].join(';');

            if (item.image) {
                const img = document.createElement('img');
                img.src = item.image;
                img.alt = item.label;
                img.draggable = false;
                img.style.cssText = 'width:38px;height:38px;object-fit:contain;image-rendering:pixelated;pointer-events:none;';
                card.appendChild(img);
            } else {
                const ico = document.createElement('span');
                ico.textContent = item.icon || '✕';
                ico.style.cssText = 'font-size:24px;line-height:38px;';
                card.appendChild(ico);
            }

            const lbl = document.createElement('span');
            lbl.textContent = item.label;
            lbl.style.cssText = 'font-size:8.5px;font-weight:bold;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:74px;line-height:1;';
            card.appendChild(lbl);

            card.onclick = () => {
                audioManager.playSfx('click', 0.55);
                this.select(item.id);
            };
            card.oncontextmenu = e => {
                e.preventDefault();
                e.stopPropagation();
                audioManager.playSfx('click', 0.45);
                this.select(item.id);
                this.openConfigPopup(item, card);
            };
            strip.appendChild(card);
        }
    }

    selectCategory(category) {
        if (!this.activeCategories.includes(category)) return;
        this.selectedCategory = category;
        if (this.scrollStripEl) this.scrollStripEl.scrollLeft = 0;

        const items = getCatalogItemsByCategory(category);
        if (items.length > 0) {
            this.selectedType = items[0].id;
            if (this.onSelect) {
                this.onSelect(items[0].id);
            }
        }
        this.renderTabs();
        this.renderItems();
    }

    select(type) {
        this.selectedType = type;
        this.renderTabs();
        this.renderItems();
>>>>>>> Stashed changes
        if (this.onSelect) {
            this.onSelect(type);
        }
    }

<<<<<<< Updated upstream
    // --------------------------------------------------
    // SELECTION APPEARANCE
    // --------------------------------------------------

    updateSelection() {
        for (const button of this.buttons) {
            const selected =
                button.type === this.selectedType;

            button.background.setStrokeStyle(
                selected ? 3 : 1,
                selected ? 0xffffff : 0x59635e,
                1
            );
        }

        for (const button of this.categoryButtons) {
            const selected =
                button.type === this.selectedCategory;

            button.background.setFillStyle(
                selected ? 0x597b60 : 0x35433c
            );
        }
    }

    // --------------------------------------------------
    // CATEGORY VISIBILITY
    // --------------------------------------------------

    updateLayoutVisibility() {
        for (const button of this.buttons) {
            const visible =
                button.category === this.selectedCategory;

            button.background.setVisible(visible);
            button.labelObject.setVisible(visible);
            button.descriptionObject.setVisible(visible);
        }
    }

    // --------------------------------------------------
    // RESPONSIVE LAYOUT
    // --------------------------------------------------

    layout() {
        const width = this.scene.scale.width;
        const height = this.scene.scale.height;

        const centerY = height - this.height / 2;

        this.background.setPosition(
            width / 2,
            centerY
        );

        this.background.setSize(
            width,
            this.height
        );

        this.title.setPosition(
            width / 2,
            height - this.height + 13
        );

        // Category buttons.
        const categoryWidth = Math.min(
            120,
            Math.max(
                65,
                (width - 32) / Math.max(
                    1,
                    this.categoryButtons.length
                ) - 8
            )
        );

        const categoryGap = 8;

        const categoryTotal =
            this.categoryButtons.length * categoryWidth +
            Math.max(0, this.categoryButtons.length - 1) *
            categoryGap;

        const categoryStart =
            (width - categoryTotal) / 2 +
            categoryWidth / 2;

        for (
            let i = 0;
            i < this.categoryButtons.length;
            i++
        ) {
            const button = this.categoryButtons[i];

            const x = categoryStart +
                i * (categoryWidth + categoryGap);

            const y = height - 108;

            button.background
                .setPosition(x, y)
                .setSize(categoryWidth, 24);

            button.labelObject.setPosition(x, y);
        }

        // Active construction buttons.
        const visibleButtons = this.buttons.filter(
            button => button.category === this.selectedCategory
        );

        if (visibleButtons.length > 0) {
            const availableWidth = Math.max(200, width - 24);
            const gap = this.buttonGap;

            const buttonWidth = Math.min(
                this.buttonWidth,
                (
                    availableWidth -
                    (visibleButtons.length - 1) * gap
                ) / visibleButtons.length
            );

            const totalWidth =
                visibleButtons.length * buttonWidth +
                (visibleButtons.length - 1) * gap;

            const startX =
                (width - totalWidth) / 2 +
                buttonWidth / 2;

            for (
                let i = 0;
                i < visibleButtons.length;
                i++
            ) {
                const button = visibleButtons[i];

                const x = startX +
                    i * (buttonWidth + gap);

                const y = height - 52;

                button.background
                    .setPosition(x, y)
                    .setSize(
                        buttonWidth,
                        this.buttonHeight
                    );

                button.labelObject.setPosition(
                    x,
                    y - 10
                );

                button.descriptionObject.setPosition(
                    x,
                    y + 10
                );
            }
        }

        this.layoutSimulationButtons();

        this.updateSelection();
        this.updateLayoutVisibility();
    }

    // --------------------------------------------------
    // POINTER DETECTION
    // --------------------------------------------------

    isPointerOver(x, y) {
        if (
            y >= this.scene.scale.height - this.height
        ) {
            return true;
        }

        return this.simulationButtons.some(button => {
            const bounds = button.background.getBounds();

            return bounds.contains(x, y);
        });
    }

    // --------------------------------------------------
    // CLEANUP
    // --------------------------------------------------

    destroy() {
        this.scene.scale.off(
            'resize',
            this.layout,
            this
        );

        this.background.destroy();
        this.title.destroy();

        for (const button of this.categoryButtons) {
            button.background.destroy();
            button.labelObject.destroy();
        }

        for (const button of this.buttons) {
            button.background.destroy();
            button.labelObject.destroy();
            button.descriptionObject.destroy();
        }

        for (const button of this.simulationButtons) {
            button.background.destroy();
            button.labelObject.destroy();
        }

        this.buttons = [];
        this.categoryButtons = [];
        this.simulationButtons = [];
=======
    isPointerOver(xOrPointer, y) {
        const py = typeof xOrPointer === 'object' && xOrPointer !== null
            ? xOrPointer.y
            : y;
        const px = typeof xOrPointer === 'object' && xOrPointer !== null
            ? xOrPointer.x
            : xOrPointer;

        if (py >= this.scene.scale.height - this.height) {
            return true;
        }
        if (py <= 44 && px >= this.scene.scale.width - 270) {
            return true;
        }
        return false;
    }

    openConfigPopup(item, anchorEl) {
        this.closeConfigPopup();
        if (!item || this.destroyed) return;

        const cfg = equipmentSettings.get(item);
        const behInfo = getBehaviorForCatalogId(item.id);
        const rect = anchorEl.getBoundingClientRect();

        const pop = document.createElement('div');
        pop.id = 'archiplex-eq-config';
        pop.style.cssText = [
            'position: fixed',
            `bottom: ${this.height + 10}px`,
            `left: ${Math.max(12, Math.min(window.innerWidth - 290, rect.left))}px`,
            'width: 276px',
            'z-index: 10040',
            'background: rgba(16, 26, 24, 0.97)',
            'border: 1.5px solid #75b88f',
            'border-radius: 6px',
            'padding: 10px 12px',
            'font-family: monospace',
            'color: #eaf4ee',
            'box-shadow: 0 8px 28px rgba(0,0,0,0.65)',
            'user-select: none'
        ].join(';');

        ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'wheel', 'click', 'contextmenu'].forEach(evt => {
            pop.addEventListener(evt, e => e.stopPropagation());
        });

        // Header
        const head = document.createElement('div');
        head.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;border-bottom:1px solid #3c5c4e;padding-bottom:6px;';
        const titleWrap = document.createElement('div');
        titleWrap.style.cssText = 'display:flex;align-items:center;gap:8px;';
        if (item.image) {
            const thumb = document.createElement('img');
            thumb.src = item.image;
            thumb.style.cssText = 'width:26px;height:26px;object-fit:contain;image-rendering:pixelated;';
            titleWrap.appendChild(thumb);
        }
        const titleText = document.createElement('div');
        titleText.innerHTML = `<div style="font-size:11px;font-weight:bold;color:#fff;">${item.label}</div><div style="font-size:9px;color:#8fd3a8;">${behInfo ? behInfo.behavior : 'PlaceableEquipment'}</div>`;
        titleWrap.appendChild(titleText);

        const closeBtn = document.createElement('button');
        closeBtn.textContent = '×';
        closeBtn.style.cssText = 'background:transparent;border:none;color:#d6eadc;font-size:16px;cursor:pointer;padding:0 4px;';
        closeBtn.onclick = () => this.closeConfigPopup();
        head.appendChild(titleWrap);
        head.appendChild(closeBtn);
        pop.appendChild(head);

        if (behInfo?.entry?.description) {
            const desc = document.createElement('div');
            desc.textContent = behInfo.entry.description;
            desc.style.cssText = 'font-size:9.5px;line-height:1.4;color:#bed6c7;margin-bottom:8px;';
            pop.appendChild(desc);
        }

        const mkToggle = (label, key) => {
            const lbl = document.createElement('label');
            lbl.style.cssText = 'display:flex;align-items:center;gap:6px;font-size:10px;margin:4px 0 6px;cursor:pointer;color:#e6f7ec;';
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.checked = cfg[key] !== false;
            cb.onchange = () => {
                equipmentSettings.set(item.id, key, cb.checked);
            };
            lbl.appendChild(cb);
            lbl.appendChild(document.createTextNode(label));
            return lbl;
        };

        const mkSlider = (label, key, min, max, step, unit) => {
            const wrap = document.createElement('div');
            wrap.style.cssText = 'margin:6px 0;';
            const top = document.createElement('div');
            top.style.cssText = 'display:flex;justify-content:space-between;font-size:10px;color:#d6eee0;margin-bottom:2px;';
            const l = document.createElement('span');
            l.textContent = label;
            const v = document.createElement('span');
            v.style.cssText = 'font-weight:bold;color:#9df2b7;';
            const cur = cfg[key] != null ? cfg[key] : min;
            v.textContent = `${cur}${unit}`;
            top.appendChild(l);
            top.appendChild(v);

            const slider = document.createElement('input');
            slider.type = 'range';
            slider.min = String(min);
            slider.max = String(max);
            slider.step = String(step);
            slider.value = String(cur);
            slider.style.cssText = 'width:100%;cursor:pointer;accent-color:#5ec97e;';
            slider.oninput = () => {
                const val = Number(slider.value);
                v.textContent = `${val}${unit}`;
                equipmentSettings.set(item.id, key, val);
            };

            wrap.appendChild(top);
            wrap.appendChild(slider);
            return wrap;
        };

        // Specialized controls per equipment function
        if (item.behavior === 'traffic-light') {
            const liveRow = document.createElement('div');
            liveRow.style.cssText = 'display:flex;align-items:center;gap:8px;padding:5px 8px;background:#0e1716;border:1px solid #354f44;border-radius:4px;margin-bottom:6px;font-size:10px;';
            const dot = document.createElement('span');
            dot.style.cssText = 'width:11px;height:11px;border-radius:50%;display:inline-block;';
            const phaseLbl = document.createElement('span');
            const updateDot = () => {
                const on = equipmentSettings.get(item).enabled !== false;
                const phase = equipmentSettings.trafficLightPhase || 'green';
                const col = !on ? '#555' : phase === 'red' ? '#ff3b30' : phase === 'yellow' ? '#ffcc00' : '#34c759';
                dot.style.background = col;
                dot.style.boxShadow = on ? `0 0 10px ${col}` : 'none';
                phaseLbl.textContent = on ? `LIVE SIGNAL: ${phase.toUpperCase()}` : 'SIGNAL: OFF';
            };
            updateDot();
            this.lightGlowTimer = setInterval(updateDot, 150);
            liveRow.appendChild(dot);
            liveRow.appendChild(phaseLbl);
            pop.appendChild(liveRow);

            pop.appendChild(mkToggle('Signal Active (ON / OFF)', 'enabled'));
            pop.appendChild(mkSlider('Green Light Interval', 'greenDuration', 0, 100, 1, 's'));
            pop.appendChild(mkSlider('Yellow Light Interval', 'yellowDuration', 0, 100, 1, 's'));
            pop.appendChild(mkSlider('Red Light Interval', 'redDuration', 0, 100, 1, 's'));
        } else if (item.behavior === 'stop-sign') {
            pop.appendChild(mkToggle('Stop Enforcement Active', 'enabled'));
            pop.appendChild(mkSlider('Stop Wait Duration', 'stopDuration', 0, 100, 0.5, 's'));
        } else if (item.behavior === 'block') {
            pop.appendChild(mkToggle('Block AI Vehicles (ON / OFF)', 'enabled'));
        } else if (item.behavior === 'slow-zone') {
            pop.appendChild(mkToggle('Speed Limit Active', 'enabled'));
            pop.appendChild(mkSlider('Vehicle Speed Limit', 'speedFactorPct', 0, 100, 5, '%'));
        } else if (item.layer === 'pipe' || item.layer === 'surface') {
            pop.appendChild(mkToggle('Flow Active (ON / OFF)', 'enabled'));
            pop.appendChild(mkSlider('Drainage Flow Capacity', 'capacityPct', 0, 100, 5, '%'));
        } else if (!item.isRoadNetwork && item.id !== 'remove') {
            pop.appendChild(mkSlider('Object Size Scale', 'scalePct', 50, 200, 10, '%'));
        } else {
            const hint = document.createElement('div');
            hint.textContent = 'Left-click on map to place. Press R to rotate. Hold an existing road to move it.';
            hint.style.cssText = 'font-size:9.5px;color:#9bb9a5;';
            pop.appendChild(hint);
        }

        document.body.appendChild(pop);
        this.configPopupEl = pop;
    }

    closeConfigPopup() {
        if (this.lightGlowTimer) {
            clearInterval(this.lightGlowTimer);
            this.lightGlowTimer = null;
        }
        if (this.configPopupEl && this.configPopupEl.parentNode) {
            this.configPopupEl.parentNode.removeChild(this.configPopupEl);
        }
        this.configPopupEl = null;
    }

    destroyDockDOM() {
        this.closeConfigPopup();
        if (this.dockEl && this.dockEl.parentNode) {
            this.dockEl.parentNode.removeChild(this.dockEl);
        }
        this.dockEl = null;
        this.scrollStripEl = null;

        if (this.topBarEl && this.topBarEl.parentNode) {
            this.topBarEl.parentNode.removeChild(this.topBarEl);
        }
        this.topBarEl = null;
    }

    destroy() {
        this.destroyed = true;
        this.destroyDockDOM();
>>>>>>> Stashed changes
    }
}
