import asyncio,edge_tts,pathlib
import sys
cache=pathlib.Path(sys.argv[1])
cache.mkdir(parents=True,exist_ok=True)
names=[n+s for s in '万饼条' for n in '一二三四五六七八九']+['东风','南风','西风','北风','红中','发财','白板']
async def main():
 sem=asyncio.Semaphore(3)
 async def get(i):
    path=cache / pathlib.Path('%d.mp3'%i)
    if path.exists() and path.stat().st_size>1200:return
    async with sem:
        for k in range(3):
            try:
                await edge_tts.Communicate(names[i%34],['zh-CN-XiaoxiaoNeural','zh-CN-YunxiNeural'][i//34], rate='+4%').save(str(path))
                return
            except Exception as e:print(i,e,flush=True);await asyncio.sleep(2)
 await asyncio.gather(*(get(i) for i in range(68)))
asyncio.run(main())
