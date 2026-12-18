## Methods and data

<a id="method-data"></a>

### 1 · Data preprocessing

*Used in [Act I](#act1) and all subsequent comparisons.*

The archive contains **2,292,678 captions in 384 contests**, with approximately 291 million votes. Online readers rated captions *Unfunny* (1), *Somewhat funny* (2) or *Funny* (3).

Within each contest, we normalize whitespace, drop empty captions and mean ratings outside 1–3, keep the most-voted version of case-insensitive duplicates, then retain captions with at least 20 votes. We exclude contests with too few eligible captions or no usable vocabulary.

The primary SVD analysis covers **2,149,886 scored captions in 376 contests**. In #776, the cleaned sample has 7,580 entries, of which 7,540 have usable TF–IDF vectors for the originality analysis. The opening phrase count and audience leaderboard use the cleaned sample. The opening counts “working from home” without regard to case, then adds captions containing “works from home” that the first search missed. The later “now” and “still” comparison also includes “work from home.” These searches use spaces between words. In the wording comparison, one caption appears in both groups. Together the 56 “still” and 159 “now” matches cover 214 distinct entries. Displayed places share the best rank in a tie, while rating percentiles use average ranks.

<a id="method-embeddings"></a>

### 2 · TF–IDF and truncated SVD

*Used in [the Act II comparison](#compare-directions) and the originality scores.*

Each contest gets its own TF–IDF representation over words and consecutive word pairs. We remove standard English stop words including *no*, *not* and *never*. Terms must occur in at least two captions and at most 95% of them. Rows are normalized to unit length.

Truncated SVD reduces the sparse TF–IDF matrix to 100 dimensions, with random seed 42. It captures recurring patterns of terms, while discarding some information. A close vector can reflect a shared word rather than a shared joke. The freezer example illustrates that limitation. Standard stop words also include *now* and *still*, which can matter to a punchline.

In [the Act II comparison](#compare-directions), the angles A–B and A–C use the cosine similarities between their 100-dimensional SVD vectors. We chose arrow lengths and the orientation of the scene to make the angles easier to see. Rotating the view changes how the angles look on screen. Their measured values stay fixed. The Act I topics build their own TF–IDF vectors using the dictionary forms described in section 5.

<a id="method-originality"></a>

### 3 · Nearest-neighbor originality

*Used in [the similarity plot](#caption-similarity) and [the originality groups](#a2-bet).*

For each SVD vector $\mathbf{z}_i$, cosine distance to another caption is

$$
d(i,j)=1-\frac{\mathbf{z}_i\cdot\mathbf{z}_j}{\lVert\mathbf{z}_i\rVert\lVert\mathbf{z}_j\rVert}.
$$

Let $N_{10}(i)$ be the ten closest **other** captions in that contest. The raw originality score is

$$
o_i=\frac{1}{10}\sum_{j\in N_{10}(i)}d(i,j).
$$

The notebook standardizes these scores within each contest before fitting curves. This does not change their order, nearest neighbors or decile membership. The worked examples show the raw mean distance.

We rank scored captions from familiar to original and split them into ten approximately equal groups. Ties share an average rank and stay together. For #776, the first group contains 753 captions, the second 755 and the remaining groups 754 each. The opening line has raw originality about 0.00407 and belongs to group 1.

<a id="method-compare"></a>

### 4 · Ratings and group comparisons

*Used in [the five shapes](#cartoon-shapes) and [the ten-group chart](#originality-bars).*

We convert mean ratings into percentiles within the cleaned contest sample. With $n$ entries and average rank $r_i$ in ascending rating order, the percentile is $100(r_i-1)/(n-1)$. Ties share the average rank.

An audience favorite has a rating percentile of at least 90. Ties mean this need not be exactly 10% of entries. A group's hit rate is its number of favorites divided by its own number of scored captions.

For #776, 76 of 753 captions in the most familiar group (10.1%) and 69 of 754 in the most original group (9.2%) made the top tenth.

We give each contest the same weight. The shaded bands show pointwise 95% intervals from resampling whole contests 4,000 times. A straight line fitted separately in each contest slopes down in 368 of 376 contests. From the 10th to the 90th percentile of originality, the average fitted decline is 4.21 rating percentile points (95% interval 3.95 to 4.49). This describes an association. Changing a caption’s wording could also change its meaning.

**The five shapes.** We also allow the line to bend by fitting a quadratic. Between the 10th and 90th percentiles of originality, we first check for an interior maximum. We classify the remaining fits with less than two rating percentile points of movement as nearly flat. The others fall, rise or have an interior minimum. The dots show observed group averages, while each quote has its own rating. The [gallery](#cartoon-shapes) uses contest #837 for the U shape. In the current word model, the notebook’s #570 example has a falling curve.

**How much evidence is there for a peak?** Of 155 curves with an interior maximum, 25 passed the Lind–Mehlum test for opposite slopes at the two ends after controlling the false discovery rate at 5%. The test is stricter than the shape label. Across 20 random splits, a peak in one half repeated in the other half 62% of the time.

**A second measure.** MiniLM represents each sentence with 384 coordinates. We repeat the ten-neighbor calculation and within-contest grouping for 2,173,487 captions in 375 contests. With this measure, 55 contests have a fitted peak and 19 of those also have one in the word model. Only one contest passes the stricter test under both measures. See [the comparison](#embedding-endnote) and section 5 of the [notebook](https://github.com/epfl-ada/ada2026-ada-2026-project-group-95/blob/project_template/results.ipynb).

<a id="topic-method"></a>

### 5 · Themes and popularity

*Used in [the rotating plot](#caption-space) and [the theme comparison](#topic-distribution).*

For themes, spaCy reduces words to dictionary forms. After removing stop words, *working from home* and *brings his work home* share the pair *work home*. This groups some paraphrases together. It can also group captions that say opposite things.

We weight words and word pairs with TF–IDF, then fit eight themes per cartoon with non-negative matrix factorization (NMF). We multiply each caption weight by the sum of the corresponding theme’s term weights. The largest scaled weight gives the candidate theme. We keep it if its contribution to the reconstructed vector has length at least 0.10. The original vector has length 1.

The rotating plot shows three of the eight weights on a square-root scale, with a small offset to separate overlapping dots. For #776, 44 entries have no shared terms and another 3,077 miss the cutoff. The bars show the remaining 4,459 and label each topic with its four highest-weight terms. We chose the airplane mechanic example to illustrate a garage joke. The other examples have the highest weight in their theme.

For [concentration](#topic-concentration), we use each theme’s share of assigned captions. We divide the Shannon entropy of these shares by the log of eight and subtract the result from one. For comparison, we draw 100 samples without replacement from captions pooled across cartoons, each the size of a randomly selected contest. The dashed line marks the 95th percentile of those samples. It gives a common reference for the histogram.

<a id="topic-popularity-method"></a>

**Theme size and reader ratings.** The [first set of blue bars](#theme-odds) counts favorites in each theme. The [second set](#theme-rates) divides those counts by the number of entries in each theme. We determine favorites using the whole cleaned contest, including captions without a theme.

For [the comparison across contests](#largest-vs-rest), we keep themes with at least 30 entries and contests with at least two such themes. In each contest we subtract the pooled favorite rate of the other eligible themes from the largest theme’s rate. The average difference across 373 contests is **−0.31 percentage points** (95% interval **−0.63 to +0.01**). Grouping captions with MiniLM instead gives a difference of +0.03 points.

<a id="psychology"></a>

### 6 · Psychology behind the shapes

*Used in [the five cartoons](#cartoon-shapes).*

Beside each cartoon, we suggest one reason why its curve might look the way it does. We wrote these after seeing the curves and did not test them. They rest on a step we can't check: our originality score measures how unusual a caption's words are. It doesn't measure how surprised readers were or how hard they had to think.

<a id="psych-topolinski"></a>**Falling · Processing fluency.** Topolinski, S. (2014). [A processing fluency-account of funniness: Running gags and spoiling punchlines](https://doi.org/10.1080/02699931.2013.863180). *Cognition and Emotion*, 28(5), 811–820. In these experiments, people found jokes funnier after seeing punchline words a minute or 15 minutes earlier. Seeing them right before the joke made it less funny. So ease can help, but a spoiled punchline doesn't.

<a id="psych-shultz"></a>**Inverted U · Incongruity and resolution.** Shultz, T. R. (1972). [The role of incongruity and resolution in children's appreciation of cartoon humor](https://doi.org/10.1016/0022-0965%2872%2990074-4). *Journal of Experimental Child Psychology*, 13(3), 456–477. This study is about children and cartoons. We borrow its two steps, a surprise and then a way to make sense of it.

<a id="psych-gorenz"></a>**Nearly flat · Coherence.** Gorenz, D., & Schwarz, N. (2026). [Is comedy funnier when it is easier to process? The interplay of fluency and coherence in humor appreciation](https://doi.org/10.1016/j.jesp.2026.104970). *Journal of Experimental Social Psychology*, 127, 104970. Comedy was funnier when it was easier to process, largely because that helped mismatched pieces make sense. The step from there to a flat curve is ours.

<a id="psych-wyer"></a>**U-shaped · Comprehension and elaboration.** Wyer, R. S., & Collins, J. E. (1992). [A theory of humor elicitation](https://doi.org/10.1037/0033-295X.99.4.663). *Psychological Review*, 99(4), 663–688. The theory considers how hard the funny reading is to find, and how much people go on to think about what it implies. We use it to read individual captions, and don't claim that it predicts a U-shaped curve.

<a id="psych-hillson"></a>**Rising · Domains interaction.** Hillson, T. R., & Martin, R. A. (1994). [What's so funny about that?: The domains-interaction approach as a model of incongruity and resolution in humor](https://doi.org/10.1007/BF02252473). *Motivation and Emotion*, 18(1), 1–29. In simple jokes comparing two things, the funniest ones joined distant worlds and still made sense. Those jokes had one fixed form, unlike the captions here.

<a id="psych-cunningham"></a>**Evidence against a sweet spot.** Cunningham, W. A., & Derks, P. (2005). [Humor appreciation and latency of comprehension](https://doi.org/10.1515/humr.2005.18.4.389). *Humor*, 18(4), 389–403. Humor is often said to peak at medium difficulty. Two experiments found no such peak. The quicker people recognized a joke, the funnier they tended to find it. We also see more falling curves than any other shape, and [our sweet spot mostly disappears](#embedding-endnote) with sentence embeddings. We measured wording, though, and they measured response time.

<a id="data-and-code"></a>

### Data and code

Captions and ratings come from the [New Yorker Cartoon Caption Contest dataset](https://nextml.github.io/caption-contest-data/). The [full analysis](https://github.com/epfl-ada/ada2026-ada-2026-project-group-95) includes the primary SVD analysis and the supplementary sentence-embedding check described in the [method comparison](#embedding-endnote).

The [SVD exporter](export_svd.py) recomputes the #776 example from cleaned captions and checks its scores against the notebook. The [topic exporter](export_topics.py) uses the saved eight-theme assignments and the notebook’s largest-theme comparison to build the [chart data](data/topic-model.json). It refits the eight themes for #776 to draw the three axes and checks the assignments against the saved labels.

| Saved result | Download |
|---|---|
| Rating and hit-rate profiles by method | [deciles.csv](data/notebook/deciles.csv) |
| Three crossword captions from #837 | [case_837.csv](sources/case_837.csv) |
| Notebook cartoon examples and ratings | [cases.csv](data/notebook/cases.csv) |
| Per-contest curves | [curves.csv](data/notebook/curves.csv) |
| Notebook theme composition and hit rates | [themes.csv](data/notebook/themes.csv) |
| Mixed-caption reference samples | [mixed_baseline.csv](data/notebook/mixed_baseline.csv) |
| Effect of compression | [compression.csv](data/notebook/compression.csv) |
| Worked caption scores | [featured_captions.csv](data/notebook/featured_captions.csv) |
| Nearest-match examples by method | [neighbors.csv](data/notebook/neighbors.csv) |
| SVD neighbors of the opening line | [work_from_home.csv](sources/work_from_home.csv) |
| Final ranking game with SVD groups | [final_round.csv](sources/final_round.csv) |

To reproduce the full analysis, place the course dataset in `data/newyorker_caption_contest/`, install the repository’s `requirements.txt`, and run `python -m src.run --workers 8` from the repository root. To rebuild just the website from the saved tables, activate the analysis environment and run `npm ci` then `npm run build:data` in `web/`. This step needs no raw data.
