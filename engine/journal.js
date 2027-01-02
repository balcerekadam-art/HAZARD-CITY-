export function createJournal(career,definitions){
  const bySource=new Map();
  for(const entry of definitions.entries){
    if(!bySource.has(entry.source))bySource.set(entry.source,[]);
    bySource.get(entry.source).push(entry.id);
  }
  return {
    discover(source){return career.discover(bySource.get(source)??[]);},
    entries(){
      const known=new Set(career.words());
      return definitions.entries.filter(entry=>known.has(entry.id));
    },
    total:definitions.entries.length
  };
}

export function createJournalUI(journal){
  const el=id=>document.getElementById(id);
  const panel=el('journal-panel'),career=el('career-panel');
  el('journal-open').onclick=()=>{
    const entries=journal.entries(),nodes=[];
    for(const entry of entries){
      const term=document.createElement('dt'),meaning=document.createElement('dd'),example=document.createElement('dd');
      term.textContent=entry.term+' — '+entry.polish;
      meaning.textContent=entry.definition;
      example.textContent=entry.example;
      nodes.push(term,meaning,example);
    }
    el('journal-count').textContent=entries.length+' / '+journal.total+' terms discovered';
    el('journal-entries').replaceChildren(...nodes);
    panel.showModal();
  };
  for(const event of ['keydown','keyup'])panel.addEventListener(event,e=>e.stopPropagation());
  panel.addEventListener('close',()=>{if(career.open)el('journal-open').focus();});
  el('journal-close').onclick=()=>panel.close();
}
