#!/usr/bin/env node
import readline from 'node:readline';
import {
  auditDrivingClipReadiness,
  buildReplacementDirection,
  estimateRemixCredits,
  recommendSwapMode,
} from './planner.js';

const SERVER_INFO = {
  name: 'motionswap-mcp',
  version: '1.0.0',
};

const TOOLS = [
  {
    name: 'recommend_swap_mode',
    description:
      'Classify a video remix goal into the best MotionSwap mode (character_swap, product_swap, outfit_swap, scene_swap, motion_transfer, or face_swap) and return what changes, what stays locked, and a starter Replacement Direction prompt. 100% local, zero API key required.',
    inputSchema: {
      type: 'object',
      properties: {
        goal: {
          type: 'string',
          description: 'Natural-language description of what you want to swap or transfer in your video.',
        },
      },
      required: ['goal'],
    },
  },
  {
    name: 'audit_driving_clip_readiness',
    description:
      'Audit a driving video and reference image locally (zero API key required) for temporal flicker risk, format/size limits, camera-lock strategy, and estimated MotionSwap credits.',
    inputSchema: {
      type: 'object',
      properties: {
        mode: {
          type: 'string',
          description:
            'Swap mode: character_swap, product_swap, outfit_swap, scene_swap, motion_transfer, or face_swap.',
        },
        durationSec: {
          type: 'number',
          description: 'Driving clip duration in seconds (recommended 3-15s for 480p, 3-20s for 720p).',
        },
        resolution: {
          type: 'string',
          enum: ['480p', '720p'],
          description: 'Target render resolution: 480p (Wan 3.0) or 720p (Kling 4.0 Flash). Default: 720p.',
        },
        videoFormat: {
          type: 'string',
          description: 'Driving video container format (e.g. mp4, mov). Default: mp4.',
        },
        referenceImageFormat: {
          type: 'string',
          description: 'Reference image format (jpg, png, webp). Default: png.',
        },
        referenceImageSizeMb: {
          type: 'number',
          description: 'Reference image file size in MB (studio limit: 10 MB).',
        },
        cameraStability: {
          type: 'string',
          enum: ['locked', 'pan', 'handheld', 'fast_cuts'],
          description: 'Camera movement profile of the driving video.',
        },
        lightingMatch: {
          type: 'string',
          enum: ['matched', 'mixed', 'backlit', 'strobe'],
          description: 'Lighting consistency between driving video and reference image.',
        },
        occlusionRisk: {
          type: 'string',
          enum: ['none', 'partial_hand', 'heavy_overlap'],
          description: 'Degree to which hands or foreground objects occlude the swap target.',
        },
      },
      required: ['mode'],
    },
  },
  {
    name: 'build_replacement_direction',
    description:
      'Generate a crisp, studio-ready Replacement Direction prompt, camera-lock setting, and reference photo checklist for MotionSwap.org. 100% local, zero API key required.',
    inputSchema: {
      type: 'object',
      properties: {
        mode: {
          type: 'string',
          description:
            'Swap mode: character_swap, product_swap, outfit_swap, scene_swap, motion_transfer, or face_swap.',
        },
        sourceSubject: {
          type: 'string',
          description: 'What is currently in the driving video (e.g., "the clear water bottle in her right hand").',
        },
        targetReference: {
          type: 'string',
          description: 'What the reference image shows (e.g., "this matte-gold skincare serum can").',
        },
        handOrZone: {
          type: 'string',
          description: 'Optional body zone, hand, or framing region to anchor (e.g., "her right-hand grip").',
        },
        lightingCue: {
          type: 'string',
          description: 'Optional lighting description to preserve (e.g., "warm golden-hour rim light").',
        },
        cameraMode: {
          type: 'string',
          enum: ['lock_original', 'match_reference'],
          description: 'Camera control setting. Default: lock_original.',
        },
      },
      required: ['mode'],
    },
  },
  {
    name: 'estimate_remix_credits',
    description:
      'Calculate exact MotionSwap credits and recommended one-time credit pack ($9.99 / $19.99 / $39.99) for single clips or batch UGC campaigns. 100% local, zero API key required.',
    inputSchema: {
      type: 'object',
      properties: {
        durationSec: {
          type: 'number',
          description: 'Clip duration in seconds (used when clips array is omitted).',
        },
        resolution: {
          type: 'string',
          enum: ['480p', '720p'],
          description: 'Render resolution (480p = 8 cr/5s, 720p = 10 cr/5s). Default: 720p.',
        },
        clipCount: {
          type: 'number',
          description: 'Number of clips/variants (used when clips array is omitted). Default: 1.',
        },
        clips: {
          type: 'array',
          description: 'Optional list of heterogeneous clips for campaign budgeting.',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              durationSec: { type: 'number' },
              resolution: { type: 'string', enum: ['480p', '720p'] },
              variants: { type: 'number' },
            },
          },
        },
      },
    },
  },
];

const TOOL_HANDLERS = {
  recommend_swap_mode: (args) => recommendSwapMode(args.goal),
  audit_driving_clip_readiness: (args) => auditDrivingClipReadiness(args),
  build_replacement_direction: (args) => buildReplacementDirection(args),
  estimate_remix_credits: (args) => estimateRemixCredits(args),
};

function sendMessage(payload) {
  process.stdout.write(`${JSON.stringify(payload)}\n`);
}

function sendResult(id, result) {
  sendMessage({ jsonrpc: '2.0', id, result });
}

function sendError(id, code, message) {
  sendMessage({ jsonrpc: '2.0', id, error: { code, message } });
}

function handleRequest(msg) {
  const { id, method, params } = msg;

  if (method === 'initialize') {
    sendResult(id, {
      protocolVersion: params?.protocolVersion || '2024-11-05',
      capabilities: { tools: {} },
      serverInfo: SERVER_INFO,
    });
    return;
  }

  if (method === 'notifications/initialized') {
    return;
  }

  if (method === 'ping') {
    sendResult(id, {});
    return;
  }

  if (method === 'tools/list') {
    sendResult(id, { tools: TOOLS });
    return;
  }

  if (method === 'tools/call') {
    const toolName = params?.name;
    const handler = TOOL_HANDLERS[toolName];
    if (!handler) {
      sendError(id, -32601, `Unknown tool: ${toolName}`);
      return;
    }
    try {
      const output = handler(params?.arguments || {});
      sendResult(id, {
        content: [{ type: 'text', text: JSON.stringify(output, null, 2) }],
      });
    } catch (err) {
      sendResult(id, {
        isError: true,
        content: [{ type: 'text', text: `Error: ${err.message}` }],
      });
    }
    return;
  }

  if (id !== undefined) {
    sendError(id, -32601, `Method not found: ${method}`);
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const msg = JSON.parse(trimmed);
    handleRequest(msg);
  } catch (err) {
    sendError(null, -32700, `Parse error: ${err.message}`);
  }
});
