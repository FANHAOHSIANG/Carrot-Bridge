import itertools,sqlite3,json,gzip,struct,sys
from pathlib import Path
def pack(source,out):
 db=sqlite3.connect('file:'+str(source)+'?mode=ro',uri=True)
 sql='select g,kind,x,y,label,h,shape from scene125 order by g'
 with open(out,'wb') as f:
  count=db.execute('select count(distinct g) from scene125').fetchone()[0]
  f.seek(8+count*12);index=[]
  for key,rows in itertools.groupby(db.execute(sql),lambda x:x[0]):
   data=[[k,x,y,label,h,json.loads(shape) if shape else []] for _,k,x,y,label,h,shape in rows]
   raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode()
   b=gzip.compress(raw,compresslevel=4,mtime=0)
   assert len(b)<524288 and len(raw)<4000000
   index.append((key,f.tell(),len(b)));f.write(b)
  f.seek(0);f.write(struct.pack('>4sI',b'S125',count))
  for t in index:f.write(struct.pack('>3I',*t))
  print(count,Path(out).stat().st_size)
if __name__=='__main__':pack(*sys.argv[1:])
