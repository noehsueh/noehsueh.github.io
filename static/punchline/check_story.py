"""Check the published numbers against the saved notebook tables, without the raw archive."""
import csv
import json
import re
from collections import Counter
from pathlib import Path
from math import log
from statistics import mean, median, quantiles

N_TOPICS = 8
CONCENTRATION_EXAMPLE = 614

WEB = Path(__file__).resolve().parent


def table(name):
    with (WEB / 'data/notebook' / f'{name}.csv').open(encoding='utf-8') as stream:
        return list(csv.DictReader(stream))


# Local downloads must match the same checkout used by results.ipynb.
for name in ("themes", "featured_captions", "mixed_baseline", "compression", "curves", "deciles", "cases", "neighbors"):
    download = WEB / "data/notebook" / f"{name}.csv"
    source = WEB.parent / "outputs/tables" / download.name
    assert download.read_bytes() == source.read_bytes(), f"Stale notebook download: {download.name}"

story = json.loads((WEB / 'data/story.json').read_text())
dots = json.loads((WEB / 'data/dot-data.json').read_text())
lines = [row for row in table('featured_captions') if row['contest_id'] == '776']
assert len(lines) == story['phrase']['total'] == len(dots['phraseBins'])
assert sum('working from home' in row['caption'].lower() for row in lines) == story['phrase']['working'] == 970
assert dots['phraseBins'].count('1') == 970 and dots['phraseBins'].count('2') == 72
assert sum(story['groups_776']['size']) == dots['n_scored'] == 7540
assert len([v for v in dots['originality'] if v is not None]) == dots['n_scored']

# Act III: where every "now" and "still" caption stands, with 0 as the best rated.
pair = story['now_still']
named = {marker['caption'] for marker in pair['markers']}
by_rating = sorted(range(len(lines)), key=lambda i: (-float(lines[i]['mean']), lines[i]['caption'] not in named, i))
assert set(by_rating[:len(dots['favorites'])]) == set(dots['favorites'])
for word in ['now', 'still']:
    ranks = [rank for rank, i in enumerate(by_rating) if re.search(r'\bwork(s|ing)? from home\b', lines[i]['caption'], re.I)
             and re.search(rf'\b{word}\b', lines[i]['caption'], re.I)]
    assert ranks == pair[word]['ranks'] and len(ranks) == pair[word]['entries']
    assert sum(rank < len(dots['favorites']) for rank in ranks) == pair[word]['favorites']
now, still = (set(pair[word]['ranks']) for word in ('now', 'still'))
assert len(now | still) == pair['unique'] == 214
assert len(now & still) == pair['overlap'] == 1
park = [r for r in table('featured_captions') if r['contest_id'] == '625']
assert len(park) == story['park']['n']
for marker in story['park']['markers']:
    row = next(r for r in park if r['caption'] == marker['caption'])
    assert marker['place'] == 1 + sum(float(other['mean']) > float(row['mean']) for other in park)
assert sorted(m['place'] for m in story['park']['markers']) == [1, 26, 1831]
for marker in pair['markers'] + story['final_four']['markers']:
    row = next(row for row in lines if row['caption'] == marker['caption'])
    assert marker['place'] == 1 + sum(float(other['mean']) > float(row['mean']) for other in lines)
assert all(by_rating[marker['place'] - 1] == next(i for i, row in enumerate(lines) if row['caption'] == marker['caption'])
           for marker in pair['markers'])

samples = dots['vectorExamples']
assert [dot['id'] for dot in samples] == [dots['references'][0], *dots['examples']]
assert len({dot['id'] for dot in samples}) == 3
assert ''.join(dots['phraseBins'][dot['id']] for dot in samples) == '110'
assert all(lines[dot['id']]['caption'] == dot['text'] for dot in samples)
# The ending returns to the two captions separated by “Yep”.
assert 1 + sum(float(r['mean']) > float(lines[samples[0]['id']]['mean']) for r in lines) == 48
assert next(m['place'] for m in pair['markers'] if m['caption'] == samples[1]['text']) == 324

deciles = table('deciles')
curves = table('curves')
inverted = {}
for name, profile in story['profiles'].items():
    model = [row for row in curves if row['measure'] == name]
    assert len(model) == profile['count']
    assert sum(int(row['n']) for row in model) == profile['entries']
    inverted[name] = {int(row['contest_id']) for row in model if row['shape'] == 'Inverted U'}
    assert len(inverted[name]) == profile['inverted']
    for i in range(10):
        group = [r for r in deciles if r['measure'] == name and int(r['decile']) == i + 1]
        for metric in ['mean', 'hit_rate']:
            point = profile[metric][i]
            assert abs(point['estimate'] - mean(float(r[metric]) for r in group)) < .000051
            assert point['low'] <= point['estimate'] <= point['high']
        if name == 'svd':
            room = next(r for r in group if r['contest_id'] == '776')
            assert int(room['captions']) == story['groups_776']['size'][i]
            assert round(float(room['hit_rate']) * int(room['captions']) / 100) == story['groups_776']['hits'][i]

