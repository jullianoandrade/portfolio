// Pixels do sprite do Orquestrador (o mesmo do site), para o ícone. Uso: node --experimental-transform-types scripts/icone-pixels.mjs > orq.json
import { buildGuide, recordPix, visorGrid } from "../components/jardim/droides.ts";
const spr = buildGuide({ x: 0, y: 0, arm: 0.55, vp: visorGrid("pens", 1.4, 0), state: "pens", t: 1.4, spd: 0.35, crest: 1 });
const pix = recordPix(spr, 0.6, -1);
const xs = pix.map(p=>p.x), ys = pix.map(p=>p.y);
console.error("n",pix.length,"x",Math.min(...xs),Math.max(...xs),"y",Math.min(...ys),Math.max(...ys), "lantern", spr.A.lantern, "visor", spr.A.visor);
console.log(JSON.stringify(pix));
