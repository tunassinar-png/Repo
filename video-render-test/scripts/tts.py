import asyncio, sys, json, os, ssl, edge_tts
import edge_tts.communicate as _c
# Trust the egress proxy CA (never disable verification)
_c.SSL_CTX = ssl.create_default_context(cafile="/root/.ccr/ca-bundle.crt")
VOICE = "ms-MY-YasminNeural"
async def gen(name, text, rate, pitch):
    comm = edge_tts.Communicate(text, VOICE, rate=rate, pitch=pitch, boundary="WordBoundary", proxy=os.environ.get("HTTPS_PROXY"))
    words = []
    with open(f"{sys.argv[1]}/{name}.mp3", "wb") as f:
        async for ch in comm.stream():
            if ch["type"] == "audio":
                f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                words.append({"text": ch["text"], "start": ch["offset"]/1e7, "dur": ch["duration"]/1e7})
    print(name, json.dumps(words))
async def main():
    await gen("vo1", "Warisan Tok Ibu.", "+22%", "+2Hz")
    await gen("vo2", "Menggamit kenangan lalu.", "+22%", "+0Hz")
asyncio.run(main())
