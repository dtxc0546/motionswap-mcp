/**
 * Local zero-dependency planning, pre-flight auditing, and prompt engineering
 * helpers for camera-locked AI video character swap & motion transfer workflows.
 *
 * Grounded in MotionSwap (https://motionswap.org/) studio modes and pricing.
 */

export const STUDIO_URL = 'https://motionswap.org/';
export const PRICING_URL = 'https://motionswap.org/pricing';

const SUPPORTED_VIDEO_FORMATS = new Set(['mp4', 'mov']);
const SUPPORTED_IMAGE_FORMATS = new Set(['jpg', 'jpeg', 'png', 'webp']);

/**
 * Canonical specification for all 6 MotionSwap video remix modes.
 */
export const SWAP_MODES = {
  character_swap: {
    id: 'character_swap',
    label: 'Character Swap',
    subtitle: 'Subject / Full-Body Replacement',
    studioUrl: 'https://motionswap.org/body-swap-ai',
    whatChanges: 'Entire performer (face, hair, proportions, outfit)',
    whatStaysLocked: 'Choreography, camera movement, timing, room background',
    bestFor: 'Full-body performer replacement, UGC reshoots',
    referenceTip: 'Use a clear front-facing portrait or full-body character photo under 10 MB with even lighting and no sunglasses.',
    directionTemplate: 'Replace the performer head-to-toe with the reference character while keeping original camera framing, stride, and scene lighting locked.',
    pitfalls: ['Heavy motion blur or strobe cuts', 'Occluded limbs during fast turns', 'Sunglasses or harsh shadows on reference face'],
    keywords: ['character', 'body', 'person', 'performer', 'actor', 'human', 'full-body', 'reshoot', 'replace someone'],
  },
  product_swap: {
    id: 'product_swap',
    label: 'Product Swap',
    subtitle: 'Object / Held Prop Replacement',
    studioUrl: 'https://motionswap.org/',
    whatChanges: 'Held product, bottle, gadget, bag, or prop',
    whatStaysLocked: 'Actor, hand grip, finger occlusion, lighting, camera',
    bestFor: 'E-commerce video ads, localized product placements',
    referenceTip: 'Use a sharp packshot on a clean background and mention which hand holds the item.',
    directionTemplate: 'Replace the held object in the performer’s hand with the reference product while preserving natural finger occlusion, grip angle, and surface reflections.',
    pitfalls: ['Omitting which hand holds the prop', 'Cluttered packshot backgrounds', 'Rapidly spinning objects with heavy blur'],
    keywords: ['product', 'bottle', 'can', 'phone', 'bag', 'prop', 'object', 'ecommerce', 'ugc', 'skincare', 'drink', 'hand'],
  },
  outfit_swap: {
    id: 'outfit_swap',
    label: 'Outfit Swap',
    subtitle: 'Wardrobe / Virtual Try-On',
    studioUrl: 'https://motionswap.org/outfit-swap-ai',
    whatChanges: 'Clothing, jackets, dresses, and styling',
    whatStaysLocked: 'Performer face, hair, body motion, street/room background',
    bestFor: 'Fashion lookbooks, virtual try-on reels, ad variants',
    referenceTip: 'Use a garment-only flat-lay photo (no person in frame) so the original performer face and hair remain untouched.',
    directionTemplate: 'Restyle the performer’s outfit using the reference garment while keeping their face, hair, walking stride, and background completely intact.',
    pitfalls: ['Reference photo containing another model face', 'Tight cropped fabric swatches without garment silhouette', 'Loose coats occluded by large bags'],
    keywords: ['outfit', 'clothes', 'clothing', 'wardrobe', 'dress', 'jacket', 'shirt', 'fashion', 'try-on', 'garment', 'flat-lay'],
  },
  scene_swap: {
    id: 'scene_swap',
    label: 'Scene Swap',
    subtitle: 'World / Background & Relighting',
    studioUrl: 'https://motionswap.org/',
    whatChanges: 'Entire background environment & ambient relighting',
    whatStaysLocked: 'Performer face, outfit, gestures, camera rhythm',
    bestFor: 'Travel/sci-fi backdrops, studio-to-location reshoots',
    referenceTip: 'Match rough key-light direction between the driving clip and target environment for clean hair and shoulder rim-light blending.',
    directionTemplate: 'Transport the performer into the reference environment with matched ambient lighting and subtle rim-light reflections while keeping gestures and wardrobe locked.',
    pitfalls: ['Extreme lighting mismatch (neon night vs flat noon)', 'Aggressive handheld zoom without parallax anchors'],
    keywords: ['scene', 'background', 'world', 'environment', 'location', 'rooftop', 'studio', 'relight', 'backdrop'],
  },
  motion_transfer: {
    id: 'motion_transfer',
    label: 'Motion Transfer',
    subtitle: 'Pose Rig / Avatar Driving',
    studioUrl: 'https://motionswap.org/motion-transfer',
    whatChanges: 'Target anime, 3D, or brand mascot character',
    whatStaysLocked: 'Exact skeleton motion, hand gestures, dance pacing',
    bestFor: 'Dance trends, virtual influencers, concept pre-viz',
    referenceTip: 'Provide a full-body silhouette of your anime, 3D, or mascot avatar in a neutral standing pose.',
    directionTemplate: 'Transfer the full-body choreography, arm waves, and rhythm from the driving clip onto the reference avatar while maintaining clean silhouette coherence.',
    pitfalls: ['Half-body driving clips for full-body dance avatars', 'Overlapping dancers in the background'],
    keywords: ['motion', 'dance', 'pose', 'rig', 'avatar', 'anime', '3d', 'mascot', 'choreography', 'skeleton'],
  },
  face_swap: {
    id: 'face_swap',
    label: 'Face Swap',
    subtitle: 'Precision Identity Replacement',
    studioUrl: 'https://motionswap.org/',
    whatChanges: 'Facial identity, eyes, and expressions',
    whatStaysLocked: 'Hair, clothing, body posture, camera angle, background',
    bestFor: 'Talking-head clips, podcast localization, reaction edits',
    referenceTip: 'Use a front-facing, well-lit portrait without glasses or heavy bangs covering the eyes.',
    directionTemplate: 'Swap facial identity and expressions onto the speaker while keeping original hair, outfit, microphone, and studio background unchanged.',
    pitfalls: ['Extreme 90-degree profile turns', 'Microphones or hands covering the mouth for long segments'],
    keywords: ['face', 'talking', 'podcast', 'head', 'expression', 'identity', 'localization', 'reaction', 'closeup'],
  },
};

