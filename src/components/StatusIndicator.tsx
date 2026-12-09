import { CheckCircle2, Clock, SearchCheck, ShieldAlert, XCircle } from 'lucide-react';
import type { ClaimStatus, ItemStatus, MatchStatus } from '../types/campusfind';

export function ItemStatusLabel({ status }: { status: ItemStatus }) {
  switch (status) {
    case 'open':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-900">
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Open
        </span>
      );
    case 'matched':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
          <SearchCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          AI Match Found
        </span>
      );
    case 'claimed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-800">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Claim Under Review
        </span>
      );
    case 'returned':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Returned
        </span>
      );
  }
}

export function ClaimStatusLabel({ status }: { status: ClaimStatus }) {
  switch (status) {
    case 'pending':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Pending Review
        </span>
      );
    case 'approved':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-900">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Approved
        </span>
      );
    case 'rejected':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
          <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Rejected
        </span>
      );
    case 'returned':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Returned
        </span>
      );
  }
}

export function MatchStatusLabel({ status }: { status: MatchStatus }) {
  switch (status) {
    case 'possible':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
          <SearchCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Possible Match — Verify Ownership
        </span>
      );
    case 'claim_submitted':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-900">
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Claim Submitted
        </span>
      );
    case 'confirmed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Verified & Confirmed
        </span>
      );
    case 'dismissed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Dismissed
        </span>
      );
  }
}
