// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { LOOKS, type Look, lerpLook } from '../../engine/voxel/render/looks';
import type { Slate } from './marks';

const summer:Look={...LOOKS.day,zenith:[.044,.245,.596],mid:[.153,.598,.94],horizon:[1.28,1.38,1.21],
  sunDir:[-.43,.22,-.9],lightDir:[-.48,.55,.53],light:[5.34,4.18,3.04],hemiSky:[.86,1.08,1.32],
  hemiGround:[.68,.46,.35],hemi:1.36,flatAmb:[.05,.05,.07],
  halo:[2.26,1.45,.73],fog:[.47,.69,.93],fogDensity:.0126,cloudCover:.52,clouds:1,rays:.084,
  blockLight:[1,.44,.16],emisGain:2,
  post:{...LOOKS.day.post,bloom:.19,bloomThreshold:1.6,grain:.016,halation:.065,ca:.11,vignette:.29,
    gradeStage:'display',grade:{lift:[-.036,-.018,.004],gamma:[.98,.98,1],gain:[1.095,1.06,1.04],saturation:1.17}}};
const honey:Look={...summer,zenith:[.135,.284,.56],mid:[.91,.46,.274],horizon:[2.11,1.06,.37],
  lightDir:[.72,.51,-.42],light:[5.9,3.12,1.55],hemiGround:[.76,.47,.41],hemiSky:[1,.83,1.1],hemi:1.61,
  cloud:[2.86,1.11,.41],cloudShade:[.81,.39,.42],sunDir:[-.28,.187,-.85],fog:[1.18,.56,.31],
  fogDensity:.021,stars:.22,rays:.23,post:{...summer.post,bloom:.32}};
const evening:Look={...LOOKS.nightSnow,lightDir:[-.62,.58,.48],light:[1.68,1.55,3.07],hemi:1.34,
  hemiGround:[.65,.29,.34],hemiSky:[.47,.55,1.08],flatAmb:[.06,.041,.061],sunDir:[.3,-.6,-.72],
  stars:1.4,fog:[.07,.126,.31],fogDensity:.018,emisGain:3.5,post:{...summer.post,bloom:.39,bloomThreshold:1.28}};
export function lighting(f:Slate):Look {
  const k=f.sun??0;
  const look=k===0?summer:k<1?lerpLook(summer,honey,k):lerpLook(honey,evening,k-1);
  if(f.set==='hill')return {...look,ground:[.115,.292,.46],fogDensity:.09/Math.max(8,f.lens.focus??7),rays:look.rays*.36};
  if(f.set==='desk'||f.set==='paper')return {...look,rays:0};
  return look;
}
