"""Find countries whose daily station files at NOAA date the high or low a day early or late.

For up to three stations a country, the daily values of May to August 2022 are compared with NASA POWER's for the same
day, the day before and the day after. The shift with the best correlation should be 0.
"""
import collections, json, statistics
from past_weather_check import STORE, files, get, station

COUNTRIES = 'UK EI FR GM SP PO IT SZ AU NL BE LU DA NO SW FI IC PL EZ LO HU RO BU GR TU RS UP JA KS CH IN PK TH MY SN ID RP AS NZ CA MX BR AR CI CO PE SF KE NI EG MO IS SA AE'.split()


def main():
    listed = collections.defaultdict(list)
    for line in get(STORE + 'ghcnd-inventory.txt')[1].decode().splitlines():
        if line[31:35] == 'TMAX' and int(line[36:40]) <= 2022 <= int(line[41:45]):
            listed[line[:2]].append((line[:11], float(line[12:20]), float(line[21:30])))
    import datetime
    start = datetime.date(2022, 5, 1)
    days = [start + datetime.timedelta(i) for i in range(123)]
    for country in COUNTRIES:
        options, done = listed[country], 0
        for name, lat, lon in options[::max(1, len(options) // 8)]:
            if done == 3:
                break
            values = {k: {} for k in ('TMAX', 'TMIN')}
            source = collections.Counter()
            station(name, '2022-07-01')
            for row in files[name]:
                if row[1][:6] in ('202205', '202206', '202207', '202208') and row[2] in values and not row[5].strip():
                    values[row[2]][row[1]] = int(row[3]) / 10
                    source[row[6]] += 1
            files[name] = []
            if len(values['TMAX']) < 90:
                continue
            code, body = get(f'https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M_MAX,T2M_MIN&community=AG&longitude={lon}&latitude={lat}&start=20220430&end=20220902&format=JSON')
            if code != 200:
                print('NASA', name, code)
                continue
            area, out = json.loads(body)['properties']['parameter'], {}
            for kind, key in (('TMAX', 'T2M_MAX'), ('TMIN', 'T2M_MIN')):
                for shift in (-1, 0, 1):
                    pairs = [(values[kind][f'{d:%Y%m%d}'], area[key][f'{d + datetime.timedelta(shift):%Y%m%d}']) for d in days if f'{d:%Y%m%d}' in values[kind]]
                    pairs = [p for p in pairs if p[1] > -90]
                    if len(pairs) > 60:
                        out[kind, shift] = round(statistics.correlation(*zip(*pairs)), 2)
            best = {kind: max((v, -abs(s), s) for (k, s), v in out.items() if k == kind)[2] for kind in ('TMAX', 'TMIN') if any(k == kind for k, _ in out)}
            print('SHIFTED' if any(best.values()) else 'SAME DAY', country, name, dict(source), 'best', best, ' '.join(f'{k}{s:+d}:{v}' for (k, s), v in out.items()))
            done += 1


if __name__ == '__main__':
    main()
