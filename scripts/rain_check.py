"""Compare our estimated chance of rain with official ones, using none of the miners' code.

US places: the National Weather Service. Nordic places: MET Norway's own probabilities, a region the estimate was not fitted to.
The first run, on 29 December 2026 at 09:41 UTC, also counted six-hour blocks that ran past the window, which made the Nordic chances too high.
"""
import datetime, json, math, statistics, time, urllib.parse, urllib.request

AGENT = {'User-Agent': 'IntelMesh/1.0 github.com/pawansatoshi/IntelMesh', 'Accept': 'application/json'}
US = {'Astoria OR': (46.19, -123.83), 'Forks WA': (47.95, -124.39), 'Eureka CA': (40.80, -124.16), 'Fresno CA': (36.75, -119.77), 'Barstow CA': (34.90, -117.02), 'Yuma AZ': (32.69, -114.63),
      'Flagstaff AZ': (35.20, -111.65), 'Moab UT': (38.57, -109.55), 'Twin Falls ID': (42.56, -114.46), 'Kalispell MT': (48.20, -114.31), 'Casper WY': (42.85, -106.31), 'Durango CO': (37.28, -107.88),
      'Roswell NM': (33.39, -104.52), 'Lubbock TX': (33.58, -101.86), 'Laredo TX': (27.51, -99.51), 'Beaumont TX': (30.08, -94.13), 'Enid OK': (36.40, -97.88), 'Salina KS': (38.84, -97.61),
      'Minot ND': (48.23, -101.30), 'Duluth MN': (46.79, -92.10), 'La Crosse WI': (43.80, -91.24), 'Marquette MI': (46.54, -87.40), 'Peoria IL': (40.69, -89.59), 'Joplin MO': (37.08, -94.51),
      'Jonesboro AR': (35.84, -90.70), 'Tupelo MS': (34.26, -88.70), 'Lafayette LA': (30.22, -92.02), 'Dothan AL': (31.22, -85.39), 'Valdosta GA': (30.83, -83.28), 'Naples FL': (26.14, -81.79),
      'Asheville NC': (35.60, -82.55), 'Beckley WV': (37.78, -81.19), 'Bristol TN': (36.59, -82.19), 'Erie PA': (42.13, -80.09), 'Utica NY': (43.10, -75.23), 'Bangor ME': (44.80, -68.77),
      'Montpelier VT': (44.26, -72.58), 'Salisbury MD': (38.36, -75.60), 'Hilo HI': (19.71, -155.08), 'Juneau AK': (58.30, -134.42), 'Ketchikan AK': (55.34, -131.65), 'Fairbanks AK': (64.84, -147.72)}
NORDIC = {'Bergen': (60.39, 5.32), 'Oslo': (59.91, 10.75), 'Stavanger': (58.97, 5.73), 'Trondheim': (63.43, 10.40), 'Bodo': (67.28, 14.40), 'Tromso': (69.65, 18.96), 'Alta': (69.97, 23.27), 'Lillehammer': (61.12, 10.47),
          'Kristiansand': (58.15, 8.00), 'Alesund': (62.47, 6.15), 'Roros': (62.57, 11.38), 'Stockholm': (59.33, 18.07), 'Gothenburg': (57.71, 11.97), 'Malmo': (55.60, 13.00), 'Umea': (63.83, 20.26), 'Kiruna': (67.86, 20.23),
          'Ostersund': (63.18, 14.64), 'Visby': (57.64, 18.30), 'Copenhagen': (55.68, 12.57), 'Aarhus': (56.16, 10.20), 'Esbjerg': (55.47, 8.45), 'Helsinki': (60.17, 24.94), 'Turku': (60.45, 22.27), 'Oulu': (65.01, 25.47), 'Rovaniemi': (66.50, 25.73)}
HOUR = 3600


def get(url):
    for wait in (2, 6, 0):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=30) as reply:
                return json.load(reply)
        except OSError as error:
            last = error
            time.sleep(wait)
    raise last


def stamp(text):
    return datetime.datetime.fromisoformat(text.replace('Z', '+00:00')).timestamp()


def model(series, start, end):
    """Millimetres, highest humidity and MET Norway's own highest chance, from blocks that lie wholly inside the window."""
    rows, mm, chance = [x for x in series if start <= x['at'] < end], 0, []
    for here, after in zip(rows, rows[1:] + [None]):
        hourly = 'next_1_hours' in here['data'] and not (after and after['at'] - here['at'] > HOUR)
        if here['at'] + (1 if hourly else 6) * HOUR > end:
            continue
        block = here['data'].get('next_1_hours' if hourly else 'next_6_hours', {}).get('details', {})
        mm += block.get('precipitation_amount', 0)
        chance += [block['probability_of_precipitation']] if 'probability_of_precipitation' in block else []
    return mm, max(x['data']['instant']['details']['relative_humidity'] for x in rows), max(chance, default=None)


