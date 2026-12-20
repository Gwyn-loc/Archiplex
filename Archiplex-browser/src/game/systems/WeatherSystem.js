
export default class WeatherSystem {
    constructor() {
        this.conditions = [
            {
                condition: 'clear',
                rainfall: 0
            },
            {
                condition: 'cloudy',
                rainfall: 0
            },
            {
                condition: 'light-rain',
                rainfall: 0.35
            },
            {
                condition: 'heavy-rain',
                rainfall: 1
            }
        ];

        this.currentIndex = 0;

        this.weather = {
            condition: 'clear',
            rainfall: 0,
            elapsed: 0
        };
    }

    setWeather(condition) {
        const index = this.conditions.findIndex(
            option => option.condition === condition
        );

        if (index === -1) {
            return false;
        }

        this.currentIndex = index;

        this.weather.condition = condition;
        this.weather.rainfall =
            this.conditions[index].rainfall;

        this.weather.elapsed = 0;

        return true;
    }

    cycleWeather() {
        this.currentIndex =
            (this.currentIndex + 1) % this.conditions.length;

        const nextWeather =
            this.conditions[this.currentIndex];

        this.weather.condition = nextWeather.condition;
        this.weather.rainfall = nextWeather.rainfall;
        this.weather.elapsed = 0;

        return this.weather;
    }

    update(delta) {
        this.weather.elapsed += delta / 1000;
    }

    getRainfall() {
        return this.weather.rainfall;
    }

    getCondition() {
        return this.weather.condition;
    }

    getState() {
        return {
            condition: this.weather.condition,
            rainfall: this.weather.rainfall,
            elapsed: this.weather.elapsed
        };
    }
}
