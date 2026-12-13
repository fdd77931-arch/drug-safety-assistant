// Document design comes from the title. Passage topics come from the passage itself.
const designs = {
 synthesis: /systematic review|meta.analysis|系统综述|系统评价|荟萃分析|荟萃研究/i,
 surveillance: /pharmacovigilance|FAERS|disproportionality|药物警戒|自发报告/i,
 guidance: /clinical guidelines|expert consensus|expert panel|临床指南|专家共识/i,
 label: /prescribing information|说明书|药品标签/i,
 cohort: /cohort|propensity.matched|队列|倾向评分/i
};
const topics = {
 ocular: /ocular|retinopath|retinal|optic neuropathy|\bNAION\b|vision loss|visual impairment|眼部|眼睛|视力|看不清|视网膜|视神经/i,
 pulmonary: /pneumonitis|interstitial lung|\bILD\b|肺炎|间质性肺病/i,
 cardiac: /cardiotoxic|myocarditis|cardiac|心肌炎|心脏/i
};
function matches(text,rules) {
 return Object.keys(rules).filter(key=>rules[key].test(text));
}
export function passageTags(h,entities) {
 const section=h.metadata.section || '';
 const excluded=/^(funding|author contributions?|acknowledg(e)?ments?|conflicts? of interests?|references?)$/i.test(section);
 return {excluded,design:matches(h.metadata.title,designs),topics:matches(h.text,topics),...entities};
}
export function queryTags(query) {
 return {design:matches(query,designs),topics:matches(query,topics),methods:/方法|如何设计|纳入标准|methodology/i.test(query)};
}
export function tagWeight(h,intent) {
 const tags=h.metadata.tags;
 if(!tags)return 1;
 let weight=1;
 if(intent.design.some(x=>tags.design.includes(x)))weight*=1.8;
 if(intent.topics.length)weight*=intent.topics.some(x=>tags.topics.includes(x))?1.25:0.7;
 const section=h.metadata.section || '';
 if(intent.methods && /methods/i.test(section))weight*=1.35;
 if(!intent.methods && /^(results|abstract|conclusions?)$/i.test(section))weight*=1.18;
 return weight;
}
