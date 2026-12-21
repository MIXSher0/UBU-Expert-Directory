export interface Expert {
  id: string;
  fullName: string;
  faculty: string;
  department: string;
  academicRank: string;
  expertise: string;
  works: string;
  category: string;
  education: string;
  email: string;
  officePhone: string;
  profileUrl: string;
  updatedAt: string;
  photoUrl: string;
  rowNumber?: number;
  sheetGid?: string | number;
}

export interface ExpertApiResponse {
  status: string;
  total: number;
  sheetGid?: string | number;
  sheetName?: string;
  data: Expert[];
}
