// What REF_11 compares. Metres in the plaza frame (GEO_02): X right, negative Z
// towards the Cathedral. A junction is the OpenStreetMap node shared by the named
// streets nearest to the approximate position given here.
export const junctions={
  NW:[-54,-66,'Calle San Agustín','Santa Catalina'],
  NE:[61,-65,'Calle San Francisco','Calle Mercaderes'],
  SW:[-55,55,'Calle La Merced','Portal de la Municipalidad'],
  SE:[65,53,'Calle Álvarez Thomas','Portal de la Municipalidad'],
  passW:[-56,-121,'Pasaje de la Catedral','Santa Catalina'],
  passE:[64,-121,'Pasaje de la Catedral','Calle San Francisco'],
  morW:[-56,-185,'Calle Moral','Calle Santa Catalina'],
  morE:[66,-185,'Calle Moral','Calle San Francisco'],
  ugaW:[-55,-288,'Calle Ugarte','Calle Santa Catalina'],
  ugaC:[-56,-309,'Calle Ugarte','Calle Santa Catalina'],
  ugaE:[67,-308,'Calle Ugarte','Calle San Francisco'],
  zelC:[-57,-431,'Calle Francisco de Zela','Calle Santa Catalina'],
  zelP:[5,-433,'Calle Francisco de Zela','San Francisco'],
  zelE:[69,-432,'Calle Francisco de Zela','Calle San Francisco'],
  zelW:[-58,-490,'Calle Francisco de Zela','Calle Santa Catalina'],
  col:[554,-62,'Calle Mercaderes'],
  jerA:[185,-65,'Calle Jerusalén','Calle Mercaderes'],
  jerB:[188,-186,'Calle Jerusalén','Calle Moral'],
  jerC:[190,-308,'Calle Jerusalén','Calle Ugarte'],
  jerD:[193,-430,'Calle Jerusalén','Calle Francisco de Zela'],
  jerE:[195,-558,'Calle Jerusalén','Calle Puente Grau'],
  pgP:[4,-555,'San Francisco','Calle Puente Grau'],
  pgC:[-58,-555,'Calle Santa Catalina','Calle Puente Grau'],
  pgW:[-176,-555,'Calle Simón Bolívar','Calle Puente Grau'],
  bolA:[-178,-67,'Calle Simón Bolívar','Calle San Agustín'],
  bolB:[-177,-189,'Calle Simón Bolívar','Calle Moral'],
  bolC:[-176,-292,'Calle Simón Bolívar','Calle Ugarte'],
  bolD:[-177,-487,'Calle Simón Bolívar','Calle Francisco de Zela'],
  sucS:[-179,54,'Calle Sucre','Calle Francisco Bolognesi'],
  merA:[-54,175,'Calle La Merced','Calle Palacio Viejo'],
  merB:[-53,299,'Calle La Merced','Calle Consuelo'],
  merC:[-53,422,'Calle La Merced','Calle Tristán'],
  alvA:[65,179,'Calle Álvarez Thomas','Calle Palacio Viejo'],
  alvB:[65,299,'Calle Álvarez Thomas','Calle Consuelo'],
  alvC:[63,423,'Calle Álvarez Thomas','Calle Tristán'],
  sjdA:[183,59,'Calle San Juan de Dios','General Morán'],
  sjdB:[180,179,'Calle San Juan de Dios','Calle Palacio Viejo'],
}

