import fs from 'fs';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';

export interface ItemComparisonInput {
  id: string;
  reportType: 'lost' | 'found';
  itemName: string;
  category: string;
  description: string;
  colour: string;
  brand?: string;
  dateOccurred: string;
  location: string;
  photoUrl?: string;
}

export interface AttributeBreakdown {
  nameScore: number;
  categoryScore: number;
  colourScore: number;
  brandScore: number;
  descriptionScore: number;
  locationScore: number;
  dateScore: number;
}

export interface AiMatchEvaluation {
  candidateId: string;
  score: number;
  matchingAttributes: string[];
  differences: string[];
  explanation: string;
  recommendedAction: string;
  attributeBreakdown: AttributeBreakdown;
}

export interface AnalyzedItemSuggestion {
  itemName: string;
  category: string;
  colour: string;
  brand: string;
  description: string;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function loadLocalImagePart(photoUrl?: string): { inlineData: { mimeType: string; data: string } } | null {
  if (!photoUrl || typeof photoUrl !== 'string') return null;

  const rootDir = process.cwd();
  let candidateBaseDir: string | null = null;
  let relativeFile: string | null = null;

  if (photoUrl.startsWith('/uploads/')) {
    candidateBaseDir = path.resolve(rootDir, 'uploads');
    relativeFile = photoUrl.slice('/uploads/'.length);
  } else if (photoUrl.startsWith('/src/assets/images/')) {
    candidateBaseDir = path.resolve(rootDir, 'src', 'assets', 'images');
    relativeFile = photoUrl.slice('/src/assets/images/'.length);
  }

  if (!candidateBaseDir || !relativeFile || relativeFile.includes('..') || relativeFile.includes('/')) {
    return null;
  }

  const resolvedPath = path.resolve(candidateBaseDir, relativeFile);
  if (!resolvedPath.startsWith(candidateBaseDir + path.sep) || !fs.existsSync(resolvedPath)) {
    return null;
  }

  const ext = path.extname(resolvedPath).toLowerCase();
  const mimeType =
    ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  const data = fs.readFileSync(resolvedPath).toString('base64');
  return { inlineData: { mimeType, data } };
}

function clampScore(value: unknown): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export async function evaluateMatchesWithGemini(
  targetItem: ItemComparisonInput,
  candidateItems: ItemComparisonInput[],
): Promise<AiMatchEvaluation[]> {
  if (candidateItems.length === 0) {
    return [];
  }

  const ai = getGeminiClient();
  const boundedCandidates = candidateItems.slice(0, 10);

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

  const targetImage = loadLocalImagePart(targetItem.photoUrl);
  if (targetImage) {
    parts.push({ text: `Reference photo for Target (${targetItem.reportType.toUpperCase()}) Item ID "${targetItem.id}":` });
    parts.push(targetImage);
  }

  for (const candidate of boundedCandidates) {
    const candImage = loadLocalImagePart(candidate.photoUrl);
    if (candImage) {
      parts.push({ text: `Reference photo for Candidate (${candidate.reportType.toUpperCase()}) Item ID "${candidate.id}":` });
      parts.push(candImage);
    }
  }

  const promptPayload = {
    targetItem: {
      id: targetItem.id,
      reportType: targetItem.reportType,
      itemName: targetItem.itemName,
      category: targetItem.category,
      colour: targetItem.colour,
      brand: targetItem.brand || 'Unspecified',
      dateOccurred: targetItem.dateOccurred,
      location: targetItem.location,
      description: targetItem.description,
    },
    candidates: boundedCandidates.map((c) => ({
      id: c.id,
      reportType: c.reportType,
      itemName: c.itemName,
      category: c.category,
      colour: c.colour,
      brand: c.brand || 'Unspecified',
      dateOccurred: c.dateOccurred,
      location: c.location,
      description: c.description,
    })),
  };

  parts.push({
    text: `Evaluate how closely each candidate ${boundedCandidates[0].reportType} report matches the target ${targetItem.reportType} report.
Compare all 7 parameters:
1. Item name similarity (understand semantic synonyms, e.g., "wireless earbuds" and "Bluetooth earphones")
2. Item category alignment
3. Colour similarity
4. Brand similarity (if one is unspecified, do not harshly penalize unless brands directly conflict)
5. Description similarity (including visual details from any attached photos)
6. Campus location similarity (recognize nearby campus buildings/zones)
7. Date and time proximity (note a found item generally occurs on or shortly after a lost item date)

Data to compare:
${JSON.stringify(promptPayload, null, 2)}`,
  });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      systemInstruction:
        'You are the CampusFind AI matching analyst. Compare lost and found campus belongings objectively across all 7 required attributes. Recognize synonyms and paraphrases across student descriptions. Return a match score from 0 to 100. Never claim a match is guaranteed; always advise students and campus administrators to verify ownership using unique identifying details.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            candidateId: { type: Type.STRING },
            score: { type: Type.NUMBER },
            matchingAttributes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            differences: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            explanation: { type: Type.STRING },
            recommendedAction: { type: Type.STRING },
            attributeBreakdown: {
              type: Type.OBJECT,
              properties: {
                nameScore: { type: Type.NUMBER },
                categoryScore: { type: Type.NUMBER },
                colourScore: { type: Type.NUMBER },
                brandScore: { type: Type.NUMBER },
                descriptionScore: { type: Type.NUMBER },
                locationScore: { type: Type.NUMBER },
                dateScore: { type: Type.NUMBER },
              },
              required: [
                'nameScore',
                'categoryScore',
                'colourScore',
                'brandScore',
                'descriptionScore',
                'locationScore',
                'dateScore',
              ],
            },
          },
          required: [
            'candidateId',
            'score',
            'matchingAttributes',
            'differences',
            'explanation',
            'recommendedAction',
            'attributeBreakdown',
          ],
        },
      },
    },
  });

  const rawText = (response.text ?? '[]').trim();
  const parsed = JSON.parse(rawText) as AiMatchEvaluation[];
  const validIds = new Set(boundedCandidates.map((c) => c.id));

  return parsed
    .filter((entry) => validIds.has(entry.candidateId))
    .map((entry) => ({
      candidateId: entry.candidateId,
      score: clampScore(entry.score),
      matchingAttributes: Array.isArray(entry.matchingAttributes)
        ? entry.matchingAttributes.slice(0, 10).map((s) => String(s).slice(0, 280))
        : [],
      differences: Array.isArray(entry.differences)
        ? entry.differences.slice(0, 10).map((s) => String(s).slice(0, 280))
        : [],
      explanation: String(entry.explanation || 'AI comparison completed. Please verify ownership details.').slice(0, 1450),
      recommendedAction: String(
        entry.recommendedAction ||
          'Review both reports and submit an ownership claim with unique identifying proof for admin verification.',
      ).slice(0, 480),
      attributeBreakdown: {
        nameScore: clampScore(entry.attributeBreakdown?.nameScore),
        categoryScore: clampScore(entry.attributeBreakdown?.categoryScore),
        colourScore: clampScore(entry.attributeBreakdown?.colourScore),
        brandScore: clampScore(entry.attributeBreakdown?.brandScore),
        descriptionScore: clampScore(entry.attributeBreakdown?.descriptionScore),
        locationScore: clampScore(entry.attributeBreakdown?.locationScore),
        dateScore: clampScore(entry.attributeBreakdown?.dateScore),
      },
    }))
    .sort((a, b) => b.score - a.score);
}

