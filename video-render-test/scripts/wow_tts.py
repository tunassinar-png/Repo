import asyncio, os, ssl, sys, edge_tts
import edge_tts.communicate as _c
# Trust the egress proxy CA (never disable verification)
_c.SSL_CTX = ssl.create_default_context(cafile="/root/.ccr/ca-bundle.crt")
OUT = sys.argv[1]
VARS = {
  "wow_jenny":  ("en-US-JennyNeural", "Wow!",  "+0%", "+18Hz"),
  "wow_ana":    ("en-US-AnaNeural",   "Wow!",  "+0%", "+10Hz"),
  "wah_yasmin": ("ms-MY-YasminNeural","Wah!",  "+0%", "+12Hz"),
  "wow_aria":   ("en-US-AriaNeural",  "Wow!",  "-5%", "+15Hz"),
}
async def main():
    for k,(v,t,r,p) in VARS.items():
        c = edge_tts.Communicate(t, v, rate=r, pitch=p, proxy=os.environ.get("HTTPS_PROXY"))
        await c.save(f"{OUT}/{k}.mp3")
        print("ok", k)
asyncio.run(main())
