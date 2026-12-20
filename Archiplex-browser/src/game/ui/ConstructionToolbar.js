
export default class ConstructionToolbar {
    constructor(scene, onSelect, onSimulationToggle, simulatorConfig = null) {
        this.scene = scene;
        this.onSelect = onSelect;
        this.onSimulationToggle = onSimulationToggle;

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

        if (this.onSelect) {
            this.onSelect(type);
        }
    }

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
    }
}
