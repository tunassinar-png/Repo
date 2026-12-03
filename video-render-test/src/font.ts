import {cancelRender, continueRender, delayRender, staticFile} from 'remotion';

// Baloo 2 (ExtraBold) is bundled in public/fonts so rendering works without network access.
export const fontFamily = 'Baloo2Local';

const fontHandle = delayRender('Loading Baloo 2 font');
new FontFace(fontFamily, `url(${staticFile('fonts/Baloo2-800.ttf')})`, {weight: '800'})
  .load()
  .then((face) => {
    document.fonts.add(face);
    continueRender(fontHandle);
  })
  .catch((err) => cancelRender(err));
