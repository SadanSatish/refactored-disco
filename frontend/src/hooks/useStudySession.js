// Legacy hook - superseded by StudyDayPage direct API calls
// Kept to avoid import errors in any remaining references
export function useStudySession() {
  return { session: null, loading: false, busy: '', currentStep: 'video', note: null, questions: [], result: null };
}
