// One scale per vehicle, applied to all physical and visual dimensions at load.
export function vehicleDimensions(base,scale=1){
  if(!Number.isFinite(scale)||scale<=0)throw new Error('Vehicle scale must be a positive number.');
  return {...base,length:base.length*scale,width:base.width*scale};
}
export function scaleMapVehicles(map){
  const v=map.vehicle,s=v.scale??1;
  return {...map,vehicle:{...vehicleDimensions(v,s),cabDoor:v.cabDoor?{...v.cabDoor,panelLength:(v.cabDoor.panelLength??12)*s}:undefined},
    parkedCars:map.parkedCars.map(p=>{
      const scale=p.scale??1,{length:w,width:h}=vehicleDimensions({length:p.w,width:p.h},scale);
      return {...p,x:p.x+(p.w-w)/2,y:p.y+(p.h-h)/2,w,h};
    })};
}
