import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  BLUEPRINT_LIMITS,
  type AppNotification,
  type AttributeBreakdown,
  type ClaimStatus,
  type ItemCategory,
  type ItemContact,
  type ItemReport,
  type ItemStatus,
  type MatchResult,
  type MatchStatus,
  type NotificationType,
  type OwnershipClaim,
  type ReportType,
  type UserProfile,
} from '../types/campusfind';

function clip(value: string | undefined, max: number): string {
  return (value ?? '').trim().slice(0, max);
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function checkIsAdminUser(uid: string, email: string | null): Promise<boolean> {
  if (email === 'shivanidupati@gmail.com') return true;
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function upsertUserProfile(
  uid: string,
  payload: {
    displayName: string;
    collegeEmail: string;
    studentId?: string;
    department?: string;
    phone?: string;
  },
): Promise<UserProfile> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const existing = await getDoc(ref);
    const cleanName = clip(payload.displayName, BLUEPRINT_LIMITS.displayName.max) || 'Campus Student';
    const cleanEmail = clip(payload.collegeEmail, BLUEPRINT_LIMITS.collegeEmail.max);
    const cleanStudentId = clip(payload.studentId, BLUEPRINT_LIMITS.studentId.max);
    const cleanDept = clip(payload.department, BLUEPRINT_LIMITS.department.max);
    const cleanPhone = clip(payload.phone, BLUEPRINT_LIMITS.phone.max);

    if (!existing.exists()) {
      await setDoc(ref, {
        uid,
        displayName: cleanName,
        collegeEmail: cleanEmail,
        studentId: cleanStudentId,
        department: cleanDept,
        phone: cleanPhone,
        role: 'student',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName: cleanName,
        collegeEmail: cleanEmail,
        studentId: cleanStudentId,
        department: cleanDept,
        phone: cleanPhone,
        updatedAt: serverTimestamp(),
      });
    }
    const updated = await getDoc(ref);
    return updated.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToItems(
  onData: (items: ItemReport[]) => void,
  maxItems = 100,
): Unsubscribe {
  const path = 'items';
  const q = query(
    collection(db, 'items'),
    where('status', 'in', ['open', 'matched', 'claimed', 'returned']),
    orderBy('createdAt', 'desc'),
    limit(maxItems),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ItemReport, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeToUserClaims(
  uid: string,
  isAdmin: boolean,
  onData: (claims: OwnershipClaim[]) => void,
): Unsubscribe {
  const path = 'claims';
  const q = isAdmin
    ? query(collection(db, 'claims'), orderBy('createdAt', 'desc'), limit(100))
    : query(
        collection(db, 'claims'),
        where('claimantId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(50),
      );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<OwnershipClaim, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeToMatches(
  uid: string,
  isAdmin: boolean,
  onData: (matches: MatchResult[]) => void,
): Unsubscribe {
  const path = 'matches';
  const q = isAdmin
    ? query(collection(db, 'matches'), orderBy('createdAt', 'desc'), limit(80))
    : query(
        collection(db, 'matches'),
        where('createdBy', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(50),
      );

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<MatchResult, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeToNotifications(
  uid: string,
  onData: (notifications: AppNotification[]) => void,
): Unsubscribe {
  const path = 'notifications';
  const q = query(
    collection(db, 'notifications'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(40),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AppNotification, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function checkDuplicateReport(
  uid: string,
  reportType: ReportType,
  itemName: string,
  dateOccurred: string,
): Promise<ItemReport | null> {
  const path = 'items';
  try {
    const q = query(
      collection(db, 'items'),
      where('reporterId', '==', uid),
      where('reportType', '==', reportType),
      limit(25),
    );
    const snap = await getDocs(q);
    const normalized = itemName.trim().toLowerCase();
    for (const d of snap.docs) {
      const data = d.data() as Omit<ItemReport, 'id'>;
      if (
        data.status !== 'returned' &&
        data.itemName.trim().toLowerCase() === normalized &&
        data.dateOccurred === dateOccurred
      ) {
        return { id: d.id, ...data };
      }
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createItemReportWithContact(input: {
  reportType: ReportType;
  itemName: string;
  category: ItemCategory;
  description: string;
  colour: string;
  brand?: string;
  dateOccurred: string;
  location: string;
  photoUrl?: string;
  reporterId: string;
  reporterDisplayName: string;
  contactEmail: string;
  contactPhone?: string;
  preferredContact: 'email' | 'phone' | 'campus_desk';
  isSample?: boolean;
}): Promise<string> {
  const itemRef = doc(collection(db, 'items'));
  const contactRef = doc(db, 'item_contacts', itemRef.id);
  const path = `items/${itemRef.id}`;

  try {
    const batch = writeBatch(db);
    batch.set(itemRef, {
      reportType: input.reportType,
      itemName: clip(input.itemName, BLUEPRINT_LIMITS.itemName.max),
      category: input.category,
      description: clip(input.description, BLUEPRINT_LIMITS.description.max),
      colour: clip(input.colour, BLUEPRINT_LIMITS.colour.max),
      brand: clip(input.brand, BLUEPRINT_LIMITS.brand.max),
      dateOccurred: input.dateOccurred,
      location: clip(input.location, BLUEPRINT_LIMITS.location.max),
      photoUrl: clip(input.photoUrl, BLUEPRINT_LIMITS.photoUrl.max),
      status: 'open',
      reporterId: input.reporterId,
      reporterDisplayName: clip(input.reporterDisplayName, 80) || 'Student',
      isSample: Boolean(input.isSample),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(contactRef, {
      itemId: itemRef.id,
      reporterId: input.reporterId,
      contactEmail: clip(input.contactEmail, BLUEPRINT_LIMITS.collegeEmail.max),
      contactPhone: clip(input.contactPhone, BLUEPRINT_LIMITS.phone.max),
      preferredContact: input.preferredContact,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return itemRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getItemContactForAdminOrOwner(itemId: string): Promise<ItemContact | null> {
  const path = `item_contacts/${itemId}`;
  try {
    const snap = await getDoc(doc(db, 'item_contacts', itemId));
    if (!snap.exists()) return null;
    return snap.data() as ItemContact;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateItemStatus(itemId: string, status: ItemStatus): Promise<void> {
  const path = `items/${itemId}`;
  try {
    await updateDoc(doc(db, 'items', itemId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteItemReport(itemId: string): Promise<void> {
  const path = `items/${itemId}`;
  try {
    await deleteDoc(doc(db, 'items', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveAiMatchResult(input: {
  lostItem: ItemReport;
  foundItem: ItemReport;
  score: number;
  matchingAttributes: string[];
  differences: string[];
  explanation: string;
  recommendedAction: string;
  attributeBreakdown: AttributeBreakdown;
  createdBy: string;
}): Promise<string> {
  const matchId = `${input.lostItem.id}_${input.foundItem.id}`.slice(0, 128);
  const path = `matches/${matchId}`;
  try {
    const matchRef = doc(db, 'matches', matchId);
    const existingSnap = await getDoc(matchRef);

    if (existingSnap.exists()) {
      await updateDoc(matchRef, {
        status: 'possible',
        updatedAt: serverTimestamp(),
      });
      return matchId;
    }

    await setDoc(matchRef, {
      lostItemId: input.lostItem.id,
      foundItemId: input.foundItem.id,
      lostReporterId: input.lostItem.reporterId,
      foundReporterId: input.foundItem.reporterId,
      score: Math.max(0, Math.min(100, Math.round(input.score))),
      matchingAttributes: input.matchingAttributes.slice(0, 15).map((s) => s.slice(0, 280)),
      differences: input.differences.slice(0, 15).map((s) => s.slice(0, 280)),
      explanation: clip(input.explanation, 1500),
      recommendedAction: clip(input.recommendedAction, 500),
      attributeBreakdown: input.attributeBreakdown,
      status: 'possible',
      createdBy: input.createdBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (input.score >= 55 && input.lostItem.status === 'open') {
      await updateDoc(doc(db, 'items', input.lostItem.id), {
        status: 'matched',
        updatedAt: serverTimestamp(),
      }).catch(() => undefined);
    }

    if (input.score >= 60) {
      await createNotification({
        userId: input.lostItem.reporterId,
        type: 'match_found',
        title: `Possible AI Match (${Math.round(input.score)}%): ${input.lostItem.itemName}`,
        message: `CampusFind AI identified a possible match with "${input.foundItem.itemName}" reported near ${input.foundItem.location}. Please review and verify ownership before claiming.`,
        relatedItemId: input.foundItem.id,
      }).catch(() => undefined);
    }

    return matchId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateMatchStatus(matchId: string, status: MatchStatus): Promise<void> {
  const path = `matches/${matchId}`;
  try {
    await updateDoc(doc(db, 'matches', matchId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitOwnershipClaim(input: {
  item: ItemReport;
  matchedItemId?: string;
  claimantId: string;
  claimantName: string;
  claimantEmail: string;
  proofDescription: string;
  identifyingMarks?: string;
  proofPhotoUrl?: string;
}): Promise<string> {
  const claimRef = doc(collection(db, 'claims'));
  const path = `claims/${claimRef.id}`;
  try {
    await setDoc(claimRef, {
      itemId: input.item.id,
      matchedItemId: clip(input.matchedItemId, 128),
      claimantId: input.claimantId,
      claimantName: clip(input.claimantName, 100),
      claimantEmail: clip(input.claimantEmail, 160),
      proofDescription: clip(input.proofDescription, BLUEPRINT_LIMITS.proofDescription.max),
      identifyingMarks: clip(input.identifyingMarks, BLUEPRINT_LIMITS.identifyingMarks.max),
      proofPhotoUrl: clip(input.proofPhotoUrl, BLUEPRINT_LIMITS.photoUrl.max),
      status: 'pending',
      adminNotes: '',
      reviewedBy: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (input.item.status === 'open' || input.item.status === 'matched') {
      await updateDoc(doc(db, 'items', input.item.id), {
        status: 'claimed',
        updatedAt: serverTimestamp(),
      }).catch(() => undefined);
    }

    await createNotification({
      userId: input.claimantId,
      type: 'claim_submitted',
      title: `Ownership Claim Submitted: ${input.item.itemName}`,
      message: `Your ownership verification claim for "${input.item.itemName}" has been submitted for campus administrator review.`,
      relatedItemId: input.item.id,
      relatedClaimId: claimRef.id,
    }).catch(() => undefined);

    return claimRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePendingClaimDetails(
  claimId: string,
  payload: { proofDescription: string; identifyingMarks?: string },
): Promise<void> {
  const path = `claims/${claimId}`;
  try {
    await updateDoc(doc(db, 'claims', claimId), {
      proofDescription: clip(payload.proofDescription, BLUEPRINT_LIMITS.proofDescription.max),
      identifyingMarks: clip(payload.identifyingMarks, BLUEPRINT_LIMITS.identifyingMarks.max),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reviewClaimAsAdmin(input: {
  claim: OwnershipClaim;
  itemName: string;
  newStatus: ClaimStatus;
  adminNotes: string;
  adminUid: string;
}): Promise<void> {
  const path = `claims/${input.claim.id}`;
  try {
    await updateDoc(doc(db, 'claims', input.claim.id), {
      status: input.newStatus,
      adminNotes: clip(input.adminNotes, BLUEPRINT_LIMITS.adminNotes.max),
      reviewedBy: input.adminUid,
      updatedAt: serverTimestamp(),
    });

    const nextItemStatus: ItemStatus =
      input.newStatus === 'returned'
        ? 'returned'
        : input.newStatus === 'approved'
          ? 'claimed'
          : 'open';

    await updateDoc(doc(db, 'items', input.claim.itemId), {
      status: nextItemStatus,
      updatedAt: serverTimestamp(),
    }).catch(() => undefined);

    if (input.claim.matchedItemId && input.newStatus === 'returned') {
      await updateDoc(doc(db, 'items', input.claim.matchedItemId), {
        status: 'returned',
        updatedAt: serverTimestamp(),
      }).catch(() => undefined);
    }

    const notifType: NotificationType =
      input.newStatus === 'approved'
        ? 'claim_approved'
        : input.newStatus === 'rejected'
          ? 'claim_rejected'
          : 'item_returned';

    const notifTitle =
      input.newStatus === 'approved'
        ? `Claim Approved: ${input.itemName}`
        : input.newStatus === 'rejected'
          ? `Claim Rejected: ${input.itemName}`
          : `Item Marked Returned: ${input.itemName}`;

    const notifMessage =
      input.newStatus === 'approved'
        ? `Your ownership claim for "${input.itemName}" has been approved. Visit the Student Commons Lost & Found Desk with your student ID to collect it.`
        : input.newStatus === 'rejected'
          ? `Your claim for "${input.itemName}" could not be verified. ${input.adminNotes ? `Reviewer note: ${input.adminNotes}` : ''}`
          : `"${input.itemName}" has officially been marked as returned to its owner.`;

    await createNotification({
      userId: input.claim.claimantId,
      type: notifType,
      title: notifTitle,
      message: notifMessage,
      relatedItemId: input.claim.itemId,
      relatedClaimId: input.claim.id,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createNotification(input: {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedItemId?: string;
  relatedClaimId?: string;
}): Promise<void> {
  const notifRef = doc(collection(db, 'notifications'));
  const path = `notifications/${notifRef.id}`;
  try {
    await setDoc(notifRef, {
      userId: input.userId,
      type: input.type,
      title: clip(input.title, 140),
      message: clip(input.message, 600),
      relatedItemId: clip(input.relatedItemId, 128),
      relatedClaimId: clip(input.relatedClaimId, 128),
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), {
      read: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function grantAdminAccess(uid: string, email: string): Promise<void> {
  const cleanUid = uid.trim();
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      uid: cleanUid,
      email: clip(email, 160),
      grantedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadSampleCampusReports(
  uid: string,
  displayName: string,
  email: string,
): Promise<number> {
  const existing = await getDocs(
    query(collection(db, 'items'), where('isSample', '==', true), limit(1)),
  );
  if (!existing.empty) {
    return 0;
  }

  const today = new Date();
  const fmt = (offsetDays: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().slice(0, 10);
  };

  const samples: Array<{
    reportType: ReportType;
    itemName: string;
    category: ItemCategory;
    description: string;
    colour: string;
    brand: string;
    dateOccurred: string;
    location: string;
    photoUrl: string;
  }> = [
    {
      reportType: 'lost',
      itemName: 'Black wireless earbuds',
      category: 'Electronics',
      description: 'Matte black wireless earbuds in a compact charging case with a tiny scratch on the hinge. Lost near the library main entrance.',
      colour: 'Black',
      brand: 'NovaAudio',
      dateOccurred: fmt(-2),
      location: 'Central Library Main Entrance',
      photoUrl: '/src/assets/images/item_wireless_earbuds_1796799485830.jpg',
    },
    {
      reportType: 'found',
      itemName: 'Small black Bluetooth earphones',
      category: 'Electronics',
      description: 'Compact matte black Bluetooth earphones inside charging case found on a stone bench outside the central library steps.',
      colour: 'Matte Black',
      brand: 'NovaAudio',
      dateOccurred: fmt(-1),
      location: 'Outside Central Library Steps',
      photoUrl: '/src/assets/images/item_wireless_earbuds_1796799485830.jpg',
    },
    {
      reportType: 'found',
      itemName: 'Navy blue canvas backpack',
      category: 'Bags & Accessories',
      description: 'Structured navy canvas university backpack with brass zippers, a leather top handle, and a metal water bottle in the side pocket.',
      colour: 'Navy Blue',
      brand: 'Campus Heritage',
      dateOccurred: fmt(-1),
      location: 'Humanities Building Ground Corridor',
      photoUrl: '/src/assets/images/item_navy_backpack_1796799486266.jpg',
    },
    {
      reportType: 'lost',
      itemName: 'Silver aluminum ultrabook laptop',
      category: 'Electronics',
      description: '14-inch silver aluminum laptop left inside a thin gray sleeve on the third-floor study table after evening robotics lab.',
      colour: 'Silver',
      brand: 'Apple',
      dateOccurred: fmt(-3),
      location: 'Engineering Commons 3rd Floor',
      photoUrl: '/src/assets/images/item_silver_laptop_1796799488968.jpg',
    },
    {
      reportType: 'found',
      itemName: 'Matte navy insulated water bottle',
      category: 'Water Bottles',
      description: 'Brushed stainless steel insulated bottle in matte navy finish with a carry loop lid, left in front row seat.',
      colour: 'Navy Blue',
      brand: 'Chroma',
      dateOccurred: fmt(0),
      location: 'Science Lecture Hall 204',
      photoUrl: '/src/assets/images/item_water_bottle_1796799488734.jpg',
    },
  ];

  for (const s of samples) {
    await createItemReportWithContact({
      ...s,
      reporterId: uid,
      reporterDisplayName: `${displayName} (Sample)`,
      contactEmail: email,
      preferredContact: 'campus_desk',
      isSample: true,
    });
  }

  return samples.length;
}