export async function analyzeItemPhotoWithGemini(
  dataUrl: string,
  hint?: string,
): Promise<AnalyzedItemSuggestion> {
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    throw new Error('Valid JPEG, PNG, or WebP image data is required.');
  }

  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: match[1],
            data: match[2],
          },
        },
        {
          text: `Inspect this campus lost/found item photo${hint ? ` (User note: ${hint.slice(0, 200)})` : ''} and extract clean structured fields for a lost-and-found report.
Category must be strictly one of: Electronics, Bags & Accessories, ID Cards & Keys, Books & Stationery, Clothing, Water Bottles, Other.`,
        },
      ],
    },
    config: {
      systemInstruction:
        'You assist students filing campus lost-and-found reports by identifying visible item attributes accurately and concisely without inventing serial numbers or unseen details.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          itemName: { type: Type.STRING },
          category: { type: Type.STRING },
          colour: { type: Type.STRING },
          brand: { type: Type.STRING },
          description: { type: Type.STRING },
        },
        required: ['itemName', 'category', 'colour', 'brand', 'description'],
      },
    },
  });

  const allowedCategories = new Set([
    'Electronics',
    'Bags & Accessories',
    'ID Cards & Keys',
    'Books & Stationery',
    'Clothing',
    'Water Bottles',
    'Other',
  ]);

  const parsed = JSON.parse((response.text ?? '{}').trim()) as Partial<AnalyzedItemSuggestion>;
  const category = parsed.category && allowedCategories.has(parsed.category) ? parsed.category : 'Other';

  return {
    itemName: String(parsed.itemName || '').slice(0, 120),
    category,
    colour: String(parsed.colour || '').slice(0, 60),
    brand: String(parsed.brand || '').slice(0, 80),
    description: String(parsed.description || '').slice(0, 1500),
  };
}
