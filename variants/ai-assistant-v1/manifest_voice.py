"""Append narrowly scoped microphone permission and recognition-service query to binary AXML.
Existing string/resource indexes and chunks are preserved; fail closed for unsupported layouts.
"""
import struct
U32=lambda b,o:struct.unpack_from('<I',b,o)[0]
NO=0xffffffff
ANDROID='http://schemas.android.com/apk/res/android'
MIC='android.permission.RECORD_AUDIO'
SERVICE='android.speech.RecognitionService'
def chunks(data):
    if struct.unpack_from('<HHI',data,0)!=(3,8,len(data)):raise ValueError('not binary manifest')
    p=8
    while p<len(data):
        t,h,n=struct.unpack_from('<HHI',data,p)
        if n<h or n<8 or p+n>len(data):raise ValueError('bad chunk')
        yield t,bytes(data[p:p+n]);p+=n
def pool_read(b):
    t,h,n=struct.unpack_from('<HHI',b)
    count,styles,flags,start,style_start=struct.unpack_from('<5I',b,8)
    if h!=28 or styles or style_start:raise ValueError('unexpected manifest string pool')
    utf8=bool(flags&0x100)
    def read_len(p):
        if utf8:
            a=b[p];return (((a&127)<<8)|b[p+1],p+2) if a&128 else (a,p+1)
        a=struct.unpack_from('<H',b,p)[0]
        return (((a&32767)<<16)|struct.unpack_from('<H',b,p+2)[0],p+4) if a&32768 else (a,p+2)
    vals=[];ends=[]
    offsets=[U32(b,28+4*i) for i in range(count)]
    for o in offsets:
        n,p=read_len(start+o)
        if utf8:n,p=read_len(p);vals.append(b[p:p+n].decode('utf-8'));ends.append(p+n+1)
        else:vals.append(b[p:p+2*n].decode('utf-16le'));ends.append(p+2*n+2)
    return vals,offsets,flags,b[start:max(ends,default=start)]
