export interface ResponseDetail {
  id: string;
  answer: string;
  isConform: boolean;
  note: string | null;
  attachmentUrl: string | null;
  adminNote: string | null;
  isUnsatisfactory: boolean;
  question: { label: string; orderIndex: number };
}
