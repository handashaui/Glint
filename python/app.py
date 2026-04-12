from fastapi import FastAPI, HTTPException

from schemas import OCRRequest, OCRResponse, TranslateRequest, TranslateResponse
from services.ocr_service import OCRBackendUnavailable, OCRService
from services.translate_service import TranslateService

app = FastAPI(title="Glint Local API")

ocr_service = OCRService()
translate_service = TranslateService()


@app.get("/health")
def healthcheck() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/ocr", response_model=OCRResponse)
def run_ocr(payload: OCRRequest) -> OCRResponse:
    try:
        return ocr_service.run(payload.image_path)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except OCRBackendUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"OCR failed: {exc}") from exc


@app.post("/translate", response_model=TranslateResponse)
async def translate(payload: TranslateRequest) -> TranslateResponse:
    try:
        return await translate_service.translate(payload)
    except Exception as exc:
        raise HTTPException(
            status_code=500, detail=f"Translation failed: {exc}"
        ) from exc
