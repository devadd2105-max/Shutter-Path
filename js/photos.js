// Photographs from Wikimedia Commons, shown from their servers. Every one is credited where it appears.
const T = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/', W = 'https://commons.wikimedia.org/wiki/File:';
const P = (path, file, author, licence, alt) => ({ src: `${T}${path}/${file}/1920px-${file}`, page: W + file, author, licence, alt });
export const PHOTOS = {
  cover: P('a/a7', 'Paints_of_sunrise_on_Langtang_National_Park.jpg', 'Q-lieb-in', 'CC BY-SA 4.0', 'Layers of blue mountain ridges under an orange sunrise'),
  u1: P('9/97', 'Photographic_lenses_and_tubes_2025.jpg', 'Carlos Valenzuela Montuy', 'CC BY 4.0', 'A row of camera lenses on a wooden shelf'),
  u2: P('5/56', 'Waterfall_in_Russian_Gulch_State_Park.jpg', 'Frank Schulenburg', 'CC BY-SA 4.0', 'A waterfall blurred smooth by a long exposure'),
  u3: P('4/4d', 'Long_corridor_with_someone_sitting_on_the_floor_in_the_distance_at_Marina_Bay_MRT_Station_Singapore.jpg', 'Basile Morin', 'CC BY-SA 4.0', 'A long white corridor leading to a seated figure'),
  u4: P('b/b2', 'Corcovado_sunset_silhouette.jpg', 'Jay.Jarosz', 'CC BY-SA 4.0', 'A mountain and statue in silhouette against an orange sky'),
  u5: P('b/b6', '001_Greater_flamingo_in_flight_in_the_Camargue_Photo_by_Giles_Laurent.jpg', 'Giles Laurent', 'CC BY-SA 4.0', 'A flamingo in flight, sharp against a soft background'),
  u6: P('4/46', 'Leadenhall_Market_In_London_-_Feb_2006_rotated.jpg', 'Diliff', 'CC BY 2.5', 'The ornate arcade of Leadenhall Market in London'),
  u7: P('0/02', 'First_order_Fresnel_lens_at_Point_Reyes_lighthouse.jpg', 'Frank Schulenburg', 'CC BY-SA 4.0', 'The glass prisms of a lighthouse lens'),
};
export const plate = (key, cls = '', caption = true) => {
  const p = PHOTOS[key] || PHOTOS.cover;
  return `<figure class="plate ${cls}"><img src="${p.src}" alt="${p.alt}" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">${caption ? `<figcaption><a href="${p.page}" target="_blank" rel="noopener">Photo: ${p.author}, ${p.licence}</a></figcaption>` : ''}</figure>`;
};
export const credits = () => Object.values(PHOTOS).map((p) => `<li>${p.alt}. ${p.author}, ${p.licence}. <a href="${p.page}" target="_blank" rel="noopener">Source</a> (shown cropped)</li>`).join('');
