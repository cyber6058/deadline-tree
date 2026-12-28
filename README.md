# Deadline Tree

A personal submission checker in an ugly Christmas sweater. I kept checking *whether* I had a trailer and forgetting to check *which cut* I had packed. Now the sweater tells on me.

**[Try the live Fly Sprite](https://deadline-tree-caov5.sprites.app/)** · [Interactive backup](https://cyber6058.github.io/deadline-tree/) · [26-second walkthrough](media/Deadline-Tree.mp4) · [Hack-mas 2026](https://fly.io/hackmas/)

[![A worried knitted star, three red stockings, and an entry that exceeds the limit by one second.](media/live.png)](https://deadline-tree-caov5.sprites.app/)

The live app can take a moment to wake. Click the status at the bottom to check the source and time. The [interactive backup](https://cyber6058.github.io/deadline-tree/) uses a bundled copy of the [five-rule brief](public/parcel/brief.txt) and the real sample files if the Sprite is unavailable. The walkthrough shows the connected run with captions and a cursor highlight.

### Thirty seconds to try it

1. Click **Last minute**. Watch a very worried star supervise a wardrobe emergency.
2. Pick a red stocking. The film exists, but the first cut is 61 seconds long. The festival allows 60.
3. Use the suggested cut, larger poster and missing disclosure in any order. Each swap reruns the audit. Save a report or click the source indicator for provenance.

**Check my files** runs on your device. Paste short English requirements, add entry files and optional backups. The agent proposes replacements and lets you preview them without touching the originals. No uploading, account or API key needed. Nothing is submitted on your behalf.

### What runs where

The [Node service](server.mjs) runs on a Fly.io Sprite. It discovers the GitHub connector with `sprite-env`, reads the sample folder through the gateway, pins every read to one Git tree and checks each blob against that tree. Only the public sample is reachable. The gateway handles authentication. No keys in the Sprite or browser. Live results are shared for 60 seconds.

The [agent](public/agent.mjs) trains a tiny multinomial naive Bayes model on the included phrases to label requirements, then extracts explicit constraints. The [inspector](public/files.mjs) measures files, including MP4 movie header timescales, PNG dimensions and word counts. The agent looks for a passing replacement, proposes it and rechecks the batch. The knitted tree maps directly to outstanding checks. The bundled preview uses the same checks when the gateway is unavailable and labels that state separately.

This is a preflight, not a ruling on eligibility. Use one format or filename per line. It understands common bounds such as “at most 60 seconds” or “at least 720 x 900” and flags ambiguous matches. Natural language outside the supported patterns can be missed. Header checks cannot verify video playback, originality, rights, content or compliance. Review the full brief before submitting.

### Reproduce

Node 22 or newer. No runtime dependencies, paid model, tracking or build step.

```sh
npm test
npm start
# Open http://127.0.0.1:8080
```

For live mode, use a Fly Sprite with a GitHub connector and run `HOST=0.0.0.0 node server.mjs` as its HTTP service on port 8080. This project only reads the public repository tree and `public/parcel/`. Limit the connector to the project Sprite and these paths. The local demo does not need the connector.

### Credits

Built during Hack-mas by cyber6058 with Codex and AI research assistance. Original canvas knit pattern, generated silent film samples and fictional demo festival. [DM Sans](public/dmsans-OFL.txt) and [Fraunces](public/fraunces-OFL.txt) are bundled under the SIL Open Font License.
