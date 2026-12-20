// Environment.cs - Environmental hazards and road durability (plain C#, no dependencies).
//
// Layered on top of the independent WeatherSystem (Weather.cs). The weather knows
// nothing about roads; this file reads the current weather and decides what it means
// for soil, road wear, flooding, obstacles and vehicle speed.
//
// Chain of cause and effect
//   rain -> surface water -> soil moisture -> soil stability -> road wear
//        -> durability -> damage level -> vehicle speed
//   obstacle (accident, tree...) -> lanes blocked -> capacity -> congestion
//   surface water too high -> "flooded" obstacle -> slower / closed road
//
// One "tick" is an abstract simulation step. All rates are per tick and can be sped
// up with wearScale (for example 8.0 for a short demo).
// Sewer durability is intentionally NOT included (the sewer system does not exist yet).

using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;

namespace TrafficEnvironment
{
    /// <summary>Raised when an obstacle cannot be placed where it was requested.</summary>
    public class InvalidPlacementException : ArgumentException
    {
        public InvalidPlacementException(string message) : base(message) { }
    }

    public static class EnvironmentTuning
    {
        public const double RunoffRate = 0.002;      // how fast rain turns into surface water
        public const double MoistureAbsorb = 0.01;   // how fast soil soaks up water
        public const double BaseWear = 0.0005;       // durability lost per tick on a calm, dry road
        public const double TrafficWear = 0.00005;   // extra durability lost per vehicle on the section
        public const double ExposureTicks = 4000.0;  // age after which exposure doubles the wear
        public const double FloodOn = 0.7;           // surface water level that floods a section
        public const double FloodOff = 0.4;          // level at which the flood ends
        public const double ClosedWater = 0.97;      // level at which the section becomes inaccessible
        public const double VehicleSpace = 7.5;      // metres of road needed by one (jammed) vehicle
        public const double MinOpenLanes = 0.5;      // obstacles may never close the last half lane
        public const int MaxObstacles = 3;           // obstacles allowed on one section at once
        public const double MinSpeedFactor = 0.05;   // never slow a vehicle below 5 % unless closed
        public const int MaxEvents = 300;            // size of the event log
    }

    // ------------------------------------------------------------------------
    // Road effects of each weather (kept HERE so Weather.cs stays road-free)
    // ------------------------------------------------------------------------
    public sealed class WeatherEffect
    {
        public double Friction { get; }      // tyre grip, 1.0 = dry road
        public double AccidentRisk { get; }  // multiplier on the base accident chance
        public double WearBonus { get; }     // extra road wear (added to 1.0)

        public WeatherEffect(double friction, double accidentRisk, double wearBonus)
        { Friction = friction; AccidentRisk = accidentRisk; WearBonus = wearBonus; }
    }

    public static class WeatherEffects
    {
        private static readonly Dictionary<string, WeatherEffect> Table = new Dictionary<string, WeatherEffect>
        {
            ["sunny"]      = new WeatherEffect(1.00, 1.0, 0.0),
            ["rainy"]      = new WeatherEffect(0.70, 1.8, 0.5),
            ["heavy_rain"] = new WeatherEffect(0.55, 2.8, 1.5),
            ["foggy"]      = new WeatherEffect(0.90, 2.0, 0.1),
            ["stormy"]     = new WeatherEffect(0.50, 3.5, 2.0),
        };

        public static WeatherEffect For(WeatherType weather)
        {
            WeatherEffect effect;
            return Table.TryGetValue(weather.Key, out effect) ? effect : Table["sunny"];
        }

        /// <summary>Weather slowdown from the worse of visibility and grip.</summary>
        public static double SpeedFactor(WeatherType weather)
        {
            var fx = For(weather);
            return Math.Min(0.4 + 0.6 * weather.Visibility, 0.4 + 0.6 * fx.Friction);
        }
    }

    // ------------------------------------------------------------------------
    // Soil
    // ------------------------------------------------------------------------
    public sealed class EnvSoilType
    {
        public string Key, Name, Description;
        public double BaseWear;      // how quickly roads on this soil wear (1.0 = normal)
        public double Runoff;        // how much rain becomes surface water
        public double Drainage;      // surface water lost per tick
        public double Drying;        // soil moisture lost per tick
        public double WetWeakness;   // stability lost when fully soaked (0..1)
        public double ShiftRate;     // stability lost per tick of age (soil shifting)

