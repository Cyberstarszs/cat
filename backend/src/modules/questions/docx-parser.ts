import AdmZip from 'adm-zip';
import { detectCategoryHeader } from './category-detector.js';

export interface ParsedOption {
  position: number;
  letter: string;
  option_text: string;
  is_correct: boolean;
}

export interface ParsedQuestion {
  number: number;
  category: string;
  stem: string;
  difficulty: number;
  weight: number;
  correct_key: string;
  options: ParsedOption[];
}

interface RawParaItem {
  pIndex: number;
  text: string;
  ilvl: string;
  isRed: boolean;
}

interface DraftOption {
  letter: string;
  text: string;
  isCorrect: boolean;
}

interface DraftQuestion {
  category: string;
  stemLines: string[];
  options: DraftOption[];
  explicitKey?: string | null;
}

interface SectionBlock {
  category: string;
  items: RawParaItem[];
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

export function parseDocxQuestions(buffer: Buffer, defaultCategory: string = 'Umum'): ParsedQuestion[] {
  const zip = new AdmZip(buffer);
  const docEntry = zip.getEntry('word/document.xml');
  if (!docEntry) {
    throw new Error('Berkas DOCX tidak valid: komponen word/document.xml tidak ditemukan.');
  }

  const xml = docEntry.getData().toString('utf8');

  // Extract all paragraphs <w:p ...>...</w:p>
  const pRegex = /<w:p[\s>][\s\S]*?<\/w:p>/g;
  const pMatches = xml.match(pRegex) || [];

  const rawItems: RawParaItem[] = [];

  for (let i = 0; i < pMatches.length; i++) {
    const pXml = pMatches[i];

    // Extract text from <w:t>
    const tRegex = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g;
    const texts: string[] = [];
    let tMatch;
    while ((tMatch = tRegex.exec(pXml)) !== null) {
      texts.push(decodeXmlEntities(tMatch[1]));
    }
    const fullText = texts.join('').trim();
    if (!fullText) continue;

    // Check ilvl
    const ilvlMatch = pXml.match(/<w:ilvl\s+w:val="(\d+)"/);
    const ilvl = ilvlMatch ? ilvlMatch[1] : 'none';

    // Check red color in non-empty run: <w:r> containing <w:color w:val="FF0000"/> and <w:t> with non-space text
    const rRegex = /<w:r\b[^>]*>([\s\S]*?)<\/w:r>/g;
    const runs = pXml.match(rRegex) || [];
    let isRed = false;

    for (const r of runs) {
      if (/<w:color\s+w:val="(FF0000|ff0000|Red|red)"/i.test(r)) {
        let rText = '';
        let rtMatch;
        const rtRegex = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g;
        while ((rtMatch = rtRegex.exec(r)) !== null) {
          rText += rtMatch[1];
        }
        if (rText.trim().length > 0) {
          isRed = true;
          break;
        }
      }
    }

    rawItems.push({
      pIndex: i,
      text: fullText,
      ilvl,
      isRed,
    });
  }

  // Check if document has explicit question numbers or lettered options
  let numberedCount = 0;
  let letteredOptionCount = 0;
  for (const item of rawItems) {
    if (/^(?:soal\s+no(?:mor)?\.?\s*|no(?:mor)?\.?\s*|soal\s+)?\d+[\.\)](?!\d)\s+/i.test(item.text)) {
      numberedCount++;
    }
    if (/^[A-Ea-e][\.\)\:\-]\s+/.test(item.text)) {
      letteredOptionCount++;
    }
  }

  const isStructured = numberedCount >= 5 || letteredOptionCount >= 10;

  if (isStructured) {
    // Structured mode: numbered questions and/or lettered options (A. B. C. D. E.)
    const drafts: DraftQuestion[] = [];
    let curCategory = defaultCategory;
    let curDraft: DraftQuestion | null = null;
    let curOpt: DraftOption | null = null;

    function flushOpt() {
      if (curOpt && curDraft) {
        curDraft.options.push(curOpt);
        curOpt = null;
      }
    }

    function flushDraft() {
      flushOpt();
      if (curDraft && (curDraft.stemLines.length > 0 || curDraft.options.length > 0)) {
        drafts.push(curDraft);
      }
      curDraft = null;
    }

    for (let i = 0; i < rawItems.length; i++) {
      const it = rawItems[i];
      const line = it.text;

      // 1. Check for Category / Subtest header
      const detectedCat = detectCategoryHeader(line);
      if (detectedCat) {
        flushDraft();
        curCategory = detectedCat;
        continue;
      }

      // 2. Skip candidate metadata at top of document
      if (
        !curDraft &&
        /^(nama|nim|fakultas|program\s+studi|prodi|jurusan|mata\s+kuliah|matkul|tanggal|waktu|dosen|kelas)\s*:/i.test(line)
      ) {
        continue;
      }

      // 3. Check for explicit question number
      const qNumMatch = line.match(/^(?:soal\s+no(?:mor)?\.?\s*|no(?:mor)?\.?\s*|soal\s+)?(\d+)[\.\)](?!\d)\s*(.*)$/i);
      if (qNumMatch) {
        flushDraft();
        curDraft = {
          category: curCategory,
          stemLines: qNumMatch[2] ? [qNumMatch[2]] : [],
          options: [],
        };
        continue;
      }

      // 4. Check for option match
      const optMatch = line.match(/^(?:[\*•]?\s*)(?:([A-Ea-e])[\.\)\:\-]\s*|\(([A-Ea-e])\)\s*|\[([A-Ea-e])\]\s*)(.*)$/);
      if (optMatch) {
        const letter = (optMatch[1] || optMatch[2] || optMatch[3]).toUpperCase();
        let optText = (optMatch[4] || '').trim();
        let isKey = it.isRed || line.startsWith('*') || optText.startsWith('*') || /\*+$/.test(optText);

        if (/\s*[\(\[]\s*(?:kunci(?:\s+jawaban)?|kunci|benar|jawaban\s+benar)\s*[\)\]]$/i.test(optText)) {
          isKey = true;
          optText = optText.replace(/\s*[\(\[]\s*(?:kunci(?:\s+jawaban)?|kunci|benar|jawaban\s+benar)\s*[\)\]]$/i, '').trim();
        }

        if (!curDraft) {
          curDraft = {
            category: curCategory,
            stemLines: [],
            options: [],
          };
        }

        // Implicit Option A detection (e.g. Question 50)
        if (letter === 'B' && curDraft.options.length === 0 && !curOpt && curDraft.stemLines.length > 1) {
          const prevLine = curDraft.stemLines[curDraft.stemLines.length - 2];
          if (/\.{2,}$|\?$|\:\s*$/i.test(prevLine) || rawItems[i - 1].isRed) {
            const popped = curDraft.stemLines.pop()!;
            curDraft.options.push({
              letter: 'A',
              text: popped.trim(),
              isCorrect: rawItems[i - 1].isRed,
            });
          }
        }

        flushOpt();

        if (curDraft.options.some((o) => o.letter === letter)) {
          flushDraft();
          curDraft = {
            category: curCategory,
            stemLines: [],
            options: [],
          };
        }

        curOpt = {
          letter,
          text: optText,
          isCorrect: isKey,
        };
        continue;
      }

      // 5. Explicit key line
      const keyMatch = line.match(/^(?:kunci(?:\s+jawaban)?|jawaban(?:\s+benar)?|ans(?:wer)?)\s*[:=]\s*([A-Ea-e])/i);
      if (keyMatch && curDraft) {
        curDraft.explicitKey = keyMatch[1].toUpperCase();
        continue;
      }

      // 6. Skip explanation lines
      if (/^(?:pembahasan|penjelasan|explanation)\s*[:=]/i.test(line)) {
        continue;
      }

      // 7. Continuation line
      if (curOpt) {
        curOpt.text = `${curOpt.text} ${line}`.trim();
        if (it.isRed) curOpt.isCorrect = true;
      } else if (curDraft) {
        curDraft.stemLines.push(line);
      }
    }

    flushDraft();

    const optionLetters = ['A', 'B', 'C', 'D', 'E'];
    const allQuestions: ParsedQuestion[] = [];
    let questionNumber = 1;

    for (const draft of drafts) {
      let rawStem = draft.stemLines.join('\n').replace(/^\d+[\.\)]\s*/, '').trim();
      if (!rawStem && draft.options.length === 0) continue;

      let correctKey = 'A';
      if (draft.explicitKey) {
        correctKey = draft.explicitKey;
      } else {
        const markedOpt = draft.options.find((o) => o.isCorrect);
        if (markedOpt) correctKey = markedOpt.letter;
      }

      const options: ParsedOption[] = draft.options.map((o, idx) => ({
        position: idx + 1,
        letter: o.letter || optionLetters[idx] || String.fromCharCode(65 + idx),
        option_text: o.text,
        is_correct: o.letter === correctKey,
      }));

      if (options.length > 0 && !options.some((o) => o.is_correct)) {
        const matchKey = options.find((o) => o.letter === correctKey);
        if (matchKey) {
          matchKey.is_correct = true;
        } else {
          options[0].is_correct = true;
          correctKey = options[0].letter;
        }
      }

      const catName = draft.category;
      let diff = 2;
      let weight = 5.0;
      if (catName.includes('Wawasan Kebangsaan') || catName.includes('TWK')) {
        weight = 5.0;
        diff = 2;
      } else if (catName.includes('Inteligens') || catName.includes('TIU')) {
        weight = 5.0;
        diff = 3;
      } else if (catName.includes('Karakteristik') || catName.includes('TKP')) {
        weight = 5.0;
        diff = 2;
      }

      allQuestions.push({
        number: questionNumber++,
        category: catName,
        stem: rawStem,
        difficulty: diff,
        weight,
        correct_key: correctKey,
        options,
      });
    }

    return allQuestions;
  }

  // Unstructured / Template mode (e.g. Template_Soal_Assessment_FIA.docx with 5-option red blocks)
  const sections: SectionBlock[] = [];
  let curCategory = defaultCategory;
  let curSectionItems: RawParaItem[] = [];

  for (const item of rawItems) {
    const detected = detectCategoryHeader(item.text);
    if (detected) {
      if (curSectionItems.length > 0) {
        sections.push({ category: curCategory, items: curSectionItems });
      }
      curCategory = detected;
      curSectionItems = [];
      continue;
    }

    if (
      /^(Nama|NIM|Fakultas|Program\s+Studi|Tanggal|Waktu)\s*:/i.test(item.text) &&
      sections.length === 0 &&
      curSectionItems.length === 0
    ) {
      continue;
    }

    curSectionItems.push(item);
  }

  if (curSectionItems.length > 0) {
    sections.push({ category: curCategory, items: curSectionItems });
  }

  const optionLetters = ['A', 'B', 'C', 'D', 'E'];
  const allQuestions: ParsedQuestion[] = [];
  let questionNumber = 1;

  for (const sec of sections) {
    const secItems = sec.items;
    const catName = sec.category;

    const redIndices: number[] = [];
    for (let i = 0; i < secItems.length; i++) {
      if (secItems[i].isRed) {
        redIndices.push(i);
      }
    }

    if (redIndices.length > 0) {
      let curStart = 0;

      for (let q = 0; q < redIndices.length; q++) {
        const redPos = redIndices[q];
        let bestOptEnd = -1;

        if (q === redIndices.length - 1) {
          bestOptEnd = secItems.length - 1;
        } else {
          const nextRed = redIndices[q + 1];
          const maxEnd = Math.min(redPos + 4, nextRed - 2);

          let bestScore = -999;
          for (let candEnd = redPos; candEnd <= maxEnd; candEnd++) {
            const candStart = candEnd - 4;
            if (candStart > curStart) {
              const stemLast = secItems[candStart - 1].text;
              let score = 0;
              if (
                /\?$/.test(stemLast) ||
                /\.{2,}$/.test(stemLast) ||
                /:\s*$/.test(stemLast) ||
                /adalah\s*\.*$/i.test(stemLast) ||
                /merupakan\s*\.*$/i.test(stemLast)
              ) {
                score += 10;
              }
              if (secItems[candStart].ilvl === '1') score += 5;
              if (score > bestScore) {
                bestScore = score;
                bestOptEnd = candEnd;
              }
            }
          }

          if (bestOptEnd === -1) {
            bestOptEnd = Math.min(redPos + 4, nextRed - 2);
          }
        }

        const optStart = bestOptEnd - 4;
        if (optStart > curStart && optStart >= 0) {
          const stemParas = secItems.slice(curStart, optStart);
          const stemText = stemParas.map((p) => p.text).join('\n');
          const cleanStem = stemText.replace(/^\d+[\.\)]\s*/, '').trim();

          const options: ParsedOption[] = [];
          let correctKey = 'A';

          for (let o = 0; o < 5; o++) {
            const optItem = secItems[optStart + o];
            if (!optItem) continue;
            const letter = optionLetters[o];
            const cleanOptText = optItem.text.replace(/^[A-Ea-e][\.\)]\s*/, '').trim();
            if (optItem.isRed) {
              correctKey = letter;
            }
            options.push({
              position: o + 1,
              letter,
              option_text: cleanOptText,
              is_correct: optItem.isRed,
            });
          }

          let diff = 2;
          let weight = 5.0;
          if (catName.includes('Wawasan Kebangsaan') || catName.includes('TWK')) {
            weight = 5.0;
            diff = 2;
          } else if (catName.includes('Inteligens') || catName.includes('TIU')) {
            weight = 5.0;
            diff = 3;
          } else if (catName.includes('Karakteristik') || catName.includes('TKP')) {
            weight = 5.0;
            diff = 2;
          }

          allQuestions.push({
            number: questionNumber++,
            category: catName,
            stem: cleanStem,
            difficulty: diff,
            weight,
            correct_key: correctKey,
            options,
          });

          curStart = bestOptEnd + 1;
        }
      }
    }
  }

  return allQuestions;
}
