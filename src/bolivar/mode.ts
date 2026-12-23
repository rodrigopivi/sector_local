import {placeOn} from '../places'
import {openedVillalba} from '../chili/mode'

/** ENV_81. Zela west of Santa Catalina, Simón Bolívar and Villalba to Zela. ?bolivar=off closes them again. */
export const openedBolivar=openedVillalba&&placeOn('bolivar')
/** ENV_82. Bolívar and Villalba go on to Ugarte, and Ugarte opens west of Santa Catalina. ?ugarteoeste=off ends both past Zela again. */
export const openedUgarteWest=openedBolivar&&placeOn('ugarteoeste')
/** ENV_83. The same three go on to Moral, with Casa del Moral on the corner. ?moraloeste=off ends them past Ugarte again. */
export const openedMoralWest=openedUgarteWest&&placeOn('moraloeste')
/** ENV_84. San Agustín from the plaza to Villalba, with its church. ?agustin=off ends Bolívar and Villalba past Moral again. */
export const openedAgustin=openedMoralWest&&placeOn('agustin')
/** ENV_85. Villalba goes on past San Agustín as Cruz Verde, up to Francisco Bolognesi. ?cruzverde=off ends it at San Agustín again. */
export const openedCruzVerde=openedAgustin&&placeOn('cruzverde')
/** ENV_86. Calle Puente Bolognesi from the plaza past Sucre to Cruz Verde, and both streets down to it. ?bolognesi=off closes them again. */
export const openedBolognesi=openedCruzVerde&&placeOn('bolognesi')
/** Z of the house on the corner of the plaza and La Merced. Its mapped front stands 3 m further back than the first guess. */
export const mercedCorner=openedBolognesi?59.9:57
/** ENV_87. La Marina south to Puente Bolognesi, the bridge, and Ugarte, Moral and San Agustín down to the river. ?marinasur=off closes them again. */
export const openedMarina=openedBolognesi&&openedVillalba&&placeOn('marinasur')