        public EnvSoilType(string key, string name, double baseWear, double runoff, double drainage,
                        double drying, double wetWeakness, double shiftRate, string description)
        {
            Key = key; Name = name; BaseWear = baseWear; Runoff = runoff; Drainage = drainage;
            Drying = drying; WetWeakness = wetWeakness; ShiftRate = shiftRate; Description = description;
        }
    }

    public static class SoilCatalog
    {
        public static readonly Dictionary<string, EnvSoilType> All = new[]
        {
            new EnvSoilType("clay",  "Clay Soil",  1.2, 1.2, 0.0011, 0.0004, 0.70, 0.0,
                         "Unstable when exposed to excessive water; drains slowly."),
            new EnvSoilType("sandy", "Sandy Soil", 1.1, 0.8, 0.0030, 0.0012, 0.20, 0.00012,
                         "Drains fast but shifts and becomes unstable over time."),
            new EnvSoilType("loamy", "Loamy Soil", 1.0, 1.0, 0.0014, 0.0008, 0.25, 0.0,
                         "Moderate to good road support."),
            new EnvSoilType("rocky", "Rocky Soil", 0.7, 1.1, 0.0012, 0.0010, 0.05, 0.0,
                         "Strong ground support and the best stability."),
        }.ToDictionary(s => s.Key);
    }

    // ------------------------------------------------------------------------
    // Obstacles
    // ------------------------------------------------------------------------
    public sealed class EnvObstacleType
    {
        public string Key, Label, Color;
        public double SpeedFactor;      // 1.0 = no slowdown while passing
        public double LanesBlocked;     // lanes taken out of use (0.5 = half a lane)
        public double MinDuration, MaxDuration;   // ticks before it clears
        public string[] NotInWeather;   // weather in which it cannot appear

        public EnvObstacleType(string key, string label, double speedFactor, double lanesBlocked,
                            double minDuration, double maxDuration, string[] notInWeather, string color)
        {
            Key = key; Label = label; SpeedFactor = speedFactor; LanesBlocked = lanesBlocked;
            MinDuration = minDuration; MaxDuration = maxDuration; NotInWeather = notInWeather; Color = color;
        }
    }

    public static class ObstacleCatalog
    {
        private static readonly string[] None = new string[0];

        public static readonly Dictionary<string, EnvObstacleType> All = new[]
        {
            new EnvObstacleType("manhole",      "Missing manhole cover", 0.60, 0.0, 400, 900,  None, "#6D4C41"),
            new EnvObstacleType("accident",     "Car accident",          0.25, 1.0, 120, 300,  None, "#D32F2F"),
            new EnvObstacleType("animals",      "Animals crossing",      0.15, 0.0, 15,  40,   new[] { "stormy", "heavy_rain" }, "#8D6E63"),
            new EnvObstacleType("food_stall",   "Food stall",            0.70, 0.5, 300, 800,  new[] { "rainy", "heavy_rain", "stormy" }, "#FB8C00"),
            new EnvObstacleType("fallen_tree",  "Fallen tree",           0.30, 1.0, 200, 500,  None, "#2E7D32"),
            new EnvObstacleType("construction", "Road construction",     0.50, 1.0, 600, 1200, new[] { "heavy_rain", "stormy" }, "#FDD835"),
            new EnvObstacleType("flooded",      "Flooded road",          0.30, 0.0, 1,   1,    None, "#0277BD"),
            new EnvObstacleType("debris",       "Blocking object",       0.50, 0.5, 100, 300,  None, "#757575"),
        }.ToDictionary(o => o.Key);

        // base chance per tick per section for random events (flooding is automatic)
        public static readonly Dictionary<string, double> RandomChance = new Dictionary<string, double>
        {
            ["accident"] = 0.00003, ["animals"] = 0.00008, ["manhole"] = 0.00002,
            ["food_stall"] = 0.00005, ["fallen_tree"] = 0.00004, ["construction"] = 0.00004,
            ["debris"] = 0.00005,
        };
    }

    public sealed class EnvObstacle
    {
        public string Kind { get; }
        public EnvObstacleType Type { get; }
        public string SectionId { get; }
        public double? TimeLeft { get; private set; }   // null = stays until cleared
        public bool Auto { get; }                       // created by the system (flooding)
        public string Label => Type.Label;

