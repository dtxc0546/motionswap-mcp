# MotionSwap MCP Server

[![Website](https://img.shields.io/badge/Website-motionswap.org-2563eb)](https://motionswap.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-brightgreen)](https://nodejs.org/)

A zero-dependency **Model Context Protocol (MCP)** server by **[MotionSwap.org](https://motionswap.org/)** that helps AI assistants (Claude Desktop, Cursor, Windsurf, Cline, etc.) audit driving video clips, engineer camera-locked Replacement Direction prompts, and estimate pay-as-you-go render credits—with **zero API keys required**.

## Why MotionSwap MCP?

AI video character swap and motion transfer workflows often fail due to avoidable pre-render mistakes: strobe cuts, oversized reference images, missing hand-occlusion notes in product swaps, or mismatched lighting in scene replacements.

**MotionSwap MCP** gives your AI agent local, deterministic pre-flight checks and prompt templates grounded in **[MotionSwap.org](https://motionswap.org/)**'s 6 remix modes (Character Swap, Product Swap, Outfit Swap, Scene Swap, Motion Transfer, and Face Swap)—ready to copy straight into the browser studio.

## Available Tools (100% Local, Zero API Key)

| Tool | API Key Needed? | Description |
| :--- | :---: | :--- |
| `recommend_swap_mode` | No | Maps a natural-language creative brief to the best of the 6 MotionSwap modes, detailing what changes vs. what stays locked. |
| `audit_driving_clip_readiness` | No | Scores driving clip & reference image readiness (`0–100`), flags temporal flicker risks, checks 10 MB / MP4 / MOV constraints, and estimates credits. |
| `build_replacement_direction` | No | Compiles a concise, studio-ready **Replacement Direction** prompt, camera-lock recommendation, and reference checklist. |
| `estimate_remix_credits` | No | Calculates total credits (`8 cr / 5s` @ 480p Wan 3.0, `10 cr / 5s` @ 720p Kling 4.0 Flash) and recommends the optimal one-time credit pack. |

## Quick Start

### 1. Run via npx (after publishing to npm)

```bash
npx -y motionswap-mcp
```

### 2. Run from Source

```bash
git clone https://github.com/dtxc0546/motionswap-mcp.git
cd motionswap-mcp
node src/index.js
```

## Client Configuration

### Claude Desktop (`claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "motionswap": {
      "command": "npx",
      "args": ["-y", "motionswap-mcp"]
    }
  }
}
```

### Cursor / Windsurf (from local clone)

```json
{
  "mcpServers": {
    "motionswap": {
      "command": "node",
      "args": ["/path/to/motionswap-mcp/src/index.js"],
      "env": {
        "MOTIONSWAP_DEFAULT_RESOLUTION": "720p",
        "MOTIONSWAP_DEFAULT_CAMERA_MODE": "lock_original"
      }
    }
  }
}
```

## Example Prompts in Claude / Cursor

> *"Use `recommend_swap_mode` for this brief: replace a clear water bottle in a creator's right hand with our matte-gold can without changing her face or cafe background."*

> *"Run `audit_driving_clip_readiness` on a 10-second handheld MP4 clip with a 4 MB PNG garment flat-lay for `outfit_swap` at `720p`, then generate a `build_replacement_direction` prompt."*

> *"Use `estimate_remix_credits` for 12 UGC hooks at 5s 720p and 6 drafts at 10s 480p."*

## Online AI Video Swap Studio

Ready to render? Open **[MotionSwap.org](https://motionswap.org/)** directly in your desktop or mobile browser—pay-as-you-go credit packs, no recurring subscription, automatic credit refunds on failed renders, and 72-hour auto-deletion of uploads.

## Testing

```bash
npm test
```

## License

MIT © [MotionSwap.org](https://motionswap.org/)