def pool_add(b,add):
    vals,offsets,flags,raw=pool_read(b);raw=bytearray(raw)
    for v in add:
        if v in vals:continue
        offsets.append(len(raw));vals.append(v)
        if flags&0x100:
            enc=v.encode('utf-8')
            if len(enc)>=128 or len(v)>=128:raise ValueError('new string too long')
            raw+=bytes([len(v),len(enc)])+enc+b'\0'
        else:
            enc=v.encode('utf-16le');raw+=struct.pack('<H',len(enc)//2)+enc+b'\0\0'
    raw+=bytes((-len(raw))%4)
    start=28+4*len(offsets)
    return struct.pack('<HHI5I',1,28,start+len(raw),len(offsets),0,flags&~1,start,0)+struct.pack('<%dI'%len(offsets),*offsets)+raw,vals
def node(t,name,attr=None):
    payload=struct.pack('<II',NO,name)
    if t==0x102:
        payload+=struct.pack('<6H',20,20,int(attr is not None),0,0,0)
        if attr is not None:
            ns,key,val=attr
            payload+=struct.pack('<IIIHBBI',ns,key,val,8,0,3,val)
    return struct.pack('<HHIII',t,16,16+len(payload),0,NO)+payload
def add_voice_permissions(data):
    items=list(chunks(data))
    pi=next(i for i,(t,b) in enumerate(items) if t==1)
    ri=next(i for i,(t,b) in enumerate(items) if t==0x180)
    pool,vals=pool_add(items[pi][1],['uses-permission','queries','intent','action','package',MIC,SERVICE,'com.openai.chatgpt'])
    r=items[ri][1];ids=[U32(r,p) for p in range(8,len(r),4)]
    name=next(i for i,x in enumerate(ids) if x==0x01010003 and vals[i]=='name')
    ns=vals.index(ANDROID)
    def element(s,attr=None):
        idx=vals.index(s);return node(0x102,idx,attr)+node(0x103,idx)
    def start(s):return node(0x102,vals.index(s))
    def end(s):return node(0x103,vals.index(s))
    def attr_value(b):
        if len(b)<36:return []
        astart,asz,n=struct.unpack_from('<HHH',b,24)
        out=[]
        for j in range(n):
            p=16+astart+j*asz
            if U32(b,p)==ns and U32(b,p+4)==name and b[p+15]==3:out.append(vals[U32(b,p+16)])
        return out
    stack=[];mic=False;service=False;gpt=False;app=None;qend=None
    for i,(t,b) in enumerate(items):
        if t==0x102:
            tag=vals[U32(b,20)]
            if tag=='application' and stack==['manifest']:app=i
            if tag=='uses-permission' and stack==['manifest'] and MIC in attr_value(b):mic=True
            if tag=='action' and stack==['manifest','queries','intent'] and SERVICE in attr_value(b):service=True
            if tag=='package' and stack==['manifest','queries'] and 'com.openai.chatgpt' in attr_value(b):gpt=True
            stack.append(tag)
        elif t==0x103:
            tag=vals[U32(b,20)]
            if not stack or stack[-1]!=tag:raise ValueError('invalid element nesting')
            if stack==['manifest','queries']:qend=i
            stack.pop()
    if app is None or stack:raise ValueError('application node not found')
    if mic and service and gpt:return data
    inserts={}
    if not mic:inserts[app]=element('uses-permission',(ns,name,vals.index(MIC)))
    if not service or not gpt:
        query=b''
        if not service:query+=start('intent')+element('action',(ns,name,vals.index(SERVICE)))+end('intent')
        if not gpt:query+=element('package',(ns,name,vals.index('com.openai.chatgpt')))
        if qend is None:query=start('queries')+query+end('queries')
        pos=app if qend is None else qend
        inserts[pos]=inserts.get(pos,b'')+query
    body=b''.join(inserts.get(i,b'')+(pool if i==pi else b) for i,(t,b) in enumerate(items))
    return struct.pack('<HHI',3,8,8+len(body))+body

def node_many(t,name,attrs=()):
    payload=struct.pack('<II',NO,name)
    if t==0x102:
        payload+=struct.pack('<6H',20,20,len(attrs),0,0,0)
        for ns,key,raw,typ,value in attrs:
            payload+=struct.pack('<IIIHBBI',ns,key,raw,8,0,typ,value)
    return struct.pack('<HHIII',t,16,16+len(payload),0,NO)+payload

def add_wake94(data,attr_ids):
    data=add_voice_permissions(data)
    items=list(chunks(data))
    pi=next(i for i,(t,b) in enumerate(items) if t==1)
    ri=next(i for i,(t,b) in enumerate(items) if t==0x180)
    r=items[ri][1];ids=[U32(r,p) for p in range(8,len(r),4)]
    permissions=['android.permission.FOREGROUND_SERVICE','android.permission.FOREGROUND_SERVICE_MICROPHONE','android.permission.POST_NOTIFICATIONS']
    tags=['service','activity','intent-filter','action','category','data','exported','foregroundServiceType','mimeType',
          'com.navipilot.obf.WakeService94','com.navipilot.obf.DestinationShare94','android.intent.action.SEND','android.intent.category.DEFAULT','text/plain']
    pool,vals=pool_add(items[pi][1],permissions+tags)
    ns=vals.index(ANDROID)
    keys={}
    for k,id_ in attr_ids.items():
        candidates=[i for i,v in enumerate(vals) if v==k]
        idx=next((i for i in candidates if i<len(ids) and ids[i]==id_),None)
        if idx is None:
            idx=next((i for i in candidates if i>=len(ids) or ids[i]==0),None)
            if idx is None:raise ValueError('conflicting Android attribute '+k)
            if idx>=len(ids):ids.extend([0]*(idx+1-len(ids)))
            ids[idx]=id_
        keys[k]=idx
    resource_map=struct.pack('<HHI',0x180,8,8+4*len(ids))+struct.pack('<%dI'%len(ids),*ids)
    def str_attr(k,s):v=vals.index(s);return (ns,keys[k],v,3,v)
    def typed(k,t,v):return (ns,keys[k],NO,t,v)
    def start(tag,attrs=()):return node_many(0x102,vals.index(tag),sorted(attrs,key=lambda a:ids[a[1]]))
    def end(tag):return node_many(0x103,vals.index(tag))
    def element(tag,attrs=()):return start(tag,attrs)+end(tag)
    def attr_values(b):
        astart,asz,n=struct.unpack_from('<HHH',b,24)
        out={}
        for j in range(n):
            p=16+astart+j*asz
            if U32(b,p)==ns and b[p+15]==3:out[vals[U32(b,p+4)]]=vals[U32(b,p+16)]
        return out
    stack=[];app=None;app_end=None;existing=set();components=set()
    for i,(t,b) in enumerate(items):
        if t==0x102:
            tag=vals[U32(b,20)]
            if tag=='application' and stack==['manifest']:app=i
            if tag=='uses-permission' and stack==['manifest']:existing.add(attr_values(b).get('name'))
            if tag in ('service','activity') and stack==['manifest','application']:components.add(attr_values(b).get('name'))
            stack.append(tag)
        elif t==0x103:
            tag=vals[U32(b,20)]
            if not stack or stack[-1]!=tag:raise ValueError('invalid element nesting')
            if stack==['manifest','application']:app_end=i
            stack.pop()
    if app is None or app_end is None or stack:raise ValueError('application missing')
    if any(x in components for x in ('com.navipilot.obf.WakeService94','com.navipilot.obf.DestinationShare94')):raise ValueError('wake/share component already exists')
    perms=b''.join(element('uses-permission',[str_attr('name',v)]) for v in permissions if v not in existing)
    service=element('service',[str_attr('name','com.navipilot.obf.WakeService94'),typed('exported',0x12,0),typed('foregroundServiceType',0x11,128)])
    activity=start('activity',[str_attr('name','com.navipilot.obf.DestinationShare94'),typed('exported',0x12,1)])+start('intent-filter')+element('action',[str_attr('name','android.intent.action.SEND')])+element('category',[str_attr('name','android.intent.category.DEFAULT')])+element('data',[str_attr('mimeType','text/plain')])+end('intent-filter')+end('activity')
    body=b''.join((perms if i==app else service+activity if i==app_end else b'')+(pool if i==pi else resource_map if i==ri else b) for i,(t,b) in enumerate(items))
    return struct.pack('<HHI',3,8,8+len(body))+body
