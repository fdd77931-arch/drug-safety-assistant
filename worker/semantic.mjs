import {queryTags,tagWeight} from '../static/evidence-tags.mjs';
import bytes from './public-vectors.bin';
import aliases from '../static/aliases.json' with {type:'json'};
import {terms,eligible} from '../static/retrieval.mjs';

const dimensions = 1024;
const vectors = new Int8Array(bytes);
export async function rankEvidence(ai, corpus, query, filters, lexicalIds) {
 if (vectors.length !== corpus.chunks.length * dimensions || corpus.version !== 'bb9413222e5f3583') throw Error('index mismatch');
 const output = await ai.run('@cf/baai/bge-m3', {contexts:[{text:query}]});
 const candidates=[output.data,output.response,output.response?.data,output.response?.embeddings,output.data?.embeddings];
 const vector=candidates.flatMap(value=>[value,value?.[0],value?.[0]?.embedding,value?.[0]?.values]).find(value=>Array.isArray(value) && value.length===dimensions && value.every(Number.isFinite));
 if (!vector) throw Error('Invalid embedding layout: '+JSON.stringify(candidates.map(v=>[typeof v,v?.length,Object.keys(v?.[0]||{}).slice(0,4),Object.keys(v||{}).slice(0,4)])));
 const found = terms(query,aliases);
 const intent=queryTags(query);
 const dense = [];
 for (const [i,h] of corpus.chunks.entries()) {
  if (!eligible(h,filters,found,aliases)) continue;
  let dot=0, norm=0;
  for(let j=0;j<dimensions;j++) {
   const value=vectors[i*dimensions+j];
   dot+=value*vector[j]; norm+=value*value;
  }
  const score=dot/Math.sqrt(norm);
  if(score>=0.36) dense.push({h,score:score*tagWeight(h,intent)});
 }
 dense.sort((a,b)=>b.score-a.score);
 const scores = new Map();
 for (const list of [dense.slice(0,24).map(x=>x.h.chunk_id),lexicalIds]) {
  list.forEach((id,i)=>scores.set(id,(scores.get(id)||0)+1/(12+i)));
 }
 const byId=new Map(corpus.chunks.map(h=>[h.chunk_id,h]));
 const chosen=[], documents=new Set();
 for(const [id,score] of scores)scores.set(id,score*tagWeight(byId.get(id),intent));
 for(const [id] of [...scores].sort((a,b)=>b[1]-a[1])) {
  const h=byId.get(id);
  if (!h || !eligible(h,filters,found,aliases)) continue;
  const doc=h.metadata.doi || h.metadata.document_id;
  if(documents.has(doc))continue;
  documents.add(doc);chosen.push(id);
  if(chosen.length===5)break;
 }
 return chosen;
}
