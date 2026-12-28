// Sinh lại bảng cài đặt Wallpaper Engine trong dist/project.json
import fs from 'fs';
import {definition} from '../src/wepanel.js';
import {PROFILES} from '../src/caps.js';
import {PRESETS} from '../src/sculpt.js';
import {VFX} from '../src/vfx.js';
import {localize} from './en.mjs';
const steam=process.argv.includes('--steam'),f=steam?'steam/project.json':'dist/project.json',j=JSON.parse(fs.readFileSync(f,'utf8'));
j.general.properties=definition({steam,PROFILES,PRESETS,VFX,SURF:{pbt:'PBT nhám',abs:'ABS bóng',metal:'Kim loại',pudding:'Pudding xuyên LED'}});
j.general.localization=localize(j.general.properties);
if(steam){j.title='F99 Keycap 3D';j.description='3D mechanical keyboard with a music visualizer. Fan-made.'}
fs.writeFileSync(f,JSON.stringify(j,null,'\t'));console.log(Object.keys(j.general.properties).length+' mục cài đặt');