        public EnvObstacle(string kind, string sectionId, double? duration = null, bool auto = false)
        {
            Kind = kind; Type = ObstacleCatalog.All[kind]; SectionId = sectionId;
            TimeLeft = duration; Auto = auto;
        }

        /// <summary>Advance time; returns true when the obstacle has expired.</summary>
        public bool Tick(double dt)
        {
            if (!TimeLeft.HasValue) return false;
            TimeLeft -= dt;
            return TimeLeft.Value <= 0;
        }
    }

    // ------------------------------------------------------------------------
    // Road condition and durability
    // ------------------------------------------------------------------------
    public sealed class ConditionRow
    {
        public double MinDurability; public string Condition; public double SpeedFactor;
        public string Damage; public string Color;
        public ConditionRow(double min, string condition, double speed, string damage, string color)
        { MinDurability = min; Condition = condition; SpeedFactor = speed; Damage = damage; Color = color; }
    }

    public static class RoadConditions
    {
        public static readonly ConditionRow[] Rows =
        {
            new ConditionRow(90, "Excellent", 1.00, "No visible damage", "#2E7D32"),
            new ConditionRow(70, "Good",      0.95, "Small cracks",      "#7CB342"),
            new ConditionRow(40, "Fair",      0.80, "Large cracks",      "#F9A825"),
            new ConditionRow(20, "Poor",      0.60, "Potholes",          "#EF6C00"),
            new ConditionRow(0,  "Critical",  0.35, "Severely damaged",  "#C62828"),
        };

        public static ConditionRow For(double durability)
        {
            foreach (var row in Rows) if (durability >= row.MinDurability) return row;
            return Rows[Rows.Length - 1];
        }

        public static string Color(double durability) => For(durability).Color;

        public static readonly (double Max, string Label, string Color)[] Congestion =
        {
            (0.20, "Free", "#2E7D32"), (0.40, "Light", "#7CB342"), (0.60, "Moderate", "#F9A825"),
            (0.80, "Heavy", "#EF6C00"), (double.PositiveInfinity, "Jammed", "#C62828"),
        };

        public static string CongestionColor(string level)
        {
            if (level == "Closed") return "#424242";
            foreach (var c in Congestion) if (c.Label == level) return c.Color;
            return "#9E9E9E";
        }
    }

    internal static class Util
    {
        public static double Clamp(double v, double lo, double hi) => Math.Max(lo, Math.Min(hi, v));
        public static string Key(string t) => (t ?? "").Trim().ToLowerInvariant().Replace(" ", "_");
        public static double Number(double v, string name, double? min = null)
        {
            if (double.IsNaN(v) || double.IsInfinity(v)) throw new ArgumentException(name + " must be a finite number.");
            if (min.HasValue && v < min.Value) throw new ArgumentException(name + " must be at least " + min.Value + ".");
            return v;
        }
    }

    public sealed class EnvSection
    {
        public string SectionId { get; }
        public string Name { get; }
        public double LengthM { get; }
        public int Lanes { get; }
        public EnvSoilType Soil { get; }
        public double Durability { get; private set; }   // 0..100
        public double WaterLevel { get; internal set; }  // surface water 0..1
        public double Moisture { get; private set; }     // how soaked the soil is 0..1
        public double Age { get; private set; }          // ticks of exposure
        public int Vehicles { get; internal set; }       // reported by the traffic simulation
        public List<EnvObstacle> Obstacles { get; } = new List<EnvObstacle>();

        public EnvSection(string id, string name, double lengthM, int lanes, string soil, double durability = 100.0)
        {
            if (string.IsNullOrWhiteSpace(id)) throw new ArgumentException("Section id must not be empty.");
            SectionId = id; Name = name;
            LengthM = Util.Number(lengthM, "Length", 1);
            if (lanes < 1) throw new ArgumentException("Lanes must be at least 1.");
            Lanes = lanes;
            string key = Util.Key(soil);
            if (!SoilCatalog.All.ContainsKey(key))
                throw new ArgumentException("Unknown soil '" + soil + "'. Choose from: " + string.Join(", ", SoilCatalog.All.Keys) + ".");
            Soil = SoilCatalog.All[key];
            Durability = Util.Clamp(Util.Number(durability, "Durability"), 0, 100);
        }

