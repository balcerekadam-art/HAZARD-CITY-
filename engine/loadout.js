// Session-owned item instances; each item has precisely one location.
export function createLoadout(config={items:[],required:[],carryCapacity:2,truckCapacity:8}){
  let items=[];
  const list=where=>items.filter(i=>i.where===where);
  const api={config,reset(){items=config.items.map(i=>({...i,where:'station',position:null}));},
    list, atFixture(id){return items.filter(i=>i.fixture===id&&i.where==='station');},
    nearby(location,p,range=20){return items.filter(i=>i.where==='ground'&&i.position.location===location&&Math.hypot(i.position.x-p.x,i.position.y-p.y)<=range);},
    transfer(id,from,to,position=null){
      const i=items.find(i=>i.id===id);if(!i||i.where!==from||from===to)return false;
      if(to==='carried'&&list(to).length>=config.carryCapacity||to==='truck'&&list(to).length>=config.truckCapacity)return false;
      if(to==='ground'&&(!position||!Number.isFinite(position.x)||!Number.isFinite(position.y)||!position.location))return false;
      if(!['station','carried','truck','ground'].includes(to))return false;
      i.where=to;i.position=to==='ground'?{...position}:null;return true;
    },
    progress(){return config.required.filter(word=>list('truck').some(i=>i.word===word)).length;},
    snapshot(){return {items:items.map(i=>({...i,position:i.position?{...i.position}:null})),loaded:api.progress(),required:config.required.length,capacity:config.carryCapacity};}
  };api.reset();return api;
}
// Side/rear storage access follows the scaled truck body; cab access is separate.
export function nearCompartment(p,v,c,range=22){
  if(!p||v.destroyed||Math.abs(v.speed)>2||Math.hypot(v.driftX,v.driftY)>2)return false;
  const dx=p.x-v.x,dy=p.y-v.y,a=dx*Math.cos(v.angle)+dy*Math.sin(v.angle),b=-dx*Math.sin(v.angle)+dy*Math.cos(v.angle);
  return a<=c.length*.14&&Math.hypot(Math.max(0,Math.abs(a)-c.length/2),Math.max(0,Math.abs(b)-c.width/2))<=range;
}
