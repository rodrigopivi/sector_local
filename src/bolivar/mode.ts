import {placeOn} from '../places'
import {openedVillalba} from '../chili/mode'

/** ENV_81. Zela west of Santa Catalina, Simón Bolívar and Villalba to Zela. ?bolivar=off closes them again. */
export const openedBolivar=openedVillalba&&placeOn('bolivar')
/** ENV_82. Bolívar and Villalba go on to Ugarte, and Ugarte opens west of Santa Catalina. ?ugarteoeste=off ends both past Zela again. */
export const openedUgarteWest=openedBolivar&&placeOn('ugarteoeste')