        // ---- condition ----------------------------------------------------------
        /// <summary>1.0 = fully stable. Wet soil and (for sand) age reduce it.</summary>
        public double SoilStability()
        {
            double shift = Math.Min(Age * Soil.ShiftRate, 0.4);
            return Util.Clamp(1.0 - Soil.WetWeakness * Moisture - shift, 0.05, 1.0);
        }

        public string Condition() => RoadConditions.For(Durability).Condition;

        public string Damage()
        {
            var row = RoadConditions.For(Durability);
            if (row.Condition == "Fair" && SoilStability() < 0.6) return "Uneven surface";
            return row.Damage;
        }

        public double RoadSpeedFactor()
        {
            double factor = RoadConditions.For(Durability).SpeedFactor;
            if (Damage() == "Uneven surface") factor *= 0.9;
            return factor;
        }

        // ---- obstacles, lanes, congestion ------------------------------------------
        public EnvObstacle FindObstacle(string kind) => Obstacles.FirstOrDefault(o => o.Kind == kind);
        public double BlockedLanes() => Obstacles.Sum(o => o.Type.LanesBlocked);

        public double AvailableLanes() =>
            WaterLevel >= EnvironmentTuning.ClosedWater ? 0.0 : Math.Max(0.0, Lanes - BlockedLanes());

        public bool IsClosed() => AvailableLanes() <= 0;

        public double ObstacleSpeedFactor() =>
            Obstacles.Count == 0 ? 1.0 : Obstacles.Min(o => o.Type.SpeedFactor);

        /// <summary>Grip on this section: weather, standing water and damage.</summary>
        public double Friction(WeatherType weather)
        {
            double grip = WeatherEffects.For(weather).Friction * (1 - 0.35 * WaterLevel);
            return grip * (1 - 0.15 * (1 - Durability / 100.0));
        }

        /// <summary>Vehicles that fit when fully jammed (open lanes only).</summary>
        public double Capacity() => AvailableLanes() * LengthM / EnvironmentTuning.VehicleSpace;

        public double CongestionRatio()
        {
            double capacity = Capacity();
            if (capacity <= 0) return Vehicles > 0 ? 1.0 : 0.0;
            return Vehicles / capacity;
        }

        public string CongestionLevel()
        {
            if (IsClosed()) return "Closed";
            double ratio = CongestionRatio();
            foreach (var c in RoadConditions.Congestion) if (ratio < c.Max) return c.Label;
            return RoadConditions.Congestion[RoadConditions.Congestion.Length - 1].Label;
        }

        // ---- maintenance ---------------------------------------------------------------
        public void Repair(double amount = 100.0)
        {
            Util.Number(amount, "Repair amount", 0);
            Durability = Util.Clamp(Durability + amount, 0, 100);
            Age *= 1 - Math.Min(amount, 100.0) / 100.0;   // re-compacted ground
        }

        // ---- the per-tick update ------------------------------------------------------------
        /// <summary>Advance water, soil, wear and obstacle timers. Returns log messages.</summary>
        public List<string> Update(WeatherType weather, double dt, double wearScale)
        {
            var messages = new List<string>();
            var fx = WeatherEffects.For(weather);
            string before = Condition();

            // surface water: rain adds, drainage removes (deeper water drains faster)
            double gain = weather.Rain * EnvironmentTuning.RunoffRate * Soil.Runoff;
            double drain = Soil.Drainage * (0.5 + 1.5 * WaterLevel);
            WaterLevel = Util.Clamp(WaterLevel + (gain - drain) * dt, 0, 1);

            // soil moisture follows the wetter of surface water and direct rainfall
            double wet = Math.Max(WaterLevel, weather.Rain * 0.6);
            if (wet > Moisture) Moisture += (wet - Moisture) * Math.Min(1.0, EnvironmentTuning.MoistureAbsorb * dt);
            else Moisture = Math.Max(0.0, Moisture - Soil.Drying * dt);

            // road wear: weather, soil stability, age and traffic
            double exposure = 1.0 + Math.Min(Age / EnvironmentTuning.ExposureTicks, 1.0);
            double instability = 1.0 + (1.0 - SoilStability()) * 4.0;
            double wear = EnvironmentTuning.BaseWear * Soil.BaseWear * (1.0 + fx.WearBonus) * exposure * instability;
            wear += EnvironmentTuning.TrafficWear * Vehicles;
            Durability = Util.Clamp(Durability - wear * wearScale * dt, 0, 100);
            Age += dt;

            // flooding follows the water level
            var flood = FindObstacle("flooded");
            if (WaterLevel >= EnvironmentTuning.FloodOn && flood == null)
            {
                Obstacles.Add(new EnvObstacle("flooded", SectionId, null, true));
                messages.Add(Name + " is flooded.");
            }
            else if (WaterLevel < EnvironmentTuning.FloodOff && flood != null)
            {
                Obstacles.Remove(flood);
                messages.Add("Flood water on " + Name + " has receded.");
            }

            // obstacle timers
            foreach (var obstacle in Obstacles.ToList())
            {
                if (!obstacle.Auto && obstacle.Tick(dt))
                {
                    Obstacles.Remove(obstacle);
                    messages.Add(obstacle.Label + " on " + Name + " was cleared.");
                    if (obstacle.Kind == "construction")
                    {
                        Repair(30);
                        messages.Add("Construction finished: " + Name + " repaired (+30).");
                    }
                }
            }

            string after = Condition();
            if (after != before) messages.Add(Name + " road condition changed: " + before + " -> " + after + ".");
            return messages;
        }
    }

