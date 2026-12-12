# Videogram

Ask a question, watch a narrated video, then ask a follow-up. Each answer has 2–10 editable slides, a transcript you can jump through, and a video you can download.

![Videogram's question composer and three illustrated video examples](docs/videogram.png)

## Try it without an API key

Use Node.js 24. If you use nvm, run `nvm use` first.

```sh
npm ci
npm run dev
```

Open the local URL printed in the terminal. Pick an eclipse, ocean waves, or the internet to play a complete lesson. Try turning on captions, jumping to a chapter in **Transcript**, or changing a slide title with **Edit**. The examples include local artwork and narration.

## Ask your own questions

1. Copy `.env.example` to `.env.local`. Set `OPENROUTER_API_KEY` there and restart the development server. Keep the key on the server.
2. Choose the number of slides and a voice. **Settings** lets you adjust the audience and visual style.
3. Ask a question. Follow up with something like “Why does that happen?” or “Explain it for a ten-year-old.”

OpenRouter usage can cost money. Gemini writes the script, GPT Image 2 illustrates each slide, and Qwen or MiniMax narrates it. **Simple slides** skips image requests and uses browser-rendered text and key points. If image generation fails, you can retry missing images or finish with simple slides while retaining successful illustrations.

Recent completed answers supply context for follow-ups. Videogram sends up to four question and transcript pairs to the model. It does not send previous audio or images as conversation context.

## Keep a video

- **Save chat** stores completed replies in this browser using IndexedDB. Save again after edits or follow-ups. Refreshing or switching chats discards unsaved changes. Anyone using the same browser profile can open **Saved chats**. Clearing site data removes them.
- **Download** records an MP4 or WebM at 1280 × 720, depending on browser support. Keep the tab visible for the duration of the video. Player captions use approximate timing within each slide and are not embedded in the download.
- **Transcript** lets you jump to a slide or save the narration as plain text.

## Development

Videogram uses React, TypeScript and Vinext on Node.js. Run `npm run check` for lint, type checking, tests, a production build and a smoke test. The smoke test exercises authenticated requests with simulated OpenRouter responses. No live key is required.

The server uses [Google IAP and Secret Manager on App Engine](docs/app-engine.md). Only the local development server bypasses sign-in. Keep it private. The production preview requires IAP for paid generation. Nothing deploys automatically.

The eclipse and wave examples use locally synthesized [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) narration. Fonts are served locally through Fontsource.
