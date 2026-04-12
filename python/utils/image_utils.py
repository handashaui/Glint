from pathlib import Path

from PIL import Image


def resolve_image_path(image_path: str) -> Path:
    path = Path(image_path).expanduser().resolve()
    if not path.exists():
        raise FileNotFoundError(f"Image not found: {path}")
    return path


def get_image_size(image_path: Path) -> tuple[int, int]:
    with Image.open(image_path) as image:
        width, height = image.size
    return int(width), int(height)


def clamp_bbox(
    bbox: list[int], image_width: int, image_height: int
) -> list[int]:
    x1, y1, x2, y2 = bbox
    return [
        max(0, min(int(x1), image_width)),
        max(0, min(int(y1), image_height)),
        max(0, min(int(x2), image_width)),
        max(0, min(int(y2), image_height)),
    ]