    // ------------------------------------------------------------------------
    // The system that ties weather, soil, roads and obstacles together
    // ------------------------------------------------------------------------
    public sealed class EnvironmentSystem
    {
        private readonly Random _rng;
        private readonly double _wearScale;
        private readonly bool _randomEvents;

        public WeatherSystem Weather { get; }
        public Dictionary<string, EnvSection> Sections { get; } = new Dictionary<string, EnvSection>();
        public List<string> Events { get; } = new List<string>();
        public double Time { get; private set; }
        public string LastError { get; private set; } = "";

        /// <summary>Raised for every log line, so your own UI / log can show environment events.</summary>
        public event Action<string> EventLogged;

        public EnvironmentSystem(WeatherSystem weather, double wearScale = 1.0, int? seed = null, bool randomEvents = true)
        {
            if (weather == null) throw new ArgumentNullException(nameof(weather));
            Weather = weather;
            _wearScale = Util.Number(wearScale, "wearScale", 0);
            _rng = seed.HasValue ? new Random(seed.Value) : new Random();
            _randomEvents = randomEvents;
            Weather.WeatherChanged += (oldW, newW) => Log("Weather: " + newW.Name + ".");
        }

        private double Uniform(double lo, double hi) => lo + _rng.NextDouble() * (hi - lo);

        // ---- setup ----------------------------------------------------------------------
        public EnvSection AddSection(string id, string name, double lengthM, int lanes, string soil, double durability = 100.0)
        {
            if (Sections.ContainsKey(id)) throw new ArgumentException("Section '" + id + "' already exists.");
            var section = new EnvSection(id, name, lengthM, lanes, soil, durability);
            Sections[section.SectionId] = section;
            return section;
        }

        public EnvSection GetSection(string id)
        {
            EnvSection section;
            if (id == null || !Sections.TryGetValue(id, out section))
                throw new ArgumentException("Unknown road section '" + id + "'.");
            return section;
        }

        // ---- traffic input ------------------------------------------------------------------
        /// <summary>vehicleCounts: {sectionId: number of vehicles on it right now}.</summary>
        public void SetTraffic(IDictionary<string, int> vehicleCounts)
        {
            foreach (var pair in vehicleCounts)
            {
                if (pair.Value < 0) throw new ArgumentException("Vehicle count must be at least 0.");
                EnvSection section;
                if (Sections.TryGetValue(pair.Key, out section)) section.Vehicles = pair.Value;
            }
        }