assert story['peaks']['both'] == len(inverted['svd'] & inverted['minilm']) == 19
assert len(story['peaks']['positions']) == len(inverted['svd']) == 155
assert round(median(story['peaks']['positions']), 1) == 32.7
assert Counter(r['shape'] for r in story['fits']) == story['shapes']
assert len(story['fits']) == story['profiles']['svd']['count'] == 376
assert len(story['cases']) == 5
# The notes beside the cartoons say which shapes change under MiniLM.
assert {row['contest_id']: row['shape'] for row in curves if row['measure'] == 'minilm' and row['contest_id'] in story['cases']} == {
    '803': 'Falling', '558': 'Falling', '776': 'Inverted U', '837': 'Inverted U', '606': 'Rising'}
with (WEB / 'sources/case_837.csv').open() as stream:
    crossword = list(csv.DictReader(stream))
assert {row['shape'] for row in story['fits'] if str(row['id']) in story['cases']} == set(story['shapes'])
for cid, example in story['cases'].items():
    assert (WEB / 'assets/images' / ('room.jpg' if cid == '776' else f'{cid}.jpg')).is_file()
    quotes = crossword if cid == '837' else [r for r in table('cases') if r['contest_id'] == cid]
    assert len(quotes) == len(example['lines']) == 3
    for quote, result in zip(quotes, example['lines']):
        assert result['caption'] == quote['caption']
        assert abs(example['observed'][result['decile'] - 1] - float(quote['decile_mean'])) < .001

assert story['peaks']['small'] == sum(r['measure'] == 'svd' and r['shape'] == 'Inverted U'
                                      and float(r['movement']) < 2 for r in curves) == 23
assert story['peaks']['significant'] == 25
assert story['compression'] == Counter(row['setting'] for row in table('compression') if row['shape'] == 'Inverted U')
assert [story['freezer'][k]['rank'] for k in ('svd', 'tfidf', 'minilm')] == [7, 94, 96]

topic_model = json.loads((WEB / 'data/topic-model.json').read_text())
room = topic_model['topics']
assignments = topic_model['assignments']
contests = topic_model['contests']
assert {int(cid) for cid in contests} == {r['id'] for r in story['fits']}
assert all(len(counts) == N_TOPICS and min(counts) >= 0 and sum(counts) > 0 for counts in contests.values())
assert len(assignments) == len(lines)
assert assignments == ''.join('x' if r['theme_nmf'] == '-1' else r['theme_nmf'] for r in lines)
assert sum(r['entries'] for r in room) == 4459
assert sum(r['favorites'] for r in room) == 406
assert len({r['id'] for r in room}) == N_TOPICS
assert assignments.count('x') == len(lines) - sum(contests['776'])
topic_favorites = Counter(assignments[i] for i in dots['favorites'])
for topic in room:
    members = [row for row, label in zip(lines, assignments) if label == str(topic['id'])]
    assert topic['favorites'] <= topic['entries'] == len(members) == contests['776'][topic['id']]
    assert topic['favorites'] == topic_favorites[str(topic['id'])]
    assert topic['quote'] in [r['caption'] for r in members]

remote_topic = next(topic for topic in room if topic['keywords'][0] == 'work home')
house_calls = next(topic for topic in room if 'make house' in topic['keywords'][:3])
assert (remote_topic['entries'], remote_topic['favorites']) == (1687, 90)
assert (house_calls['entries'], house_calls['favorites']) == (336, 50)
for bin_id in '12':
    assert Counter(label for label, bin_value in zip(assignments, dots['phraseBins']) if bin_value == bin_id).most_common(1)[0][0] == str(remote_topic['id'])

assert all((float(row['theme_coverage']) >= .10) == (label != 'x') for row, label in zip(lines, assignments))
# The count-to-rate reversal narrated in Act I.
garage = next(topic for topic in room if topic['id'] == 6)
assert (garage['entries'], garage['favorites']) == (495, 78)
assert remote_topic == room[0] == max(room, key=lambda t: t['favorites'])
by_rate = sorted(room, key=lambda t: t['favorites'] / t['entries'])
assert (by_rate[0], by_rate[-1]) == (remote_topic, garage)
assert next(float(r['funniness']) for r in lines if r['caption'] == garage['quote']) >= .9
comparison = topic_model['comparison']
assert comparison['contest'] == CONCENTRATION_EXAMPLE
comparison_id = str(comparison['contest'])
assert (WEB / 'assets/images' / f'{comparison_id}.jpg').is_file()
assert len(comparison['keywords']) == N_TOPICS and all(comparison['keywords'])
assert comparison['total'] == sum(r['contest_id'] == comparison_id for r in table('featured_captions'))

