// Android 12 may still have the original system WebView. These are the
// operations used by SR's route lists and single-radius canvas labels.
if(!Object.hasOwn)Object.defineProperty(Object,'hasOwn',{configurable:true,writable:true,
 value:(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key)});
if(!Array.prototype.at)Object.defineProperty(Array.prototype,'at',{configurable:true,writable:true,
 value:function(i){i=Math.trunc(i)||0;return this[i<0?this.length+i:i]}});
if(!CanvasRenderingContext2D.prototype.roundRect)
 CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){
   r=Math.max(0,Math.min(r,w/2,h/2));
   this.moveTo(x+r,y);
   this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);
   this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath()
 };