        // ---- obstacles ------------------------------------------------------------------------
        /// <summary>Place an obstacle. Throws InvalidPlacementException if the spot is invalid.</summary>
        public EnvObstacle AddObstacle(string sectionId, string kind, double? duration = null, bool force = false)
        {
            EnvSection section;
            if (sectionId == null || !Sections.TryGetValue(sectionId, out section))
                throw new InvalidPlacementException("Unknown road section '" + sectionId + "'.");
            kind = Util.Key(kind);
            if (!ObstacleCatalog.All.ContainsKey(kind))
                throw new InvalidPlacementException("Unknown obstacle '" + kind + "'. Choose from: " + string.Join(", ", ObstacleCatalog.All.Keys) + ".");
            var otype = ObstacleCatalog.All[kind];

            if (kind == "flooded")   // flooding is driven by water, so raise the water
            {
                section.WaterLevel = Math.Max(section.WaterLevel, EnvironmentTuning.FloodOn + 0.05);
                section.Update(Weather.Current, 0.0, 0.0);
                Log(section.Name + " is flooded.");
                return section.FindObstacle("flooded");
            }

            if (section.FindObstacle(kind) != null)
                throw new InvalidPlacementException(otype.Label + " is already on " + section.Name + ".");
            if (section.Obstacles.Count >= EnvironmentTuning.MaxObstacles)
                throw new InvalidPlacementException(section.Name + " already has " + EnvironmentTuning.MaxObstacles + " obstacles.");
            if (!force && otype.NotInWeather.Contains(Weather.Current.Key))
                throw new InvalidPlacementException(otype.Label + " cannot appear in " + Weather.Current.Name + " weather.");
            if (section.BlockedLanes() + otype.LanesBlocked > section.Lanes - EnvironmentTuning.MinOpenLanes)
                throw new InvalidPlacementException(otype.Label + " would close " + section.Name + " completely.");

            double time = duration.HasValue ? Util.Number(duration.Value, "Duration", 1)
                                            : Uniform(otype.MinDuration, otype.MaxDuration);
            var obstacle = new EnvObstacle(kind, section.SectionId, time);
            section.Obstacles.Add(obstacle);
            Log(otype.Label + " appeared on " + section.Name + ".");
            return obstacle;
        }

        /// <summary>Like AddObstacle but returns null (and sets LastError) instead of throwing.</summary>
        public EnvObstacle TryAddObstacle(string sectionId, string kind, double? duration = null, bool force = false)
        {
            try { return AddObstacle(sectionId, kind, duration, force); }
            catch (ArgumentException e) { LastError = e.Message; return null; }
        }

        public bool RemoveObstacle(string sectionId, string kind)
        {
            var section = GetSection(sectionId);
            kind = Util.Key(kind);
            var obstacle = section.FindObstacle(kind);
            if (obstacle == null) return false;
            if (kind == "flooded") section.WaterLevel = Math.Min(section.WaterLevel, EnvironmentTuning.FloodOff - 0.05);
            section.Obstacles.Remove(obstacle);
            Log(obstacle.Label + " on " + section.Name + " was cleared.");
            return true;
        }

        public void ClearObstacles(string sectionId = null)
        {
            var targets = sectionId != null ? new List<EnvSection> { GetSection(sectionId) } : Sections.Values.ToList();
            foreach (var section in targets)
                foreach (var obstacle in section.Obstacles.ToList())
                    RemoveObstacle(section.SectionId, obstacle.Kind);
        }

        // ---- the main update ----------------------------------------------------------------------
        /// <summary>
        /// Advances the environment (and, by default, the weather). If your project already updates
        /// the WeatherSystem itself, pass advanceWeather: false so time is not counted twice.
        /// </summary>
        public void Update(double dt = 1.0, IDictionary<string, int> vehicleCounts = null, bool advanceWeather = true)
        {
            Util.Number(dt, "dt", 0);
            if (vehicleCounts != null) SetTraffic(vehicleCounts);
            Time += dt;
            if (advanceWeather) Weather.Update(dt);
            foreach (var section in Sections.Values)
                foreach (var message in section.Update(Weather.Current, dt, _wearScale)) Log(message);
            if (_randomEvents) SpawnRandomEvents(dt);
        }

        private double EventModifier(string kind, EnvSection section)
        {
            var weather = Weather.Current;
            double damage = 1.0 + (100.0 - section.Durability) / 50.0;
            switch (kind)
            {
                case "accident":
                    return WeatherEffects.For(weather).AccidentRisk * (1.0 + 0.5 * section.Vehicles) * damage;
                case "manhole":
                    return (weather.Rain >= 0.9 ? 3.0 : 1.0) * (section.Durability >= 70 ? 0.3 : 1.0) * damage;
                case "fallen_tree":
                    return 3.0 * weather.Wind * weather.Wind;
                case "construction":
                    return section.Durability < 60 ? 3.0 : 0.2;
                default:
                    return 1.0;
            }
        }

