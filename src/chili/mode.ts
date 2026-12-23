import {placeOn} from '../places'
import {openedGrau} from '../grau/mode'

/** ENV_77. Puente Grau goes on over the river, and down to La Marina. ?chili=off closes it at Santa Catalina. */
export const openedChili=openedGrau&&placeOn('chili')
/** ENV_80. The road around the park, the open corner and Calle Villalba. ?villalba=off closes them again. */
export const openedVillalba=openedChili&&placeOn('villalba')
