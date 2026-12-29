// Imported only by the optional encounter. Keep these records out of tour startup.
import scenario from '../../content/scenarios/arequipa.json'
import profiles from '../../content/cities/arequipa/profiles/campaign.json'
import {sectorLocalArequipa as instance} from './sectorLocalArequipa.ts'
import {compileCampaign} from '../generative/mission/graph.ts'
import {bindProfiles} from '../generative/capabilities/index.ts'

if(scenario.cityId!==instance.city.id||profiles.cityId!==instance.city.id)
  throw Error('Opening city mismatch for '+instance.id)
export const config=compileCampaign(scenario)
export const profile=bindProfiles(config,profiles)
export const saveKey=instance.saveKey
