using System;
using System.Linq;
using WeatherSim;

class Program
{
    static void Main()
    {
        var weather = new WeatherSystem("sunny", seed: 3);
        weather.EnableRandomWeather(50, 150);
        for (int i = 0; i < 1500; i++) weather.Update(1.0);

        Console.WriteLine(weather.FormatDashboard());
        foreach (var line in weather.Events.Skip(Math.Max(0, weather.Events.Count - 10)))
            Console.WriteLine(line);
    }
}
