import {placeOn} from '../places'
import {openedVillalba} from '../chili/mode'

/** ENV_81. Zela west of Santa Catalina, Simón Bolívar and Villalba to Zela. ?bolivar=off closes them again. */
export const openedBolivar=openedVillalba&&placeOn('bolivar')