export const CREDIT_PACKS = [
  { name: 'Starter Pack', credits: 80, priceUsd: 9.99 },
  { name: 'Creator Pack (Most Popular)', credits: 180, priceUsd: 19.99 },
  { name: 'Agency Pack (Best Value)', credits: 400, priceUsd: 39.99 },
];

/**
 * Normalize user-provided mode strings to one of the 6 canonical mode keys.
 */
export function normalizeMode(mode) {
  if (!mode || typeof mode !== 'string') return 'character_swap';
  const cleaned = mode.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (SWAP_MODES[cleaned]) return cleaned;
  const aliases = {
    body_swap: 'character_swap',
    body: 'character_swap',
    subject: 'character_swap',
    object_swap: 'product_swap',
    object: 'product_swap',
    wardrobe: 'outfit_swap',
    clothes_swap: 'outfit_swap',
    world_swap: 'scene_swap',
    background_swap: 'scene_swap',
    pose_rig: 'motion_transfer',
    dance_transfer: 'motion_transfer',
    face: 'face_swap',
  };
  return aliases[cleaned] || 'character_swap';
}

/**
 * Compute credits required for a single clip based on MotionSwap pricing:
 * - Standard 480p (Wan 3.0): 8 credits per 5-second block (3-15s)
 * - HD 720p (Kling 4.0 Flash): 10 credits per 5-second block (5s/10s/15s/20s)
 */
