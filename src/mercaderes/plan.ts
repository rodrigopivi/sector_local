import {mercaderes} from './layout'
import {sunatCorner} from '../corners'

// Allow an extra north-side furniture band beyond the wide plaza return.
const bay={north:5.6}
export const market=mercaderes({blocks:[bay,bay,bay,bay],northEast:sunatCorner})
// End the floor at the physical face. The traversal capsule supplies its
// own radius when it hits this rail, including during a sprint jump.
export const marketRoute=market.stage('full',0)
