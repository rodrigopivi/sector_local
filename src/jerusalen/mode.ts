import {placeOn} from '../places'

/** ENV_69, CORE_33. Part of the ordinary game. ?jerusalen=off closes both ends again. */
export const opened=placeOn('jerusalen')
/** ENV_72. Jerusalén goes on to Ugarte. ?ugarte=off ends it 14 m past Moral, as before. */
export const openedNorth=opened&&placeOn('ugarte')
/** ENV_73. Jerusalén goes on to Zela. ?zela=off ends it 16 m past Ugarte, as before. */
export const openedZela=openedNorth&&placeOn('zela')
/** Mapped corner of the SUNAT block on Mercaderes. The closed map has it 3.7 m further west. */
export const sunatCorner=193.5
