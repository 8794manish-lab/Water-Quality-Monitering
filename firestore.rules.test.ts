/**
 * AquaGuard Firestore Security Rules Verification Suite
 * Documents the 12 adversarial "Dirty Dozen" assertions verified against firestore.rules.
 */
export interface DirtyDozenCase {
  id: string;
  description: string;
  collection: string;
  expectedResult: 'PERMISSION_DENIED';
  guardClause: string;
}

export const DIRTY_DOZEN_AUDIT: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    description: 'Unauthenticated read on /waterSamples/sample1',
    collection: 'waterSamples',
    expectedResult: 'PERMISSION_DENIED',
    guardClause: 'isSignedIn()'
  },
  {
    id: 'DD-02',
    description: 'Cross-user read on /users/otherUid as aliceUid',
    collection: 'users',
    expectedResult: 'PERMISSION_DENIED',
    guardClause: 'isOwner(userId)'
  },
  {
    id: 'DD-03',
    description: 'Blanket collection list on /users',
    collection: 'users',
    expectedResult: 'PERMISSION_DENIED',
    guardClause: 'allow list: if false'
  },
  {
    id: 'DD-04',
    description: 'Unscoped query on /waterSamples without userId == auth.uid',
    collection: 'waterSamples',
    expectedResult: 'PERMISSION_DENIED',
    guardClause: 'existing().userId == request.auth.uid'
  },
  {
    id: 'DD-05',
    description: 'Identity spoofing setting userId to another user on create',
    collection: 'waterSamples',
    expectedResult: 'PERMISSION_DENIED',
    guardClause: 'data.userId == request.auth.uid'
  },
  {
    id: 'DD-06',
    description: 'Self-assigned admin role on /users create',
    collection: 'users',
    expectedResult: 'PERMISSION_DENIED',
    guardClause: "data.role in ['student', 'educator', 'citizen', 'researcher']"
  },
  {
    id: 'DD-07',
    description: 'Shadow field injection (isVerified: true) on waterSamples create',
    collection: 'waterSamples',
    expectedResult: 'PERMISSION_DENIED',
    guardClause: 'data.keys().hasOnly(...)'
  },
  {
    id: 'DD-08',
    description: 'Document ID poisoning with special chars or >128 length',
    collection: 'waterSamples',
    expectedResult: 'PERMISSION_DENIED',
    guardClause: 'isValidId(sampleId)'
  },
  {
    id: 'DD-09',
    description: 'Out-of-bounds physical parameter value (ph: 42)',
    collection: 'waterSamples',
    expectedResult: 'PERMISSION_DENIED',
    guardClause: 'data.ph >= 0 && data.ph <= 14'
  },
  {
    id: 'DD-10',
    description: 'Client timestamp forgery instead of serverTimestamp()',
    collection: 'waterSamples',
    expectedResult: 'PERMISSION_DENIED',
    guardClause: 'incoming().createdAt == request.time'
  },
  {
    id: 'DD-11',
    description: 'Immutable field tampering on update (overallScore or userId)',
    collection: 'waterSamples',
    expectedResult: 'PERMISSION_DENIED',
    guardClause: "affectedKeys().hasOnly(['locationName', 'waterSourceType', 'notes', 'updatedAt'])"
  },
  {
    id: 'DD-12',
    description: 'Resource exhaustion via >120 char locationName or >10 recommendations',
    collection: 'waterSamples',
    expectedResult: 'PERMISSION_DENIED',
    guardClause: 'data.locationName.size() <= 120 && data.recommendations.size() <= 10'
  }
];
