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
for(const [url,name] of [
 ['https://www.google.com/maps/place/%E5%8F%B0%E5%8C%97%E8%BB%8A%E7%AB%99/@25.03,121.5,18z','台北車站'],
 ['https://www.google.com.tw/maps/search/Hsinchu+Station/','Hsinchu Station'],
 ['https://maps.google.com/?q=新竹車站','新竹車站'],
 ['https://www.google.com/maps/search/?api=1&query=台北101&query_place_id=ChIJab','台北101']
]){
 const m=parse(url);assert.equal(m.query,name);assert(!m.point&&!m.short)
}
for(const part of ['?q=place_id:ChIJabcd','place/@25,121,15z','place/!3m1','place/ChIJabcd','?q=https%3A%2F%2Fexample.test','?cid=123'])
 assert(parse('https://www.google.com/maps/'+part).error,part);
assert(parse('地點 https://maps.app.goo.gl/Abcde123').short);
assert.equal(clean('300-123 台灣新竹市東區光復路二段１０１號３樓'),'新竹市東區光復路二段101號');
assert.equal(clean('臺灣台北市信義區市府路一號'),'台北市信義區市府路1號');
assert.equal(clean('新竹市公道五路二段二百一十二巷'),'新竹市公道五路二段212巷');
console.log('PASS destination pins, Google URLs, map-centre rejection, Taiwanese addresses')
assert.equal(c.index116('新竹市東區光復路2段101號'),'新竹市東區光復路二段101');
assert.equal(clean('臺北市信義區西村里12鄰市府路1號2樓'),'臺北市信義區市府路1號');
const homes=['光復路二段6號','光復路二段60號','光復路二段6之1號','光復路二段61號'].map(addr=>({addr:'新竹市東區'+addr}));
assert.equal(c.candidates116('光復路2段6號',homes).length,1);
assert.equal(c.candidates116('光復路二段6之1號',homes)[0].addr,homes[2].addr);
assert.equal(c.candidates116('光復路二段6號',homes)[0].addr,homes[0].addr);
assert.equal(c.candidates116('光復路二段601號',homes).length,0);

assert(parse('https://www.google.com/maps/dir/?api=1&origin=25,121&destination=新竹車站').query==='新竹車站');
assert(parse('https://www.google.com/maps/dir/台北車站/新竹車站/@25,121,13z/').query==='新竹車站');
assert(parse('https://maps.google.com/?q=loc:24.8,121.01').point.lon===121.01);
assert(parse('https://maps.app.goo.gl/abcd1234。').short==='https://maps.app.goo.gl/abcd1234');
assert(parse('https://maps.google.com/?ftid=0x123').error.includes('編號'));
assert(parse('https://www.google.com/maps/place/X/data=!3d24.8!4d121.01!3d24.8!4d121.01').point.lat===24.8);
assert(parse('https://maps.google.com/?q=300新竹市東區測試里測試街12巷3弄9號&ftid=0x123').query.includes('巷3弄9號'));
assert(clean('300新竹市東區測試里測試街12巷3弄9號')==='新竹市東區測試街12巷3弄9號');
console.log('PASS shared addresses, named directions, duplicate pins, punctuation and unresolved ID');
assert(parse('https://maps.google.com/?destination=24,121&destination=25,121').error);
assert(parse('https://maps.google.com/?q=24,121&q=25,121').error);
assert(parse('https://maps.google.com/?q=24,121&query=25,121').error);
assert(parse('https://maps.google.com/?destination=24,121&daddr=25,121').error);
