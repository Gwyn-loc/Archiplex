// Program.cs - scenario tests and a phased demo for the environment system.
// Run: dotnet run        (or: mcs *.cs && mono Program.exe)
using System;
using System.Collections.Generic;
using System.Linq;
using TrafficEnvironment;

namespace TrafficEnvironment.Demo
{
    class EnvironmentDemoProgram
{
    static int _passed, _failed;

    static void Check(string name, bool ok)
    {
        Console.WriteLine((ok ? "  PASS  " : "  FAIL  ") + name);
        if (ok) _passed++; else _failed++;
    }

    static EnvironmentSystem NewEnv(string weather, double wear = 8.0, bool random = false)
    {
        var env = new EnvironmentSystem(new WeatherSystem(weather, 1), wear, 3, random);
        env.AddSection("A", "Clay Rd", 300, 2, "clay");
        env.AddSection("B", "Rock Rd", 300, 2, "rocky");
        env.AddSection("C", "Sand Rd", 300, 2, "sandy");
        env.AddSection("D", "Loam Rd", 300, 2, "loamy");
        return env;
    }

    static void RunTests()
    {
        Console.WriteLine("Scenario tests");

        // 1. weather slows vehicles
        var env = NewEnv("sunny");
        double sunny = env.EffectiveSpeed("B", 14);
        env.Weather.SetWeather("heavy_rain");
        double rain = env.EffectiveSpeed("B", 14);
        env.Weather.SetWeather("foggy");
        double fog = env.EffectiveSpeed("B", 14);
        Check("heavy rain and fog are slower than sunny (" + sunny.ToString("0.0") + " > " + rain.ToString("0.0") + ", " + fog.ToString("0.0") + ")",
              sunny > rain && sunny > fog);

        // 2. wet roads are slipperier -> traction loss only when it is wet
        env = NewEnv("sunny");
        double dryChance = env.TractionLossChance("A");
        env.Weather.SetWeather("stormy");
        Check("traction loss: 0 when dry, > 0 in a storm", dryChance == 0 && env.TractionLossChance("A") > 0);

        // 3. heavy rain: clay deteriorates faster than rock, and gradually
        env = NewEnv("heavy_rain");
        env.Weather.SetWeather("heavy_rain");
        var seen = new List<double>();
        for (int i = 0; i < 1500; i++) { env.Update(1.0); if (i % 300 == 0) seen.Add(env.GetSection("A").Durability); }
        double clay = env.GetSection("A").Durability, rock = env.GetSection("B").Durability;
        Check("clay (" + clay.ToString("0.0") + ") wears faster than rocky (" + rock.ToString("0.0") + ") in heavy rain", clay < rock);
        Check("durability drops gradually, never in one jump", seen.Zip(seen.Skip(1), (a, b) => a - b).All(d => d >= 0 && d < 30));
        Check("water accumulates and soil gets soaked", env.GetSection("A").WaterLevel > 0.3 && env.GetSection("A").Moisture > 0.3);

        // 4. damage -> speed
        var road = env.GetSection("A");
        Check("damaged road (" + road.Condition() + ", " + road.Damage() + ") slows vehicles", road.RoadSpeedFactor() < 1.0);

        // 5. accident blocks a lane and slows traffic
        env = NewEnv("sunny");
        double before = env.EffectiveSpeed("D", 14);
        env.AddObstacle("D", "accident");
        Check("accident closes one of two lanes", env.AvailableLanes("D") == 1.0);
        Check("accident slows vehicles", env.EffectiveSpeed("D", 14) < before * 0.5);
        env.SetTraffic(new Dictionary<string, int> { ["D"] = 20 });
        double jam = env.GetSection("D").CongestionRatio();
        env.RemoveObstacle("D", "accident");
        env.SetTraffic(new Dictionary<string, int> { ["D"] = 20 });
        Check("same traffic is more congested with the lane blocked", jam > env.GetSection("D").CongestionRatio());

        // 6. flooding is automatic and can close a road
        env = NewEnv("stormy", 1.0);
        var sec = env.GetSection("A");
        for (int i = 0; i < 4000 && !sec.IsClosed(); i++) env.Update(1.0);
        Check("long storm floods clay road (water " + sec.WaterLevel.ToString("0.00") + ", closed=" + sec.IsClosed() + ")",
              sec.FindObstacle("flooded") != null);
        env.Weather.SetWeather("sunny");
        for (int i = 0; i < 4000 && sec.FindObstacle("flooded") != null; i++) env.Update(1.0);
        Check("flood recedes when the sun returns", sec.FindObstacle("flooded") == null);

        // 7. invalid placements are rejected, never crash
        env = NewEnv("stormy");
        Check("animals cannot appear in a storm", env.TryAddObstacle("A", "animals") == null);
        Check("unknown section rejected", env.TryAddObstacle("ZZ", "accident") == null);
        Check("unknown obstacle rejected", env.TryAddObstacle("A", "ufo") == null);
        env.AddObstacle("A", "accident");
        Check("duplicate obstacle rejected", env.TryAddObstacle("A", "accident") == null);
        Check("cannot close the last lane", env.TryAddObstacle("A", "fallen_tree") == null);
        bool threw = false;
        try { env.AddObstacle("A", "ufo"); } catch (InvalidPlacementException) { threw = true; }
        Check("AddObstacle throws InvalidPlacementException", threw);
        threw = false;
        try { env.AddSection("X", "Bad", 100, 2, "granite"); } catch (ArgumentException) { threw = true; }
        Check("unknown soil rejected", threw);
        threw = false;
        try { env.EffectiveSpeed("A", double.NaN); } catch (ArgumentException) { threw = true; }
        Check("NaN speed rejected", threw);

        // 8. repair restores durability
        env = NewEnv("heavy_rain");
        for (int i = 0; i < 1000; i++) env.Update(1.0);
        double worn = env.GetSection("A").Durability;
        env.RepairSection("A", 100);
        Check("repair restores durability (" + worn.ToString("0.0") + " -> " + env.GetSection("A").Durability.ToString("0.0") + ")",
              env.GetSection("A").Durability == 100);

        // 9. weather stays independent of roads
        var lone = new WeatherSystem("rainy", 2);
        lone.EnableRandomWeather(10, 20);
        for (int i = 0; i < 200; i++) lone.Update(1.0);
        Check("WeatherSystem runs alone with no environment attached", lone.Time == 200);

        Console.WriteLine("\n" + _passed + " passed, " + _failed + " failed\n");
    }

