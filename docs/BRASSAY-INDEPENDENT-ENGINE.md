# BRASSAY Independent Engine — Build Specification

## Ownership and operating principles
- BRASSAY owns the application code, orchestration, project formats, character bible, shot planner, asset manifest, renderer, and model-serving interfaces.
- No mandatory OpenAI, RunPod, or other paid inference provider.
- The browser/Android client is a project controller and lightweight renderer, not a model-training machine.
- Neural image, video, and voice synthesis must remain explicitly marked unavailable until BRASSAY-owned model weights are trained, licensed for the intended use, deployed, and validated.

## Engine layers

1. **Story and continuity layer (software-first):** screenplay structure, scene breakdown, character bible, reusable identity anchors, shot plans, camera and style metadata.
2. **Asset layer:** source image/video/audio ingestion, provenance, dimensions, checksums, scene-to-character links, and project portability.
3. **Neural image layer (future model):** still-image generation and character reference sheets using BRASSAY-owned weights.
4. **Neural video layer (future model):** image-to-video and text-to-video with temporal consistency, camera control, and shot duration constraints.
5. **Audio layer (future model):** dialogue, narration, ambience, effects, and music with rights-safe source data.
6. **Edit and delivery layer:** timeline assembly, transitions, audio mix, captions, render validation, and MP4/WebM delivery.

## Build gates

### Gate A — software foundation
- Keep deterministic shot planning and local animatic rendering available.
- Add explicit capability reporting and never label an animatic as neural AI footage.
- Validate render output (non-empty bytes, decodable frames, non-black opening frame, expected dimensions and duration).
- Preserve source media and project metadata.

### Gate B — training-data readiness
- Collect or commission rights-cleared image/video/audio data.
- Record creator, license, consent, source, permitted uses, and removal status for every training asset.
- Create train/validation/test splits by source and subject to reduce leakage.
- Build caption, shot, character, language, and style annotations.
- Do not scrape copyrighted films or celebrity likenesses as training data without appropriate rights.

### Gate C — BRASSAY-owned model research
- Start with a small image model or fine-tuning experiment on licensed data, then evaluate character consistency.
- Evaluate open-weight base models only after reviewing licenses; a model is not BRASSAY-owned merely because it is self-hosted.
- Prototype video diffusion only when suitable GPU memory and storage are available.
- Train and serve on GPU infrastructure; ordinary Vercel functions and an Android phone are not suitable for video-model training.

### Gate D — production inference
- Deploy BRASSAY-controlled inference workers on hardware the studio owns or explicitly chooses to rent.
- Add job queue, progress, cancellation, retry, storage quotas, and per-job cost visibility.
- Keep the owner account exempt from customer credit charges, while clearly separating infrastructure operating costs from customer credits.

## Current truthful status
- Available in this repository: storyboard/shot planning, character reference prompt preparation, browser-based procedural animatics, and browser timeline assembly.
- Not built yet: BRASSAY-trained neural image model, neural video model, and neural voice model.
- A zero-dollar deployment cannot provide unlimited neural video inference. The app can be developed without paid model APIs, but future GPU operation has a real compute and electricity/storage cost.

## Acceptance tests before calling a neural engine production-ready
- Character identity remains stable across multiple shots.
- Motion is temporally coherent without severe flicker or anatomy corruption.
- Scene prompt, style, camera, and duration are followed.
- Audio dialogue is synchronized and intelligible where enabled.
- Export is decodable, has expected duration/resolution, and passes black-frame checks.
- Model weights, training data, licenses, and evaluation results are documented.
