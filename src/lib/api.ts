import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, storage } from './firebase';
import type { AttributeBreakdown, ItemReport } from '../types/campusfind';

export interface AiMatchApiResult {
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

async function getAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('You must be signed in to perform this action.');
  }
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export async function compressImageFile(file: File, maxDimension = 960): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas compression unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Could not decode image file.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadItemImage(dataUrl: string, file?: File): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Authentication required to upload images.');
  }

  // Attempt Firebase Storage when configured, with seamless server fallback
  if (file && storage) {
    try {
      const blob = await (await fetch(dataUrl)).blob();
      const storageRef = ref(storage, `campusfind/${user.uid}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`);
      await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
      const downloadUrl = await getDownloadURL(storageRef);
      if (downloadUrl && downloadUrl.length <= 500) {
        return downloadUrl;
      }
    } catch {
      // Fall through to authenticated server upload endpoint
    }
  }

  const headers = await getAuthHeaders();
  const response = await fetch('/api/uploads', {
    method: 'POST',
    headers,
    body: JSON.stringify({ dataUrl }),
  });

  const payload = (await response.json()) as { photoUrl?: string; error?: string };
  if (!response.ok || !payload.photoUrl) {
    throw new Error(payload.error || 'Failed to upload item photograph.');
  }
  return payload.photoUrl;
}

export async function analyzeItemPhoto(
  dataUrl: string,
  hint?: string,
): Promise<AnalyzedItemSuggestion> {
  const headers = await getAuthHeaders();
  const response = await fetch('/api/ai/analyze-item', {
    method: 'POST',
    headers,
    body: JSON.stringify({ dataUrl, hint }),
  });
  const payload = (await response.json()) as AnalyzedItemSuggestion & { error?: string };
  if (!response.ok) {
    throw new Error(payload.error || 'Failed to analyze item image.');
  }
  return payload;
}

export async function runAiMatchEvaluation(
  targetItem: ItemReport,
  candidateItems: ItemReport[],
): Promise<AiMatchApiResult[]> {
  const headers = await getAuthHeaders();
  const response = await fetch('/api/ai/match', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      targetItem: {
        id: targetItem.id,
        reportType: targetItem.reportType,
        itemName: targetItem.itemName,
        category: targetItem.category,
        description: targetItem.description,
        colour: targetItem.colour,
        brand: targetItem.brand || '',
        dateOccurred: targetItem.dateOccurred,
        location: targetItem.location,
        photoUrl: targetItem.photoUrl || '',
      },
      candidateItems: candidateItems.map((c) => ({
        id: c.id,
        reportType: c.reportType,
        itemName: c.itemName,
        category: c.category,
        description: c.description,
        colour: c.colour,
        brand: c.brand || '',
        dateOccurred: c.dateOccurred,
        location: c.location,
        photoUrl: c.photoUrl || '',
      })),
    }),
  });

  const payload = (await response.json()) as { matches?: AiMatchApiResult[]; error?: string };
  if (!response.ok) {
    throw new Error(payload.error || 'AI match analysis failed.');
  }
  return payload.matches || [];
}
