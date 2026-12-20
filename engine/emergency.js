// Independent blue-light and siren controls. Original, synthesised, quiet arcade tone.
export function createEmergencyControls(){
  const beaconButton=document.getElementById('beacons'), sirenButton=document.getElementById('siren');
  let beacons=false,siren=false,context=null,voice=null,generation=0,disabled=false;
  const render=()=>{
    beaconButton.setAttribute('aria-pressed',String(beacons));
    sirenButton.setAttribute('aria-pressed',String(siren));
    beaconButton.classList.toggle('on',beacons);
    sirenButton.classList.toggle('on',siren);
  };
  function stopVoice(){
    if(!voice)return;
    const {carrier,lfo,gain,depth}=voice;voice=null;
    const now=context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0,now,.018);
    carrier.stop(now+.09);lfo.stop(now+.09);
    carrier.onended=()=>{carrier.disconnect(); lfo.disconnect();depth.disconnect();gain.disconnect();};
  }
  async function toggleSiren(){
    if(disabled)return;
    const token=++generation;
    if(siren){siren=false;stopVoice();render();return;}
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio){sirenButton.title='Audio unavailable on this device';return;}
    try{
      context ||= new Audio();
      // Must be resumed from the explicit button or keyboard gesture on iOS.
      await context.resume();
      if(token!==generation||document.hidden)return;
      stopVoice();
      const carrier=context.createOscillator(),lfo=context.createOscillator(),depth=context.createGain(),gain=context.createGain();
      carrier.type='triangle';carrier.frequency.value=690;
      lfo.type='sine';lfo.frequency.value=.75;depth.gain.value=165;
      lfo.connect(depth);depth.connect(carrier.frequency);carrier.connect(gain);gain.connect(context.destination);
      gain.gain.setValueAtTime(0,context.currentTime);gain.gain.setTargetAtTime(.035,context.currentTime,.04);
      carrier.start();lfo.start();voice={carrier,lfo,gain,depth};siren=true;
      carrier.onended=()=>depth.disconnect();
    }catch(error){siren=false;sirenButton.title='Siren unavailable — try again after interacting with the page';console.warn('Siren audio unavailable',error);}
    render();
  }
  function toggleBeacons(){if(disabled)return;beacons=!beacons;render();}
  function reset(){generation++;beacons=false;siren=false;stopVoice();render();}
  function mute(){generation++;siren=false;stopVoice();render();}
  beaconButton.addEventListener('click',toggleBeacons);
  sirenButton.addEventListener('click',toggleSiren);
  window.addEventListener('keydown',e=>{
    if(e.repeat)return;
    if(e.code==='KeyB'){e.preventDefault();toggleBeacons();}
    if(e.code==='KeyH'){e.preventDefault();toggleSiren();}
  });
  window.addEventListener('blur',mute);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)mute();});
  render();
  function setDisabled(value){disabled=value;beaconButton.disabled=value;sirenButton.disabled=value;if(value)reset();}
  return {read:()=>({beacons,siren,audioState:context?.state||'inactive'}),reset,setDisabled};
}
