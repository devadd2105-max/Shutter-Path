// A small colour study for each day. The same date always gives the same palette.
export const PALETTES = [
  { name: 'Blue hour', colours: [['Ink', '#101c3d'], ['Cobalt', '#2f4f9d'], ['Haze', '#8fa6c9'], ['Lamp', '#f2b45a']], task: 'Cool shadows, one warm light.' },
  { name: 'Amber and teal', colours: [['Teal', '#1f6f6a'], ['Sea glass', '#7fb8ac'], ['Amber', '#d99a2b'], ['Rust', '#a4491f']], task: 'Put a warm subject against a cool background.' },
  { name: 'Old library', colours: [['Oxblood', '#6b1f2a'], ['Bottle', '#1f3a2e'], ['Brass', '#b08a45'], ['Parchment', '#e9dfc6']], task: 'Find rich, quiet colours indoors by a window.' },
  { name: 'Monsoon', colours: [['Slate', '#3a4650'], ['Wet leaf', '#3f6b45'], ['Mist', '#b9c4c6'], ['Umbrella', '#c0433c']], task: 'One red thing in a grey-green scene.' },
  { name: 'Terracotta noon', colours: [['Clay', '#b4562f'], ['Sand', '#d9a066'], ['Chalk', '#efe6d6'], ['Sky', '#4f7fb5']], task: 'Shoot a wall in hard light with a strip of sky.' },
  { name: 'Night market', colours: [['Night', '#17141f'], ['Magenta', '#b0306a'], ['Neon teal', '#1fa7a0'], ['Sodium', '#e8922e']], task: 'Let signs and stalls colour a face.' },
  { name: 'Soft pastel', colours: [['Blush', '#e8b4a0'], ['Butter', '#f0dc9a'], ['Sage', '#a8bfa0'], ['Powder', '#a9c0d8']], task: 'Overcast light, gentle colours, nothing dark.' },
  { name: 'Black, white, one red', colours: [['Black', '#111113'], ['Grey', '#7d7d82'], ['White', '#efeeeb'], ['Red', '#d25555']], task: 'Everything neutral except one red accent.' },
  { name: 'Golden field', colours: [['Wheat', '#d8b45a'], ['Olive', '#6f7238'], ['Bark', '#54402c'], ['Cream', '#f4e8c4']], task: 'Shoot into low sun and keep the warmth.' },
  { name: 'Harbour', colours: [['Navy', '#14284b'], ['Steel', '#5d7896'], ['Foam', '#dfe7ea'], ['Buoy', '#e4631b']], task: 'Find orange against blue near water or glass.' },
  { name: 'Orchid garden', colours: [['Plum', '#4a2350'], ['Orchid', '#a8569c'], ['Leaf', '#2f6b4a'], ['Pollen', '#e5c14e']], task: 'Get close to one flower and blur the green.' },
  { name: 'Concrete', colours: [['Charcoal', '#2a2a2f'], ['Cement', '#8a8a8e'], ['Stone', '#c9c4ba'], ['Safety', '#ffd95a']], task: 'Architecture in neutrals with one yellow detail.' },
];
export function colourOfDay(now = new Date()) {
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  return PALETTES[day % PALETTES.length];
}
