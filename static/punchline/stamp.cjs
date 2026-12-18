// Give every script and stylesheet in index.html a version from its contents, so a browser
// never mixes a cached old file with a new one. Run after editing css/ or js/. Needs no packages.
const fs = require('node:fs');
const {createHash} = require('node:crypto');
process.chdir(__dirname);

const page = fs.readFileSync('index.html', 'utf8');
const stamped = page.replace(/(href|src)="((?:css|js)\/[\w-]+\.(?:css|js))(?:\?v=\w+)?"/g, (_, name, file) =>
  name + '="' + file + '?v=' + createHash('md5').update(fs.readFileSync(file)).digest('hex').slice(0, 8) + '"');
if (stamped !== page) fs.writeFileSync('index.html', stamped);
console.log(stamped === page ? 'Versions already up to date.' : 'Updated versions in index.html.');
