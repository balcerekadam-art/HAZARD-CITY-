// Arcade health, not a medical model. Damage is based on actual contact speed.
export function createPersonHealth(){
  return {value:100,cooldown:0,flash:0,lastDamage:0,reset(){this.value=100;this.cooldown=0;this.flash=0;this.lastDamage=0;},
    tick(dt){this.cooldown=Math.max(0,this.cooldown-dt);this.flash=Math.max(0,this.flash-dt);},
    hit(speed){if(this.cooldown>0||this.value<=0||speed<15)return 0;
      const damage=Math.min(this.value,Math.max(1,Math.round((speed-10)*.65)));
      this.value-=damage;this.lastDamage=damage;this.cooldown=1;this.flash=.65;return damage;
    }};
}
export function movingCarImpact(hit){
  const o=hit?.obstacle;if(!o?.id)return 0;
  return Math.max(0,(o.vx??0)*hit.normal.x+(o.vy??0)*hit.normal.y);
}
