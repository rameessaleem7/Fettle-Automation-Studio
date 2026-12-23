// theme.js: Fettle's colours, taken from the live site (https://fettle-noir.vercel.app) on 23 December 2026.
// These are the main colours. A few greys are written straight into ui.js, and the button's gold is in overlay.js.
export const C = {
  ink: '#131316', body: '#474643',                                          // words on light            site: --fg, and --fg at 70 %
  panelA: '#2C2C33', panelB: '#121217', edge: '#0C0C10',                    // dark cards: lit corner, face, sides   site, dark: --panel, --bg
  gold: '#C8962F', goldA: '#E9C678', goldB: '#C8962F',                      // lines; icon tiles, top to bottom       site: --accent
  goldLit: '#E2B65A', goldText: '#7A560C', goldTint: '#F5EACF',   // gold words on dark, on light; pale fill   site: dark --accent, --accent-ink
  goldHot: '#FFF0C9', goldTagSide: '#B4862C', okGlow: '#2FBF86', sideLight: '#DDDBD6',   // light running along a line; sides of tags and white cards; glow
  okA: '#36C389', okB: '#178357', okText: '#14714B', okSide: '#0E5437', okTint: '#DDF0E6', liveA: '#2FB47F', liveB: '#0F6343',   // finished, active   site: --ok (#1C9A66) sits between okA and okB
  white: '#FFFFFF', sub: '#B6B5B1',                                         // words on dark, second level
  g2: '#EAE9E5', g4: '#97968F', g5: '#5E5D59', shade: '#2B2519',                       // warm greys, shadows      site: --shade
};
// The room was baked in neutral white. This is the camera's white balance: it turns the wall into the site's warm light grey, --bg #DDDCD8 (linear light, R G B).
export const ROOM = [1.052, 1, 0.925];
