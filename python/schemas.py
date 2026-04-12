from pydantic import BaseModel, Field


class OCRRequest(BaseModel):
    image_path: str


class OCRWord(BaseModel):
    id: str
    text: str
    bbox: list[int]
    line_id: str
    confidence: float


class OCRLine(BaseModel):
    id: str
    text: str
    bbox: list[int]
    word_ids: list[str]


class OCRResponse(BaseModel):
    image_width: int
    image_height: int
    lines: list[OCRLine] = Field(default_factory=list)
    words: list[OCRWord] = Field(default_factory=list)


class TranslateRequest(BaseModel):
    word: str
    line_text: str
    left_context: str = ""
    right_context: str = ""


class TranslateResponse(BaseModel):
    word: str
    translation_zh: str
    explanation_zh: str
    source_context: str