// Playable today. 'stop' ends at the first closure of the game along the axis.
export const playable=[
  ['plaza-n','Cathedral front',['Santa Catalina','Calle Plaza de Armas','San Francisco','Calle San Francisco'],'NW','NE'],
  ['plaza-w','Portal de San Agustín',['Santa Catalina','Calle Plaza de Armas','Portal de la Municipalidad'],'NW','SW'],
  ['plaza-e','Portal de Flores',['Portal de las Flores','Calle San Francisco'],'NE','SE'],
  ['plaza-s','Portal de la Municipalidad',['Portal de la Municipalidad'],'SW','SE'],
  ['cat-1','Santa Catalina',['Santa Catalina'],'NW','passW'],
  ['cat-2','Santa Catalina',['Santa Catalina'],'passW','morW'],
  ['cat-3','Santa Catalina',['Calle Santa Catalina'],'morW','ugaW'],
  ['cat-4','Santa Catalina',['Calle Santa Catalina'],'ugaW','ugaC'],
  ['cat-5','Santa Catalina',['Calle Santa Catalina'],'ugaC','zelC'],
  ['cat-6','Santa Catalina',['Calle Santa Catalina'],'zelC','zelW'],
  ['fra-1','San Francisco',['Calle San Francisco'],'NE','passE'],
  ['fra-2','San Francisco',['Calle San Francisco'],'passE','morE'],
  ['fra-3','San Francisco',['Calle San Francisco'],'morE','ugaE'],
  ['fra-4','San Francisco',['Calle San Francisco'],'ugaE','zelE'],
  ['passage','Pasaje de la Catedral',['Pasaje de la Catedral'],'passW','passE'],
  ['mor','Moral',['Calle Moral'],'morW','morE'],
  ['uga','Ugarte',['Calle Ugarte'],'ugaC','ugaE'],
  ['zel-w','Zela',['Calle Francisco de Zela'],'zelC','zelP'],
  ['zel-e','Zela',['Calle Francisco de Zela'],'zelP','zelE'],
  ['mer-1','Mercaderes',['Calle Mercaderes'],'NE','jerA'],
  ['mer-2','Mercaderes',['Calle Mercaderes'],'jerA','col','stop'],
]

// Candidates. 'open' means the first metres are playable already, up to the first
// closure the axis meets. 'park' is the same with the north wall of the park.
export const candidates=[
  ['JE1','Jerusalén 1','Mercaderes to Moral','jerusalen',['Calle Jerusalén'],'jerA','jerB','open'],
  ['JE2','Jerusalén 2','Moral to Ugarte','jerusalen',['Calle Jerusalén'],'jerB','jerC'],
  ['JE3','Jerusalén 3','Ugarte to Zela','jerusalen',['Calle Jerusalén'],'jerC','jerD'],
  ['JE4','Jerusalén 4','Zela to Puente Grau','jerusalen',['Calle Jerusalén'],'jerD','jerE'],
  ['MOE','Moral east','San Francisco to Jerusalén','jerusalen',['Calle Moral'],'morE','jerB','open'],
  ['UGE','Ugarte east','San Francisco to Jerusalén','jerusalen',['Calle Ugarte'],'ugaE','jerC','open'],
  ['ZEE','Zela east','San Francisco to Jerusalén','jerusalen',['Calle Francisco de Zela'],'zelE','jerD','open'],
  ['PSF','Plaza San Francisco north','Park to Puente Grau','sanfrancisco',['San Francisco'],'zelP','pgP','park'],
  ['PGC','Puente Grau centre','San Francisco to Santa Catalina','sanfrancisco',['Calle Puente Grau'],'pgP','pgC'],
  ['SCN','Santa Catalina north','Zela to Puente Grau','sanfrancisco',['Calle Santa Catalina'],'zelW','pgC','open'],
  ['PGE','Puente Grau east','San Francisco to Jerusalén','sanfrancisco',['Calle Puente Grau'],'pgP','jerE'],
  ['SAG','San Agustín','Plaza to Bolívar','sanagustin',['Calle San Agustín'],'NW','bolA','open'],
  ['BO1','Bolívar 1','San Agustín to Moral','sanagustin',['Calle Simón Bolívar'],'bolA','bolB'],
  ['MOW','Moral west','Santa Catalina to Bolívar','sanagustin',['Calle Moral'],'morW','bolB','open'],
  ['BO2','Bolívar 2','Moral to Ugarte','sanagustin',['Calle Simón Bolívar'],'bolB','bolC'],
  ['UGW','Ugarte west','Santa Catalina to Bolívar','sanagustin',['Calle Ugarte'],'ugaW','bolC','open'],
  ['BO3','Bolívar 3','Ugarte to Zela','sanagustin',['Calle Simón Bolívar'],'bolC','bolD'],
  ['ZEW','Zela west','Santa Catalina to Bolívar','sanagustin',['Calle Francisco de Zela'],'zelW','bolD','open'],
  ['SUC','Sucre','San Agustín to Bolognesi','sanagustin',['Calle Sucre'],'bolA','sucS'],
  ['BGN','Bolognesi','Plaza to Sucre','sanagustin',['Calle Francisco Bolognesi'],'SW','sucS','open'],
  ['LM1','La Merced 1','Plaza to Palacio Viejo','lamerced',['Calle La Merced'],'SW','merA','open'],
  ['LM2','La Merced 2','Palacio Viejo to Consuelo','lamerced',['Calle La Merced'],'merA','merB'],
  ['LM3','La Merced 3','Consuelo to Tristán','lamerced',['Calle La Merced'],'merB','merC'],
  ['AT1','Álvarez Thomas 1','Plaza to Palacio Viejo','alvarezthomas',['Calle Álvarez Thomas'],'SE','alvA','open'],
  ['AT2','Álvarez Thomas 2','Palacio Viejo to Consuelo','alvarezthomas',['Calle Álvarez Thomas'],'alvA','alvB'],
  ['AT3','Álvarez Thomas 3','Consuelo to Tristán','alvarezthomas',['Calle Álvarez Thomas'],'alvB','alvC'],
  ['PVC','Palacio Viejo centre','La Merced to Álvarez Thomas','link',['Calle Palacio Viejo'],'merA','alvA'],
  ['COC','Consuelo centre','La Merced to Álvarez Thomas','link',['Calle Consuelo'],'merB','alvB'],
  ['TRC','Tristán centre','La Merced to Álvarez Thomas','link',['Calle Tristán'],'merC','alvC'],
  ['GMO','General Morán','Plaza to San Juan de Dios','link',['General Morán'],'SE','sjdA','open'],
  ['SJ1','San Juan de Dios 1','Mercaderes to General Morán','link',['Calle San Juan de Dios'],'jerA','sjdA','open'],
  ['SJ2','San Juan de Dios 2','General Morán to Palacio Viejo','link',['Calle San Juan de Dios'],'sjdA','sjdB'],
  ['PVE','Palacio Viejo east','Álvarez Thomas to San Juan de Dios','link',['Calle Palacio Viejo'],'alvA','sjdB'],
]

