// Each row keeps its historic camera. QA_03 fills the last two fields after ART_03.
const photos = [
  ['Cathedral façade','00','Fachada','ENV_10',
    'The clock and deep openings now read clearly. The near end wall still looks like one pale block beside the dark, separately shaded columns in the photo. Inspect the plinth and capital shadows together.',
    'The game camera sees more of the end wall. Daylight and dawn illuminate different sides of the masonry.'],
  ['Portal de Flores','10','Calle Flores','ENV_10',
    'The cobbles have visible joints, but the bright strip at the far corner flattens the transition to the municipal gallery. Track the curb to the vanishing point and compare the shadows between successive bays.',
    'The sun in the photo falls across the road from a different angle. Pedestrians supply scale only in the photo.'],
  ['Municipal gallery','21','Bandera','ENV_10',
    'The finials and flag folds are visible. The upper openings have nearly the same value as the gallery face. Check the recess behind the railing and the silhouette of each capital against the vault.',
    'Portrait crop versus a wider, lower camera. The real flag position varies with the wind.'],
  ['San Agustín','37','San Agustín','ENV_10',
    'The capital profiles improved, but green shutters, clean pier bases and matching warm stones repeat along the arcade. The street ends against a flat pale surface just left of the Cathedral.',
    'The photograph looks into shade. Check depth and repetition independently of color. Only REF_03 can establish the riddle count.'],
  ['Gardens and paths','48','Jardines','ENV_11',
    'The chain now sags between posts. The foreground lawn has a crisp, straight boundary and the palms have similar crown widths. Inspect variation in the grass edge and shadow beneath the shrubs.',
    'Different sky, palm positions and camera distance. This archive predates the latest fountain and lighting passes.'],
  ['Fountain basin','411','Pileta','ART_06',
    'The lip now curves, but the dark space between bowls is much more open than the pale spray in the photo. Check the width of the falling sheets and where small droplets break off at player height.',
    'The camera faces the Cathedral instead of the opposite arcade. Wind and flow rate are unknown. Compare the basin silhouette separately.'],
  ['Tuturutu','419','Trompeta','ENV_12',
    'The horn has a clear flare. Compare the broad, evenly spaced skirt folds and round sleeve forms with the finer creases on the photograph. Check the hand against the horn silhouette.',
    'The photo looks up from the front at night. The archived profile is at dawn. A matching low frontal close-up is missing. Keep the bearing provisional until REF_02.'],
  ['Misti and skyline','033','Misti','ART_06',
    'The summit is framed by both towers. The left street edge is a featureless strip and the ridge colors are nearly uniform. Inspect separation between buildings, distant terrain and the sky.',
    'The elevated game view is tighter and the cloud cover differs. This pair cannot establish what a player on the ground can see.'],
  ['Nave and pews','616','Nave','ART_06',
    'The ceiling ribs now cross, but the lamp reflections form a narrow stripe down the aisle center. Compare the broken glossy patches on the photo floor, the shadow beneath each capital and the relief along the vault bands.',
    'The portrait photo includes more overhead detail and darker exposure. Check the floor again from an offset camera before changing the material.'],
  ['Altar and choir stalls','62','Altar','ENV_13',
    'The new stall divisions and floral relief are readable. The repeated altar rosettes and broad pale rear ribs still dominate. Inspect carving depth along the right stalls and the profile of the central canopy.',
    'A matching oblique view is missing. The centered camera hides the side panels. Recheck with final lighting before evaluating gold and pale stone.'],
  ['Pipe organ','54','Órgano','ENV_13',
    'All three crowns are visible. Flat floral motifs on the lower side cases replace much finer scrollwork in the photo. Check changing pipe highlights and preserve the empty center mount for the story.',
    'The photo crops the aisle and has strong yellow lighting. The cartouche is a fictional addition. See the night study for the latest lighting.'],
  ['Night lighting','417','Apertura','ART_06',
    'The new close view separates cool falling water and warm stone. The lower tower is partly hidden by a palm. Look at the dark bronze outline and blue glints along each bowl before adjusting light intensity.',
    'No matched night baseline. The original is a wide dusk frame, the new close camera is Torre y pileta at night. The photo does not establish wet paving.']
]
const weather = [
  ['Catedral','Follow both tower reflections across the slab joints. Watch the bright streaks near the center path.','The lower-cost path omits the reflected scene. Check motion for crawling edges.'],
  ['Pileta','Check the rain against the sky and the bright blue pool highlight. Preserve the distinction between fountain spray and rainfall.','The fountain hides much of the wet paving. Use Catedral for the long reflection.'],
  ['Pórtico','Check where the sheen stops below the steps. Look for drops inside the doorway.','A frontal still cannot certify side entries. Inspect the FX_04 crossing sequence.'],
  ['Bóvedas','The covered foreground should stay dry while fine streaks remain visible outside. Check the first column and curb.','The dark shutters obscure fine details. This camera covers only one arcade.'],
  ['Nave','Compare the aisle highlight and the dark pew backs. Indoor illumination should remain unchanged.','Matching frames cover this pose only. Repeat during the walk through the doorway.'],
  ['Órgano','Keep the central cartouche legible and all three pipe crowns free of rain.','The fixed view cannot reveal transient artifacts on approach.']
]
const rows = photos.map(([title,id,pose,stage,inspect,limit])=>{
  const night=id==='417'
  const camera=night?'Torre y pileta':pose
  const mood=night?'Noche':'Amanecer'
  const baseline=night?'light-Ocaso-Apertura':'plaza-'+pose
  const recent=stage==='ART_06'?'desktop/'+(id==='033'?'plaza-Misti':'light-'+mood+'-'+camera):'WebGPU/Amanecer-'+camera
  return {id,title,camera,mood,inspect,limit,stage,optimized:null,verdict:null,images:[
    ['Photo '+id,'../../../references/'+id+'.jpg'],
    ['ART_02 · '+pose+' · '+(night?'Ocaso':'Amanecer'),'../ART_02/desktop/'+baseline+'.png'],
    [stage+' · '+camera+' · '+mood,'../'+stage+'/after/'+recent+'.png']
  ]}
})
for(const [camera,inspect,limit] of weather){
  rows.push({id:'rain-'+camera,title:camera+' · rain',camera,mood:'Noche',stage:'FX_04',
    inspect,limit,optimized:null,verdict:null,images:['dry','wet'].map(state=>
      ['FX_04 · '+camera+' · Noche · '+state,'../FX_04/WebGPU/'+state+'-'+camera+'.png'])})
}
