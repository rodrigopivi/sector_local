/** ENV_62. The textile shop on Mercaderes opens with ?shop, wherever the interiors are on. Make this `true` to open it for everyone. */
export const shopOpen=typeof location!=='undefined' && new URLSearchParams(location.search).has('shop')
