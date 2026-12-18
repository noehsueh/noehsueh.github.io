// Pre-render the methods, formulas and datasets into js/content.js so the page works offline.
const fs = require('node:fs');
const {marked} = require('marked');
const katex = require('katex');
process.chdir(__dirname);

const story = JSON.parse(fs.readFileSync('data/story.json', 'utf8'));
story.dotData = JSON.parse(fs.readFileSync('data/dot-data.json', 'utf8'));
story.topicModel = JSON.parse(fs.readFileSync('data/topic-model.json', 'utf8'));

// Protect formulas from Markdown, then render them as MathML.
const math = [];
const md = fs.readFileSync('data/methods.md', 'utf8')
  .replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => 'MATH' + (math.push([t, true]) - 1) + 'END')
  .replace(/\$([^$\n]+?)\$/g, (_, t) => 'MATH' + (math.push([t, false]) - 1) + 'END');

const html = marked.parse(md)
  .replace(/MATH(\d+)END/g, (_, i) => katex.renderToString(math[i][0], {output: 'mathml', displayMode: math[i][1]}))
  .replace(/href="((?:sources|data\/notebook)\/[^"]+)"/g, (_, file) => {
    if (!fs.existsSync(file)) throw new Error('Missing source download ' + file);
    return 'download href="' + file + '"';
  })
  .replaceAll('<table>', '<div class="table-wrap" tabindex="0"><table>')
  .replaceAll('</table>', '</table></div>');

// Each anchored method section becomes a collapsible <details> block.
const sections = html.replace(/<p>(<a id="[^"]+"><\/a>)<\/p>/g, '$1')
  .split(/<a id="(method-data|method-embeddings|method-originality|method-compare|topic-method|psychology|data-and-code)"><\/a>/);
let methods = sections.shift();
while (sections.length) {
  const id = sections.shift(), body = sections.shift();
  methods += body.replace(/^\s*<h3>(.*?)<\/h3>/, '<details id="' + id + '"><summary>$1</summary>') + '</details>';
}

fs.writeFileSync('js/content.js', 'window.STORY=' + JSON.stringify(story) + ';\ndocument.getElementById("methods-appendix").innerHTML=' + JSON.stringify(methods) + ';\n');

require('./stamp.cjs');
