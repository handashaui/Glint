import os
import re
from dataclasses import dataclass
from typing import Any

from schemas import OCRLine, OCRResponse, OCRWord
from utils.image_utils import clamp_bbox, get_image_size, resolve_image_path


class OCRBackendUnavailable(RuntimeError):
    pass


@dataclass
class DetectionLine:
    text: str
    bbox: list[int]
    confidence: float


class OCRService:
    def __init__(self) -> None:
        self._ocr = None

    def run(self, image_path: str) -> OCRResponse:
        resolved_path = resolve_image_path(image_path)
        image_width, image_height = get_image_size(resolved_path)

        if os.getenv("GLINT_USE_MOCK_OCR") == "1":
            return self._mock_response(image_width, image_height)

        detections = self._run_paddleocr(str(resolved_path))
        if not detections:
            return OCRResponse(
                image_width=image_width,
                image_height=image_height,
                lines=[],
                words=[],
            )

        sorted_detections = sorted(
            detections,
            key=lambda item: (item.bbox[1], item.bbox[0]),
        )

        lines: list[OCRLine] = []
        words: list[OCRWord] = []

        for line_index, detection in enumerate(sorted_detections, start=1):
            line_id = f"line_{line_index}"
            line_word_ids: list[str] = []
            word_entries = self._approximate_word_boxes(
                line_id=line_id,
                text=detection.text,
                bbox=clamp_bbox(detection.bbox, image_width, image_height),
                confidence=detection.confidence,
            )

            for word in word_entries:
                line_word_ids.append(word.id)
                words.append(word)

            lines.append(
                OCRLine(
                    id=line_id,
                    text=detection.text,
                    bbox=clamp_bbox(detection.bbox, image_width, image_height),
                    word_ids=line_word_ids,
                )
            )

        return OCRResponse(
            image_width=image_width,
            image_height=image_height,
            lines=lines,
            words=words,
        )

    def _run_paddleocr(self, image_path: str) -> list[DetectionLine]:
        try:
            from paddleocr import PaddleOCR
        except ImportError as exc:
            raise OCRBackendUnavailable(
                "PaddleOCR is not installed. Set GLINT_USE_MOCK_OCR=1 for UI work, "
                "or install the Python OCR dependencies."
            ) from exc

        if self._ocr is None:
            self._ocr = PaddleOCR(use_angle_cls=True, lang="en")

        raw_result = self._ocr.ocr(image_path, cls=True)
        return self._extract_lines(raw_result)

    def _extract_lines(self, raw_result: Any) -> list[DetectionLine]:
        detections: list[DetectionLine] = []
        if not raw_result:
            return detections

        for page in raw_result:
            if not isinstance(page, list):
                continue

            for item in page:
                if not isinstance(item, list) or len(item) < 2:
                    continue

                polygon = item[0]
                recognition = item[1]
                if not recognition or len(recognition) < 2:
                    continue

                text = str(recognition[0]).strip()
                confidence = float(recognition[1])
                if not text:
                    continue

                detections.append(
                    DetectionLine(
                        text=text,
                        bbox=self._polygon_to_bbox(polygon),
                        confidence=confidence,
                    )
                )

        return detections

    def _polygon_to_bbox(self, polygon: Any) -> list[int]:
        xs = [int(point[0]) for point in polygon]
        ys = [int(point[1]) for point in polygon]
        return [min(xs), min(ys), max(xs), max(ys)]

    def _approximate_word_boxes(
        self,
        line_id: str,
        text: str,
        bbox: list[int],
        confidence: float,
    ) -> list[OCRWord]:
        matches = list(re.finditer(r"\S+", text))
        if not matches:
            return []

        x1, y1, x2, y2 = bbox
        line_width = max(1, x2 - x1)
        text_length = max(1, len(text))
        words: list[OCRWord] = []

        for word_index, match in enumerate(matches, start=1):
            start_ratio = match.start() / text_length
            end_ratio = match.end() / text_length
            word_bbox = [
                int(x1 + line_width * start_ratio),
                y1,
                int(x1 + line_width * end_ratio),
                y2,
            ]
            words.append(
                OCRWord(
                    id=f"{line_id}_w_{word_index}",
                    text=match.group(0),
                    bbox=word_bbox,
                    line_id=line_id,
                    confidence=confidence,
                )
            )

        return words

    def _mock_response(self, image_width: int, image_height: int) -> OCRResponse:
        line_text = "We use transformer models to process sequences."
        line_y = max(32, image_height // 5)
        line_bbox = [
            max(24, image_width // 10),
            line_y,
            min(image_width - 24, image_width // 10 + 540),
            line_y + 38,
        ]
        line = DetectionLine(text=line_text, bbox=line_bbox, confidence=0.99)
        words = self._approximate_word_boxes(
            line_id="line_1",
            text=line.text,
            bbox=line.bbox,
            confidence=line.confidence,
        )
        return OCRResponse(
            image_width=image_width,
            image_height=image_height,
            lines=[
                OCRLine(
                    id="line_1",
                    text=line_text,
                    bbox=line_bbox,
                    word_ids=[word.id for word in words],
                )
            ],
            words=words,
        )