def live():
    """Ask the live service and work out the same window from the source with this file's own code."""
    for place, window in (('Oslo', 24), ('Oslo', 48), ('Bergen', 72), ('Tromso', 120), ('Helsinki', 24), ('Singapore', 24), ('Tokyo', 72), ('Jakarta', 48), ('Mumbai', 120), ('Sydney', 240)):
        ours = get('https://intelmesh.pawansatoshi.workers.dev/v1/WEATHER_FORECAST_GENERAL?' + urllib.parse.urlencode({'location': place, 'window_hours': window}))['result']
        start, end = map(stamp, ours['when'].split(' to '))
        series = [{'at': stamp(x['time']), 'data': x['data']} for x in get(f"https://api.met.no/weatherapi/locationforecast/2.0/complete?lat={ours['latitude']:.3f}&lon={ours['longitude']:.3f}")['properties']['timeseries']]
        mm, humidity, own = model(series, start, end)
        heat = [x['data']['instant']['details']['air_temperature'] for x in series if start <= x['at'] < end]
        chance = estimate(mm, humidity) if own is None else own
        same = abs(ours['precipitation_probability_pct'] - chance) <= (10 if own is None else 1) and -.2 <= ours['precipitation_mm'] - mm <= 6 and ours['temp_max_c'] >= max(heat) - .2 and ours['temp_min_c'] <= min(heat) + .2
        print('LIVE', 'SAME' if same else 'DIFFERENT', place, window, ours['answer'], f'| own reading: {mm:.1f} mm in whole blocks, chance {chance}, {min(heat)} to {max(heat)}')


def estimate(mm, humidity):
    return min(95, max(5, 10 * round(10 / (1 + math.exp(4.08 - 2.5 * math.log10(1 + 10 * mm) - 0.84 * max(0, humidity - 70) / 30)))))


def report(name, pairs):
    if not pairs:
        return print(name, 'no pairs')
    gaps, middle = [e - o for e, o in pairs], statistics.median(o for _, o in pairs)
    print(f'{name}: {len(pairs)} pairs, {statistics.mean(map(abs, gaps)):.1f} points off on average, half within {statistics.median(map(abs, gaps)):.1f}, bias {statistics.mean(gaps):+.1f}, '
          f'same side of 50% in {sum((e >= 50) == (o >= 50) for e, o in pairs)}, always answering {middle:.0f}% would be {statistics.mean(abs(o - middle) for _, o in pairs):.1f} off')


def main():
    live()
    start = int(time.time() // HOUR * HOUR)
    out = {}
    for region, places in (('US', US), ('Nordic', NORDIC)):
        for name, (lat, lon) in places.items():
            try:
                series = [{'at': stamp(x['time']), 'data': x['data']} for x in get(f'https://api.met.no/weatherapi/locationforecast/2.0/complete?lat={lat}&lon={lon}')['properties']['timeseries']]
                hours = [] if region == 'Nordic' else [(stamp(x['startTime']), x['probabilityOfPrecipitation']['value'] or 0) for x in get(get(f'https://api.weather.gov/points/{lat},{lon}')['properties']['forecastHourly'])['properties']['periods']]
            except (OSError, KeyError, ValueError) as error:
                print('SKIPPED', name, repr(error)[:120])
                continue
            for window in (24, 48, 72, 120, 216):
                end = start + window * HOUR
                mm, humidity, own = model(series, start, end)
                covered = [p for at, p in hours if start <= at < end]
                official = own if region == 'Nordic' else max(covered) if len(covered) >= window * .9 else None
                if official is None:
                    continue
                pair = estimate(mm, humidity), official
                out.setdefault((region, window), []).append(pair)
                print('PAIR', region, name, window, 'h', f'{mm:.1f} mm', f'{humidity:.0f}%', 'estimate', pair[0], 'official', pair[1])
            time.sleep(.3)
    for (region, window), pairs in out.items():
        report(f'{region} {window} h', pairs)
    for region in ('US', 'Nordic'):
        every = [p for (r, _), pairs in out.items() if r == region for p in pairs]
        report(region + ' all', every)
        report(region + ' official 20 to 80%', [p for p in every if 20 <= p[1] <= 80])
        report(region + ' 1 to 5 days', [p for (r, w), pairs in out.items() if r == region and w <= 120 for p in pairs])


if __name__ == '__main__':
    main()
