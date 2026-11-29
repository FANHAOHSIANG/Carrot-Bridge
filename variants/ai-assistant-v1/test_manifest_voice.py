import struct,unittest
from manifest_voice import *
class Tests(unittest.TestCase):
    def fixture(self):
        vals=['manifest','application','name',ANDROID,'uses-permission','queries','intent','action']
        raw=bytearray();offset=[]
        for v in vals:
            offset.append(len(raw));e=v.encode();raw+=bytes([len(v),len(e)])+e+b'\0'
        raw+=bytes((-len(raw))%4)
        st=28+4*len(vals)
        p=struct.pack('<HHI5I',1,28,st+len(raw),len(vals),0,0x100,st,0)+struct.pack('<%dI'%len(vals),*offset)+raw
        r=struct.pack('<HHI3I',0x180,8,20,0,0,0x01010003)
        body=p+r+node(0x102,0)+node(0x102,1)+node(0x103,1)+node(0x103,0)
        return struct.pack('<HHI',3,8,8+len(body))+body
    def test_add_and_idempotent(self):
        a=self.fixture();b=add_voice_permissions(a)
        self.assertNotEqual(a,b);self.assertEqual(b,add_voice_permissions(b))
        p=next(x for t,x in chunks(b) if t==1)
        vals,*_=pool_read(p)
        self.assertIn(MIC,vals);self.assertIn(SERVICE,vals)
    def test_bad(self):
        with self.assertRaises(Exception):add_voice_permissions(b'invalid')
if __name__=='__main__':unittest.main()
