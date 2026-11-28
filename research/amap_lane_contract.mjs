export function normalizeLinkGuide(d){
 const n=d?.laneCount, byte=v=>Number.isInteger(v)&&v>=0&&v<=255, valid=a=>Array.isArray(a)&&a.length===n&&a.every(byte);
 if(!Number.isInteger(n)||n<1||n>32||!valid(d.backLane)||!valid(d.frontLane))return null;
 const optimal=valid(d.optimalLane)&&d.optimalLane.every((x,i)=>x===255||d.frontLane[i]!==255);
 const lanes=d.backLane.map((back_code,index)=>({index,back_code,front_code:d.frontLane[index],advised:d.frontLane[index]!==255,...(optimal?{optimal_code:d.optimalLane[index]}:{})}));
 return {source:"amap_link_14",count:n,lanes,control_input:false,absolute_mapping_verified:false,absolute_lane_index:null};
}
