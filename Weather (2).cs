// Weather.cs - Independent weather system (plain C#, no dependencies).
// Knows about weather only: no roads, soil, vehicles, buildings or obstacles.
// Other systems can read Current or subscribe to WeatherChanged and decide
// for themselves what the weather means for them.
//
// Quick start
//     var weather = new WeatherSystem("sunny", seed: 1);
//     weather.EnableRandomWeather();
//     weather.WeatherChanged += (oldW, newW) => Console.WriteLine($"{oldW.Name} -> {newW.Name}");
//     weather.Update(1.0);              // every simulation tick
//     double rain = weather.Current.Rain;
//     weather.SetWeather("stormy");

using System;
using System.Collections.Generic;
using System.Linq;

namespace TrafficEnvironment
{
    public sealed class WeatherType
    {
        public string Key { get; }
        public string Name { get; }
        public double Visibility { get; }   // 1.0 = clear, 0.0 = nothing visible
        public double Rain { get; }         // rainfall intensity 0..1
        public double Wind { get; }         // wind strength 0..1
        public double CloudCover { get; }   // 0 = clear sky, 1 = fully overcast
        public string Color { get; }        // representative colour for UIs

        public WeatherType(string key, string name, double visibility, double rain,
                           double wind, double cloudCover, string color)
        {
            Key = key; Name = name; Visibility = visibility; Rain = rain;
            Wind = wind; CloudCover = cloudCover; Color = color;
        }
    }

    public static class WeatherData
    {
        public static readonly IReadOnlyDictionary<string, WeatherType> All =
            new[]
            {
                new WeatherType("sunny",      "Sunny",      1.00, 0.00, 0.05, 0.20, "#F9A825"),
                new WeatherType("rainy",      "Rainy",      0.80, 0.40, 0.15, 0.70, "#42A5F5"),
                new WeatherType("heavy_rain", "Heavy Rain", 0.50, 1.00, 0.30, 1.00, "#1565C0"),
                new WeatherType("foggy",      "Foggy",      0.30, 0.05, 0.00, 0.80, "#90A4AE"),
                new WeatherType("stormy",     "Stormy",     0.45, 0.90, 0.90, 1.00, "#4527A0"),
            }.ToDictionary(w => w.Key);

        // which weather can follow which (weights) when random weather is on
        public static readonly IReadOnlyDictionary<string, (string Key, int Weight)[]> Next =
            new Dictionary<string, (string, int)[]>
            {
                ["sunny"]      = new[] { ("sunny", 4), ("rainy", 4), ("foggy", 2) },
                ["rainy"]      = new[] { ("rainy", 2), ("sunny", 3), ("heavy_rain", 3), ("foggy", 1) },
                ["heavy_rain"] = new[] { ("heavy_rain", 1), ("rainy", 4), ("stormy", 2), ("sunny", 1) },
                ["foggy"]      = new[] { ("foggy", 1), ("sunny", 4), ("rainy", 2) },
                ["stormy"]     = new[] { ("stormy", 1), ("heavy_rain", 4), ("rainy", 3), ("sunny", 1) },
            };
    }

    public sealed class WeatherSystem
    {
        private const int MaxEvents = 300;

        private readonly Random _rng;
        private bool _autoWeather;
        private double _timer;
        private double _minTicks = 300, _maxTicks = 900;

        public WeatherType Current { get; private set; }
        public double Time { get; private set; }
        public List<string> Events { get; } = new List<string>();
        public bool AutoWeather => _autoWeather;

        /// <summary>Raised with (old, new) whenever the weather changes.</summary>
        public event Action<WeatherType, WeatherType> WeatherChanged;

        public WeatherSystem(string weather = "sunny", int? seed = null)
        {
            _rng = seed.HasValue ? new Random(seed.Value) : new Random();
            Current = WeatherData.All["sunny"];
            SetWeather(weather);
        }

        private static string Key(string text) =>
            (text ?? "").Trim().ToLowerInvariant().Replace(" ", "_");

        private static double Check(double value, string name, double? minimum = null)
        {
            if (double.IsNaN(value) || double.IsInfinity(value))
                throw new ArgumentException($"{name} must be a finite number.");
            if (minimum.HasValue && value < minimum.Value)
                throw new ArgumentException($"{name} must be at least {minimum.Value}.");
            return value;
        }

        private double Uniform(double low, double high) => low + _rng.NextDouble() * (high - low);

        // ---- changing the weather ------------------------------------------
        public void SetWeather(string weather)
        {
            string key = Key(weather);
            if (!WeatherData.All.TryGetValue(key, out var next))
                throw new ArgumentException(
                    $"Unknown weather '{weather}'. Choose from: {string.Join(", ", WeatherData.All.Keys)}.");

            var old = Current;
            Current = next;
            if (!ReferenceEquals(next, old) || Events.Count == 0)
                Log($"Weather: {next.Name}.");
            if (!ReferenceEquals(next, old))
                WeatherChanged?.Invoke(old, next);
        }

        public void EnableRandomWeather(double minTicks = 300, double maxTicks = 900)
        {
            _minTicks = Check(minTicks, nameof(minTicks), 1);
            _maxTicks = Check(maxTicks, nameof(maxTicks), _minTicks);
            _autoWeather = true;
            _timer = Uniform(_minTicks, _maxTicks);
        }

        public void DisableRandomWeather() => _autoWeather = false;

        // ---- per tick --------------------------------------------------------
        public void Update(double dt = 1.0)
        {
            Check(dt, nameof(dt), 0);
            Time += dt;
            if (!_autoWeather) return;

            _timer -= dt;
            if (_timer > 0) return;

            var options = WeatherData.Next[Current.Key];
            int roll = _rng.Next(options.Sum(o => o.Weight));
            foreach (var option in options)
            {
                if (roll < option.Weight) { SetWeather(option.Key); break; }
                roll -= option.Weight;
            }
            _timer = Uniform(_minTicks, _maxTicks);
        }

        // ---- reporting ---------------------------------------------------------
        private void Log(string message)
        {
            Events.Add($"[t={(int)Time}] {message}");
            if (Events.Count > MaxEvents) Events.RemoveRange(0, Events.Count - MaxEvents);
        }

        public string FormatDashboard()
        {
            var w = Current;
            return $"t={(int)Time}  Weather: {w.Name}  (visibility {(int)(w.Visibility * 100)}%, " +
                   $"rain {w.Rain}, wind {w.Wind}, clouds {w.CloudCover})";
        }
    }
}
