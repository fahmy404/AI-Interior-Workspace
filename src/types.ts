export interface Project {
  id: string;
  ownerId: string;
  name: string;
  clientName?: string;
  phoneNumber?: string;
  address?: string;
  unitType?: string;
  notes?: string;
  status: 'active' | 'archived';
  createdAt: number;
  updatedAt: number;
}

export interface RoomImage {
  id: string;
  url: string;
  direction: 'Front' | 'Back' | 'Left' | 'Right' | 'Corner' | 'Door' | 'Window' | 'Ceiling' | 'Thumbnail';
  createdAt: number;
}

export interface Room {
  id: string;
  projectId: string;
  name: string;
  type: string;
  status: 'active' | 'archived';
  notes?: string;
  floorArea?: number;
  ceilingHeight?: number;
  style?: string;
  flooring?: string;
  lighting?: string;
  budget?: string;
  geometryLock?: boolean;
  contextualFilling?: boolean;
  images?: RoomImage[];
  activeImageIndex?: number;
  analysis?: any;
  createdAt: number;
  updatedAt: number;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}
