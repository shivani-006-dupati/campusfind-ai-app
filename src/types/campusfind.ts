import type { Timestamp } from 'firebase/firestore';

export const ITEM_CATEGORIES = [
  'Electronics',
  'Bags & Accessories',
  'ID Cards & Keys',
  'Books & Stationery',
  'Clothing',
  'Water Bottles',
  'Other',
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];
export type ReportType = 'lost' | 'found';
export type ItemStatus = 'open' | 'matched' | 'claimed' | 'returned';
export type ClaimStatus = 'pending' | 'approved' | 'rejected' | 'returned';
export type MatchStatus = 'possible' | 'claim_submitted' | 'confirmed' | 'dismissed';
export type NotificationType =
  | 'match_found'
  | 'claim_approved'
  | 'claim_rejected'
  | 'item_returned'
  | 'claim_submitted';

export type AppRoute =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'report-lost'
  | 'report-found'
  | 'browse'
  | 'matches'
  | 'claims'
  | 'admin-dashboard'
  | 'admin-claims';

export interface UserProfile {
  uid: string;
  displayName: string;
  collegeEmail: string;
  studentId?: string;
  department?: string;
  phone?: string;
  role: 'student' | 'admin';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ItemReport {
  id: string;
  reportType: ReportType;
  itemName: string;
  category: ItemCategory;
  description: string;
  colour: string;
  brand?: string;
  dateOccurred: string;
  location: string;
  photoUrl?: string;
  status: ItemStatus;
  reporterId: string;
  reporterDisplayName: string;
  isSample: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ItemContact {
  itemId: string;
  reporterId: string;
  contactEmail: string;
  contactPhone?: string;
  preferredContact: 'email' | 'phone' | 'campus_desk';
  createdAt?: Timestamp;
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

export interface MatchResult {
  id: string;
  lostItemId: string;
  foundItemId: string;
  lostReporterId: string;
  foundReporterId: string;
  score: number;
  matchingAttributes: string[];
  differences: string[];
  explanation: string;
  recommendedAction: string;
  attributeBreakdown?: AttributeBreakdown;
  status: MatchStatus;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OwnershipClaim {
  id: string;
  itemId: string;
  matchedItemId?: string;
  claimantId: string;
  claimantName: string;
  claimantEmail: string;
  proofDescription: string;
  identifyingMarks?: string;
  proofPhotoUrl?: string;
  status: ClaimStatus;
  adminNotes?: string;
  reviewedBy?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AppNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedItemId?: string;
  relatedClaimId?: string;
  read: boolean;
  createdAt?: Timestamp;
}

export const BLUEPRINT_LIMITS = {
  itemName: { min: 2, max: 120 },
  description: { min: 5, max: 1500 },
  colour: { min: 2, max: 60 },
  brand: { max: 80 },
  location: { min: 2, max: 160 },
  photoUrl: { max: 500 },
  proofDescription: { min: 10, max: 1500 },
  identifyingMarks: { max: 500 },
  adminNotes: { max: 1000 },
  displayName: { min: 2, max: 100 },
  collegeEmail: { min: 5, max: 160 },
  studentId: { max: 40 },
  department: { max: 100 },
  phone: { max: 30 },
  datePattern: /^\d{4}-\d{2}-\d{2}$/,
} as const;
