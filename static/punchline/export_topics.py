"""Build Act I from the theme assignments and comparison samples in results.ipynb."""
import json
from pathlib import Path
import sys

import numpy as np
import pandas as pd
from threadpoolctl import threadpool_limits

WEB = Path(__file__).resolve().parent
sys.path.insert(0, str(WEB.parent))
from src.analysis.convergence import baseline_summary
from src.analysis.popularity import largest_vs_rest, largest_vs_rest_summary
from src.config import Config, TABLE_DIR
from src.data.text import lemmatize, vectorize
from src.models.topics import UNASSIGNED, assign, coverage, fit_nmf_weights, top_terms

ROOM = 776
CONCENTRATION_EXAMPLE = 614
AXIS_TERMS = ('work home', 'love', 'room')


def topic_space(rows, room_themes, config):
    """Recover continuous weights for the rotating plot, checking the saved labels first."""
    kept, matrix, vectorizer = vectorize(rows.assign(caption=lemmatize(rows.caption)))
    with threadpool_limits(1):
        model, weights = fit_nmf_weights(matrix, config.n_topics, config)
    labels = assign(weights, coverage(model, weights), config.theme_min_coverage)
    np.testing.assert_array_equal(labels, kept.theme_nmf)
    assert top_terms(model, vectorizer) == room_themes.keywords.tolist()
    axes = []
    for term in AXIS_TERMS:
        topic = room_themes.loc[room_themes.keywords.str.split(', ').str[0].eq(term)].iloc[0]
        axes.append({'label': ' · '.join(topic.keywords.split(', ')[:3]), 'topic': int(topic.theme)})
    drawn = [axis['topic'] for axis in axes]
    shown = weights[:, drawn]
    row_weights = [None] * len(rows)
    strongest = ['x'] * len(rows)
    for position, row in enumerate(kept.index):
        row_weights[row] = shown[position].round(2).tolist()
        label = labels[position]
        if label != UNASSIGNED:
            strongest[row] = str(drawn.index(label)) if label in drawn else '-'
    # A caption that draws strongly on both of the first two themes.
    mixed = np.minimum(shown[:, 0], shown[:, 1])
    best = np.flatnonzero(mixed >= mixed.max() - 1e-9)
    mix = int(kept.index[min(best, key=lambda k: len(kept.caption.iloc[k]))])
    quotes = {}
    for theme in range(config.n_topics):
        members = np.flatnonzero(labels == theme)
        best = members[weights[members, theme].argmax()]
        quotes[theme] = rows.caption.iloc[kept.index[best]]
    return {
        'axes': axes, 'scale': round(float(shown.max()), 2),
        'weights': row_weights, 'strongest': ''.join(strongest),
        'mix': {'id': mix, 'caption': rows.caption.iloc[mix]},
    }, quotes


def main():
    config = Config()
    themes = pd.read_csv(TABLE_DIR / 'themes.csv').query("model == 'nmf'").sort_values(['contest_id', 'theme'])
    featured = pd.read_csv(TABLE_DIR / 'featured_captions.csv')
    rows = featured[featured.contest_id.eq(ROOM)].reset_index(drop=True)
    room_themes = themes[themes.contest_id.eq(ROOM)]
    space, quotes = topic_space(rows, room_themes, config)
    contests = {cid: frame.set_index('theme').captions.reindex(range(config.n_topics), fill_value=0).tolist()
                for cid, frame in themes.groupby('contest_id')}
    # Use the garage joke quoted in the story instead of the automatic example.
    garage = "His brother is an airplane mechanic. You should see their living room!"
    assert rows.loc[rows.caption.eq(garage), 'theme_nmf'].item() == 6
    quotes[6] = garage
    topics = []
    for row in room_themes.itertuples():
        members = rows[rows.theme_nmf.eq(row.theme)]
        assert len(members) == row.captions
        assert members.funniness.ge(1 - config.top_fraction).sum() == row.top
        topics.append(dict(id=row.theme, keywords=row.keywords.split(', '),
                           entries=row.captions, favorites=row.top, quote=quotes[row.theme]))
    topics.sort(key=lambda topic: -topic['entries'])
    baseline = pd.read_csv(TABLE_DIR / 'mixed_baseline.csv')
    real = pd.read_csv(TABLE_DIR / 'concentration.csv').query("model == 'nmf'")
    summary = baseline_summary(real, baseline).set_index('group')
    rates = largest_vs_rest(themes)
    comparison = themes[themes.contest_id.eq(CONCENTRATION_EXAMPLE)]
    story = {
        'assignments': ''.join('x' if i == UNASSIGNED else str(i) for i in rows.theme_nmf),
        'topics': topics, 'space': space, 'contests': contests,
        'comparison': {'contest': CONCENTRATION_EXAMPLE, 'keywords': comparison.keywords.str.split(', ').tolist(),
                       'total': int(featured.contest_id.eq(CONCENTRATION_EXAMPLE).sum())},
        'baseline': {'draws': len(baseline), 'limit': baseline.concentration.quantile(.95),
                     'above': int(summary.loc['Contests', 'above 95% of mixed samples']),
                     'real': real.concentration.mean(), 'mixed': baseline.concentration.mean(),
                     'assignedReal': 1 - real.unassigned_share.mean(), 'assignedMixed': 1 - baseline.unassigned_share.mean()},
        'popularity': {'rates': rates.round(5).to_dict('index'), 'wins': int((rates.largest > rates.rest).sum()),
                       'largest': rates.largest.mean(), 'rest': rates.rest.mean(),
                       'difference': largest_vs_rest_summary(rates).iloc[2][['estimate', 'low', 'high']].to_dict()},
    }
    (WEB / 'data/topic-model.json').write_text(json.dumps(story, ensure_ascii=False, allow_nan=False,
                                                        separators=(',', ':')) + '\n')
    print(f"Exported {len(contests)} contests, {len(topics)} themes, {len(baseline)} mixed samples.")


if __name__ == '__main__':
    main()
