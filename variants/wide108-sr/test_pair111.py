"""Verify the real Java/Python wire exchange against a loopback server and a simulated physical tap."""
import asyncio
from pathlib import Path
import secrets
import socket
from tempfile import TemporaryDirectory

from aiohttp import web
from aiohttp.test_utils import TestClient, TestServer
from openpilot.selfdrive.carrot import sr_pair
from openpilot.selfdrive.carrot.server.features.sr108 import discover, Service


async def test():
  with TemporaryDirectory() as tmp:
    path=Path(tmp)
    service=Service(path)
    service.key_path=path/'key'
    pairing=discover.Pairing(service,path/'request')
    app=web.Application()
    app.cleanup_ctx.append(discover.beacon)
    app.router.add_post('/api/sr111/pair',pairing.handle)
    async with TestClient(TestServer(app)) as client:
      def udp():
        with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as s:
          s.settimeout(2)
          nonce=secrets.token_hex(16).encode()
          s.sendto(b'BridgeSR111?'+nonce,('127.0.0.1',37711))
          assert s.recv(100)==b'BridgeSR111!'+nonce
      await asyncio.to_thread(udp)
      async def post(**data):
        resp=await client.post('/api/sr111/pair',headers={'X-SR-Pair':'111'},json=data)
        resp.raise_for_status()
        return await resp.json()
      proc=await asyncio.create_subprocess_exec('java','-cp','/tmp/tests','com.navipilot.obf.PairTest111',
                                                stdin=asyncio.subprocess.PIPE,stdout=asyncio.subprocess.PIPE)
      async def read():
        return (await asyncio.wait_for(proc.stdout.readline(),6)).decode().strip()
      def send(*lines):
        proc.stdin.write(('\n'.join(lines)+'\n').encode())
      hello=await post(op='start',public=await read())
      send(hello['public'],hello['id'])
      code=await read()
      check=dict(op='check',id=hello['id'],proof=await read())
      assert (await post(**check))['state']=='pending'
      assert not service.key_path.exists()
      prompt=sr_pair.pending(pairing.path)
      assert code==prompt['code']
      sr_pair.decide(prompt,True,pairing.path)
      reply=await post(**check)
      assert reply['state']=='allowed'
      nonce=secrets.token_hex(16)
      known=await post(op='ping',nonce=nonce)
      send(reply['proof'],nonce,known['proof'])
      assert await read()=='verified'
      assert await proc.wait()==0
      print('PASS UDP discovery, Java and C4 code match, local approval, key confirmation and reconnection')
asyncio.run(test())
