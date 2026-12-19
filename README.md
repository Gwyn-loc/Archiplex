# Weather, Environmental Hazards and Road Durability System (C#)

Plain C#, no dependencies (works on .NET and Unity). Sewer durability is intentionally not included.

## Files
| File | Copy into your project? | Purpose |
|---|---|---|
| `Core/Weather.cs` | **Yes** | Independent weather: types, random changes, `WeatherChanged` event. Knows nothing about roads. |
| `Core/Environment.cs` | **Yes** | Soil, obstacles, road sections, deterioration, durability, flooding, and the `EnvironmentSystem` that links them to vehicles. |
| `Demo/TrafficDemo.cs`, `Demo/Program.cs`, `Demo/EnvironmentDemo.csproj` | **No** | Stand-in traffic sim, 21 scenario tests and a demo. Has its own `Main`, so leave it out of your project. |

Only the two `Core` files are needed. They have no `Main`, no demo code and no dependencies.

## Safe to drop into an existing project
- Everything lives in the namespace `TrafficEnvironment`, so nothing is added to your global namespace.
- Generic names that might already exist in your project were given prefixes: `EnvSection`, `EnvObstacle`, `EnvObstacleType`, `EnvSoilType`, `RoadConditions`, `SoilCatalog`, `ObstacleCatalog`, `EnvironmentTuning`. A test project with its own `Vehicle`, `Obstacle` and `EnvSection` classes compiles next to it with no clashes.
- Your classes are never touched. The system only reads ids and vehicle counts that you pass in, and answers questions about speed and lanes.

## Components, classes and key members
| Component | Class / function | What it does |
|---|---|---|
| Weather | `WeatherType`, `WeatherSystem` (`SetWeather`, `EnableRandomWeather`, `Update`, `Current`, `WeatherChanged`) | Holds visibility, rain, wind, cloud cover. |
| Weather -> road effects | `WeatherEffects.For()`, `SpeedFactor()` | Friction, accident risk, wear bonus per weather. Lives in `Environment.cs` so weather stays road-free. |
| Soil | `EnvSoilType`, `SoilCatalog.All` | `BaseWear`, `Runoff`, `Drainage`, `Drying`, `WetWeakness`, `ShiftRate`. |
| Obstacles | `EnvObstacleType`, `ObstacleCatalog.All`, `EnvObstacle` | `SpeedFactor`, `LanesBlocked`, duration, weather restrictions. |
| Road | `EnvSection` | `Durability` (0-100), `WaterLevel`, `Moisture`, `Age`, `Vehicles`, `Obstacles`; `SoilStability()`, `Condition()`, `Damage()`, `AvailableLanes()`, `CongestionLevel()`, `Update()`, `Repair()`. |
| Conditions | `RoadConditions.Rows` | 90-100 Excellent (no damage), 70-89 Good (small cracks), 40-69 Fair (large cracks / uneven surface), 20-39 Poor (potholes), 0-19 Critical (severely damaged). |
| Coordinator | `EnvironmentSystem` | `Update`, `AddObstacle`, `TryAddObstacle`, `EffectiveSpeed`, `TractionLossChance`, `AvailableLanes`, `IsClosed`, `RepairSection`, `FormatDashboard`. |
| Errors | `InvalidPlacementException` | Bad obstacle placement. Bad numbers/ids throw `ArgumentException`. `TryAddObstacle` never throws. |
| Tuning | `EnvironmentTuning` | Every rate and limit in one place. |

## How the systems interact
1. **Rain -> water:** `rain x RunoffRate x soil.Runoff` fills `WaterLevel`; `soil.Drainage` drains it (faster when deeper).
2. **Water -> soil:** `Moisture` rises toward the wetter of surface water and direct rain; each soil dries at its own rate.
3. **Soil -> stability:** `1 - WetWeakness x Moisture - age shift`. Clay loses up to 70 % when soaked; sand also loses stability with age.
4. **Stability + weather + traffic + age -> wear:** `BaseWear x soil.BaseWear x (1 + weatherWear) x exposure x instability + TrafficWear x vehicles`. Wear is applied every tick, so durability falls gradually.
5. **Durability -> damage -> speed:** the condition table gives the damage type and a speed factor. Fair roads on unstable soil show "Uneven surface" (extra x0.9).
6. **Water -> flooding:** at 70 % water a `flooded` obstacle appears (slow); at 97 % the road is closed (speed 0, no lanes). It recedes below 40 %.
7. **Obstacles -> lanes -> congestion:** `AvailableLanes = Lanes - blocked`; capacity shrinks, so the same vehicles give a higher congestion ratio (Free / Light / Moderate / Heavy / Jammed / Closed). The last half lane can never be blocked.
8. **Vehicle speed:** `base x weatherSpeed x roadCondition x worstObstacle x (1 - 0.3 x water) x gusts`, never below 5 % unless closed.
9. **Grip -> skids:** `Friction` = weather grip, reduced by standing water and damage; `TractionLossChance` is 0 on dry healthy roads.
10. **Random events:** accident chance rises with bad weather, traffic and damage; fallen trees with wind; manholes in storms on worn roads; construction on poor roads (it repairs +30 when it finishes).

## Integrating into your project
1. Copy `Core/Weather.cs` and `Core/Environment.cs` into your project and add `using TrafficEnvironment;`.
2. Create it once, and add one section per road section you already have (use your own ids, converted with `.ToString()` if they are numbers):
   ```csharp
   var weather = new WeatherSystem("sunny");
   var env = new EnvironmentSystem(weather, wearScale: 1.0);
   env.AddSection("S1", "Main St", lengthM: 300, lanes: 2, soil: "clay");
   ```
3. In your existing update loop add **one line**:
   ```csharp
   env.Update(dt, vehicleCountsPerSection);                 // advances weather + environment
   env.Update(dt, counts, advanceWeather: false);           // if YOUR code already calls weather.Update(dt)
   ```
4. In your existing vehicle movement, **multiply** your own speed (any unit) by the multiplier:
   ```csharp
   // before:  speed = vehicle.BaseSpeed;
   speed = vehicle.BaseSpeed * env.SpeedMultiplier(vehicle.SectionId);   // 0 = road closed
   ```
   Optional extras: `env.AvailableLanes(id)` / `env.IsClosed(id)` for entry capacity, `env.TractionLossChance(id)` for skids, `env.EffectiveSpeed(id, base)` if you prefer a ready speed.
5. Show its messages in your own log or UI: `env.EventLogged += line => yourLog.Add(line);`
6. Change things at any time: `weather.SetWeather("stormy")`, `env.TryAddObstacle("S1","accident")`, `env.RepairSection("S1")`, `weather.EnableRandomWeather()`.
7. Read data for your own display: `section.Durability`, `Condition()`, `Damage()`, `Soil.Name`, `Obstacles`, `CongestionLevel()`, plus `RoadConditions.Color()` / `RoadConditions.CongestionColor()` for colours. `env.FormatDashboard()` gives a ready text table.

Notes: `lengthM` only affects road capacity (about 7.5 length units per jammed vehicle; change `EnvironmentTuning.VehicleSpace` if your units differ). Use a large `wearScale` (for example 8) for short demos and 1.0 for long runs.

## Run the tests
`cd Demo && dotnet run`  (the `.csproj` is provided but untested), or with Mono: `mcs -out:envsim.exe Core/*.cs Demo/*.cs && mono envsim.exe`.
