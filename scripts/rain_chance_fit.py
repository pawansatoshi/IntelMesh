#!/usr/bin/env python3
"""Fit and test the chance of rain that miners/science.mjs estimates where no official one is published.

Reads docs/services/forecast/rain-chance-2026-12-29.csv: at 285 random places in the 48 states, the highest
hourly chance from the US National Weather Service, and MET Norway's rain and highest humidity for the same hours.
Half the places fit the rule, the other half test it. Standard library only.
"""
import csv, math, random
from pathlib import Path

rows = [{k: float(v) for k, v in r.items()} for r in csv.DictReader(open(Path(__file__).resolve().parents[1] / 'docs/services/forecast/rain-chance-2026-12-29.csv'))]
place = lambda r: (r['latitude'], r['longitude'])
places = sorted({place(r) for r in rows})
random.seed(1)
random.shuffle(places)
fitting = set(places[:len(places) // 2])
train, test = [r for r in rows if place(r) in fitting], [r for r in rows if place(r) not in fitting]
inputs = lambda r: (1, math.log10(1 + 10 * r['model_rain_mm']), max(0, r['highest_humidity_pct'] - 70) / 30)
chance = lambda w, x: 1 / (1 + math.exp(-sum(a * b for a, b in zip(w, x))))

w, data = [0, 0, 0], [(inputs(r), r['official_chance_pct'] / 100) for r in train]
for _ in range(4000):
    step = [0, 0, 0]
    for x, y in data:
        e = chance(w, x) - y
        step = [s + e * v for s, v in zip(step, x)]
    w = [a - 1.5 * s / len(data) for a, s in zip(w, step)]
off = sorted(abs(100 * chance(w, inputs(r)) - r['official_chance_pct']) for r in test)
print('places', len(fitting), 'fitted,', len(places) - len(fitting), 'tested')
print('weights', [round(x, 2) for x in w])
print('points off: average %.1f, half within %.1f, nine in ten within %.1f' % (sum(off) / len(off), off[len(off) // 2], off[int(0.9 * len(off))]))
