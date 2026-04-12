import type { OCRLine, OCRResponse } from '../../../shared/contracts';

function findLine(doc: OCRResponse, lineId: string): OCRLine | undefined {
  return doc.lines.find((line) => line.id === lineId);
}

export function getContextForWord(wordId: string, doc: OCRResponse) {
  const word = doc.words.find((item) => item.id === wordId);
  if (!word) {
    return null;
  }

  const line = findLine(doc, word.line_id);
  if (!line) {
    return null;
  }

  const wordIndex = line.word_ids.findIndex((item) => item === word.id);
  const leftWordIds = line.word_ids.slice(0, wordIndex);
  const rightWordIds = line.word_ids.slice(wordIndex + 1);
  const wordsById = new Map(doc.words.map((item) => [item.id, item] as const));

  return {
    word: word.text,
    lineText: line.text,
    leftContext: leftWordIds
      .map((item) => wordsById.get(item)?.text)
      .filter(Boolean)
      .join(' '),
    rightContext: rightWordIds
      .map((item) => wordsById.get(item)?.text)
      .filter(Boolean)
      .join(' '),
    bbox: word.bbox,
    wordId: word.id,
  };
}