    static void Phase(EnvironmentSystem env, RingTraffic traffic, string weather, int ticks, string title)
    {
        env.Weather.SetWeather(weather);
        double sum = 0;
        for (int i = 0; i < ticks; i++) { traffic.Step(); sum += traffic.AverageSpeed(); }
        Console.WriteLine("\n=== " + title + ": " + ticks + " ticks of " + env.Weather.Current.Name +
                          " (average vehicle speed " + (sum / ticks).ToString("0.0") + " m/tick) ===");
        Console.WriteLine(env.FormatDashboard());
    }

    static void RunDemo()
    {
        var env = new EnvironmentSystem(new WeatherSystem("sunny", 3), 8.0, 3);
        string[,] layout = { { "S1", "Main St", "clay" }, { "S2", "River Rd", "sandy" }, { "S3", "Oak Ave", "loamy" },
                             { "S4", "Hill Rd", "rocky" }, { "S5", "Market St", "clay" }, { "S6", "Park Ln", "loamy" } };
        for (int i = 0; i < layout.GetLength(0); i++) env.AddSection(layout[i, 0], layout[i, 1], 300, 2, layout[i, 2]);
        var traffic = new RingTraffic(env);

        Console.WriteLine("Traffic demo");
        Phase(env, traffic, "sunny", 500, "Phase 1");
        env.AddObstacle("S3", "accident");
        Phase(env, traffic, "heavy_rain", 1200, "Phase 2 (accident on Oak Ave)");
        env.ClearObstacles("S3");
        Phase(env, traffic, "sunny", 600, "Phase 3 (recovery)");
        Phase(env, traffic, "foggy", 300, "Phase 4");
        Phase(env, traffic, "stormy", 600, "Phase 5");
        Console.WriteLine("\nLatest events:");
        foreach (var line in env.Events.Skip(Math.Max(0, env.Events.Count - 12))) Console.WriteLine("  " + line);
    }

    static int Main()
    {
        RunTests();
        RunDemo();
        return _failed == 0 ? 0 : 1;
    }
}
}
