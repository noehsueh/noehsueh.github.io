"""Refresh the story from the notebook tables without the raw archive or a Git checkout."""
import json
from pathlib import Path
import shutil
import sys

import numpy as np
import pandas as pd
from sklearn.preprocessing import normalize
from threadpoolctl import threadpool_limits

WEB = Path(__file__).resolve().parent
ROOT = WEB.parent
sys.path.insert(0, str(ROOT))
from src.analysis.examples import home_word_groups
from src.analysis.shapes import peaks, significant_inverted_u, line_change
from src.analysis.originality import decile_profiles, rank_group
from src.config import Config, TABLE_DIR
from src.data.text import vectorize
from src.models.originality import reduce_text, neighbor_distances

(WEB / 'data/notebook').mkdir(parents=True, exist_ok=True)


def table(name):
    source = TABLE_DIR / f'{name}.csv'
    shutil.copyfile(source, WEB / 'data/notebook' / source.name)
    return pd.read_csv(source)


def write(path, value):
    (WEB / path).write_text(json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(',', ':')) + '\n')


config = Config()
featured = table('featured_captions')
rows = featured[featured.contest_id.eq(776)].reset_index(drop=True)
kept, matrix, _ = vectorize(rows)
with threadpool_limits(1):
    vectors, variance = reduce_text(matrix, config.svd_dimensions, config.random_state)
    distance = neighbor_distances(vectors, config.n_neighbors).mean(axis=1)
unit = normalize(vectors)

# The phrase scene includes all cleaned captions. Later scenes only score entries
# that have a nonzero TF-IDF vector, exactly as in the notebook.
originality = np.full(len(rows), np.nan)
originality[kept.index] = distance
bins = rank_group(pd.Series(distance)).to_numpy()
ratings = rows.funniness.to_numpy()
hits = ratings >= 1 - config.top_fraction
lookup = {caption: i for i, caption in enumerate(rows.caption)}
local = {int(raw): i for i, raw in enumerate(kept.index)}
anchor = lookup['Yep, he’s still working from home.']
refs = [anchor, lookup["Matt's raised working from home to a new level."], lookup['I hid the carburetor in the freezer, as a little joke to myself']]
# Comparison B illustrates a near-identical retained term vector. It is also
# one of the two real captions compared in Act III.
examples = [lookup["He's still working from home."], refs[2]]
matches, neighbors = [], []
for raw in refs:
    sims = np.clip(unit @ unit[local[raw]], -1, 1)
    order = np.argsort(-sims, kind='stable')
    nearest = [int(kept.index[j]) for j in order if int(kept.index[j]) != raw][:10]
    matches.append(nearest)
    neighbors.append([{'caption': rows.caption[i], 'similarity': float(sims[local[i]])} for i in nearest])
anchor_sim = unit @ unit[local[anchor]]
similarities = [None] * len(rows)
for i, raw in enumerate(kept.index): similarities[int(raw)] = float(np.clip(anchor_sim[i], -1, 1))
phrase_bins = ''.join('1' if 'working from home' in s.lower() else '2' if 'works from home' in s.lower() else '0' for s in rows.caption)
all_bins = ['x'] * len(rows)
for raw, group in zip(kept.index, bins): all_bins[int(raw)] = str(group - 1)
# Caption identities for the two measured comparisons in the 3D scene.
vector_examples = [{'id': i, 'text': rows.caption[i]} for i in [anchor, *examples]]
dot = dict(vectorExamples=vector_examples, phraseBins=phrase_bins, examples=examples, nearest=matches[0],
           originality=[None if not np.isfinite(v) else float(v) for v in originality],
           groups=''.join(all_bins), favorites=np.flatnonzero(hits).tolist(),
           references=refs, matches=matches, n_scored=len(kept))