# Recover the histogram and paired rates independently from the notebook counts.
themes = [r for r in table('themes') if r['model'] == 'nmf']
assert len(themes) == len(contests) * N_TOPICS
room_terms = {int(row['theme']): row['keywords'].split(', ') for row in themes if row['contest_id'] == '776'}
assert {topic['id']: topic['keywords'] for topic in room} == room_terms
eligible = {}
for row in themes:
    cid, idx = row['contest_id'], int(row['theme'])
    size = int(row['captions'])
    assert contests[cid][idx] == size
    if size >= 30:
        eligible.setdefault(cid, []).append((size, idx, int(row['top'])))
scores = {}
for cid, counts in contests.items():
    shares = [size / sum(counts) for size in counts if size]
    scores[cid] = 1 + sum(x * log(x) for x in shares) / log(N_TOPICS)
assert round(scores[comparison_id], 3) == .039 and round(scores['776'], 3) == .122
baseline = topic_model['baseline']
mixed = table('mixed_baseline')
limit = quantiles([float(r['concentration']) for r in mixed], n=20, method='inclusive')[-1]
assert len(mixed) == baseline['draws'] == 100
assert abs(baseline['limit'] - limit) < 1e-10
assert baseline['above'] == sum(v > limit for v in scores.values()) == 180
assert round(baseline['real'], 3) == round(mean(scores.values()), 3) == .060
assert round(baseline['mixed'], 3) == round(mean(float(r['concentration']) for r in mixed), 3) == .027
assert [round(baseline[k] * 100, 1) for k in ('assignedReal', 'assignedMixed')] == [51.1, 33.0]

popularity = topic_model['popularity']
rates = popularity['rates']
assert set(rates) == {cid for cid, rows in eligible.items() if len(rows) >= 2}
assert len(rates) == 373
assert rates['776']['largest'] < rates['776']['rest']
assert rates[comparison_id]['largest'] > rates[comparison_id]['rest']
for cid, pair in rates.items():
    largest, *rest = sorted(eligible[cid], key=lambda t: (-t[0], t[1]))
    assert abs(pair['largest'] - 100 * largest[2] / largest[0]) < .000006
    assert abs(pair['rest'] - 100 * sum(r[2] for r in rest) / sum(r[0] for r in rest)) < .000006
    assert all(0 <= v <= 20 for v in pair.values())
assert popularity['wins'] == sum(pair['largest'] > pair['rest'] for pair in rates.values()) == 179
for key in ('largest', 'rest'):
    assert abs(popularity[key] - mean(pair[key] for pair in rates.values())) < .000006
assert [round(popularity['difference'][key], 2) for key in ('estimate', 'low', 'high')] == [-.31, -.63, .01]
primary = [r for r in curves if r['measure'] == 'svd']
assert story['trend']['falling'] == sum(float(r['linear_slope']) < 0 for r in primary) == 368
assert round(story['trend']['change']['estimate'], 2) == -4.21
winner = next(m for m in story['final_four']['markers'] if m['place'] == 1)
assert story['winner'] == {r['measure']: round(float(r['originality_percentile']))
                           for r in table('neighbors') if r['caption'] == winner['caption']}

# The dots and bars use the same eight themes and coverage cutoff.
space = topic_model['space']
assert [axis['topic'] for axis in space['axes']] == [0, 4, 6]
assert all(axis['label'] == ' · '.join(room_terms[axis['topic']][:3]) for axis in space['axes'])
axis_labels = {str(axis['topic']): str(i) for i, axis in enumerate(space['axes'])}
assert len(space['weights']) == len(space['strongest']) == len(lines)
assert all(min(w) >= 0 and max(w) <= space['scale'] for w in space['weights'] if w)
assert max(max(w) for w in space['weights'] if w) == space['scale']
for color, label in zip(space['strongest'], assignments):
    assert color == ('x' if label == 'x' else axis_labels.get(label, '-'))
a_id, b_id, c_id = (dot['id'] for dot in samples)
assert space['weights'][a_id][1:] == space['weights'][b_id][1:] == [0, 0]
assert 0 < space['weights'][a_id][0] < space['weights'][b_id][0]
assert max(space['weights'][c_id]) < .1
assert min(space['weights'][space['mix']['id']][:2]) > 1
assert lines[space['mix']['id']]['caption'] == space['mix']['caption']

print('Caption counts, both rating profiles, theme coverage and paired rates, fitted shapes, peaks and case studies match.')