        private void SpawnRandomEvents(double dt)
        {
            foreach (var section in Sections.Values)
                foreach (var pair in ObstacleCatalog.RandomChance)
                    if (_rng.NextDouble() < pair.Value * EventModifier(pair.Key, section) * dt)
                        TryAddObstacle(section.SectionId, pair.Key);
        }

        // ---- what vehicles ask the environment ---------------------------------------------------------
        /// <summary>Speed a vehicle may use on this section (0 when it is closed).</summary>
        public double EffectiveSpeed(string sectionId, double baseSpeed)
        {
            Util.Number(baseSpeed, "baseSpeed", 0);
            var section = GetSection(sectionId);
            if (section.IsClosed()) return 0.0;
            var weather = Weather.Current;
            double factor = WeatherEffects.SpeedFactor(weather) * section.RoadSpeedFactor()
                            * section.ObstacleSpeedFactor() * (1.0 - 0.3 * section.WaterLevel);
            if (weather.Wind > 0.2)   // gusts
                factor *= 1.0 - weather.Wind * 0.15 * _rng.NextDouble();
            return baseSpeed * Math.Max(factor, EnvironmentTuning.MinSpeedFactor);
        }

        /// <summary>
        /// Slowdown as a multiplier (0..1) instead of a speed: multiply your own vehicle speed by it.
        /// Unit-agnostic, so it fits any speed unit (m/s, km/h, pixels per frame...). 0 = road closed.
        /// </summary>
        public double SpeedMultiplier(string sectionId) => EffectiveSpeed(sectionId, 1.0);

        /// <summary>Chance per tick that one vehicle skids (0 on dry, healthy roads).</summary>
        public double TractionLossChance(string sectionId, double speedRatio = 1.0)
        {
            speedRatio = Util.Clamp(Util.Number(speedRatio, "speedRatio", 0), 0.0, 1.5);
            double grip = GetSection(sectionId).Friction(Weather.Current);
            return Math.Max(0.0, 0.7 - grip) * 0.01 * speedRatio;
        }

        public double Visibility() => Weather.Current.Visibility;
        public double AvailableLanes(string sectionId) => GetSection(sectionId).AvailableLanes();
        public bool IsClosed(string sectionId) => GetSection(sectionId).IsClosed();

        public void RepairSection(string sectionId, double amount = 100.0)
        {
            var section = GetSection(sectionId);
            section.Repair(amount);
            Log(section.Name + " repaired (+" + amount + ").");
        }

        // ---- reporting / display ------------------------------------------------------------------------------
        private void Log(string message)
        {
            string line = "[t=" + (int)Time + "] " + message;
            Events.Add(line);
            if (Events.Count > EnvironmentTuning.MaxEvents) Events.RemoveRange(0, Events.Count - EnvironmentTuning.MaxEvents);
            EventLogged?.Invoke(line);
        }

        public string FormatDashboard()
        {
            var w = Weather.Current;
            var sb = new StringBuilder();
            sb.AppendLine("t=" + (int)Time + "  Weather: " + w.Name + "  (visibility " + (int)(w.Visibility * 100) +
                          "%, grip " + WeatherEffects.For(w).Friction + ", speed x" + WeatherEffects.SpeedFactor(w).ToString("0.00") + ")");
            sb.AppendLine(string.Format("{0,-14}{1,-12}{2,5}  {3,-10}{4,-18}{5,6}{6,5}  {7,-9}{8}",
                          "Section", "Soil", "Dur", "Condition", "Damage", "Water", "Veh", "Traffic", "Obstacles"));
            foreach (var s in Sections.Values)
            {
                string obstacles = s.Obstacles.Count == 0 ? "-" : string.Join(", ", s.Obstacles.Select(o => o.Label));
                sb.AppendLine(string.Format("{0,-14}{1,-12}{2,5}  {3,-10}{4,-18}{5,5}%{6,5}  {7,-9}{8}",
                              s.Name, s.Soil.Name, (int)s.Durability + "%", s.Condition(), s.Damage(),
                              (int)(s.WaterLevel * 100), s.Vehicles, s.CongestionLevel(), obstacles));
            }
            return sb.ToString().TrimEnd();
        }
    }
}