# Hand-picked examples are inputs. Recompute every count and rank on each build.
story = {
    'park': {'markers': [
        {'caption': 'This is Fenway Park, not Jurassic Park.'},
        {'caption': "You again?? It's Fenway, not Jurassic!!"},
        {'caption': "No, sir, this is Fenway. You're looking for Jurassic Park."},
    ]},
    'now_still': {'markers': [
        {'label': 'B', 'caption': "He's still working from home."},
        {'label': 'A', 'caption': 'Yes, he’s working from home now'},
    ]},
    'final_four': {'markers': [
        {'label': 'C', 'caption': "He hasn't proposed yet, but he did give me a written estimate."},
        {'label': 'D', 'caption': "It's hard to find one who makes house calls."},
        {'label': 'A', 'caption': 'Working from home has given us ups and downs.'},
        {'label': 'B', 'caption': 'Virtual tune-up.'},
    ]},
}
story['phrase'] = {'total':len(rows), 'working':phrase_bins.count('1'), 'works':phrase_bins.count('2'), 'source':'Cleaned #776 captions, export_svd.py'}
# The later wording comparison includes three verb forms, with spaces.
word_groups = home_word_groups(rows.caption)
story['now_still']['unique'] = int(word_groups.any(axis=1).sum())
story['now_still']['overlap'] = int(word_groups.all(axis=1).sum())
# Act III draws every caption in rating order. Ties put the two featured lines first.
named = {marker['caption'] for marker in story['now_still']['markers']}
by_rating = sorted(range(len(rows)), key=lambda i: (-rows['mean'].iloc[i], rows.caption.iloc[i] not in named, i))
for word in ('now', 'still'):
    selected = word_groups[word].to_numpy()
    story['now_still'][word] = {'entries': int(selected.sum()), 'favorites': int(hits[selected].sum()),
                                'ranks': [rank for rank, i in enumerate(by_rating) if selected[i]]}
story['method'] = {'name': 'TF-IDF + SVD', 'variance_776': variance, 'n_scored_776':len(kept)}
story['neighbors'] = {'anchor': rows.caption[anchor], 'percentile': float(pd.Series(distance).rank(pct=True).iloc[local[anchor]] * 100), 'similarities': similarities, 'closest':neighbors[0]}
story['lift_freezer'] = [{'joke': name, 'caption':rows.caption[raw], 'neighbors':neighbors[i], 'originality':float(originality[raw])} for i, (name, raw) in enumerate(zip(['Opening line','The lift joke','The freezer joke'], refs)) if i]
story['groups_776'] = {'size': [int(sum(bins == i)) for i in range(1,11)], 'hits':[int(sum(hits[kept.index][bins == i])) for i in range(1,11)]}
hist, edges = np.histogram(distance, bins=50)
story['originality'] = {'counts':hist.tolist(), 'edges':edges.tolist(), 'q25':float(np.quantile(distance,.25)), 'q75':float(np.quantile(distance,.75)), 'opening':float(originality[anchor])}
places = rows['mean'].rank(method='min', ascending=False).astype(int)
for obj in ['final_four','now_still']:
    story[obj]['n'] = len(rows)
    for marker in story[obj]['markers']:
        raw = lookup[marker['caption']]
        marker['place'] = int(places[raw])
        marker['votes'] = int(rows.votes[raw])
        marker['group'] = int(bins[local[raw]])
        marker['originality_percentile'] = float(pd.Series(distance).rank(pct=True).iloc[local[raw]] * 100)
# Export worked examples with SVD scores, keeping audience ranks from the cleaned data.
export = rows.copy()
export['place'] = places
export['rating_pct'] = 100 * ratings
export['distance_pct'] = pd.Series(originality).rank(pct=True) * 100
export['group'] = [None if b=='x' else int(b)+1 for b in all_bins]
export['similarity_to_anchor'] = similarities
cols = ['caption','place','votes','mean','rating_pct','distance_pct','group']
export.iloc[[anchor]+matches[0]][cols+['similarity_to_anchor']].to_csv(WEB/'sources/work_from_home.csv',index=False)
export.iloc[[lookup[r['caption']] for r in story['final_four']['markers']]][cols].to_csv(WEB/'sources/final_round.csv',index=False)
deciles = table('deciles')
write('data/dot-data.json', dot)
# Refuse to publish silently different caption scores.
z = (distance-distance.mean())/distance.std()
expected = featured[featured.contest_id.eq(776)].set_index('caption').loc[kept.caption,'originality_svd'].to_numpy()
np.testing.assert_allclose(z,expected,atol=1e-4)
curves = table('curves')
table('themes')
table('mixed_baseline')
compression = table('compression')
story['compression'] = compression['shape'].eq('Inverted U').groupby(compression.setting).sum().to_dict()
park_rows = featured[featured.contest_id.eq(625)]
story['park']['n'] = len(park_rows)
park_groups = rank_group(park_rows.originality_svd.dropna())
park_places = park_rows['mean'].rank(method='min', ascending=False).astype(int)
for marker in story['park']['markers']:
    match = park_rows.caption.eq(marker['caption'])
    place = int(park_places[match].iloc[0])
    marker['place'] = place
    suffix = 'th' if 11 <= place % 100 <= 13 else {1: 'st', 2: 'nd', 3: 'rd'}.get(place % 10, 'th')
    marker['label'] = f'{place:,}{suffix}'
    marker['group'] = int(park_groups.loc[park_rows.index[match][0]])
    marker['votes'] = int(park_rows.votes[match].iloc[0])
