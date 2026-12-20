// TrafficDemo.cs - small stand-in traffic simulation that uses EnvironmentSystem.
// Replace it with your real simulation. The three calls that connect a simulation
// to the environment are marked  // <-- ENVIRONMENT
using System;
using System.Collections.Generic;
using System.Linq;
using TrafficEnvironment;

namespace TrafficEnvironment.Demo
{
    public class DemoVehicle
    {
        public double Position, BaseSpeed, Speed;
        public int SkidTicks;
        public DemoVehicle(double position, double baseSpeed) { Position = position; BaseSpeed = baseSpeed; }
    }

    /// <summary>Vehicles driving around a ring made of the environment's road sections.</summary>
    public class RingTraffic
    {
        private const double SafeGap = 8.0, VehicleLength = 4.5, EntryPerLane = 0.5;

        private readonly EnvironmentSystem _env;
        private readonly Random _rng;
        private readonly List<string> _ids;
        private readonly Dictionary<string, double> _starts = new Dictionary<string, double>();
        private readonly Dictionary<string, double> _tokens = new Dictionary<string, double>();
        private readonly double _length;
        public List<DemoVehicle> Vehicles { get; } = new List<DemoVehicle>();

        public RingTraffic(EnvironmentSystem env, int vehicleCount = 36, int seed = 7)
        {
            _env = env; _rng = new Random(seed);
            _ids = env.Sections.Keys.ToList();
            double total = 0;
            foreach (var id in _ids) { _starts[id] = total; total += env.Sections[id].LengthM; _tokens[id] = 1.0; }
            _length = total;
            double spacing = total / vehicleCount;
            for (int i = 0; i < vehicleCount; i++)
                Vehicles.Add(new DemoVehicle(i * spacing, 12 + _rng.NextDouble() * 4));
        }

        private static double Mod(double a, double m) { double r = a % m; return r < 0 ? r + m : r; }

        public string SectionAt(double position)
        {
            position = Mod(position, _length);
            string current = _ids[0];
            foreach (var id in _ids) if (_starts[id] <= position) current = id;
            return current;
        }

        public Dictionary<string, int> Counts()
        {
            var counts = _ids.ToDictionary(id => id, id => 0);
            foreach (var v in Vehicles) counts[SectionAt(v.Position)]++;
            return counts;
        }

        public void Step()
        {
            foreach (var id in _ids)   // entry capacity depends on the open lanes
            {
                double lanes = _env.AvailableLanes(id);                                   // <-- ENVIRONMENT
                _tokens[id] = Math.Min(2.0, _tokens[id] + lanes * EntryPerLane);
                if (_env.IsClosed(id)) _tokens[id] = 0.0;
            }

            var order = Vehicles.OrderByDescending(v => v.Position).ToList();
            for (int i = 0; i < order.Count; i++)
            {
                var v = order[i];
                var ahead = order[(i - 1 + order.Count) % order.Count];
                double gap = Mod(ahead.Position - v.Position - VehicleLength, _length);
                string here = SectionAt(v.Position);

                double speed = _env.EffectiveSpeed(here, v.BaseSpeed);                    // <-- ENVIRONMENT
                double chance = _env.TractionLossChance(here, speed / v.BaseSpeed);
                if (v.SkidTicks == 0 && _rng.NextDouble() < chance) v.SkidTicks = 10;     // lost traction
                if (v.SkidTicks > 0) { v.SkidTicks--; speed *= 0.3; }

                double move = Math.Min(speed, Math.Max(0.0, gap - SafeGap));
                string target = SectionAt(v.Position + move);
                if (target != here)   // crossing into the next section
                {
                    if (_tokens[target] >= 1.0) _tokens[target] -= 1.0;
                    else
                    {
                        double boundary = _starts[target] > v.Position ? _starts[target] : _length;
                        move = Math.Max(0.0, boundary - 0.1 - v.Position);
                    }
                }
                v.Speed = move;
                v.Position = Mod(v.Position + move, _length);
            }
            _env.Update(1.0, Counts());                                                   // <-- ENVIRONMENT
        }

        public double AverageSpeed() => Vehicles.Average(v => v.Speed);
    }
}
