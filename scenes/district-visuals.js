const surfaces={park:'#506f46',field:'#9d8b53',yard:'#8c8e7c',parking:'#686e6c'};
const roofs={villa:'#ab7765',flats:'#93978d',factory:'#777f82',barn:'#866448',warehouse:'#68858b'};

export function drawDistrict(scene,tile){
  // Half-resolution cached art keeps each new district below one megapixel.
  const key='district-'+tile.id;
  const texture=scene.textures.createCanvas(key,tile.w/2,tile.h/2),ctx=texture.getContext();
  ctx.scale(.5,.5);
  ctx.translate(-tile.x,-tile.y);
  function rect(colour,{x,y,w,h}){
    ctx.fillStyle=colour;ctx.fillRect(x,y,w,h);
  }
  rect(tile.colour,tile);
  for(const road of tile.roads)rect('#aaa89a',{x:road.x-10,y:road.y-10,w:road.w+20,h:road.h+20});
  for(const surface of tile.surfaces){
    rect(surfaces[surface.kind],surface);
    if(surface.kind==='parking'||surface.kind==='field'){
      for(let x=surface.x+18;x<surface.x+surface.w-10;x+=24){
        rect(surface.kind==='parking'?'#d4cda9':'#7b723f',{x,y:surface.y+8,w:2,h:surface.h-16});
      }
    }
  }
  for(const road of tile.roads)rect('#454c4e',road);
  for(const road of tile.roads){
    const horizontal=road.w>road.h;
    for(let d=20;d<(horizontal?road.w:road.h)-20;d+=40){
      const x=road.x+(horizontal?d:road.w/2), y=road.y+(horizontal?road.h/2:d);
      if(tile.roads.some(other=>other!==road&&x>=other.x-20&&x<=other.x+other.w&&y>=other.y-20&&y<=other.y+other.h))continue;
      rect('#bab8a5',{x,y,w:horizontal?18:2,h:horizontal?2:18});
    }
  }
  for(const block of tile.blocks){
    const {x,y,w,h,kind}=block;
    if(kind==='water'){rect('#496c79',block);continue;}
    rect('#414539',{x:x+7,y:y+9,w,h});
    rect('#c4b8a2',block);
    rect(roofs[kind],{x:x+6,y:y+6,w:w-12,h:h-12});
    rect('#535951',{x:x+12,y:y+h/2,w:w-24,h:4});
  }
  for(const [x,y] of tile.trees){
    ctx.fillStyle='#3b5238';ctx.beginPath();ctx.arc(x,y,18,0,Math.PI*2);ctx.fill();
  }
  texture.refresh();
  scene.add.image(tile.x,tile.y,key).setOrigin(0).setDisplaySize(tile.w,tile.h).setDepth(-2);
}
