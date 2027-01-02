export function districtAt(districts,{x,y}){
  return districts.find(d=>x>=d.x&&x<d.x+d.w&&y>=d.y&&y<d.y+d.h);
}

// District definitions use local coordinates on copies of the original map's grid.
export function buildCity(base,traffic,{layout,districts}){
  const {width:w,height:h}=base.world;
  const tiles=[{id:'heart',name:'THE HEART',x:0,y:0,w,h,roads:base.roads,blocks:base.blocks}];
  const intersections=[...traffic.intersections], routes=[...traffic.routes], cars=[...traffic.civilianVehicles];
  const missions=[];
  for(const definition of districts){
    const {id,name,col,row,colour,mission}=definition;
    const x=col*w,y=row*h;
    const point=p=>({...p,x:p.x+x,y:p.y+y});
    const key=value=>id+'-'+value;
    const tile={id,name,x,y,w,h,colour,
      roads:layout.roads.map(point),
      blocks:definition.blocks.map(point),
      surfaces:[...definition.surfaces,{...layout.parking,kind:'parking'}].map(point),
      trees:definition.trees.map(([tx,ty])=>[tx+x,ty+y])};
    tiles.push(tile);
    intersections.push(...layout.junctions.map(j=>({...point(j),id:key(j.id)})));
    for(const route of layout.routes){
      routes.push({id:key(route.id),corners:route.corners.map(key)});
      if(traffic.civilianVehicles.length)cars.push({id:key(route.id),route:key(route.id),offset:.1,
        colour:'#ab9e85',kind:row?'van':'compact',speed:88,behaviour:'average'});
    }
    const call={...mission,map:base.id,target:point(layout.target)};
    if(mission.fire)call.fire={...point(mission.fire),...(mission.fire.hydrant?{hydrant:point(mission.fire.hydrant)}:{})};
    if(mission.rescue)call.rescue={casualty:point(mission.rescue.casualty),safe:point(mission.rescue.safe)};
    missions.push(call);
  }
  const map={...base,base,districts:tiles,
    world:{...base.world,width:Math.max(...tiles.map(d=>d.x+d.w)),height:Math.max(...tiles.map(d=>d.y+d.h))},
    roads:tiles.flatMap(d=>d.roads),
    blocks:tiles.flatMap(d=>d.blocks),
    trees:[...base.trees,...tiles.slice(1).flatMap(d=>d.trees)]};
  return {map,traffic:{...traffic,intersections,routes,civilianVehicles:cars},missions};
}
