const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const c={URL};
vm.runInNewContext(fs.readFileSync('search116.js','utf8'),c);
const {maps116:parse,address116:clean}=c;
for(const q of ['24.8,121.01','１２１．０１，２４．８','geo:24.8,121.01','geo:0,0?q=24.8,121.01(入口)',
  'https://www.google.com/maps/search/?api=1&query=24.8%2C121.01','https://maps.google.com.tw/?q=24.8,121.01',
  'https://www.google.com/maps/place/A/@25,121,15z/data=!4m1!3d24.8!4d121.01',
  'https://www.google.com/maps/dir/25,121/24.8,121.01/@24.78,120.99,14z/',
  'https://www.google.com/maps/dir//24.8,121.01/',
  'https://www.google.com/maps/dir/25,121/24.8,121.01/?q=25,121',
  'https://www.google.com/maps/dir/?api=1&origin=25,121&destination=24.8,121.01']){
 const p=parse(q).point;assert.equal(p?.lat,24.8,q);assert.equal(p.lon,121.01)
}
for(const q of ['0,0','geo:0,0?q=清大','https://www.google.com/maps/@25,121,16z',
  'https://maps.app.goo.gl.evil.test/abcde','https://www.google.com/maps/dir/25,121/X/',
  'https://www.google.com/maps/dir/25,121/','https://www.google.com/maps/dir/25,121//@24,121,14z',
  'https://www.google.com/maps/dir/?q=25,121&destination=新竹',
  'https://www.google.com/maps/place/A/data=!3d25!4d121!3d25!4d122','https://bad.test/?q=25,121'])
 assert(parse(q).error,q);
assert(parse('地點 https://maps.app.goo.gl/Abcde123').short);
assert.equal(clean('300-123 台灣新竹市東區光復路二段１０１號３樓'),'新竹市東區光復路二段101號');
assert.equal(clean('臺灣台北市信義區市府路一號'),'台北市信義區市府路1號');
assert.equal(clean('新竹市公道五路二段二百一十二巷'),'新竹市公道五路二段212巷');
console.log('PASS destination pins, Google URLs, map-centre rejection, Taiwanese addresses')