export function computeClipCredits(durationSec = 5, resolution = '720p') {
  const safeDuration = Math.max(3, Math.min(20, Number(durationSec) || 5));
  const blocks = Math.max(1, Math.ceil(safeDuration / 5));
  const res = resolution === '480p' ? '480p' : '720p';
  const creditsPerBlock = res === '480p' ? 8 : 10;
  const engine = res === '480p' ? 'Wan 3.0' : 'Kling 4.0 Flash';
  return {
    resolution: res,
    engine,
    durationSec: safeDuration,
    billedBlocksOf5s: blocks,
    creditsPerClip: blocks * creditsPerBlock,
  };
}

/**
 * Recommend the most cost-effective one-time MotionSwap credit pack(s).
 */
export function recommendCreditPack(totalCredits) {
  if (totalCredits <= 0) {
    return { pack: CREDIT_PACKS[0], packsNeeded: 0, totalCostUsd: 0 };
  }
  const singleFit = CREDIT_PACKS.find((p) => p.credits >= totalCredits);
  if (singleFit) {
    return {
      pack: singleFit,
      packsNeeded: 1,
      totalCostUsd: singleFit.priceUsd,
      effectiveUsdPerCredit: Number((singleFit.priceUsd / singleFit.credits).toFixed(4)),
    };
  }
  const best = CREDIT_PACKS[2];
  const packsNeeded = Math.ceil(totalCredits / best.credits);
  return {
    pack: best,
    packsNeeded,
    totalCostUsd: Number((packsNeeded * best.priceUsd).toFixed(2)),
    effectiveUsdPerCredit: Number((best.priceUsd / best.credits).toFixed(4)),
  };
}

/**
 * Audit driving clip and reference image readiness locally (zero API key required).
 */
