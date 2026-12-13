import fs from 'node:fs';
import {terms} from '../static/retrieval.mjs';
import {passageTags} from '../static/evidence-tags.mjs';
const file=new URL('../corpus/corpus.json',import.meta.url);
const corpus=JSON.parse(fs.readFileSync(file));
const aliases=JSON.parse(fs.readFileSync(new URL('../static/aliases.json',import.meta.url)));
for(const h of corpus.chunks)h.metadata.tags=passageTags(h,terms(h.text,aliases));
fs.writeFileSync(file,JSON.stringify(corpus));
