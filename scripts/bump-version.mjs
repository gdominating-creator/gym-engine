// Run before each publish: writes a content hash into sw.js so phones drop the old offline cache.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
const files=['index.html','style.css','layout.js','palette.js','settings.js','analysis-core.js','analysis.js','app.js','import.js','pwa.js','manifest.webmanifest'];
const hash=createHash('sha256');for(const f of files)hash.update(readFileSync(f));
const version=hash.digest('hex').slice(0,16);
const sw=readFileSync('sw.js','utf8').replace(/const CACHE_NAME='gym-engine-shell-[^']*';/,`const CACHE_NAME='gym-engine-shell-${version}';`);
writeFileSync('sw.js',sw);console.log('cache version',version);
