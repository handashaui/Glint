import json

from schemas import TranslateRequest

SYSTEM_PROMPT = """You are helping a Chinese reader understand English content.

Return strict JSON with:
- translation_zh: short Chinese translation in this context
- explanation_zh: one short Chinese sentence, simple and clear

Rules:
- Translate according to context, not dictionary meaning.
- If it is a technical term, explain the technical meaning briefly.
- Keep it concise.
"""


def build_translate_messages(payload: TranslateRequest) -> list[dict[str, str]]:
    user_payload = {
        "word": payload.word,
        "line_text": payload.line_text,
        "left_context": payload.left_context,
        "right_context": payload.right_context,
    }
    return [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": json.dumps(user_payload, ensure_ascii=False)},
    ]


def build_mock_explanation(payload: TranslateRequest) -> str:
    context = payload.line_text.strip()
    if len(context) > 48:
        context = f"{context[:45]}..."
    return f"当前上下文：{context}"
