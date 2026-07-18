const fs = require('fs');
let content = fs.readFileSync('types.ts', 'utf8');
content = content.replace(/export enum OrderType \{\s*WATER = 'WATER',\s*WASTE = 'WASTE'\s*\}/m, 
`export enum OrderType {
  WATER = 'WATER',
  WASTE = 'WASTE',
  LIQUID_WASTE = 'LIQUID_WASTE',
  EVENT = 'EVENT'
}`);
fs.writeFileSync('types.ts', content);
