"""Test British daily station files in several years: is the high dated exactly one day early, and what about lows and rain?"""
import collections, datetime, json, statistics
from past_weather_check import STORE, files, get, station

YEARS = (2018, 2022, 2024, 2026)
KINDS = {'TMAX': 'T2M_MAX', 'TMIN': 'T2M_MIN', 'PRCP': 'PRECTOTCORR'}


def ranks(values):
    order = sorted(range(len(values)), key=values.__getitem__)
    out = [0] * len(values)
    for place, i in enumerate(order):
        out[i] = place
    return out


def main():
    listed = []
    for line in get(STORE + 'ghcnd-inventory.txt')[1].decode().splitlines():
        if line[:2] == 'UK' and line[31:35] == 'TMAX' and int(line[41:45]) >= 1995:
            listed.append((line[:11], float(line[12:20]), float(line[21:30]), int(line[36:40]), int(line[41:45])))
    print('British stations with highs since 1995:', len(listed), 'still reporting in 2026:', sum(x[4] >= 2026 for x in listed), 'in 2025:', sum(x[4] >= 2025 for x in listed))
    print('By kind of id:', dict(collections.Counter(x[0][:3] for x in listed)))
    # NOAA has two kinds of British files: European climate data (UKE, UK0) and hourly reports made into days (UKM).
    chosen = [x for kind in ('UK0', 'UKE', 'UKM') for x in sorted((y for y in listed if y[0][:3] == kind), key=lambda y: (-y[4], y[0]))[:24][::3]] + [x for x in listed if x[0] in ('UKE00107650', 'UKM00003772')]
    tally = collections.Counter()
    for name, lat, lon, first, last in chosen:
        station(name, '2022-07-01')
        rows, files[name] = files[name], []
        for year in YEARS:
            values = {k: {r[1]: int(r[3]) / 10 for r in rows if r[1][:4] == str(year) and r[2] == k and not r[5].strip()} for k in KINDS}
            if len(values['TMAX']) < 100:
                continue
            code, body = get(f'https://power.larc.nasa.gov/api/temporal/daily/point?parameters={",".join(KINDS.values())}&community=AG&longitude={lon}&latitude={lat}&start={year - 1}1229&end={min(year * 10000 + 1231, 20261215)}&format=JSON')
            if code != 200:
                print('NASA', name, year, code)
                continue
            area = json.loads(body)['properties']['parameter']
            for kind, key in KINDS.items():
                out = {}
                for shift in (-2, -1, 0, 1, 2):
                    pairs = [(v, area[key].get(f'{datetime.datetime.strptime(d, "%Y%m%d") + datetime.timedelta(shift):%Y%m%d}', -999)) for d, v in values[kind].items()]
                    pairs = [p for p in pairs if p[1] > -90]
                    if len(pairs) < 90:
                        continue
                    if kind == 'PRCP':
                        x, y = zip(*pairs)
                        out[shift] = statistics.correlation(ranks(x), ranks(y))
                    else:
                        # The average gap to NASA, after taking out the constant difference between a station and its area.
                        out[shift] = -statistics.mean(abs((a - b) - statistics.mean(p[0] - p[1] for p in pairs)) for a, b in pairs)
                if out:
                    best = max(out, key=out.get)
                    tally[name[:3] + ' ' + kind, year, best] += 1
                    print('UK', name, year, kind, len(values[kind]), 'days, source', dict(collections.Counter(r[6] for r in rows if r[1][:4] == str(year) and r[2] == kind)), 'best', best, ' '.join(f'{s:+d}:{abs(v):.2f}' for s, v in out.items()))
    for (kind, year, best), n in sorted(tally.items()):
        print('TALLY', kind, year, f'{best:+d}', n)


if __name__ == '__main__':
    main()
