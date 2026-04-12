import json
import os

import httpx

from schemas import TranslateRequest, TranslateResponse
from services.context_service import (
    build_mock_explanation,
    build_translate_messages,
)


class TranslateService:
    def __init__(self) -> None:
        self.api_key = os.getenv("OPENAI_API_KEY")
        self.model = os.getenv("OPENAI_MODEL")
        self.base_url = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1")

    async def translate(self, payload: TranslateRequest) -> TranslateResponse:
        use_mock = os.getenv("GLINT_USE_MOCK_TRANSLATE") == "1"
        if use_mock or not self.api_key or not self.model:
            return self._mock_translate(payload)

        try:
            return await self._translate_via_api(payload)
        except Exception:
            return self._mock_translate(payload)

    async def _translate_via_api(
        self, payload: TranslateRequest
    ) -> TranslateResponse:
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }
        body = {
            "model": self.model,
            "temperature": 0.2,
            "response_format": {"type": "json_object"},
            "messages": build_translate_messages(payload),
        }

        async with httpx.AsyncClient(timeout=25.0) as client:
            response = await client.post(
                f"{self.base_url.rstrip('/')}/chat/completions",
                headers=headers,
                json=body,
            )
            response.raise_for_status()

        data = response.json()
        content = data["choices"][0]["message"]["content"]
        parsed = json.loads(content)

        return TranslateResponse(
            word=payload.word,
            translation_zh=str(parsed.get("translation_zh") or payload.word),
            explanation_zh=str(
                parsed.get("explanation_zh") or build_mock_explanation(payload)
            ),
            source_context=payload.line_text,
        )

    def _mock_translate(self, payload: TranslateRequest) -> TranslateResponse:
        explanation = build_mock_explanation(payload)
        translation = f"{payload.word}（按上下文解释）"
        return TranslateResponse(
            word=payload.word,
            translation_zh=translation,
            explanation_zh=explanation,
            source_context=payload.line_text,
        )
