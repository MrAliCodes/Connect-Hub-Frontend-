
export interface Post {
  id: number;
  content: string;
  imageUrl?: string;
  createdAt: Date;
  userId: number;
  username: string;
}
