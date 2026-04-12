# Glint

Mac desktop MVP for this flow:

`Command+G -> interactive screenshot -> reader window -> OCR -> hover 350ms -> translation tooltip`

## Stack

- Electron main process for global shortcuts, screenshot capture, windowing, IPC, clipboard, and Python process management
- React renderer for the reader UI, OCR overlay, hover tooltip, and custom drag-to-copy selection
- FastAPI for OCR and contextual translation
- PaddleOCR as the target OCR backend, with mock fallbacks for UI development

## Project layout

- `electron/` desktop shell and IPC bridge
- `renderer/` React app for the reader experience
- `python/` FastAPI server and OCR/translation services
- `shared/` TypeScript contracts shared by Electron and the renderer

## Local setup

1. Install Node dependencies:

```bash
npm install
```

2. Install Python dependencies:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r python/requirements.txt
```

3. Copy `.env.example` to `.env` and choose a mode:

- For UI-only development, set `GLINT_USE_MOCK_OCR=1` and `GLINT_USE_MOCK_TRANSLATE=1`
- For real translation, set `OPENAI_API_KEY` and `OPENAI_MODEL`
- For real OCR, install the PaddleOCR stack for your Mac and keep `GLINT_USE_MOCK_OCR=0`

4. Start the app:

```bash
npm run dev
```

## Notes

- The Electron app launches the FastAPI server with `python3 -m uvicorn app:app`
- `Command+G` uses the native macOS `screencapture -i -x` flow
- OCR lines come from PaddleOCR detections, and word boxes are approximated from the line bbox for the first MVP
- Selection copy is custom and ordered by OCR line and word order