examples_table = table('neighbors')
# The story shows the notebook's four examples. #570 is no longer U-shaped in the
# current word model, and the notebook dropped it, so the gallery has no U-shaped case.
STORY_CASES = (803, 558, 776, 606)
cases = table('cases').query("contest_id in @STORY_CASES")
for cid in cases.contest_id.unique():
    if cid != 776:
        (WEB / f'assets/images/{cid}.jpg').write_bytes((ROOT / f'cartoons/{cid}.jpg').read_bytes())

# Use the notebook's own pointwise contest bootstrap and peak calculation.
profiles = decile_profiles(deciles[deciles.measure.isin(['svd', 'minilm'])], ['mean', 'hit_rate'])
story['profiles'] = {}
for name, frame in profiles.groupby('measure'):
    fit = curves[curves.measure.eq(name)]
    story['profiles'][name] = {
        'count': len(fit), 'entries': int(fit.n.sum()),
        'inverted': int(fit['shape'].eq('Inverted U').sum()),
        **{key: g.sort_values('decile')[['estimate', 'low', 'high']].round(4).to_dict('records')
           for key, g in frame.groupby('metric')}
    }

primary = curves[curves.measure.eq('svd')].set_index('contest_id')
story['trend'] = {'falling': int(primary.linear_slope.lt(0).sum()), 'change': line_change(curves)}
fit_columns = [f'fit_{x}' for x in range(10, 91, 5)]
story['fits'] = [
    {'id': int(i), 'shape': row['shape'], 'n': int(row.n),
     'values': [round(float(row[k]), 3) for k in fit_columns]}
    for i, row in primary.iterrows()
]
story['cases'] = {}
for cid, frame in cases.groupby('contest_id'):
    groups = deciles[deciles.measure.eq('svd') & deciles.contest_id.eq(cid)].sort_values('decile')
    story['cases'][str(cid)] = {
        'observed': groups['mean'].round(3).tolist(),
        'lines': frame[['caption', 'decile', 'rating_percentile', 'decile_mean']].to_dict('records')
    }
peak_data = peaks(curves)
other = curves[curves.measure.eq('minilm') & curves['shape'].eq('Inverted U')]
story['peaks'] = {
    'significant': len(significant_inverted_u(curves)),
    'small': int((primary['shape'].eq('Inverted U') & primary.movement.lt(config.flat_threshold)).sum()),
    'positions': peak_data.peak_percentile.round(3).tolist(),
    'rise': float(peak_data.rise.median()), 'fall': float(peak_data.fall.median()),
    'both': int(peak_data.contest_id.isin(other.contest_id).sum())
}
winner = next(row['caption'] for row in story['final_four']['markers'] if row['place'] == 1)
story['winner'] = {r.measure: round(r.originality_percentile) for r in examples_table.itertuples()
                   if r.caption == winner}
story['freezer'] = {r.measure: {'match': r.closest_match, 'rank': round(r.originality_percentile)}
                    for r in examples_table.itertuples() if r.caption == rows.caption[refs[2]]}
story['shapes'] = curves[curves.measure.eq('svd')]['shape'].value_counts().to_dict()
story['sources'] = {'tables':'data/notebook/', 'export':'export_svd.py', 'method':'svd'}
write('data/story.json',story)
print(f'Exported SVD scores for {len(kept)} of {len(rows)} #776 captions, verified against the notebook. {len(primary)} contests.')
print('Opening and examples', [(rows.caption[i],originality[i]) for i in refs])
print('B/C similarities', [similarities[i] for i in examples])
print('Groups',story['groups_776'])
