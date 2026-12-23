import {placeOn} from '../places'
import {openedZela} from '../jerusalen/mode'

/** ENV_75. San Francisco past the park, Puente Grau and the end of Santa Catalina. ?grau=off closes them again. */
export const openedGrau=placeOn('grau')
/** ENV_76. Puente Grau goes on to Jerusalén, and Jerusalén on from Zela. ?graueste=off closes both again. */
export const openedEast=openedGrau&&openedZela&&placeOn('graueste')
/** The opening in the north wall of the park, which begins at its west edge. */
export const mouthEast=11.3
