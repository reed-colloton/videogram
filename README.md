# Videogram

Talk or type in one conversation. Pictures, forecasts and narrated explanations appear in the same space while the controls stay within reach.

![Videogram’s conversation screen above a mountain lake](docs/videogram.png)

## Try it without a key

Use Node.js 24. If you use nvm, run `nvm use` first.

```sh
npm ci
npm run dev
```

Open the URL printed in the terminal.

- Select **How GPS works** or **Sunglasses** to play a four-part illustrated explanation. Try typing “next” or “pause”.
- Interrupt with “What does an apple look like?” The narration stops and an apple appears in silence.
- Ask “What’s the weather in Denver?” Tap the temperature to switch units. **Show on mornings** saves that city in this browser and fetches the forecast on opening Videogram between 5 am and noon local time. Uncheck it to forget the city. The browser sends the city and the resulting coordinates to [Open-Meteo](https://open-meteo.com/). Videogram never requests device location.
- **Try voice** accepts one utterance in browsers with speech recognition. The browser may send audio to its own speech service. You can always type instead.
- **Videos** contains five local examples covering GPS, glare, eclipses, waves and the internet. Open **Full video** for captions, an editable deck, the transcript and downloads.

## Connect live calls and generated replies

Copy `.env.example` to `.env.local` and restart the development server after setting either or both keys. Keep credentials on the server. These providers charge for usage.

| Key | What it enables | Defaults |
| --- | --- | --- |
| `OPENAI_API_KEY` | **Start call**, native two-way audio with interruptions | GPT Realtime 2 with Marin or Cedar |
| `OPENROUTER_API_KEY` | New typed answers, illustrations during calls, custom videos and narration | Gemini 4 Neon, Nano Banana 3 at 2K, ElevenLabs Eleven v4 |

**Settings** lets you choose the script, illustration model, narration and live voice. Gemini 3.8 Flash, GPT Image 2, Qwen and MiniMax are also available. **Simple slides** skips generated images. The bundled lessons keep their recorded voices.

### How a conversation works

- **Start call** requests the microphone. This requires HTTPS or localhost and a browser with WebRTC. The server exchanges a session offer with OpenAI. Audio flows directly between the browser and OpenAI. You can talk over an answer, mute either direction or type in the same session. **End call** stops the microphone and closes the connection.
- Two screen actions are available to the voice model. `show_visual` starts an illustration asynchronously. `get_weather` returns current conditions and five days of forecasts. Silent actions skip the spoken continuation. A new turn cancels work from the previous one. Generated pictures use a central display area with feathered edges. Nano Banana 3 also receives a transparent background request.
- Typed messages use up to four recent question and answer pairs. A call can start with that text context. The current call’s audio stays out of the saved video library. The image service receives visual descriptions, and narration receives reply text. Local examples and explicit display requests can bypass the answer model.
- Each custom video contains 2–10 slides. If image generation fails, retry missing images or finish with simple slides while keeping successful illustrations.

## Keep a video

- **Save chat** stores completed videos in this browser using IndexedDB. Save again after edits or follow-ups. Anyone using the same browser profile can open **Saved chats**. Clearing site data removes them.
- **Download** records an MP4 or WebM at 1280 × 720, depending on browser support. Keep the tab visible during export. Player captions use approximate timing and are separate from browser video exports.
- **Transcript** lets you jump to a chapter or save the narration as plain text.

## Development

Videogram uses React, TypeScript and Vinext on Node.js. Run `npm run check` for lint, type checking, tests, a production build and an authenticated smoke test. The tests simulate the paid providers and WebRTC events. For a live check with keys, start a call, ask for a forecast, interrupt with a picture request, then end the call and verify the browser’s microphone indicator turns off.

The server uses [Google IAP and Secret Manager on App Engine](docs/app-engine.md). Only the local development server bypasses sign-in. Keep it private. The production preview requires IAP for paid requests. Nothing deploys automatically.

GPS, sunglasses, eclipse and wave examples use locally synthesized [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) narration. Fonts are served locally through Fontsource. Check [Open-Meteo’s terms](https://open-meteo.com/en/terms) before commercial use.
