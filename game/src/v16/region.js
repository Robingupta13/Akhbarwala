// Region contract shared by environment, cast selection, loader and tests.
export const PINK_ROLES=Object.freeze(['chai','kirana','verma','press','phool','florist','resident','commuter','student','shopper','auto_driver','scooter_rider']);
export const regionRole=(level,role)=>level==='pink'&&PINK_ROLES.includes(role)?'pink_'+role:role;
export const PINK_VENDOR_ROLES=Object.freeze(['chai','kirana','press','phool','florist','verma']);
export const vendorRole=(tile,side)=>PINK_VENDOR_ROLES[((tile*2+(side===1?1:0))%6+6)%6];
export const cityPalette=level=>level==='pink'?{
 top:[0xe56d9f,0x482a65],mid:[0xf8a8bd,0x8b4d7d],horizon:[0xffe0be,0xcd849d],
 haze:[0xf1bbad,0x76516f],hemi:[0xffd6e0,0xb3a1e4],ground:[0xe4ac8a,0x604263],rim:[0xffd4da,0xeec0ef]
}:{top:[0x159fbe,0x122644],mid:[0x6fc8d4,0x334d83],horizon:[0xffe3b5,0x64546e],haze:[0xc5d7c9,0x394b72],hemi:[0xc5edff,0x8ba7ef],ground:[0xc8a27c,0x55486d],rim:[0xbce7ff,0x8bc4ff]};