export function auditDrivingClipReadiness(input = {}) {
  const modeKey = normalizeMode(input.mode);
  const modeSpec = SWAP_MODES[modeKey];
  const resolution = input.resolution || process.env.MOTIONSWAP_DEFAULT_RESOLUTION || '720p';
  const durationSec = Number(input.durationSec ?? 5);
  const videoFormat = (input.videoFormat || 'mp4').toLowerCase().replace(/^\./, '');
  const refFormat = (input.referenceImageFormat || 'png').toLowerCase().replace(/^\./, '');
  const refSizeMb = input.referenceImageSizeMb !== undefined ? Number(input.referenceImageSizeMb) : 2.5;
  const cameraStability = input.cameraStability || 'locked';
  const lightingMatch = input.lightingMatch || 'matched';
  const occlusionRisk = input.occlusionRisk || 'none';

  let score = 100;
  const issues = [];
  const fixes = [];

  if (!SUPPORTED_VIDEO_FORMATS.has(videoFormat)) {
    score -= 20;
    issues.push(`Video format '.${videoFormat}' is not native MP4/MOV.`);
    fixes.push('Transcode driving clip to H.264 MP4 or MOV before uploading.');
  }

  if (durationSec < 3) {
    score -= 18;
    issues.push(`Clip duration (${durationSec}s) is below the 3s minimum window.`);
    fixes.push('Pad or select a steady 3–15s segment for temporal stability.');
  } else if (resolution === '480p' && durationSec > 15) {
    score -= 15;
    issues.push('Standard 480p (Wan 3.0) targets 3–15s clips.');
    fixes.push('Trim clip to <=15s or switch to HD 720p (Kling 4.0 Flash, supports up to 20s).');
  } else if (durationSec > 20) {
    score -= 15;
    issues.push(`Clip duration (${durationSec}s) exceeds standard 20s single-pass block.`);
    fixes.push('Split the clip into 5–15s beats for highest temporal consistency.');
  }

  if (!SUPPORTED_IMAGE_FORMATS.has(refFormat)) {
    score -= 18;
    issues.push(`Reference image format '.${refFormat}' is not JPG/PNG/WebP.`);
    fixes.push('Convert reference photo to PNG, JPG, or WebP.');
  }

  if (refSizeMb > 10) {
    score -= 15;
    issues.push(`Reference image (${refSizeMb} MB) exceeds the 10 MB studio limit.`);
    fixes.push('Compress or resize reference image below 10 MB (1024–2048px longest side is plenty).');
  }

  const cameraPenalties = { locked: 0, pan: 5, handheld: 14, fast_cuts: 30 };
  if (cameraPenalties[cameraStability]) {
    score -= cameraPenalties[cameraStability];
    if (cameraStability === 'fast_cuts') {
      issues.push('Fast cuts / strobe transitions break frame-to-frame identity tracking.');
      fixes.push('Cut into single continuous shots before running MotionSwap.');
    } else if (cameraStability === 'handheld') {
      issues.push('Heavy handheld shake increases edge shimmer.');
      fixes.push('Enable "Lock Original Camera & Motion" and lightly stabilize excessive micro-jitter.');
    }
  }

  const lightingPenalties = { matched: 0, mixed: 8, backlit: 15, strobe: 28 };
  if (lightingPenalties[lightingMatch]) {
    score -= lightingPenalties[lightingMatch];
    issues.push(`Lighting condition '${lightingMatch}' reduces relighting coherence.`);
    fixes.push(
      modeKey === 'scene_swap'
        ? 'Align key-light direction between subject and target scene photo.'
        : 'Use evenly lit driving footage and a clean, shadow-free reference image.'
    );
  }

  const occlusionPenalties = { none: 0, partial_hand: 8, heavy_overlap: 22 };
  if (occlusionPenalties[occlusionRisk]) {
    score -= occlusionPenalties[occlusionRisk];
    issues.push(`Subject occlusion risk '${occlusionRisk}' detected.`);
    fixes.push(
      modeKey === 'product_swap'
        ? 'Explicitly name which hand holds the product in Replacement Direction so fingers occlude naturally.'
        : 'Avoid frames where foreground objects completely block the performer.'
    );
  }

  const boundedScore = Math.max(0, Math.min(100, score));
  const grade =
    boundedScore >= 85 ? 'ready' : boundedScore >= 65 ? 'needs_tweaks' : 'high_flicker_risk';

  const recommendedCameraMode =
    cameraStability === 'fast_cuts' ? 'match_reference' : 'lock_original';

  return {
    mode: modeKey,
    modeLabel: modeSpec.label,
    readinessScore: boundedScore,
    grade,
    recommendedCameraMode:
      recommendedCameraMode === 'lock_original'
        ? 'Lock Original Camera & Motion'
        : 'Match Reference Composition',
    creditEstimate: computeClipCredits(durationSec, resolution),
    issues,
    fixes: fixes.length ? fixes : ['Clip meets all studio guidelines—ready for render.'],
    referenceTip: modeSpec.referenceTip,
    studioUrl: modeSpec.studioUrl,
    homepageUrl: STUDIO_URL,
  };
}

/**
 * Compile a concise, mode-aware Replacement Direction prompt for MotionSwap.
 */
