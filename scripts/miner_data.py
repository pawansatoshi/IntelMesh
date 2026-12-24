"""Build the reference tables in miners/data from their official downloads.

Usage: python scripts/miner_data.py <output folder>
worldbank.mjs   World Development Indicators bulk file, World Bank, CC BY 4.0
tokens.mjs      Contract addresses from the Uniswap Labs Default token list
more-places.mjs GeoNames towns above 15,000 people, CC BY 4.0, and OurAirports codes, public domain
"""
import csv, io, json, re, sys, unicodedata, urllib.request, zipfile
from pathlib import Path

WDI = "https://databank.worldbank.org/data/download/WDI_CSV.zip"
TOKENS = "https://tokens.uniswap.org"
TOWNS = "https://download.geonames.org/export/dump/cities15000.zip"
COUNTRIES = "https://download.geonames.org/export/dump/countryInfo.txt"
AIRPORTS = "https://davidmegginson.github.io/ourairports-data/airports.csv"
SERIES = ["SL.UEM.TOTL.ZS", "FP.CPI.TOTL.ZG", "NY.GDP.MKTP.KD.ZG", "SL.UEM.1524.ZS"]
CHAINS = {1: "ethereum", 10: "optimism", 137: "polygon", 8453: "base", 42161: "arbitrum"}
# Wrapped copies of coins that live on their own chain. Their supply is not the coin's supply.
FOREIGN = set("BTC ETH SOL BNB AVAX XRP ADA DOGE TRX DOT TON LTC BCH NEAR ATOM SUI APT XLM HBAR FIL ICP XMR ZEC POL MATIC".split())


def get(url):
    request = urllib.request.Request(url, headers={"User-Agent": "evidence-client/1.0"})
    return urllib.request.urlopen(request, timeout=300).read()


def quote(text):
    return "`" + text.replace("\\", "\\\\").replace("`", "\\`").replace("${", "\\${") + "`"


def key(text):
    """The same folding as words() in miners/text.mjs."""
    text = "".join(c for c in unicodedata.normalize("NFKD", text) if not unicodedata.category(c).startswith("M")).lower()
    for a, b in (("ø", "o"), ("æ", "ae"), ("ß", "ss"), ("ł", "l"), ("đ", "d")):
        text = text.replace(a, b)
    return " ".join(re.sub(r"[^\w]+|_", " ", text).split())


def worldbank(series, countries, date):
    """series: {code: {ISO3: [name, {year: value}]}}. One line per country: ISO3|ISO2|name|series|first year|values."""
    two, lines = {iso3: iso2 for iso2, iso3 in countries}, []
    for iso3 in sorted({c for rows in series.values() for c in rows}):
        for number, code in enumerate(SERIES):
            name, values = series[code].get(iso3, ["", {}])
            years = sorted(map(int, values))
            if years:
                run = ",".join("" if str(y) not in values else "%g" % round(values[str(y)], 3) for y in range(years[0], years[-1] + 1))
                lines.append("|".join([iso3, two.get(iso3, ""), name, str(number), str(years[0]), run]))
    return ("// World Development Indicators, World Bank, CC BY 4.0, https://databank.worldbank.org. Built by scripts/miner_data.py.\n"
            "// ISO3|ISO2|name|series number|first year|one value per year\n"
            "export const published=%s\nexport const series=%s\nexport default %s\n" % (json.dumps(date), json.dumps(SERIES), quote("\n".join(lines) + "\n")))


def tokens(rows, stamp):
    out = {}
    for chain, symbol, address, _ in rows:
        name = CHAINS.get(chain)
        if name and re.fullmatch(r"[A-Za-z0-9.]{2,12}", symbol) and symbol.upper() not in FOREIGN:
            out.setdefault(name, {}).setdefault(symbol, set()).add(address)
    text = "\n".join(name + "|" + ",".join(s + ":" + next(iter(a)) for s, a in sorted(found.items()) if len(a) == 1) for name, found in sorted(out.items()))
    return "// Contract addresses from the Uniswap Labs Default token list, %s. Built by scripts/miner_data.py.\n// A symbol that names two contracts on one chain is left out.\nexport default %s\n" % (stamp, quote(text))


def places(towns, airports, known):
    """Towns that places.mjs lacks, largest first, keyed by the folded name so that a lookup is one text search."""
    lines, seen = [], set()
    for name, country, state, lat, lon, _ in sorted(towns, key=lambda t: -t[5]):
        if (name, country, state) not in known and (key(name), country, state) not in seen:
            seen.add((key(name), country, state))
            lines.append("|".join([key(name), name, country, state, "%.3f" % float(lat), "%.3f" % float(lon)]))
    codes = ["|".join([code, name.replace("|", " "), country, "%.3f" % float(lat), "%.3f" % float(lon)]) for code, name, country, lat, lon in sorted(airports)]
    return ("// Smaller GeoNames places, CC BY 4.0, https://www.geonames.org: folded name|name|country|US state|latitude|longitude\n"
            "export const towns=%s\n// OurAirports, public domain, https://ourairports.com/data/: IATA code|name|country|latitude|longitude\nexport const airports=%s\n"
            % (quote("\n" + "\n".join(lines) + "\n"), quote("\n" + "\n".join(codes) + "\n")))


def main(out):
    out = Path(out)
    archive = zipfile.ZipFile(io.BytesIO(get(WDI)))
    member = archive.getinfo("WDICSV.csv")
    found = {code: {} for code in SERIES}
    with archive.open(member) as raw:
        reader = csv.reader(io.TextIOWrapper(raw, encoding="utf-8-sig"))
        years = [(i, c) for i, c in enumerate(next(reader)) if c.isdigit()]
        for row in reader:
            if row[3] in found:
                found[row[3]][row[1]] = [row[0], {y: float(row[i]) for i, y in years if row[i]}]
    countries = [line.split("\t")[:2] for line in get(COUNTRIES).decode().splitlines() if line and line[0] != "#"]
    (out / "worldbank.mjs").write_text(worldbank(found, countries, "%d-%02d-%02d" % member.date_time[:3]))
    listed = json.loads(get(TOKENS))
    (out / "tokens.mjs").write_text(tokens([[t["chainId"], t["symbol"], t["address"], t["name"]] for t in listed["tokens"]], listed["timestamp"][:10]))
    towns = [line.split("\t") for line in zipfile.ZipFile(io.BytesIO(get(TOWNS))).read("cities15000.txt").decode().splitlines()]
    airports = [r for r in csv.DictReader(io.StringIO(get(AIRPORTS).decode())) if re.fullmatch("[A-Z]{3}", r["iata_code"]) and r["scheduled_service"] == "yes" and r["type"] in ("large_airport", "medium_airport")]
    (out / "more-places.mjs").write_text(places(
        [[f[1], f[8], f[10] if f[8] == "US" else "", f[4], f[5], int(f[14])] for f in towns if f[7] != "PPLX"],
        [[r["iata_code"], r["name"], r["iso_country"], r["latitude_deg"], r["longitude_deg"]] for r in airports], known_places(out)))


def known_places(folder):
    text = (Path(folder) / "places.mjs").read_text().split("`")[1]
    return {tuple(line.split("|")[:3]) for line in text.splitlines()}


if __name__ == "__main__":
    main(sys.argv[1])
