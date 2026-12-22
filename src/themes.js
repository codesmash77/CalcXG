export const themes=Object.freeze([
 {id:'transit',letter:'A',name:'Transit City',tag:'Cinematic neon metropolis',swatches:['#0a2431','#63f6ec','#ffb96e']},
 {id:'tactical',letter:'B',name:'Tactical HUD',tag:'Angular chrome and data rails',swatches:['#071521','#64eaff','#ff565b']},
 {id:'street',letter:'C',name:'Street Hologram',tag:'Yellow ink and urban signage',swatches:['#17191b','#ffeb3b','#fb3b37']},
 {id:'mechanical',letter:'D',name:'Mechanical Core',tag:'Black chrome and crimson machinery',swatches:['#15161a','#f23b4c','#bcc6cc']},
 {id:'arcade',letter:'E',name:'Neon Arcade',tag:'Violet and acid-green virtual grid',swatches:['#231444','#ad7bff','#baff5c']},
 {id:'crystal',letter:'F',name:'Crystal Lab',tag:'Glacial glass and cobalt precision',swatches:['#102743','#4796ef','#e8f7ff']},
 {id:'amber',letter:'G',name:'Amber Signal',tag:'Analog CRT and signal room',swatches:['#242016','#ffbd55','#f4e4bc']},
 {id:'runeglass',letter:'H',name:'Runeglass',tag:'Woodland arcane aether',swatches:['#122e2a','#91e2ae','#e5d29a']},
 {id:'infinity',letter:'I',name:'Infinity Field',tag:'Blue and crimson energy domain',swatches:['#131b3a','#5f9eff','#fa516d']},
 {id:'eclipse',letter:'J',name:'Eclipse Ink',tag:'Sumi ink and moon-blade energy',swatches:['#14141b','#ff4d67','#f8eee6']},
 {id:'scroll',letter:'K',name:'Ember Scroll',tag:'Amber parchment and wind',swatches:['#2d231c','#f5a34f','#fff1d2']},
 {id:'storm',letter:'L',name:'Crimson Storm',tag:'Scarlet moon and drifting cloud',swatches:['#20171e','#e54a6b','#f5e6eb']},
 {id:'iris',letter:'M',name:'Crimson Iris',tag:'Ocular matrix and rotating sigils',swatches:['#1c1018','#ff315b','#eee3e6']},
]);
export const defaultLook='transit';
export const validLook=id=>themes.some(t=>t.id===id);
export const themeFor=id=>themes.find(t=>t.id===id)||themes[0];
const city={dark:'/theme-plates/transit-dark-75a127.webp',light:'/theme-plates/transit-light-f730c1.webp'};
const plates={transit:city,tactical:city,street:city,
 runeglass:{dark:'/theme-plates/runeglass-dark-80fad637b9.webp',light:'/theme-plates/runeglass-light-28a787d3c5.webp'},
 infinity:{dark:'/theme-plates/infinity-field-dark-22cb9d7d6d.webp',light:'/theme-plates/infinity-field-light-f71f612d7c.webp'},
 iris:{dark:'/theme-plates/crimson-iris-dark-f8e7829c83.webp',light:'/theme-plates/crimson-iris-light-d2758987f6.webp'},
};
export function themePlate(id,tone){return plates[id]?.[tone]||null;}