export function buildReplacementDirection(input = {}) {
  const modeKey = normalizeMode(input.mode);
  const modeSpec = SWAP_MODES[modeKey];
  const sourceTarget = (input.sourceSubject || '').trim();
  const targetRef = (input.targetReference || '').trim();
  const handOrZone = (input.handOrZone || '').trim();
  const lightingCue = (input.lightingCue || '').trim();
  const cameraMode =
    input.cameraMode || process.env.MOTIONSWAP_DEFAULT_CAMERA_MODE || 'lock_original';

  const parts = [];
  if (sourceTarget && targetRef) {
    parts.push(`Replace ${sourceTarget} with ${targetRef}`);
  } else if (targetRef) {
    parts.push(`Apply reference ${targetRef} (${modeSpec.label})`);
  } else {
    parts.push(modeSpec.directionTemplate);
  }

  if (handOrZone) {
    parts.push(`focused on ${handOrZone}`);
  }
  if (lightingCue) {
    parts.push(`preserving ${lightingCue} lighting and reflections`);
  }

  const cameraInstruction =
    cameraMode === 'match_reference'
      ? 'Adapt framing toward the reference composition while keeping subject motion timing coherent.'
      : 'Keep original camera framing, motion trajectory, and background lighting locked.';

  const replacementDirection = `${parts.join(', ')}. ${cameraInstruction}`;

  return {
    mode: modeKey,
    modeLabel: modeSpec.label,
    cameraMode:
      cameraMode === 'match_reference'
        ? 'Match Reference Composition'
        : 'Lock Original Camera & Motion',
    replacementDirection,
    whatChanges: modeSpec.whatChanges,
    whatStaysLocked: modeSpec.whatStaysLocked,
    referenceChecklist: [
      modeSpec.referenceTip,
      'Format: JPG, PNG, or WebP under 10 MB',
      'Driving video: steady MP4 or MOV (3–15s @ 480p or 3–20s @ 720p)',
    ],
    pitfallsToAvoid: modeSpec.pitfalls,
    studioUrl: modeSpec.studioUrl,
    homepageUrl: STUDIO_URL,
  };
}

/**
 * Estimate total credits and recommended pay-as-you-go pack for one or more clips.
 */
export function estimateRemixCredits(input = {}) {
  const defaultRes = input.resolution || process.env.MOTIONSWAP_DEFAULT_RESOLUTION || '720p';
  const clipsInput = Array.isArray(input.clips) && input.clips.length
    ? input.clips
    : [
        {
          label: 'Primary clip',
          durationSec: input.durationSec ?? 5,
          resolution: defaultRes,
          variants: input.clipCount ?? 1,
        },
      ];

  let totalCredits = 0;
  let totalClips = 0;
  const breakdown = clipsInput.map((clip, idx) => {
    const variants = Math.max(1, Number(clip.variants ?? 1));
    const single = computeClipCredits(clip.durationSec ?? 5, clip.resolution || defaultRes);
    const subtotalCredits = single.creditsPerClip * variants;
    totalCredits += subtotalCredits;
    totalClips += variants;
    return {
      label: clip.label || `Clip ${idx + 1}`,
      variants,
      ...single,
      subtotalCredits,
    };
  });

  const recommendation = recommendCreditPack(totalCredits);

  return {
    totalClips,
    totalCredits,
    breakdown,
    recommendedPack: recommendation,
    notes: [
      'Credits never expire and require no recurring subscription.',
      'Failed or timed-out renders automatically refund spent credits.',
    ],
    pricingUrl: PRICING_URL,
    studioUrl: STUDIO_URL,
  };
}

/**
 * Recommend the best MotionSwap mode from a natural-language creative brief.
 */
export function recommendSwapMode(goal = '') {
  const text = String(goal).toLowerCase();
  let bestKey = 'character_swap';
  let bestScore = -1;
  const matchedSignals = {};

  for (const [key, spec] of Object.entries(SWAP_MODES)) {
    const hits = spec.keywords.filter((kw) => text.includes(kw));
    matchedSignals[key] = hits.length;
    if (hits.length > bestScore) {
      bestScore = hits.length;
      bestKey = key;
    }
  }

  const chosen = SWAP_MODES[bestKey];
  return {
    recommendedMode: bestKey,
    modeLabel: chosen.label,
    subtitle: chosen.subtitle,
    confidence: bestScore >= 2 ? 'high' : bestScore === 1 ? 'medium' : 'default_fallback',
    whatChanges: chosen.whatChanges,
    whatStaysLocked: chosen.whatStaysLocked,
    bestFor: chosen.bestFor,
    starterReplacementDirection: chosen.directionTemplate,
    referenceTip: chosen.referenceTip,
    studioUrl: chosen.studioUrl,
    homepageUrl: STUDIO_URL,
    matchedSignals,
  };
}