// Packages compared from today's city, each on its own.
export const packages=[
  ['J-first','Jerusalén, first block with Moral east',['JE1','MOE']],
  ['J-all','Jerusalén to Zela with three links',['JE1','MOE','JE2','UGE','JE3','ZEE']],
  ['P-gap','Around Plaza San Francisco by Puente Grau',['PSF','PGC','SCN']],
  ['M-pair','General Morán with San Juan de Dios',['GMO','SJ1']],
  ['S-first','San Agustín, first block with Bolívar and Moral west',['SAG','BO1','MOW']],
  ['S-all','San Agustín and Bolívar to Zela',['SAG','BO1','MOW','BO2','UGW','BO3','ZEW']],
  ['S-south','San Agustín with Sucre and Bolognesi',['SAG','SUC','BGN']],
  ['LA-first','La Merced and Álvarez Thomas to Palacio Viejo',['LM1','AT1','PVC']],
  ['LA-second','La Merced and Álvarez Thomas to Consuelo',['LM1','AT1','PVC','LM2','AT2','COC']],
  ['L-alone','La Merced alone to Consuelo',['LM1','LM2']],
  ['A-alone','Álvarez Thomas alone to Consuelo',['AT1','AT2']],
]

// Recommended sequence. Circuits are counted on top of the previous steps.
export const order=[
  ['JE1','MOE'],['JE2','UGE'],['JE3','ZEE'],['PSF','PGC','SCN'],
  ['GMO','SJ1'],['SAG','BO1','MOW'],['LM1','AT1','PVC'],
]

// Mapped landmarks close to a candidate, by OpenStreetMap way.
export const landmarks={
  328274153:'La Compañía',328275883:'La Merced',247762432:'San Agustín',
  402523841:'Cathedral',402179849:'San Francisco',409190479:'San Juan de Dios',
}
