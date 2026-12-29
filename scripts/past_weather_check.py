"""Compare live answers about past days with NOAA's raw station files, using none of the miners' code.

The miner asks NOAA's data service. This reads the daily station files that NOAA publishes on Amazon's open data store.
"""
import csv, datetime, gzip, io, json, math, statistics, urllib.error, urllib.parse, urllib.request

STORE = 'https://noaa-ghcn-pds.s3.amazonaws.com/'
DAYS = [('Detroit', '2022-07-21'), ('Boston', '2026-09-03'), ('Wellington', '2026-11-02'), ('Chicago', '2024-01-16'), ('Phoenix', '2023-07-19'), ('Paris', '2019-07-25'), ('London', '2022-07-19'), ('Berlin', '2025-07-02'),
        ('Tokyo', '2024-07-29'), ('New Delhi', '2024-05-29'), ('Sydney', '2020-01-04'), ('Nairobi', '2025-03-10'), ('Sao Paulo', '2023-11-13'), ('Seattle', '2021-06-28'), ('Oslo', '2018-07-27'), ('Miami', '2026-10-15'), ('London', '2022-07-17'), ('London', '2022-07-18'), ('London', '2022-07-20'), ('Manchester', '2022-07-19'), ('Edinburgh', '2026-08-12'), ('Cape Town', '2024-02-10')]
PLACES = {'Manchester': (53.48, -2.24), 'Edinburgh': (55.95, -3.19), 'Cape Town': (-33.93, 18.42), 'Detroit': (42.33, -83.05), 'Boston': (42.36, -71.06), 'Wellington': (-41.29, 174.78), 'Chicago': (41.88, -87.63), 'Phoenix': (33.45, -112.07), 'Paris': (48.86, 2.35), 'London': (51.51, -0.13), 'Berlin': (52.52, 13.40),
          'Tokyo': (35.68, 139.69), 'New Delhi': (28.61, 77.21), 'Sydney': (-33.87, 151.21), 'Nairobi': (-1.29, 36.82), 'Sao Paulo': (-23.55, -46.63), 'Seattle': (47.61, -122.33), 'Oslo': (59.91, 10.75), 'Miami': (25.77, -80.19)}
NAMES = ['Detroit Metro', 'Greater Boston', 'Greater Noida, India', 'Central Falls, Rhode Island', 'Bay Area', 'Greater London', 'Downtown Los Angeles', 'Central, Louisiana']


def get(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'evidence-client/1.0'}), timeout=90) as reply:
            return reply.status, reply.read()
    except urllib.error.HTTPError as error:
        return error.code, error.read()
    except OSError as error:
        return 0, str(error).encode()


def ask(place, date):
    code, body = get('https://intelmesh.pawansatoshi.workers.dev/v1/WEATHER_FORECAST_VERIFY_GENERAL?' + urllib.parse.urlencode({'location': place, 'date': date}))
    try:
        reply = json.loads(body)
    except ValueError:
        reply = {}
    return code, reply.get('result') or reply.get('error') or {}, (reply.get('verification') or {}).get('checks') or []


def km(a, b, c, d):
    a, b, c, d = map(math.radians, (a, b, c, d))
    return 12742 * math.asin(math.sqrt(math.sin((c - a) / 2) ** 2 + math.cos(a) * math.cos(c) * math.sin((d - b) / 2) ** 2))


files = {}


def station(name, date):
    """TMAX, TMIN and PRCP of one station and day, without values that NOAA doubts."""
    if name not in files:
        code, body = get(STORE + 'csv.gz/by_station/' + name + '.csv.gz')
        files[name] = list(csv.reader(io.StringIO(gzip.decompress(body).decode()))) if code == 200 else []
    return {row[2]: (int(row[3]) / 10, row[7] if len(row) > 7 else '', row[6]) for row in files[name] if row[1] == date.replace('-', '') and row[2] in ('TMAX', 'TMIN', 'PRCP') and not row[5].strip()}


def main():
    code, body = get(STORE + 'ghcnd-inventory.txt')
    inventory = [(line[:11], float(line[12:20]), float(line[21:30]), int(line[36:40]), int(line[41:45])) for line in body.decode().splitlines() if line[31:35] == 'TMAX']
    print('inventory', code, len(inventory))
    for place, date in DAYS:
        code, ours, checks = ask(place, date)
        print('ASKED', place, date, code, ours.get('answer') or ours)
        if code != 200:
            continue
        for c in checks:
            if 'NCEI' in (c.get('source') or ''):
                raw = station(c['station'], date)
                if c['station'].startswith('UK'):
                    # British highs with source E are dated one day early, those with source S are not (scripts/station_day_uk.py).
                    before = station(c['station'], str(datetime.date.fromisoformat(date) - datetime.timedelta(1))).get('TMAX')
                    raw = {**raw, 'TMAX': before if before and before[2] == 'E' else raw.get('TMAX') if (raw.get('TMAX') or ' ' * 3)[2] != 'E' else None}
                pairs = [(c.get('high_c'), raw.get('TMAX')), (c.get('low_c'), raw.get('TMIN')), (c.get('precipitation_mm'), raw.get('PRCP'))]
                bad = [(a, b) for a, b in pairs if a is not None and (b is None or abs(a - b[0]) > .06)]
                print('  STATION', 'DIFFERENT' if bad else 'SAME', c['station'], c.get('name'), c.get('distance_km'), 'km', pairs)
        for c in checks:
            if 'NCEI' not in (c.get('source') or ''):
                print('  OTHER', json.dumps(c))
        lat, lon = PLACES[place]
        near = sorted((km(lat, lon, la, lo), s) for s, la, lo, first, last in inventory if first <= int(date[:4]) <= last and abs(la - lat) < .6)
        days = [(round(d), s, station(s, date)) for d, s in near[:14] if d <= 45]
        full = [(d, s, r) for d, s, r in days if not s.startswith('UK') and 'TMAX' in r and 'TMIN' in r and r['TMAX'][1] in ('', '2400')]
        if full:
            highs, lows = [r['TMAX'][0] for _, _, r in full], [r['TMIN'][0] for _, _, r in full]
            gap = ours['temp_max_c'] - statistics.median(highs), ours['temp_min_c'] - statistics.median(lows)
            print('  AREA', 'NEAR' if max(map(abs, gap)) <= 2 else 'FAR', f'high {gap[0]:+.1f}, low {gap[1]:+.1f} against the median of {len(full)} stations, highs {min(highs)} to {max(highs)}, lows {min(lows)} to {max(lows)}')
            if max(map(abs, gap)) > 2:
                for distance, name, values in days:
                    print('    FILE', distance, 'km', name, values)
        else:
            print('  AREA no station file within 45 km')
    for day in range(16, 22):
        print('HEATHROW', day, 'E', station('UKE00107650', f'2022-07-{day}').get('TMAX'), 'S', station('UKM00003772', f'2022-07-{day}').get('TMAX'), 'miner', ask('London', f'2022-07-{day}')[1].get('answer'))
    for name in NAMES:
        code, ours, _ = ask(name, '2026-12-20')
        print('NAME', name, '|', code, ours.get('location'), '|', ours.get('answer') or ours)


if __name__ == '__main__':
    main()
