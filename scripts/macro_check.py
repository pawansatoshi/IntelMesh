"""Compare live answers about the current year with other publications of the same statistics, using none of the miners' code.

Unemployment and inflation of European countries: Eurostat's SDMX service (the miner reads another service of Eurostat, or the OECD).
Unemployment elsewhere: FRED, which carries the US Bureau of Labor Statistics and the OECD's series.
"""
import csv, datetime, io, json, urllib.error, urllib.parse, urllib.request

AGENT = {'User-Agent': 'IntelMesh/1.0 github.com/pawansatoshi/IntelMesh', 'Accept': '*/*', 'Accept-Language': 'en'}
YEAR = datetime.datetime.now(datetime.timezone.utc).year
EUROSTAT = 'https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/'
EUROPE = {'EUR': 'EA21', 'European Union': 'EU27_2020', 'Germany': 'DE', 'France': 'FR', 'Spain': 'ES', 'Greece': 'EL', 'Bulgaria': 'BG'}
FRED = {'United States': 'UNRATE', 'Japan': 'LRHUTTTTJPM156S', 'South Korea': 'LRHUTTTTKRM156S', 'Canada': 'LRHUTTTTCAM156S', 'United Kingdom': 'LRHUTTTTGBM156S'}


def get(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=40) as reply:
            return reply.status, reply.read().decode()
    except urllib.error.HTTPError as error:
        return error.code, error.read().decode(errors='replace')
    except OSError as error:
        return 0, str(error)


def ask(**query):
    code, text = get('https://intelmesh.pawansatoshi.workers.dev/v1/MACRO_ECONOMIC_INDICATOR_GENERAL?' + urllib.parse.urlencode(query))
    try:
        reply = json.loads(text)
    except ValueError:
        reply = {}
    return code, reply.get('result') or reply.get('error') or {}, (reply.get('verification') or {}).get('status')


def table(text, when, value):
    return {row[when][:7]: float(row[value]) for row in csv.DictReader(io.StringIO(text)) if row.get(value) not in (None, '', '.')}


def show(place, ours, status, other, note, allowed=0.05):
    period, value = ours.get('period'), ours.get('rate_pct')
    theirs = other.get(period)
    word = 'NOT COMPARED' if theirs is None or value is None else 'SAME' if abs(theirs - value) <= allowed else 'DIFFERENT'
    print(word, place, '| ours', period, value, status, '|', note, theirs, '| its newest', max(other.items(), default=None), '|', ours.get('answer') or ours)


def main():
    for place, geo in EUROPE.items():
        code, text = get(f'{EUROSTAT}une_rt_m/M.SA.TOTAL.PC_ACT.T.{geo}?lastNObservations=6&format=SDMX-CSV')
        _, ours, status = ask(country=place, year=YEAR, indicator='unemployment rate')
        show(place + ' unemployment', ours, status, table(text, 'TIME_PERIOD', 'OBS_VALUE') if code == 200 else {}, f'Eurostat {code}')
    for place, series in FRED.items():
        code, text = get(f'https://fred.stlouisfed.org/graph/fredgraph.csv?id={series}&cosd={YEAR - 1}-06-01')
        _, ours, status = ask(country=place, year=YEAR, indicator='unemployment rate')
        show(place + ' unemployment', ours, status, table(text, 'observation_date', series) if code == 200 else {}, f'FRED {code}')
    for query in ({'country': 'EUR', 'year': YEAR}, {'country': 'India', 'year': YEAR}, {'country': 'Brazil', 'year': YEAR}, {'country': 'Nigeria', 'year': YEAR}, {'country': 'EUR', 'year': YEAR, 'indicator': 'inflation'},
                  {'country': 'United States', 'year': YEAR, 'indicator': 'inflation'}, {'country': 'United States', 'year': YEAR, 'indicator': 'gdp growth'}, {'country': 'United States', 'year': YEAR - 1},
                  {'country': 'Germany', 'year': 2019}, {'country': 'Germany', 'year': YEAR + 1}, {'country': 'Euroland', 'year': YEAR}):
        code, ours, status = ask(**query)
        print('ASKED', json.dumps(query), code, status, ours.get('requested_year'), ours.get('answer') or ours)


if __name__ == '__main__':
    main()
